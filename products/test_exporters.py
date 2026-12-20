"""Tests for viewing an Exporter Profile (GET /api/v1/exporters/{exporter_id}/,
API_CONTRACTS.md 5.1) and starting a conversation from it without a product
(Product Owner decision for JN-60)."""
from django.urls import resolve, reverse
from rest_framework.test import APIClient

from .models import Company, Conversation, Profile
from .test_conversations import ConversationTestCase, make_user


def exporter_url(exporter_id):
    return f'/api/v1/exporters/{exporter_id}/'


class ExporterRouteTests(ConversationTestCase):
    def test_contract_route_resolves(self):
        self.assertEqual(
            reverse('exporter-profile', args=[self.exporter.id]),
            exporter_url(self.exporter.id),
        )
        self.assertEqual(
            resolve(exporter_url(self.exporter.id)).func.view_class.__name__,
            'ExporterProfileView',
        )


class ExporterProfileTests(ConversationTestCase):
    @classmethod
    def setUpTestData(cls):
        super().setUpTestData()
        company = cls.exporter.profile.company
        company.country = 'Türkiye'
        company.address = 'Export District 101, Istanbul'
        company.save()
        profile = cls.exporter.profile
        profile.full_name = 'Ayse Demir'
        profile.phone_number = '+90 212 555 0101'
        profile.save()

    def get(self, user, exporter_id):
        self.client.force_authenticate(user)
        return self.client.get(exporter_url(exporter_id))

    def test_importer_views_an_exporter_profile(self):
        response = self.get(self.importer, self.exporter.id)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {
            'exporterId': self.exporter.id,
            'companyName': 'Anatolia Textiles',
            'country': 'Türkiye',
            'contactPerson': 'Ayse Demir',
            'email': 'exporter@example.com',
            'phone': '+90 212 555 0101',
            'businessAddress': 'Export District 101, Istanbul',
        })

    def test_missing_optional_values_are_null(self):
        response = self.get(self.importer, self.other_exporter.id)

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data['exporterId'], self.other_exporter.id)
        self.assertEqual(data['companyName'], 'Bosphorus Packaging')
        for field in ('country', 'contactPerson', 'phone', 'businessAddress'):
            self.assertIsNone(data[field], field)

    def test_exporter_id_from_the_profile_starts_a_conversation_without_a_product(self):
        exporter_id = self.get(self.importer, self.exporter.id).json()['exporterId']

        response = self.start(self.importer, {'exporter_id': exporter_id})

        self.assertEqual(response.status_code, 201)
        conversation = Conversation.objects.get(id=response.data['id'])
        self.assertIsNone(conversation.product_id)
        self.assertEqual(conversation.importer_company, self.company(self.importer))
        self.assertEqual(conversation.exporter_company, self.company(self.exporter))

    def test_unknown_exporter_is_not_found(self):
        self.assertEqual(self.get(self.importer, 999999).status_code, 404)

    def test_importer_id_is_not_an_exporter_profile(self):
        self.assertEqual(self.get(self.importer, self.other_importer.id).status_code, 404)

    def test_exporter_without_company_is_not_found(self):
        response = self.get(self.importer, self.exporter_without_company.id)
        self.assertEqual(response.status_code, 404)

    def test_exporter_with_profile_but_no_company_is_not_found(self):
        user = make_user('profile-only@example.com', 'exporter')
        Profile.objects.create(user=user, role='exporter')
        self.assertFalse(Company.objects.filter(profile__user=user).exists())

        self.assertEqual(self.get(self.importer, user.id).status_code, 404)

    def test_exporter_cannot_view_exporter_profiles(self):
        self.assertEqual(self.get(self.other_exporter, self.exporter.id).status_code, 403)

    def test_anonymous_user_cannot_view_exporter_profiles(self):
        response = APIClient().get(exporter_url(self.exporter.id))
        self.assertEqual(response.status_code, 403)
