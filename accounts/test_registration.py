import uuid
from unittest import mock

from django.contrib.auth import get_user_model
from django.db import IntegrityError, connection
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


    def exporter_payload(self, **changes):
        return {
            'full_name': 'Test Exporter',
            'email': self.email,
            'password': 'Strong-test-pass-123',
            'role': 'exporter',
            'company_name': 'ABC Trading Company',
            **changes,
        }

    def record_counts(self):
        return (
            User.objects.count(),
            Profile.objects.count(),
            Company.objects.count(),
        )

    def test_failed_profile_creation_leaves_no_partial_records(self):
        before = self.record_counts()

        with mock.patch.object(
            Profile.objects, 'create', side_effect=IntegrityError('failed')
        ):
            with self.assertRaises(IntegrityError):
                self.register(self.exporter_payload())

        self.assertEqual(self.record_counts(), before)
        self.assertFalse(User.objects.filter(email=self.email).exists())

    def test_failed_company_creation_leaves_no_partial_records(self):
        before = self.record_counts()

        with mock.patch.object(
            Company.objects, 'create', side_effect=IntegrityError('failed')
        ):
            with self.assertRaises(IntegrityError):
                self.register(self.exporter_payload())

        self.assertEqual(self.record_counts(), before)
        self.assertFalse(User.objects.filter(email=self.email).exists())

    def test_names_at_the_maximum_lengths_are_accepted(self):
        response = self.register(self.exporter_payload(
            full_name='F' * 100,
            company_name='C' * 150,
        ))

        self.assertEqual(response.status_code, 201, response.data)

        company = Company.objects.select_related('profile__user').get(
            profile__user__email=self.email
        )

        self.assertEqual(company.profile.user.first_name, 'F' * 100)
        self.assertEqual(company.profile.full_name, 'F' * 100)
        self.assertEqual(company.company_name, 'C' * 150)

    def test_name_lengths_count_characters_not_bytes(self):
        response = self.register(self.exporter_payload(
            company_name='\U0001F600' * 150,
        ))

        self.assertEqual(response.status_code, 201, response.data)

    def test_surrounding_whitespace_is_removed_from_names(self):
        response = self.register(self.exporter_payload(
            full_name='  Test Exporter  ',
            company_name='  ABC Trading Company  ',
        ))

        self.assertEqual(response.status_code, 201, response.data)

        company = Company.objects.select_related('profile__user').get(
            profile__user__email=self.email
        )

        self.assertEqual(company.profile.user.first_name, 'Test Exporter')
        self.assertEqual(company.profile.full_name, 'Test Exporter')
        self.assertEqual(company.company_name, 'ABC Trading Company')

    def test_company_name_over_150_characters_after_trimming_is_accepted(self):
        response = self.register(self.exporter_payload(
            company_name=f'  {"C" * 150}  ',
        ))

        self.assertEqual(response.status_code, 201, response.data)

    def test_blank_full_name_is_rejected(self):
        response = self.register(self.exporter_payload(full_name='   '))

        self.assertEqual(response.status_code, 400)
        self.assertIn('full_name', response.data)
        self.assertFalse(User.objects.filter(email=self.email).exists())

    def test_null_company_name_is_rejected(self):
        response = self.register(self.exporter_payload(company_name=None))

        self.assertEqual(response.status_code, 400)
        self.assertIn('company_name', response.data)
        self.assertFalse(User.objects.filter(email=self.email).exists())

    def test_importer_company_name_is_ignored(self):
        response = self.register(self.exporter_payload(
            role='importer',
            company_name='Importer Company',
        ))

        self.assertEqual(response.status_code, 201, response.data)
        self.assertFalse(
            Profile.objects.filter(user__email=self.email).exists()
        )
        self.assertFalse(
            Company.objects.filter(company_name='Importer Company').exists()
        )

    def test_importer_full_name_over_100_characters_is_rejected(self):
        response = self.register(self.exporter_payload(
            role='importer',
            full_name='I' * 101,
        ))

        self.assertEqual(response.status_code, 400)
        self.assertIn('full_name', response.data)
        self.assertFalse(User.objects.filter(email=self.email).exists())

    def test_duplicate_email_is_rejected_ignoring_case(self):
        self.assertEqual(
            self.register(self.exporter_payload()).status_code, 201
        )
        before = self.record_counts()

        response = self.register(self.exporter_payload(
            email=self.email.upper(),
            company_name='Second Company',
        ))

        self.assertEqual(response.status_code, 400)
        self.assertIn('email', response.data)
        self.assertEqual(self.record_counts(), before)

    def test_email_and_company_name_errors_are_returned_together(self):
        self.assertEqual(
            self.register(self.exporter_payload()).status_code, 201
        )

        response = self.register(self.exporter_payload(
            company_name='C' * 151,
        ))

        self.assertEqual(response.status_code, 400)
        self.assertEqual(sorted(response.data), ['company_name', 'email'])

    def test_registered_exporter_can_log_in(self):
        self.assertEqual(
            self.register(self.exporter_payload()).status_code, 201
        )

        response = self.client.post(
            reverse('login'),
            {
                'email': self.email,
                'password': 'Strong-test-pass-123',
                'role': 'exporter',
            },
            format='json'
        )

        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data['role'], 'exporter')
