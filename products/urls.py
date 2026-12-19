
from django.urls import path

from .views import (
    ProductListView,
    ProductCompareView,
    ProductDetailView,
    MyProductsView,
    RFQCreateView,
    ConversationCreateView
)

urlpatterns = [
    path("", ProductListView.as_view(), name="product-list"),
    path("my/", MyProductsView.as_view(), name="my-products"),
    path("compare/", ProductCompareView.as_view(), name="product-compare"),
    path("<int:product_id>/", ProductDetailView.as_view(), name="product-detail"),
    path("rfqs/", RFQCreateView.as_view(), name="rfq-list-create"),
    path("conversations/", ConversationCreateView.as_view(), name="conversation-create"),
]