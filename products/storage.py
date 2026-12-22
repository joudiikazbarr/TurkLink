import logging
import uuid

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from supabase import create_client
from PIL import Image


logger = logging.getLogger(__name__)

PRODUCT_IMAGES_BUCKET = "product-images"

# Must be a private bucket. Chat attachments are previews only (JN-81):
# a file is reached only through a short-lived signed URL, returned to
# its uploader in the upload response.
CHAT_ATTACHMENTS_BUCKET = "chat-attachments"

# How long a signed attachment URL works, in seconds (as for product
# images). A signed URL is a bearer link: anyone who has it can open the
# file until it expires.
ATTACHMENT_URL_EXPIRES_IN = 3600

# Names only: the values are secrets and must never be logged.
REQUIRED_STORAGE_SETTINGS = ("SUPABASE_URL", "SUPABASE_SECRET_KEY")


def missing_storage_settings():
    """Names of the Supabase Storage settings that are not set."""
    return [
        name
        for name in REQUIRED_STORAGE_SETTINGS
        if not getattr(settings, name, None)
    ]


def get_storage_bucket(name=PRODUCT_IMAGES_BUCKET):
    """A Supabase Storage bucket; the product images one by default.

    Raises ImproperlyConfigured, naming the missing environment
    variables, when SUPABASE_URL or SUPABASE_SECRET_KEY is not set.
    """
    missing = missing_storage_settings()

    if missing:
        raise ImproperlyConfigured(
            "Supabase Storage is not configured. Set these environment "
            "variables: " + ", ".join(missing)
        )

    supabase = create_client(
        settings.SUPABASE_URL,
        settings.SUPABASE_SECRET_KEY
    )

    return supabase.storage.from_(name)


def upload_product_image(image):
    image.seek(0)

    uploaded_image = Image.open(image)

    image_formats = {
        "JPEG": ("jpg", "image/jpeg"),
        "PNG": ("png", "image/png"),
        "WEBP": ("webp", "image/webp"),
    }

    image_format = uploaded_image.format

    if image_format not in image_formats:
        raise ValueError("Unsupported image format.")

    extension, content_type = image_formats[image_format]

    file_path = f"products/{uuid.uuid4()}.{extension}"

    bucket = get_storage_bucket()

    image.seek(0)

    bucket.upload(
        file_path,
        image.read(),
        {
            "content-type": content_type,
            "upsert": "false",
        }
    )

    return file_path


def delete_product_image(file_path):
    get_storage_bucket().remove([file_path])


def upload_chat_attachment(file, conversation_id, owner_id, extension,
                           content_type):
    """Store a validated chat file and return its path,
    conversations/{conversation id}/{uploader user id}/{random name}. The
    path uses a random name, never the name sent by the user."""
    file_path = (
        f"conversations/{conversation_id}/{owner_id}/"
        f"{uuid.uuid4()}.{extension}"
    )

    file.seek(0)

    get_storage_bucket(CHAT_ATTACHMENTS_BUCKET).upload(
        file_path,
        file.read(),
        {
            "content-type": content_type,
            "upsert": "false",
        }
    )

    return file_path


def delete_chat_attachments(file_paths):
    get_storage_bucket(CHAT_ATTACHMENTS_BUCKET).remove(file_paths)


def get_chat_attachment_urls(file_paths):
    """Signed URLs for chat files, as {path: url}, in one storage request.

    A file whose URL cannot be created is left out and the cause is
    logged, so the response can still be returned.
    """
    if not file_paths:
        return {}

    try:
        signed_urls = get_storage_bucket(
            CHAT_ATTACHMENTS_BUCKET
        ).create_signed_urls(file_paths, ATTACHMENT_URL_EXPIRES_IN)
    except ImproperlyConfigured as error:
        logger.error("Chat attachment URLs not created: %s", error)
        return {}
    except Exception:
        logger.exception("Chat attachment URLs not created.")
        return {}

    urls = {}

    for item in signed_urls:
        if item.get("error") or not item.get("signedURL"):
            logger.error(
                "No URL for chat attachment %s: %s",
                item.get("path"),
                item.get("error")
            )
        else:
            urls[item["path"]] = item["signedURL"]

    return urls
