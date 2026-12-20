import uuid

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from supabase import create_client
from PIL import Image


PRODUCT_IMAGES_BUCKET = "product-images"

# Names only: the values are secrets and must never be logged.
REQUIRED_STORAGE_SETTINGS = ("SUPABASE_URL", "SUPABASE_SECRET_KEY")


def missing_storage_settings():
    """Names of the Supabase Storage settings that are not set."""
    return [
        name
        for name in REQUIRED_STORAGE_SETTINGS
        if not getattr(settings, name, None)
    ]


def get_storage_bucket():
    """Supabase Storage bucket that holds the product images.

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

    return supabase.storage.from_(PRODUCT_IMAGES_BUCKET)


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
