from django.db import transaction, connection
from django.core.exceptions import ObjectDoesNotExist

from rest_framework import status, serializers
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Product, ProductImage, RFQ, Conversation
from .serializers import (
    ProductCreateSerializer,
    ProductUpdateSerializer,
    ProductListSerializer,
    ProductDetailSerializer,
    ProductComparisonSerializer,
    RFQCreateSerializer,
    ConversationCreateSerializer,
    ConversationSerializer
)
from .storage import upload_product_image, delete_product_image


class ProductComparisonRequestSerializer(serializers.Serializer):
    product_ids = serializers.ListField(
        child=serializers.IntegerField(min_value=1),
        required=True
    )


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

                ProductImage.objects.create(
                    product=product,
                    storage_path=uploaded_image_path
                )

        except Exception:
            if uploaded_image_path:
                try:
                    delete_product_image(uploaded_image_path)
                except Exception:
                    pass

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


class ProductListView(ProductCreateView):

    def get(self, request):

        if request.user.role != "importer":
            return Response(
                {"detail": "Only importers can browse products."},
                status=status.HTTP_403_FORBIDDEN
            )

        products = Product.objects.filter(
            is_available=True
        ).select_related(
            "category",
            "exporter",
            "exporter__profile",
            "exporter__profile__company"
        ).order_by("id")

        serializer = ProductListSerializer(
            products,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


class ProductCompareView(APIView):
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

        products = Product.objects.filter(
            id__in=product_ids
        ).select_related(
            "category",
            "exporter",
            "exporter__profile",
            "exporter__profile__company"
        ).order_by("id")

        if products.count() != len(set(product_ids)):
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

                    old_image = product.productimage_set.order_by("id").first()

                    if old_image:
                        old_image_path = old_image.storage_path
                        old_image.storage_path = new_image_path
                        old_image.save(update_fields=["storage_path"])
                    else:
                        ProductImage.objects.create(
                            product=product,
                            storage_path=new_image_path
                        )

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

            image_paths = list(
                product.productimage_set.values_list(
                    "storage_path",
                    flat=True
                )
            )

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


class RFQCreateView(APIView):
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

        serializer = RFQCreateSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        rfq = serializer.save(
            buyer_company=buyer_company,
            status="pending"
        )

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )

    def get(self, request):

        if request.user.role != "exporter":
            return Response(
                {"detail": "Only exporters can view received price requests."},
                status=status.HTTP_403_FORBIDDEN
            )

        rfqs = RFQ.objects.filter(
            product__exporter=request.user
        ).select_related(
            "product",
            "buyer_company"
        ).order_by("-created_at")

        serializer = RFQCreateSerializer(
            rfqs,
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