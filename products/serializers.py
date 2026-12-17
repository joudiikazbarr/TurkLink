from rest_framework import serializers
from decimal import Decimal
from django.conf import settings
from django.core.exceptions import ObjectDoesNotExist
from supabase import create_client

from .models import Category, Product, RFQ


class ProductCreateSerializer(serializers.Serializer):
    name = serializers.CharField(
        max_length=150,
        required=True,
        allow_blank=False,
        trim_whitespace=True
    )

    description = serializers.CharField(
        required=True,
        allow_blank=False
    )

    category_id = serializers.IntegerField(required=True)

    price = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=True
    )

    currency = serializers.CharField(
        max_length=10,
        required=True
    )

    available_quantity = serializers.IntegerField(required=True)

    measurement_unit = serializers.CharField(
        required=True,
        allow_blank=False
    )

    availability = serializers.ChoiceField(
        choices=["Available", "Unavailable"],
        required=True
    )

    image = serializers.ImageField(required=True)

    def validate_category_id(self, value):
        if not Category.objects.filter(id=value).exists():
            raise serializers.ValidationError("Invalid category.")
        return value

    def validate_price(self, value):
        if value <= Decimal("0"):
            raise serializers.ValidationError(
                "Price must be greater than zero."
            )
        return value

    def validate_currency(self, value):
        if value != "USD":
            raise serializers.ValidationError("Currency must be USD.")
        return value

    def validate_available_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Available quantity must be greater than zero."
            )
        return value

    def validate_image(self, image):
        allowed_formats = ["JPEG", "PNG", "WEBP"]

        if image.image.format not in allowed_formats:
            raise serializers.ValidationError(
                "Only JPG, PNG, and WebP images are allowed."
            )

        if image.size > 5 * 1024 * 1024:
            raise serializers.ValidationError(
                "Image size must not exceed 5 MB."
            )

        return image


class ProductUpdateSerializer(ProductCreateSerializer):
    image = serializers.ImageField(required=False)


class ProductListSerializer(serializers.ModelSerializer):
    category = serializers.CharField(
        source="category.name",
        read_only=True
    )

    availableQuantity = serializers.IntegerField(
        source="available_quantity",
        read_only=True
    )

    measurementUnit = serializers.CharField(
        source="measurement_unit",
        read_only=True
    )

    exporterName = serializers.SerializerMethodField()
    exporterCountry = serializers.SerializerMethodField()

    availability = serializers.SerializerMethodField()
    image = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "category",
            "price",
            "currency",
            "availableQuantity",
            "measurementUnit",
            "exporterName",
            "exporterCountry",
            "availability",
            "image",
        ]

    def get_exporterName(self, obj):
        try:
            return obj.exporter.profile.company.company_name
        except ObjectDoesNotExist:
            return None

    def get_exporterCountry(self, obj):
        try:
            return obj.exporter.profile.company.country
        except ObjectDoesNotExist:
            return None

    def get_availability(self, obj):
        return "Available" if obj.is_available else "Unavailable"

    def get_image(self, obj):
        product_image = obj.productimage_set.order_by("id").first()

        if not product_image:
            return None

        supabase = create_client(
            settings.SUPABASE_URL,
            settings.SUPABASE_SECRET_KEY
        )

        response = supabase.storage.from_("product-images").create_signed_url(
            product_image.storage_path,
            3600
        )

        return response.get("signedURL") or response.get("signedUrl")


class ProductDetailSerializer(ProductListSerializer):
    description = serializers.CharField(read_only=True)

    class Meta(ProductListSerializer.Meta):
        fields = ProductListSerializer.Meta.fields + ["description"]


class RFQCreateSerializer(serializers.ModelSerializer):
    product_id = serializers.PrimaryKeyRelatedField(
        source='product',
        queryset=Product.objects.filter(is_available=True)
    )

    message = serializers.CharField(
        source='description',
        required=False,
        allow_blank=True
    )

    target_price = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        allow_null=True
    )

    quantity = serializers.IntegerField(min_value=1)

    class Meta:
        model = RFQ
        fields = (
            'product_id',
            'quantity',
            'target_price',
            'message',
        )


class ReceivedPriceRequestSerializer(serializers.ModelSerializer):
    """A price request received by an Exporter
    (GET /api/v1/price-requests/received/, API_CONTRACTS.md 7.3).

    The fields follow JN-53 (Price Requests Data Requirements): the
    request ID, creation date, status and quantity, and the product the
    request is for. As agreed in JN-53 (3.2), the Importer's name and
    company, the message and other additional details are not returned.
    The names are the ones the frontend's mapPriceRequest
    (frontend/src/services/priceRequestService.js) reads.
    """

    product_name = serializers.CharField(source="product.name", read_only=True)
    product_category = serializers.CharField(
        source="product.category.name",
        read_only=True
    )
    requested_at = serializers.DateTimeField(source="created_at", read_only=True)

    class Meta:
        model = RFQ
        fields = (
            "id",
            "product_name",
            "product_category",
            "quantity",
            "requested_at",
            "status",
        )
        read_only_fields = fields
