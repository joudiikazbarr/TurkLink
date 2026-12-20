import logging

from django.db import connection, transaction
from django.db.models import Prefetch, Q, Subquery
from django.core.exceptions import ObjectDoesNotExist

from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    Company,
    Conversation,
    Message,
    MessageAttachment,
    Product,
    RFQ
)
from .serializers import (
    ProductCreateSerializer,
    ProductUpdateSerializer,
    ProductListSerializer,
    ProductDetailSerializer,
    ProductComparisonSerializer,
    ProductComparisonRequestSerializer,
    ProductSearchSerializer,
    PriceRequestCreateSerializer,
    ReceivedPriceRequestSerializer,
    ConversationCreateSerializer,
    ConversationSerializer,
    ExporterProfileSerializer,
    MessageSerializer,
    MessageCreateSerializer,
    AttachmentMessageCreateSerializer,
    ATTACHMENT_TYPES,
    get_attachment_extension
)
from .storage import (
    upload_product_image,
    delete_product_image,
    upload_chat_attachment,
    delete_chat_attachments,
    get_chat_attachment_urls
)

logger = logging.getLogger(__name__)


class ProductCreateView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):

        if request.user.role != "exporter":
            return Response(
                {"detail": "Only exporters can create products."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = ProductCreateSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        data = serializer.validated_data
        uploaded_image_path = None

        try:
            with transaction.atomic():

                product = Product.objects.create(
                    exporter=request.user,
                    category_id=data["category_id"],
                    name=data["name"],
                    description=data["description"],
                    price=data["price"],
                    currency=data["currency"],
                    available_quantity=data["available_quantity"],
                    measurement_unit=data["measurement_unit"],
                    is_available=(data["availability"] == "Available")
                )

                uploaded_image_path = upload_product_image(
                    data["image"]
                )

                product.image_path = uploaded_image_path
                product.save(update_fields=["image_path"])

        except Exception:
            # The database changes are rolled back by transaction.atomic().
            # Log the cause (user id only, no request data) for the Render logs.
            logger.exception(
                "Product creation failed for user %s.",
                request.user.pk
            )

            if uploaded_image_path:
                try:
                    delete_product_image(uploaded_image_path)
                except Exception:
                    logger.exception(
                        "Could not delete the uploaded image of a failed "
                        "product creation; it may be left in Supabase Storage."
                    )

            return Response(
                {"detail": "Product creation failed. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        return Response(
            {
                "message": "Product created successfully.",
                "product": {
                    "id": product.id,
                    "name": product.name,
                    "description": product.description,
                    "category_id": product.category_id,
                    "price": str(product.price),
                    "currency": product.currency,
                    "available_quantity": product.available_quantity,
                    "measurement_unit": product.measurement_unit,
                    "availability": data["availability"],
                    "image_path": uploaded_image_path
                }
            },
            status=status.HTTP_201_CREATED
        )


def filter_products(products, search, scope):
    """Keep the products matching the search text in the given scope.

    Matching is case-insensitive and partial ("cot" finds "Cotton").
    A blank search keeps every product. Characters such as % and _ are
    matched literally.
    """
    if not search:
        return products

    product_name = Q(name__icontains=search)
    supplier_name = Q(
        exporter__profile__company__company_name__icontains=search
    )

    if scope == ProductSearchSerializer.SCOPE_SUPPLIERS:
        return products.filter(supplier_name)

    if scope == ProductSearchSerializer.SCOPE_PRODUCTS:
        return products.filter(product_name)

    return products.filter(product_name | supplier_name)


class ProductListView(ProductCreateView):

    def get(self, request):

        if request.user.role != "importer":
            return Response(
                {"detail": "Only importers can browse products."},
                status=status.HTTP_403_FORBIDDEN
            )

        search_params = ProductSearchSerializer(data=request.query_params)

        if not search_params.is_valid():
            return Response(
                search_params.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        products = Product.objects.filter(
            is_available=True
        ).select_related(
            "category",
            "exporter",
            "exporter__profile",
            "exporter__profile__company"
        ).order_by("id")

        products = filter_products(
            products,
            search_params.validated_data["search"],
            search_params.validated_data["scope"]
        )

        serializer = ProductListSerializer(
            products,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


class ProductCompareView(APIView):
    """POST /api/v1/products/compare/ (API_CONTRACTS.md 6.2, JN-74).

    Returns the selected products with the comparison fields approved by
    the Product Owner. Only available products can be compared, as in
    the product list and Product Details: an unavailable (or removed)
    product is treated as not found.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):

        if request.user.role != "importer":
            return Response(
                {"detail": "Only importers can compare products."},
                status=status.HTTP_403_FORBIDDEN
            )

        request_serializer = ProductComparisonRequestSerializer(
            data=request.data
        )

        if not request_serializer.is_valid():
            return Response(
                request_serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        product_ids = request_serializer.validated_data["product_ids"]

        products = list(
            Product.objects.filter(
                id__in=product_ids,
                is_available=True
            ).select_related(
                "category",
                "exporter",
                "exporter__profile",
                "exporter__profile__company"
            ).order_by("id")
        )

        # product_ids has no repeated IDs (see the request serializer).
        if len(products) != len(product_ids):
            return Response(
                {"detail": "One or more selected products were not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = ProductComparisonSerializer(
            products,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


class MyProductsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):

        if request.user.role != "exporter":
            return Response(
                {"detail": "Only exporters can view their products."},
                status=status.HTTP_403_FORBIDDEN
            )

        products = Product.objects.filter(
            exporter=request.user
        ).select_related(
            "category",
            "exporter",
            "exporter__profile",
            "exporter__profile__company"
        ).order_by("id")

        serializer = ProductDetailSerializer(
            products,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


class ProductDetailView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get(self, request, product_id):

        if request.user.role != "importer":
            return Response(
                {"detail": "Only importers can view product details."},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            # One query for the product, its category and the exporter's
            # company, profile and user (shown in the exporter profile).
            product = Product.objects.select_related(
                "category",
                "exporter",
                "exporter__profile",
                "exporter__profile__company"
            ).get(
                id=product_id,
                is_available=True
            )

        except Product.DoesNotExist:
            return Response(
                {"detail": "Product not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = ProductDetailSerializer(product)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

    def put(self, request, product_id):
        return self.update_product(request, product_id, partial=False)

    def patch(self, request, product_id):
        return self.update_product(request, product_id, partial=True)

    def update_product(self, request, product_id, partial):

        if request.user.role != "exporter":
            return Response(
                {"detail": "Only exporters can update products."},
                status=status.HTTP_403_FORBIDDEN
            )

        product = Product.objects.filter(
            id=product_id,
            exporter=request.user
        ).first()

        if product is None:
            return Response(
                {"detail": "Product not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = ProductUpdateSerializer(
            data=request.data,
            partial=partial
        )

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        data = serializer.validated_data
        new_image_path = None
        old_image_path = None

        try:
            with transaction.atomic():

                if "image" in data:
                    new_image_path = upload_product_image(data["image"])

                    old_image_path = product.image_path
                    product.image_path = new_image_path

                for field in [
                    "name",
                    "description",
                    "price",
                    "currency",
                    "available_quantity",
                    "measurement_unit"
                ]:
                    if field in data:
                        setattr(product, field, data[field])

                if "category_id" in data:
                    product.category_id = data["category_id"]

                if "availability" in data:
                    product.is_available = (
                        data["availability"] == "Available"
                    )

                product.save()

        except Exception:
            if new_image_path:
                try:
                    delete_product_image(new_image_path)
                except Exception:
                    pass

            return Response(
                {"detail": "Product update failed. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        if old_image_path:
            try:
                delete_product_image(old_image_path)
            except Exception:
                pass

        product.refresh_from_db()

        return Response(
            {
                "message": "Product updated successfully.",
                "product": ProductDetailSerializer(product).data
            },
            status=status.HTTP_200_OK
        )

    def delete(self, request, product_id):

        if request.user.role != "exporter":
            return Response(
                {"detail": "Only exporters can delete products."},
                status=status.HTTP_403_FORBIDDEN
            )

        product = Product.objects.filter(
            id=product_id,
            exporter=request.user
        ).first()

        if product is None:
            return Response(
                {"detail": "Product not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        try:
            with connection.cursor() as cursor:
                cursor.execute(
                    """
                    SELECT EXISTS (
                        SELECT 1
                        FROM rfqs
                        WHERE product_id = %s
                    )
                    """,
                    [product.id]
                )
                has_rfqs = cursor.fetchone()[0]

            if has_rfqs:
                product.is_available = False
                product.save(update_fields=["is_available"])

                return Response(
                    {
                        "message": (
                            "Product is linked to RFQs and was marked "
                            "as unavailable instead of being deleted."
                        )
                    },
                    status=status.HTTP_200_OK
                )

            image_paths = [product.image_path] if product.image_path else []

            with transaction.atomic():
                product.delete()

            for image_path in image_paths:
                try:
                    delete_product_image(image_path)
                except Exception:
                    pass

            return Response(
                {"message": "Product deleted successfully."},
                status=status.HTTP_200_OK
            )

        except Exception:
            return Response(
                {"detail": "Product deletion failed. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class PriceRequestCreateView(APIView):
    """POST /api/v1/price-requests/: an Importer submits a Price Request
    for one product. Status always starts as "pending"."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        if request.user.role != "importer":
            return Response(
                {"detail": "Only importers can submit price requests."},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            buyer_company = request.user.profile.company
        except ObjectDoesNotExist:
            return Response(
                {"detail": "Importer company was not found."},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = PriceRequestCreateSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        price_request = serializer.save(
            buyer_company=buyer_company,
            status="pending"
        )

        return Response(
            PriceRequestCreateSerializer(price_request).data,
            status=status.HTTP_201_CREATED
        )


class ReceivedPriceRequestsView(APIView):
    """GET /api/v1/price-requests/received/: Price Requests for the
    authenticated Exporter's own products (products.exporter_id)."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role != "exporter":
            return Response(
                {"detail": "Only exporters can view received price requests."},
                status=status.HTTP_403_FORBIDDEN
            )

        price_requests = RFQ.objects.filter(
            product__exporter=request.user
        ).select_related(
            "product__category",
            "buyer_company__profile"
        ).order_by("-created_at", "-id")

        serializer = ReceivedPriceRequestSerializer(
            price_requests,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


class ConversationCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):

        if request.user.role != "importer":
            return Response(
                {"detail": "Only importers can start conversations."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = ConversationCreateSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            importer_company = request.user.profile.company
        except ObjectDoesNotExist:
            return Response(
                {"detail": "Importer company was not found."},
                status=status.HTTP_400_BAD_REQUEST
            )

        data = serializer.validated_data
        product = data.get("product_id")

        if product:
            exporter_user = product.exporter
        else:
            exporter_user = data["exporter_id"]

        try:
            exporter_company = exporter_user.profile.company
        except ObjectDoesNotExist:
            return Response(
                {"detail": "Exporter company was not found."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # JN-60: one conversation per Importer-Exporter pair. Known MVP
        # limitation (Product Owner decision): there is no unique
        # constraint on the pair, so two simultaneous first requests can
        # still create two conversations.
        with transaction.atomic():

            conversation = Conversation.objects.filter(
                importer_company=importer_company,
                exporter_company=exporter_company
            ).order_by("id").first()

            if conversation:
                return Response(
                    ConversationSerializer(conversation).data,
                    status=status.HTTP_200_OK
                )

            conversation = Conversation.objects.create(
                importer_company=importer_company,
                exporter_company=exporter_company,
                product=product,
                rfq=None
            )

        return Response(
            ConversationSerializer(conversation).data,
            status=status.HTTP_201_CREATED
        )


class ExporterProfileView(APIView):
    """GET /api/v1/exporters/{exporter_id}/ (API_CONTRACTS.md 5.1): an
    Importer views an Exporter's profile. exporter_id is the exporter's
    user ID, the same value POST /api/v1/conversations/ accepts, so the
    Exporter Profile page can start a conversation without a product."""

    permission_classes = [IsAuthenticated]

    def get(self, request, exporter_id):

        if request.user.role != "importer":
            return Response(
                {"detail": "Only importers can view exporter profiles."},
                status=status.HTTP_403_FORBIDDEN
            )

        company = Company.objects.select_related(
            "profile",
            "profile__user"
        ).filter(
            profile__user_id=exporter_id,
            profile__user__role="exporter"
        ).first()

        if company is None:
            return Response(
                {"detail": "Exporter not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        return Response(
            ExporterProfileSerializer(company).data,
            status=status.HTTP_200_OK
        )


class ConversationMessagesView(APIView):
    """GET and POST /api/v1/conversations/{conversation_id}/messages/
    (API_CONTRACTS.md 9.3, 9.4 and 10.2).

    A message has text, files (multipart/form-data, field "file"), or
    both. Only the conversation's participants (its Importer company and
    Exporter company) can read or send its messages; anyone else gets
    404, as for a conversation that does not exist.
    """

    permission_classes = [IsAuthenticated]

    def get_participant(self, request, conversation_id):
        try:
            company = request.user.profile.company
        except ObjectDoesNotExist:
            return None, None

        conversation = Conversation.objects.filter(
            Q(importer_company=company) | Q(exporter_company=company),
            id=conversation_id
        ).first()

        return conversation, company

    def not_found(self):
        return Response(
            {"detail": "Conversation not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    def get(self, request, conversation_id):
        conversation, _ = self.get_participant(request, conversation_id)

        if conversation is None:
            return self.not_found()

        messages = conversation.messages.select_related(
            "sender_company__profile"
        ).prefetch_related(
            self.attachments_in_order()
        ).order_by("created_at", "id")

        return Response(
            self.serialize(messages),
            status=status.HTTP_200_OK
        )

    def attachments_in_order(self):
        return Prefetch(
            "attachments",
            queryset=MessageAttachment.objects.order_by("id")
        )

    def serialize(self, messages):
        messages = list(messages)
        urls = get_chat_attachment_urls([
            attachment.storage_path
            for message in messages
            for attachment in message.attachments.all()
        ])

        return MessageSerializer(
            messages,
            many=True,
            context={"attachment_urls": urls}
        ).data

    def get_create_serializer(self, request):
        if "file" in request.FILES:
            return AttachmentMessageCreateSerializer(data=request.data)

        return MessageCreateSerializer(data=request.data)

    def post(self, request, conversation_id):
        conversation, company = self.get_participant(request, conversation_id)

        if conversation is None:
            return self.not_found()

        serializer = self.get_create_serializer(request)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        text = serializer.validated_data["message_text"]
        files = serializer.validated_data.get("file", [])

        if not files:
            message = self.save_message(conversation, company, text, [])
        else:
            message = self.save_message_with_files(
                request, conversation, company, text, files
            )

            if message is None:
                return Response(
                    {"detail": "The attachment could not be sent. Please try again."},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )

        message = Message.objects.select_related(
            "sender_company__profile"
        ).prefetch_related(
            self.attachments_in_order()
        ).get(id=message.id)

        return Response(
            self.serialize([message])[0],
            status=status.HTTP_201_CREATED
        )

    def save_message_with_files(self, request, conversation, company, text, files):
        """Upload the files, then save the message and its attachments.
        On any failure nothing is kept: no message, no row, no file."""
        attachments = []

        try:
            for file in files:
                extension = get_attachment_extension(file.name)
                _, content_type = ATTACHMENT_TYPES[extension]

                attachments.append(MessageAttachment(
                    file_name=file.name,
                    file_type=content_type,
                    storage_path=upload_chat_attachment(
                        file, conversation.id, extension, content_type
                    )
                ))

            return self.save_message(conversation, company, text, attachments)

        except Exception:
            # Ids only: no file names or message text in the logs.
            logger.exception(
                "Sending an attachment failed for user %s in conversation %s.",
                request.user.pk,
                conversation.id
            )

            if attachments:
                try:
                    delete_chat_attachments(
                        [attachment.storage_path for attachment in attachments]
                    )
                except Exception:
                    logger.exception(
                        "Could not delete the uploaded files of a failed "
                        "message; they may be left in Supabase Storage."
                    )

            return None

    def save_message(self, conversation, company, text, attachments):
        # The new message and the conversation's last activity are saved
        # together: updated_at is set to the message's own created_at, as
        # stored by the database, so both always show the same time.
        with transaction.atomic():
            message = Message.objects.create(
                conversation=conversation,
                sender_company=company,
                message_text=text or None
            )

            for attachment in attachments:
                attachment.message = message
                attachment.save()

            Conversation.objects.filter(id=conversation.id).update(
                updated_at=Subquery(
                    Message.objects.filter(id=message.id).values("created_at")[:1]
                )
            )

        return message


class ConversationAttachmentsView(ConversationMessagesView):
    """POST /api/v1/conversations/{conversation_id}/attachments/
    (API_CONTRACTS.md 10.1): upload files to a conversation. Every
    attachment belongs to a message (JN-81), so this sends a message with
    the files, exactly as the messages endpoint does, but a file is
    required. Attachments are retrieved with the messages."""

    http_method_names = ["post", "options"]
    parser_classes = [MultiPartParser]

    def get_create_serializer(self, request):
        return AttachmentMessageCreateSerializer(data=request.data)
