import uuid

from django.contrib.auth import get_user_model
from django.db import connection
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from products.models import Profile, Company


User = get_user_model()


class ExporterRegistrationIntegrationTests(TestCase):

    @classmethod
    def setUpClass(cls):
        super().setUpClass()

        existing_tables = connection.introspection.table_names()

        with connection.schema_editor() as schema_editor:
            if Profile._meta.db_table not in existing_tables:
                schema_editor.create_model(Profile)

            existing_tables = connection.introspection.table_names()

            if Company._meta.db_table not in existing_tables:
                schema_editor.create_model(Company)

    def setUp(self):
        self.client = APIClient()
        self.email = f"test-{uuid.uuid4().hex}@example.com"

    def register(self, payload):
        return self.client.post(
            reverse('register'),
            payload,
            format='json'
        )

    def test_exporter_registration_persists_user_profile_and_company(self):
        payload = {
            'full_name': 'Test Exporter',
            'email': self.email,
            'password': 'Strong-test-pass-123',
            'role': 'exporter',
            'company_name': 'ABC Trading Company',
        }

        response = self.register(payload)

        self.assertEqual(response.status_code, 201, response.data)

        user = User.objects.get(email=self.email)
        profile = Profile.objects.get(user=user)
        company = Company.objects.get(profile=profile)

        self.assertEqual(profile.full_name, 'Test Exporter')
        self.assertEqual(profile.role, 'exporter')
        self.assertEqual(company.company_name, 'ABC Trading Company')
        self.assertEqual(company.verification_status, 'pending')

    def test_importer_registration_works_without_company_name(self):
        payload = {
            'full_name': 'Test Importer',
            'email': self.email,
            'password': 'Strong-test-pass-123',
            'role': 'importer',
        }

        response = self.register(payload)

        self.assertEqual(response.status_code, 201, response.data)

        user = User.objects.get(email=self.email)

        self.assertEqual(user.role, 'importer')
        self.assertFalse(Profile.objects.filter(user=user).exists())
        self.assertFalse(
            Company.objects.filter(profile__user=user).exists()
        )

    def test_exporter_without_company_name_is_rejected(self):
        payload = {
            'full_name': 'Missing Company',
            'email': self.email,
            'password': 'Strong-test-pass-123',
            'role': 'exporter',
        }

        response = self.register(payload)

        self.assertEqual(response.status_code, 400)
        self.assertIn('company_name', response.data)
        self.assertFalse(
            User.objects.filter(email=self.email).exists()
        )

    def test_exporter_with_whitespace_company_name_is_rejected(self):
        payload = {
            'full_name': 'Whitespace Company',
            'email': self.email,
            'password': 'Strong-test-pass-123',
            'role': 'exporter',
            'company_name': '   ',
        }

        response = self.register(payload)

        self.assertEqual(response.status_code, 400)
        self.assertIn('company_name', response.data)
        self.assertFalse(
            User.objects.filter(email=self.email).exists()
        )

    def test_company_name_over_150_characters_is_rejected(self):
        payload = {
            'full_name': 'Long Company',
            'email': self.email,
            'password': 'Strong-test-pass-123',
            'role': 'exporter',
            'company_name': 'A' * 151,
        }

        response = self.register(payload)

        self.assertEqual(response.status_code, 400)
        self.assertIn('company_name', response.data)
        self.assertFalse(
            User.objects.filter(email=self.email).exists()
        )

    def test_full_name_over_100_characters_is_rejected(self):
        payload = {
            'full_name': 'A' * 101,
            'email': self.email,
            'password': 'Strong-test-pass-123',
            'role': 'exporter',
            'company_name': 'Valid Company',
        }

        response = self.register(payload)

        self.assertEqual(response.status_code, 400)
        self.assertIn('full_name', response.data)
        self.assertFalse(
            User.objects.filter(email=self.email).exists()
        )