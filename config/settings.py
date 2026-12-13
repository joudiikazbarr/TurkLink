
"""
Django settings for config project.
"""

from pathlib import Path
import os
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / ".env")

# Supabase Storage (product images). Server-side only: the secret key
# bypasses Row Level Security, so it must never reach the frontend.
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SECRET_KEY = os.getenv("SUPABASE_SECRET_KEY")


def get_env_list(name, default=""):
    return [
        item.strip()
        for item in os.environ.get(name, default).split(",")
        if item.strip()
    ]

# SECURITY WARNING: keep the secret key used in production secret!
SECRET_KEY = os.getenv("DJANGO_SECRET_KEY")

if not SECRET_KEY:
    raise ValueError("DJANGO_SECRET_KEY environment variable is required.")

# SECURITY WARNING: don't run with debug turned on in production!
DEBUG = os.environ.get("DEBUG", "False").lower() == "true"

ALLOWED_HOSTS = get_env_list(
    "ALLOWED_HOSTS",
    "localhost,127.0.0.1",
)

# Render sets this to the service's public hostname (xxx.onrender.com).
RENDER_EXTERNAL_HOSTNAME = os.environ.get("RENDER_EXTERNAL_HOSTNAME")

if RENDER_EXTERNAL_HOSTNAME:
    ALLOWED_HOSTS.append(RENDER_EXTERNAL_HOSTNAME)

CSRF_TRUSTED_ORIGINS = get_env_list(
    "CSRF_TRUSTED_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173",
)

# --------------------------------------------------
# Applications and middleware
# --------------------------------------------------

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.postgres',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'rest_framework',
    'accounts',
    'products'

]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    # Serves collected static files (Django admin CSS/JS) under gunicorn.
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

# --------------------------------------------------
# CORS configuration
# --------------------------------------------------

# Not needed while the frontend reaches the API through a same-origin
# proxy (Vite in development, a Vercel rewrite in production).
CORS_ALLOWED_ORIGINS = get_env_list("CORS_ALLOWED_ORIGINS")

CORS_ALLOW_CREDENTIALS = True

# --------------------------------------------------
# Session and CSRF cookies
# --------------------------------------------------

SESSION_COOKIE_SECURE = (
    os.environ.get(
        "SESSION_COOKIE_SECURE",
        "False" if DEBUG else "True",
    ).lower() == "true"
)

CSRF_COOKIE_SECURE = (
    os.environ.get(
        "CSRF_COOKIE_SECURE",
        "False" if DEBUG else "True",
    ).lower() == "true"
)

SESSION_COOKIE_SAMESITE = os.environ.get(
    "SESSION_COOKIE_SAMESITE",
    "Lax" if DEBUG else "None",
)

CSRF_COOKIE_SAMESITE = os.environ.get(
    "CSRF_COOKIE_SAMESITE",
    "Lax" if DEBUG else "None",
)

# --------------------------------------------------
# HTTPS (production runs behind Render's TLS-terminating proxy)
# --------------------------------------------------

# Trust Render's X-Forwarded-Proto header so Django knows the original
# request was HTTPS (needed for secure cookies, redirects and CSRF).
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

# Enabled on Render through the environment (render.yaml). Off by default
# so local runs and the test client, which use plain HTTP, keep working.
SECURE_SSL_REDIRECT = (
    os.environ.get("SECURE_SSL_REDIRECT", "False").lower() == "true"
)

# --------------------------------------------------
# URL and application configuration
# --------------------------------------------------

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"

# --------------------------------------------------
# Database - Supabase PostgreSQL
# --------------------------------------------------

# Defaults are the team's Supabase database, so Render needs no new
# variables. Override them (for example SUPABASE_DB_HOST=127.0.0.1) to run
# the tests against a local PostgreSQL instead of Supabase.
def env_or_default(name, default):
    # An empty value (e.g. "SUPABASE_DB_HOST=" in .env) means "use default".
    return os.environ.get(name) or default


DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": env_or_default("SUPABASE_DB_NAME", "postgres"),
        "USER": env_or_default(
            "SUPABASE_DB_USER", "postgres.ffyliheuhehnhzwihsuz"
        ),
        "PASSWORD": os.environ.get("SUPABASE_DB_PASSWORD"),
        "HOST": env_or_default(
            "SUPABASE_DB_HOST", "aws-0-eu-west-1.pooler.supabase.com"
        ),
        "PORT": env_or_default("SUPABASE_DB_PORT", "5432"),
        "OPTIONS": {
            "sslmode": env_or_default("SUPABASE_DB_SSLMODE", "require"),
        },
    }
}

# --------------------------------------------------
# Password validation
# --------------------------------------------------

AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.CommonPasswordValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.NumericPasswordValidator",
    },
]

# --------------------------------------------------
# Internationalization
# --------------------------------------------------

LANGUAGE_CODE = "en-us"

TIME_ZONE = "UTC"

USE_I18N = True

USE_TZ = True

# --------------------------------------------------
# Static files
# --------------------------------------------------

STATIC_URL = "static/"

STATIC_ROOT = BASE_DIR / "staticfiles"

STORAGES = {
    "default": {
        "BACKEND": "django.core.files.storage.FileSystemStorage",
    },
    # WhiteNoise's CompressedManifestStaticFilesStorage, except that a file
    # missing from the manifest is logged instead of causing a 500
    # (see config/storage.py). `collectstatic` must still run in the build.
    "staticfiles": {
        "BACKEND": "config.storage.FallbackManifestStaticFilesStorage",
    },
}

# --------------------------------------------------
# Email
# --------------------------------------------------

# MAILERS replaces the deprecated EMAIL_BACKEND setting in Django 6.1.
MAILERS = {
    "default": {
        "BACKEND": "django.core.mail.backends.console.EmailBackend",
    },
}

# --------------------------------------------------
# Custom user model and REST Framework
# --------------------------------------------------

AUTH_USER_MODEL = "accounts.User"

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework.authentication.SessionAuthentication",
    ],
}

# --------------------------------------------------
# Logging
# --------------------------------------------------

# Without this, Django sends nothing to the console when DEBUG is False,
# so 500 errors left no traceback in the Render logs. Everything goes to
# stdout/stderr, which Render shows under "Logs".
#
# Privacy: tracebacks and the messages below never include settings,
# passwords or keys. SQL queries (which could contain user data) are only
# logged by Django at DEBUG level, so keep DJANGO_LOG_LEVEL at INFO or above
# in production.
DJANGO_LOG_LEVEL = os.environ.get("DJANGO_LOG_LEVEL", "INFO").upper()

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "simple": {
            "format": "{asctime} {levelname} {name}: {message}",
            "style": "{",
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "simple",
        },
    },
    "root": {
        "handlers": ["console"],
        "level": "WARNING",
    },
    "loggers": {
        # Includes django.request: every 500 is logged with its traceback.
        "django": {
            "handlers": ["console"],
            "level": DJANGO_LOG_LEVEL,
            "propagate": False,
        },
        "products": {
            "handlers": ["console"],
            "level": DJANGO_LOG_LEVEL,
            "propagate": False,
        },
    },
}
