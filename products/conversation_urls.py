from django.urls import path

from .views import (
    ConversationAttachmentsView,
    ConversationListCreateView,
    ConversationMessagesView,
    ConversationReadView,
    UnreadCountView
)

urlpatterns = [
    path(
        "",
        ConversationListCreateView.as_view(),
        name="conversation-create"
    ),
    path(
        "unread-count/",
        UnreadCountView.as_view(),
        name="conversation-unread-count"
    ),
    path(
        "<int:conversation_id>/messages/",
        ConversationMessagesView.as_view(),
        name="conversation-messages"
    ),
    path(
        "<int:conversation_id>/attachments/",
        ConversationAttachmentsView.as_view(),
        name="conversation-attachments"
    ),
    path(
        "<int:conversation_id>/read/",
        ConversationReadView.as_view(),
        name="conversation-read"
    ),
]
