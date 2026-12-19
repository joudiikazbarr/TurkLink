from django.urls import path

from .views import ExporterProfileView

urlpatterns = [
    path("<int:exporter_id>/", ExporterProfileView.as_view(), name="exporter-profile"),
]
