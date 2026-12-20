from django.urls import path

from .views import PriceRequestCreateView, ReceivedPriceRequestsView

urlpatterns = [
    path("", PriceRequestCreateView.as_view(), name="price-request-create"),
    path(
        "received/",
        ReceivedPriceRequestsView.as_view(),
        name="price-requests-received"
    ),
]
