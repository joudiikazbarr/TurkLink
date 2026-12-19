from rest_framework import serializers
from decimal import Decimal
from django.conf import settings
from django.core.exceptions import ObjectDoesNotExist
from django.contrib.auth import get_user_model
from supabase import create_client

from .models import Category, Product, RFQ, Conversation


User = get_user_model()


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


class ProductComparisonSerializer(ProductListSerializer):
    image = serializers.SerializerMethodField()

    class Meta(ProductListSerializer.Meta):
        fields = [
            "id",
            "image",
            "name",
            "category",
            "price",
            "currency",
            "availableQuantity",
            "measurementUnit",
            "availability",
            "exporterName",
        ]

    def get_image(self, obj):
        return None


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


class ConversationCreateSerializer(serializers.Serializer):
    product_id = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.all(),
        required=False
    )

    exporter_id = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(role='exporter'),
        required=False
    )

    def validate(self, attrs):
        product = attrs.get('product_id')
        exporter = attrs.get('exporter_id')

        if bool(product) == bool(exporter):
            raise serializers.ValidationError(
                "Provide either product_id or exporter_id, not both."
            )

        return attrs


class ConversationSerializer(serializers.ModelSerializer):
    importer_company_id = serializers.IntegerField(read_only=True)
    exporter_company_id = serializers.IntegerField(read_only=True)
    product_id = serializers.IntegerField(read_only=True)

    class Meta:
        model = Conversation
        fields = [
            'id',
            'importer_company_id',
            'exporter_company_id',
            'product_id',
            'created_at',
            'updated_at',
        ]
        read_only_fields = fields