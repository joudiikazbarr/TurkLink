from django.core.checks import Warning, register

from .storage import missing_storage_settings


@register()
def check_supabase_storage_settings(app_configs, **kwargs):
    """Warn (in `manage.py check`, `migrate` and Render's build log) when
    Supabase Storage is not configured. Only variable names are shown."""
    missing = missing_storage_settings()

    if not missing:
        return []

    return [
        Warning(
            "Supabase Storage is not configured: " + ", ".join(missing)
            + " not set.",
            hint=(
                "Set them as environment variables (in Render: Environment). "
                "Until then product images are returned as null and adding "
                "a product fails."
            ),
            id="products.W001",
        )
    ]
