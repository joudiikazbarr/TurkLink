import json
import shutil
import tempfile
from pathlib import Path

from django.contrib.auth import get_user_model
from django.contrib.staticfiles.storage import staticfiles_storage
from django.core.management import call_command
from django.test import TestCase, override_settings
from whitenoise.storage import CompressedManifestStaticFilesStorage

from config.storage import FallbackManifestStaticFilesStorage
from products.tests import create_unmanaged_tables

User = get_user_model()

# What a browser sends: DRF answers it with the HTML browsable API, which
# loads rest_framework/css/bootstrap.min.css through {% static %}.
BROWSER_ACCEPT = (
    'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
)
DRF_CSS = 'rest_framework/css/bootstrap.min.css'
PRODUCTS_URL = '/api/v1/products/'


class BrowsableApiStaticFilesMixin:
    """Requests to /api/v1/products/ as a browser and as the frontend."""

    @classmethod
    def setUpClass(cls):
        create_unmanaged_tables()
        super().setUpClass()

    @classmethod
    def setUpTestData(cls):
        cls.importer = User.objects.create_user(
            username='importer@example.com',
            email='importer@example.com',
            password='unused-in-these-tests',
            role='importer',
        )

    def get_as_browser(self, url=PRODUCTS_URL):
        return self.client.get(url, HTTP_ACCEPT=BROWSER_ACCEPT)

    def test_browser_request_signed_out_renders_html(self):
        response = self.get_as_browser()

        self.assertEqual(response.status_code, 403)
        self.assertEqual(response['Content-Type'], 'text/html; charset=utf-8')

    def test_browser_request_as_importer_renders_html(self):
        self.client.force_login(self.importer)

        response = self.get_as_browser()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response['Content-Type'], 'text/html; charset=utf-8')

    def test_format_json_returns_json(self):
        self.client.force_login(self.importer)

        response = self.get_as_browser(PRODUCTS_URL + '?format=json')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response['Content-Type'], 'application/json')
        self.assertEqual(response.json(), [])

    def test_frontend_json_request_returns_json(self):
        # The React frontend sends Accept: application/json.
        self.client.force_login(self.importer)

        response = self.client.get(
            PRODUCTS_URL, HTTP_ACCEPT='application/json'
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), [])


class CollectedStaticFilesTests(BrowsableApiStaticFilesMixin, TestCase):
    """Correct deploy: `collectstatic` ran, so the manifest exists."""

    @classmethod
    def setUpClass(cls):
        cls.static_root = tempfile.mkdtemp()
        cls.settings_override = override_settings(STATIC_ROOT=cls.static_root)
        cls.settings_override.enable()
        call_command('collectstatic', interactive=False, verbosity=0)
        super().setUpClass()

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        cls.settings_override.disable()
        shutil.rmtree(cls.static_root, ignore_errors=True)

    def test_collectstatic_puts_drf_assets_in_manifest(self):
        manifest = json.loads(
            (Path(self.static_root) / 'staticfiles.json').read_text()
        )

        self.assertIn(DRF_CSS, manifest['paths'])

    def test_browsable_api_uses_hashed_css(self):
        self.client.force_login(self.importer)

        html = self.get_as_browser().content.decode()

        hashed = staticfiles_storage.stored_name(DRF_CSS)
        self.assertNotEqual(hashed, DRF_CSS)
        self.assertIn('/static/' + hashed, html)


class MissingStaticFilesManifestTests(BrowsableApiStaticFilesMixin, TestCase):
    """Broken deploy, as on Render: `collectstatic` did not run, so
    STATIC_ROOT has no staticfiles.json."""

    @classmethod
    def setUpClass(cls):
        cls.static_root = tempfile.mkdtemp()
        cls.settings_override = override_settings(STATIC_ROOT=cls.static_root)
        cls.settings_override.enable()
        super().setUpClass()

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        cls.settings_override.disable()
        shutil.rmtree(cls.static_root, ignore_errors=True)

    def setUp(self):
        FallbackManifestStaticFilesStorage._reported_missing.clear()

    def test_stock_storage_raises_the_production_error(self):
        # Reproduces the Render error, to show the fix is what prevents it.
        with self.assertRaisesMessage(
            ValueError,
            "Missing staticfiles manifest entry for '%s'" % DRF_CSS,
        ):
            CompressedManifestStaticFilesStorage().url(DRF_CSS)

    def test_browser_request_is_not_a_server_error_and_is_logged(self):
        self.client.force_login(self.importer)

        with self.assertLogs('config.storage', 'ERROR') as logs:
            response = self.get_as_browser()

        self.assertEqual(response.status_code, 200)
        self.assertIn('/static/' + DRF_CSS, response.content.decode())
        output = '\n'.join(logs.output)
        self.assertIn(DRF_CSS, output)
        self.assertIn('collectstatic', output)

    def test_each_missing_file_is_logged_once(self):
        self.client.force_login(self.importer)

        with self.assertLogs('config.storage', 'ERROR') as logs:
            self.get_as_browser()
            self.get_as_browser()

        css_lines = [line for line in logs.output if DRF_CSS in line]
        self.assertEqual(len(css_lines), 1)
