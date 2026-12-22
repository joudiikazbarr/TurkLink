import logging

from django.db import connection, transaction
from django.db.utils import ProgrammingError
from psycopg.errors import UndefinedTable
from django.db.models import Count, F, Q, Subquery, Value
from django.db.models.functions import Coalesce, Greatest
from django.core.exceptions import ObjectDoesNotExist

from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .participants import (
    conversations_for,
    get_company,
    importer_side,
)
from .models import (
    Company,
    Conversation,
    ConversationAttachmentPreview,
    Message,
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
    ConversationListItemSerializer,
    ConversationReadSerializer,
    ExporterProfileSerializer,
    MessageSerializer,
    MessageCreateSerializer,
    AttachmentPreviewUploadSerializer,
    AttachmentPreviewSerializer,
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

        # Product Owner decision: an Exporter without an associated
        # Company cannot add products. Checked before validation, so
        # nothing is saved or uploaded for such an account.
        try:
            request.user.profile.company
        except ObjectDoesNotExist:
            return Response(
                {"detail": "Your account is not linked to a company."},
                status=status.HTTP_400_BAD_REQUEST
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
    for one product. Status always starts as "pending".

    Importers are individuals (Option A): the request belongs to the
    signed-in user. An importer who also has a company (older accounts)
    keeps it on the request too."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        if request.user.role != "importer":
            return Response(
                {"detail": "Only importers can submit price requests."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = PriceRequestCreateSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        price_request = serializer.save(
            buyer=request.user,
            buyer_company=get_company(request.user),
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
            "buyer",
            "buyer_company__profile__user"
        ).order_by("-created_at", "-id")

        serializer = ReceivedPriceRequestSerializer(
            price_requests,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


def unread_messages_filter(user, prefix=""):
    """Messages that are unread for this user: sent by the other side,
    after the user's own read marker (none read when the marker is empty).
    A message is from the exporter side when it carries the conversation's
    exporter company. Attachment previews are not messages, so they never
    count."""
    # Fields of the conversation, seen from a message or from itself.
    conversation = "conversation__" if prefix == "" else ""

    from_exporter = Q(**{
        f"{prefix}sender_company": F(f"{conversation}exporter_company")
    })
    from_importer = (
        Q(**{f"{prefix}sender_company__isnull": True})
        | Q(**{f"{prefix}sender_company__lt": F(f"{conversation}exporter_company")})
        | Q(**{f"{prefix}sender_company__gt": F(f"{conversation}exporter_company")})
    )

    if user.role == "importer":
        marker = Coalesce(
            F(f"{conversation}importer_last_read_message_id"), Value(0)
        )
        return from_exporter & Q(**{f"{prefix}id__gt": marker})

    marker = Coalesce(
        F(f"{conversation}exporter_last_read_message_id"), Value(0)
    )
    return from_importer & Q(**{f"{prefix}id__gt": marker})


def with_unread_counts(conversations, user):
    """Each conversation with unread_count, in the same query."""
    side = unread_messages_filter(user, prefix="messages__")
    return conversations.annotate(unread_count=Count("messages", filter=side))


class ConversationListCreateView(APIView):
    """GET and POST /api/v1/conversations/.

    GET (both roles, Product Owner decision E1): the signed-in user's
    conversations, newest activity first. Each item has the other side's
    name, the product name when there is one, the last activity and the
    user's own unread count; never a message preview (E3).

    POST (Importers only; Exporters reply but never start, E2): start or
    reopen the conversation with an Exporter (API_CONTRACTS.md 9.2, JN-60).
    """

    permission_classes = [IsAuthenticated]

    def get(self, request):
        conversations = with_unread_counts(
            conversations_for(request.user), request.user
        ).order_by("-updated_at", "-id")

        serializer = ConversationListItemSerializer(
            conversations,
            many=True,
            context={"user": request.user}
        )

        return Response(serializer.data, status=status.HTTP_200_OK)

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

        data = serializer.validated_data
        product = data.get("product_id")

        if product:
            exporter_user = product.exporter
        else:
            exporter_user = data["exporter_id"]

        exporter_company = get_company(exporter_user)

        if exporter_company is None:
            return Response(
                {"detail": "Exporter company was not found."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # JN-60: one conversation per Importer-Exporter pair. Known MVP
        # limitation (Product Owner decision): there is no unique
        # constraint on the pair, so two simultaneous first requests can
        # still create two conversations. An older conversation, saved
        # with the importer's company, is found and reused.
        with transaction.atomic():

            conversation = Conversation.objects.filter(
                importer_side(request.user),
                exporter_company=exporter_company
            ).order_by("id").first()

            if conversation:
                return Response(
                    ConversationSerializer(conversation).data,
                    status=status.HTTP_200_OK
                )

            conversation = Conversation.objects.create(
                importer_user=request.user,
                importer_company=get_company(request.user),
                exporter_company=exporter_company,
                product=product,
                rfq=None
            )

        return Response(
            ConversationSerializer(conversation).data,
            status=status.HTTP_201_CREATED
        )


class UnreadCountView(APIView):
    """GET /api/v1/conversations/unread-count/: the signed-in user's total
    number of unread messages, for the Messages badge. Counts only: no
    message text."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        count = Message.objects.filter(
            unread_messages_filter(request.user),
            conversation__in=conversations_for(request.user).values("id")
        ).count()

        return Response({"unread_count": count}, status=status.HTTP_200_OK)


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
    (API_CONTRACTS.md 9.3 and 9.4).

    Only the conversation's participants (its Importer and its Exporter
    company) can read or send its messages; anyone else gets 404, as for a
    conversation that does not exist.
    """

    permission_classes = [IsAuthenticated]

    def get_participant(self, request, conversation_id):
        """The conversation, if the user takes part in it, and the
        company the user acts for (None for an individual importer)."""
        conversation = conversations_for(request.user).filter(
            id=conversation_id
        ).first()

        if conversation is None:
            return None, None

        if request.user.role == "exporter":
            return conversation, conversation.exporter_company

        return conversation, get_company(request.user)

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
        ).order_by("created_at", "id")

        return Response(
            MessageSerializer(
                messages,
                many=True,
                context={"conversation": conversation}
            ).data,
            status=status.HTTP_200_OK
        )

    def post(self, request, conversation_id):
        conversation, company = self.get_participant(request, conversation_id)

        if conversation is None:
            return self.not_found()

        serializer = MessageCreateSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        # The new message and the conversation's last activity are saved
        # together: updated_at is set to the message's own created_at, as
        # stored by the database, so both always show the same time.
        with transaction.atomic():
            message = Message.objects.create(
                conversation=conversation,
                sender_user=request.user,
                sender_company=company,
                message_text=serializer.validated_data["message_text"]
            )

            Conversation.objects.filter(id=conversation.id).update(
                updated_at=Subquery(
                    Message.objects.filter(id=message.id).values("created_at")[:1]
                )
            )

        message = Message.objects.select_related(
            "sender_company__profile"
        ).get(id=message.id)

        return Response(
            MessageSerializer(
                message,
                context={"conversation": conversation}
            ).data,
            status=status.HTTP_201_CREATED
        )


class ConversationReadView(ConversationMessagesView):
    """POST /api/v1/conversations/{conversation_id}/read/ with
    {"last_read_message_id": N}: the user has seen this conversation's
    messages up to N. The frontend sends the last message it displayed.

    Participants only (others get 404). N must be a message of this
    conversation. The user's own marker only moves forward, and the other
    side's marker is never changed or shown (no read receipts).
    """

    http_method_names = ["post", "options"]

    def post(self, request, conversation_id):
        conversation, _ = self.get_participant(request, conversation_id)

        if conversation is None:
            return self.not_found()

        serializer = ConversationReadSerializer(
            data=request.data,
            context={"conversation": conversation}
        )

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        marker = (
            "importer_last_read_message_id"
            if request.user.role == "importer"
            else "exporter_last_read_message_id"
        )

        Conversation.objects.filter(id=conversation.id).update(**{
            marker: Greatest(
                Coalesce(F(marker), Value(0)),
                Value(serializer.validated_data["last_read_message_id"])
            )
        })

        unread = with_unread_counts(
            conversations_for(request.user).filter(id=conversation.id),
            request.user
        ).values_list("unread_count", flat=True).first()

        return Response(
            {"conversation_id": conversation.id, "unread_count": unread},
            status=status.HTTP_200_OK
        )


class ConversationAttachmentsView(ConversationMessagesView):
    """POST /api/v1/conversations/{conversation_id}/attachments/
    (API_CONTRACTS.md 10.1, JN-81).

    Product Owner decision: attachments are previews only, and saving
    them in Supabase is allowed. The file is saved in the private chat
    bucket and recorded as a preview owned by its uploader.
    No message is created, the conversation's last activity is not
    changed, and the preview is never returned with the messages or to
    the other participant. Only the conversation's participants can
    upload; anyone else gets 404, as for the messages endpoint.

    Exactly one file per request. The signed URL is returned only in the
    upload response; there is no endpoint that lists previews.
    """

    http_method_names = ["post", "options"]
    parser_classes = [MultiPartParser]

    # save_preview failure: the conversation_attachment_previews table is
    # missing (not created in the database yet).
    PREVIEWS_UNAVAILABLE = "previews_unavailable"

    def post(self, request, conversation_id):
        conversation, company = self.get_participant(request, conversation_id)

        if conversation is None:
            return self.not_found()

        file_count = sum(
            len(request.FILES.getlist(field)) for field in request.FILES
        )

        if file_count > 1:
            return Response(
                {"file": ["Upload exactly one file per request."]},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = AttachmentPreviewUploadSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        preview, failure = self.save_preview(
            request, conversation, company, serializer.validated_data["file"]
        )

        if failure == self.PREVIEWS_UNAVAILABLE:
            return Response(
                {
                    "detail": (
                        "Attachment previews are not available right now. "
                        "Please try again later."
                    )
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        if preview is None:
            return Response(
                {"detail": "The file could not be saved. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        urls = get_chat_attachment_urls([preview.storage_path])

        return Response(
            AttachmentPreviewSerializer(
                preview,
                context={"urls": urls}
            ).data,
            status=status.HTTP_201_CREATED
        )

    def save_preview(self, request, conversation, company, file):
        """Upload the file, then save its row. Returns (preview, None), or
        (None, failure) where failure is PREVIEWS_UNAVAILABLE when the
        previews table is missing. On any failure nothing is kept: no row
        and, as far as storage allows, no file."""
        extension = get_attachment_extension(file.name)
        _, content_type = ATTACHMENT_TYPES[extension]
        storage_path = None

        try:
            storage_path = upload_chat_attachment(
                file, conversation.id, request.user.id, extension,
                content_type
            )

            # A savepoint, so a database error leaves any surrounding
            # transaction usable.
            with transaction.atomic():
                preview = ConversationAttachmentPreview.objects.create(
                    conversation=conversation,
                    uploader_user=request.user,
                    uploader_company=company,
                    file_name=file.name,
                    storage_path=storage_path,
                    file_type=content_type,
                    file_size=file.size
                )

            return preview, None

        except Exception as error:
            missing_table = (
                isinstance(error, ProgrammingError)
                and isinstance(error.__cause__, UndefinedTable)
            )

            if missing_table:
                # A deployment step is missing; the messages still work.
                logger.error(
                    "Attachment previews are unavailable: the %s table does "
                    "not exist. Create it before using this endpoint.",
                    ConversationAttachmentPreview._meta.db_table
                )
            else:
                # Ids only: no file names in the logs.
                logger.exception(
                    "Saving an attachment preview failed for user %s in "
                    "conversation %s.",
                    request.user.pk,
                    conversation.id
                )

            if storage_path:
                try:
                    delete_chat_attachments([storage_path])
                except Exception:
                    logger.exception(
                        "Could not delete the uploaded file of a failed "
                        "preview; it may be left in Supabase Storage."
                    )

            if missing_table:
                return None, self.PREVIEWS_UNAVAILABLE

            return None, "failed"
