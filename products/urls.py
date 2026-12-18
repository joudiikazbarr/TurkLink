from django.urls import path

from .views import (
    ProductListView,
    ProductDetailView,
    MyProductsView
)

urlpatterns = [
    path("", ProductListView.as_view(), name="product-list"),
    path("my/", MyProductsView.as_view(), name="my-products"),
    path("<int:product_id>/", ProductDetailView.as_view(), name="product-detail"),
]