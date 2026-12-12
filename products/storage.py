import uuid

from django.conf import settings
from supabase import create_client
from PIL import Image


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

    supabase = create_client(
        settings.SUPABASE_URL,
        settings.SUPABASE_SECRET_KEY
    )

    image.seek(0)

    supabase.storage.from_("product-images").upload(
        file_path,
        image.read(),
        {
            "content-type": content_type,
            "upsert": "false",
        }
    )

    return file_path

def delete_product_image(file_path):
    supabase = create_client(
        settings.SUPABASE_URL,
        settings.SUPABASE_SECRET_KEY
    )

    supabase.storage.from_("product-images").remove([file_path])