from django.apps import AppConfig


class ProductsConfig(AppConfig):
    name = 'products'

    def ready(self):
        # Registers the Supabase Storage configuration check.
        from . import checks  # noqa: F401
