"""Who takes part in a conversation, and how names are shown (Option A).

An Importer is an individual: a user, with no company needed. Older
conversations, price requests and messages identify the importer by a
company instead; both forms are accepted, so those rows keep working.
An Exporter is always a company (Product Owner decision E8).

Every conversation endpoint uses conversations_for(), so the same access
rule applies to messages, attachments, the list, read markers and unread
counts: anyone who is not a participant sees nothing (404).
"""
from django.core.exceptions import ObjectDoesNotExist
from django.db.models import Q

from .models import Conversation

IMPORTER_FALLBACK_NAME = "Importer"
EXPORTER_FALLBACK_NAME = "Exporter"


def get_company(user):
    """The user's company, or None (individual importers have none)."""
    try:
        return user.profile.company
    except ObjectDoesNotExist:
        return None


def importer_side(user, prefix=""):
    """Rows whose importer is this user, by user or by the user's company."""
    return (
        Q(**{f"{prefix}importer_user": user})
        | Q(**{f"{prefix}importer_company__profile__user": user})
    )


def conversations_for(user):
    """The conversations this user takes part in.

    An importer takes part on the importer side only and an exporter on
    the exporter side only, so a company can never reach a conversation
    through the wrong side. An exporter without a company, or any other
    role, takes part in none.
    """
    conversations = Conversation.objects.select_related(
        "importer_user",
        "importer_company__profile__user",
        "exporter_company",
        "product",
    )

    if user.role == "importer":
        return conversations.filter(importer_side(user))

    if user.role == "exporter":
        company = get_company(user)

        if company is None:
            return conversations.none()

        return conversations.filter(exporter_company=company)

    return conversations.none()


def importer_display_name(user):
    """An importer's registered Full Name (accounts_user.first_name, where
    registration saves it), else the Full Name of an older importer's
    profile, else "Importer". Never the e-mail address."""
    if user is None:
        return IMPORTER_FALLBACK_NAME

    name = (user.first_name or "").strip()

    if not name:
        try:
            name = (user.profile.full_name or "").strip()
        except ObjectDoesNotExist:
            name = ""

    return name or IMPORTER_FALLBACK_NAME


def conversation_importer(conversation):
    """The importer user of a conversation, for old and new rows."""
    if conversation.importer_user_id:
        return conversation.importer_user

    try:
        return conversation.importer_company.profile.user
    except (AttributeError, ObjectDoesNotExist):
        return None


def exporter_display_name(conversation):
    company = conversation.exporter_company
    return (company.company_name or "").strip() or EXPORTER_FALLBACK_NAME


def is_exporter_message(message, conversation):
    """Messages from the exporter side carry the exporter's company."""
    return (
        message.sender_company_id is not None
        and message.sender_company_id == conversation.exporter_company_id
    )
