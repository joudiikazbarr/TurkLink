import logging
import os

from rest_framework import serializers
from decimal import Decimal
from django.conf import settings
from django.core.exceptions import ObjectDoesNotExist
from django.contrib.auth import get_user_model
from PIL import Image
from supabase import create_client

from django.core.exceptions import ImproperlyConfigured
from rest_framework import serializers

from .models import (
    Category,
    Company,
    Conversation,
    Message,
    MessageAttachment,
    Product,
    RFQ
)
from .storage import get_storage_bucket

logger = logging.getLogger(__name__)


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
        if not obj.image_path:
            return None

        # A missing image link must not break the whole response: the
        # frontend shows a placeholder when "image" is null. The cause is
        # logged so it shows up in the Render logs.
        try:
            bucket = get_storage_bucket()
            response = bucket.create_signed_url(
                obj.image_path,
                3600
            )

        except ImproperlyConfigured as error:
            logger.error(
                "Product %s image not loaded: %s",
                obj.id,
                error
            )
            return None

        except Exception:
            logger.exception(
                "Product %s image not loaded: Supabase Storage could not "
                "create a signed URL.",
                obj.id
            )
            return None

        return response.get("signedURL") or response.get("signedUrl")


class ProductComparisonSerializer(ProductListSerializer):
    """One product in a comparison (POST /api/v1/products/compare/).

    The fields are the MVP comparison fields approved by the Product
    Owner in JN-74 (3.2.1): image, name, category, price with currency,
    available quantity with measurement unit, availability and the
    exporter's company name. Exporter country is excluded by that
    decision. id links each column to the selected product.

    image is the signed URL of products.image_path, created exactly as
    in the product list (null when the product has no image or the link
    cannot be created).
    """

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


class ExporterProfileSerializer(serializers.ModelSerializer):
    """Profile of the exporter (company) that owns a product.

    Field names follow the frontend's Exporter Profile page
    (frontend/src/components/ExporterProfile.jsx). Every value is read
    from an existing column; the schema is unchanged:

    exporterId      profiles.user_id (the exporter's user ID, used as
                    exporter_id by POST /api/v1/conversations/)
    companyName     companies.company_name
    country         companies.country
    businessAddress companies.address
    contactPerson   profiles.full_name
    phone           profiles.phone_number
    email           accounts_user.email
    """

    exporterId = serializers.IntegerField(
        source="profile.user_id",
        read_only=True
    )

    companyName = serializers.CharField(
        source="company_name",
        read_only=True
    )

    country = serializers.CharField(read_only=True)

    businessAddress = serializers.CharField(
        source="address",
        read_only=True
    )

    contactPerson = serializers.CharField(
        source="profile.full_name",
        read_only=True
    )

    phone = serializers.CharField(
        source="profile.phone_number",
        read_only=True
    )

    email = serializers.EmailField(
        source="profile.user.email",
        read_only=True
    )

    class Meta:
        model = Company
        fields = [
            "exporterId",
            "companyName",
            "country",
            "contactPerson",
            "email",
            "phone",
            "businessAddress",
        ]


class ProductDetailSerializer(ProductListSerializer):
    description = serializers.CharField(read_only=True)

    exporter = ExporterProfileSerializer(
        source="exporter.profile.company",
        read_only=True
    )

    class Meta(ProductListSerializer.Meta):
        fields = ProductListSerializer.Meta.fields + [
            "description",
            "exporter",
        ]


class ProductSearchSerializer(serializers.Serializer):
    """Query parameters for searching and filtering the product list
    (GET /api/v1/products/?search=...&scope=...), as in JN-39.

    The scope values are the ones the frontend's "Search in" selector
    already sends: Everything, Suppliers, and RFQs & products.
    """

    SCOPE_ALL = "all"
    SCOPE_SUPPLIERS = "suppliers"
    SCOPE_PRODUCTS = "rfqs"

    search = serializers.CharField(
        required=False,
        allow_blank=True,
        trim_whitespace=True,
        default=""
    )

    scope = serializers.ChoiceField(
        choices=[SCOPE_ALL, SCOPE_SUPPLIERS, SCOPE_PRODUCTS],
        required=False,
        default=SCOPE_ALL
    )


PRODUCT_ID_MAX = 9223372036854775807


class ProductComparisonRequestSerializer(serializers.Serializer):
    """Body of POST /api/v1/products/compare/ (JN-74).

    product_ids are the IDs of the products the Importer selected. JN-74
    asks for "multiple products", so at least two different products are
    required; no maximum is set (JN-72 does not specify one). Products
    may come from different exporters and categories. A repeated ID is
    counted once.
    """

    product_ids = serializers.ListField(
        # products.id is a PostgreSQL bigint.
        child=serializers.IntegerField(
            min_value=1,
            max_value=PRODUCT_ID_MAX
        ),
        allow_empty=False
    )

    def validate_product_ids(self, product_ids):
        unique_ids = list(dict.fromkeys(product_ids))

        if len(unique_ids) < 2:
            raise serializers.ValidationError(
                "Select at least two different products to compare."
            )

        return unique_ids


# Limits for an individual Price Request (POST /api/v1/price-requests/).
# The message limit and the "zero or more" target price mirror the existing
# Price Request form in the frontend (ProductDetails.jsx).
PRICE_REQUEST_MESSAGE_MAX_LENGTH = 500
# rfqs.quantity is a PostgreSQL integer column.
PRICE_REQUEST_QUANTITY_MAX = 2147483647


class PriceRequestCreateSerializer(serializers.ModelSerializer):
    """Input and response for an Importer submitting one Price Request.

    The Importer's company and the "pending" status are set by the view,
    never by the client.
    """

    product_id = serializers.PrimaryKeyRelatedField(
        source='product',
        queryset=Product.objects.filter(is_available=True)
    )

    quantity = serializers.IntegerField(
        min_value=1,
        max_value=PRICE_REQUEST_QUANTITY_MAX
    )

    target_price = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=Decimal('0'),
        required=False,
        allow_null=True
    )

    message = serializers.CharField(
        source='description',
        required=False,
        allow_blank=True,
        allow_null=True,
        max_length=PRICE_REQUEST_MESSAGE_MAX_LENGTH
    )

    class Meta:
        model = RFQ
        fields = (
            'id',
            'product_id',
            'quantity',
            'target_price',
            'message',
            'status',
        )
        read_only_fields = ('id', 'status')


class ReceivedPriceRequestSerializer(serializers.ModelSerializer):
    """A Price Request as shown to the Exporter who owns the product
    (GET /api/v1/price-requests/received/)."""

    product_id = serializers.IntegerField(source='product.id', read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_category = serializers.CharField(
        source='product.category.name',
        read_only=True
    )
    # Product Owner decision (JN-51): show the Importer's name, but not
    # their company details, which are outside the MVP scope.
    importer_name = serializers.SerializerMethodField()
    message = serializers.CharField(source='description', read_only=True)
    requested_at = serializers.DateTimeField(source='created_at', read_only=True)

    class Meta:
        model = RFQ
        fields = (
            'id',
            'product_id',
            'product_name',
            'product_category',
            'importer_name',
            'quantity',
            'target_price',
            'message',
            'requested_at',
            'status',
        )
        read_only_fields = fields

    def get_importer_name(self, obj):
        try:
            return obj.buyer_company.profile.full_name
        except ObjectDoesNotExist:
            return None


User = get_user_model()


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
                "Provide exactly one of product_id or exporter_id."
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


class MessageAttachmentSerializer(serializers.ModelSerializer):
    """An attachment of a message (JN-81 3.1). url is a signed URL that
    works for a limited time; it is null when it could not be created."""

    url = serializers.SerializerMethodField()

    class Meta:
        model = MessageAttachment
        fields = ("id", "file_name", "file_type", "url")
        read_only_fields = fields

    def get_url(self, attachment):
        return self.context.get("attachment_urls", {}).get(
            attachment.storage_path
        )


class MessageSerializer(serializers.ModelSerializer):
    """A message in a conversation
    (GET/POST /api/v1/conversations/{conversation_id}/messages/,
    API_CONTRACTS.md 9.3 and 9.4).

    The fields are the message information in JN-67 (4.2). The sender is
    the participant's company; sender_role (importer or exporter) tells
    sent and received messages apart. message_text is null for a message
    that only has attachments.
    """

    conversation_id = serializers.IntegerField(read_only=True)
    sender_id = serializers.IntegerField(
        source="sender_company_id",
        read_only=True
    )
    sender_name = serializers.CharField(
        source="sender_company.company_name",
        read_only=True
    )
    sender_role = serializers.CharField(
        source="sender_company.profile.role",
        read_only=True
    )
    sent_at = serializers.DateTimeField(source="created_at", read_only=True)
    attachments = MessageAttachmentSerializer(many=True, read_only=True)

    class Meta:
        model = Message
        fields = (
            "id",
            "conversation_id",
            "message_text",
            "sender_id",
            "sender_name",
            "sender_role",
            "sent_at",
            "attachments",
        )
        read_only_fields = fields


# Product Owner decision: a text message is at most 1024 characters,
# counted after surrounding whitespace is removed.
MESSAGE_TEXT_MAX_LENGTH = 1024


class MessageCreateSerializer(serializers.Serializer):
    """The body of a new text message. Surrounding spaces are removed
    first; an empty message, or one longer than MESSAGE_TEXT_MAX_LENGTH
    characters, is refused."""

    message_text = serializers.CharField(
        trim_whitespace=True,
        max_length=MESSAGE_TEXT_MAX_LENGTH
    )


# Product Owner decision (JN-81 section 2): only PDF, JPG, JPEG and PNG
# files, up to 5 MB each. Extension -> (image format, or None for PDF;
# the MIME type saved and served).
ATTACHMENT_TYPES = {
    "pdf": (None, "application/pdf"),
    "jpg": ("JPEG", "image/jpeg"),
    "jpeg": ("JPEG", "image/jpeg"),
    "png": ("PNG", "image/png"),
}
ATTACHMENT_MAX_SIZE = 5 * 1024 * 1024


def get_attachment_extension(file_name):
    return os.path.splitext(file_name)[1].lstrip(".").lower()


def is_attachment_content_valid(file, image_format):
    """Whether the file's content is what its extension says. The type
    sent by the client is not trusted."""
    file.seek(0)

    if image_format is None:
        return file.read(5) == b"%PDF-"

    try:
        with Image.open(file, formats=[image_format]) as image:
            image.verify()
    except Exception:
        # Pillow raises different errors for damaged and oversized images.
        return False

    return True


class AttachmentMessageCreateSerializer(serializers.Serializer):
    """The body of a message with one or more files (multipart/form-data).
    The text is optional; its rules are the same as for a text message."""

    message_text = serializers.CharField(
        required=False,
        allow_blank=True,
        trim_whitespace=True,
        max_length=MESSAGE_TEXT_MAX_LENGTH,
        default=""
    )
    # The field can be repeated to send several files in one message.
    # Empty files are refused in validate_file, with the file's name.
    file = serializers.ListField(
        child=serializers.FileField(allow_empty_file=True),
        allow_empty=False
    )

    def validate_file(self, files):
        errors = [
            f"{file.name}: {error}"
            for file in files
            if (error := self.get_file_error(file))
        ]

        if errors:
            raise serializers.ValidationError(errors)

        return files

    def get_file_error(self, file):
        extension = get_attachment_extension(file.name)

        if extension not in ATTACHMENT_TYPES:
            return "Unsupported file type. Only PDF, JPG, JPEG and PNG are allowed."

        if file.size == 0:
            return "File is empty."

        if file.size > ATTACHMENT_MAX_SIZE:
            return "File exceeds the 5 MB limit."

        image_format, _ = ATTACHMENT_TYPES[extension]

        if not is_attachment_content_valid(file, image_format):
            return "The file is damaged or its content does not match its type."

        return None
