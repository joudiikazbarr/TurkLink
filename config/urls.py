from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/v1/auth/', include('accounts.urls')),
    path('api/v1/products/', include('products.urls')),
    path('api/v1/price-requests/', include('products.price_request_urls')),
    path('api/v1/conversations/', include('products.conversation_urls')),
    path('api/v1/exporters/', include('products.exporter_urls')),
]