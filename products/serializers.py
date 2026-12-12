from rest_framework import serializers
from PIL import Image
from decimal import Decimal

from .models import Category


class ProductCreateSerializer(serializers.Serializer):
    name = serializers.CharField(
        max_length=150,
        required=True,
        allow_blank=False,
        trim_whitespace=True
    )

    description = serializers.CharField(
        required=True,
        allow_blank=False,
        trim_whitespace=True
    )

    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(),
        required=True
    )

    price = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=Decimal("0.01"),
        required=True
    )

    currency = serializers.ChoiceField(
        choices=['USD'],
        required=True
    )

    available_quantity = serializers.IntegerField(
        min_value=1,
        required=True
    )

    measurement_unit = serializers.CharField(
        required=True,
        allow_blank=False,
        trim_whitespace=True
    )

    availability = serializers.ChoiceField(
        choices=['Available', 'Unavailable'],
        required=True
    )

    image = serializers.ImageField(
        required=True
    )

    def validate_image(self, image):
        max_size = 5 * 1024 * 1024

        if image.size > max_size:
            raise serializers.ValidationError(
                "Image size must not exceed 5 MB."
            )

        try:
            uploaded_image = Image.open(image)
            image_format = uploaded_image.format

            if image_format not in ['JPEG', 'PNG', 'WEBP']:
                raise serializers.ValidationError(
                    "Only JPG, PNG, and WebP images are allowed."
                )

            uploaded_image.verify()
            image.seek(0)

        except serializers.ValidationError:
            raise

        except Exception:
            raise serializers.ValidationError(
                "The uploaded image is invalid."
            )

        return image