from django.urls import path

from .views import ReceivedPriceRequestsView

urlpatterns = [
    path(
        "received/",
        ReceivedPriceRequestsView.as_view(),
        name="received-price-requests"
    ),
]
