import logging

from django.db import transaction
from django.db.models import Q

from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Profile, Company, Product, ProductImage
from .serializers import (
    ProductCreateSerializer,
    ProductListSerializer,
    ProductDetailSerializer,
    ProductSearchSerializer
)
from .storage import upload_product_image, delete_product_image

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

        try:
            profile = Profile.objects.get(user=request.user)
            company = Company.objects.get(profile=profile)

        except (Profile.DoesNotExist, Company.DoesNotExist):
            return Response(
                {"detail": "Your account is not linked to a company."},
                status=status.HTTP_400_BAD_REQUEST
            )

        data = serializer.validated_data
        uploaded_image_path = None

        try:
            with transaction.atomic():

                product = Product.objects.create(
                    company=company,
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
    supplier_name = Q(company__company_name__icontains=search)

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
            "company"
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


class ProductDetailView(APIView):
    permission_classes = [IsAuthenticated]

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
                "company__profile__user"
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