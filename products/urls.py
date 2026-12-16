from django.urls import path

from .views import (
    ProductListView,
    ProductDetailView,
    MyProductsView,
    RFQCreateView
)

urlpatterns = [
    path("", ProductListView.as_view(), name="product-list"),
    path("my/", MyProductsView.as_view(), name="my-products"),
    path("<int:product_id>/", ProductDetailView.as_view(), name="product-detail"),
    path("rfqs/", RFQCreateView.as_view(), name="rfq-list-create"),
]