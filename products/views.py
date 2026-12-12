from django.db import transaction

from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Profile, Company, Product, ProductImage
from .serializers import ProductCreateSerializer
from .storage import upload_product_image, delete_product_image


class ProductCreateView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):

        # 1. Check that the user is an Exporter
        if request.user.role != "exporter":
            return Response(
                {"detail": "Only exporters can create products."},
                status=status.HTTP_403_FORBIDDEN
            )

        # 2. Validate the submitted product data
        serializer = ProductCreateSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        # 3. Get the company belonging to the current user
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
            # 4. Create the product and save its image reference
            with transaction.atomic():

                product = Product.objects.create(
                    company=company,
                    category=data["category_id"],
                    name=data["name"],
                    description=data["description"],
                    price=data["price"],
                    currency=data["currency"],
                    available_quantity=data["available_quantity"],
                    measurement_unit=data["measurement_unit"],
                    is_available=(data["availability"] == "Available")
                )

                # 5. Upload the image to Supabase Storage
                uploaded_image_path = upload_product_image(
                    data["image"]
                )

                # 6. Save the image path in product_images
                ProductImage.objects.create(
                    product=product,
                    storage_path=uploaded_image_path
                )

        except Exception:
            # Remove the uploaded image if database saving fails
            if uploaded_image_path:
                try:
                    delete_product_image(uploaded_image_path)
                except Exception:
                    pass

            return Response(
                {"detail": "Product creation failed. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        # 7. Return the created product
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