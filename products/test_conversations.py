"""Tests for starting a conversation (POST /api/v1/conversations/,
API_CONTRACTS.md 9.2 and JN-60)."""
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db import connection
from django.test import TestCase
from django.urls import Resolver404, resolve, reverse
from rest_framework.test import APIClient

from .models import RFQ, Category, Company, Conversation, Product, Profile

User = get_user_model()

PASSWORD = 'unused-in-these-tests'
CONVERSATIONS_URL = '/api/v1/conversations/'

# These models are managed=False (the tables live in Supabase), so Django
# does not create them in the test database. Create them for the tests.
UNMANAGED_MODELS = [Profile, Company, Category, Product, RFQ, Conversation]

# The check on the conversations table in database/erd/turklink_erd.dbml.
CONVERSATION_TABLE_CHECKS = [
    "ALTER TABLE conversations ADD CONSTRAINT conversations_companies_check "
    "CHECK (importer_company_id <> exporter_company_id)",
]


def create_unmanaged_tables():
    existing = set(connection.introspection.table_names())

    with connection.schema_editor() as editor:
        for model in UNMANAGED_MODELS:
            if model._meta.db_table not in existing:
                editor.create_model(model)
                if model is Conversation:
                    for check in CONVERSATION_TABLE_CHECKS:
                        editor.execute(check)


def make_user(email, role, company_name=None):
    user = User.objects.create_user(
        username=email,
        email=email,
        password=PASSWORD,
        role=role,
    )
    if company_name is not None:
        profile = Profile.objects.create(user=user, role=role)
        Company.objects.create(profile=profile, company_name=company_name)
    return user


def make_product(exporter, category, name, is_available=True):
    return Product.objects.create(
        exporter=exporter,
        category=category,
        name=name,
        description=f'{name} description',
        price=Decimal('10.00'),
        currency='USD',
        available_quantity=Decimal('100'),
        measurement_unit='pcs',
        is_available=is_available,
    )


class ConversationTestCase(TestCase):
    @classmethod
    def setUpClass(cls):
        create_unmanaged_tables()
        super().setUpClass()

    @classmethod
    def setUpTestData(cls):
        cls.importer = make_user('importer@example.com', 'importer', 'Marmara Imports')
        cls.other_importer = make_user(
            'importer2@example.com', 'importer', 'Northstar Trading'
        )
        cls.importer_without_company = make_user('nocompany@example.com', 'importer')
        cls.exporter = make_user('exporter@example.com', 'exporter', 'Anatolia Textiles')
        cls.other_exporter = make_user(
            'exporter2@example.com', 'exporter', 'Bosphorus Packaging'
        )
        cls.exporter_without_company = make_user(
            'exporter-nocompany@example.com', 'exporter'
        )
        category = Category.objects.create(name='Textiles & Fabrics')
        cls.product = make_product(cls.exporter, category, 'Cotton Fabric')
        cls.second_product = make_product(cls.exporter, category, 'Linen Fabric')
        cls.other_product = make_product(cls.other_exporter, category, 'Kraft Boxes')
        cls.product_without_company = make_product(
            cls.exporter_without_company, category, 'Plain Gears'
        )

    def setUp(self):
        self.client = APIClient()

    def start(self, user, data):
        self.client.force_authenticate(user)
        return self.client.post(CONVERSATIONS_URL, data, format='json')

    def company(self, user):
        return user.profile.company


class ConversationRouteTests(TestCase):
    def test_contract_route_resolves(self):
        self.assertEqual(reverse('conversation-create'), CONVERSATIONS_URL)
        self.assertEqual(
            resolve(CONVERSATIONS_URL).func.view_class.__name__,
            'ConversationListCreateView',
        )

    def test_route_under_products_does_not_exist(self):
        with self.assertRaises(Resolver404):
            resolve('/api/v1/products/conversations/')


class StartConversationTests(ConversationTestCase):
    def test_importer_starts_a_conversation_from_a_product(self):
        response = self.start(self.importer, {'product_id': self.product.id})

        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            set(response.data),
            {
                'id', 'importer_id', 'exporter_company_id',
                'product_id', 'created_at', 'updated_at',
            },
        )
        conversation = Conversation.objects.get(id=response.data['id'])
        self.assertEqual(response.data['importer_id'], self.importer.id)
        self.assertEqual(conversation.importer_user, self.importer)
        # An importer who has a company keeps it on the conversation too.
        self.assertEqual(conversation.importer_company, self.company(self.importer))
        self.assertEqual(conversation.exporter_company, self.company(self.exporter))
        self.assertEqual(conversation.product, self.product)
        self.assertIsNone(conversation.rfq)
        self.assertEqual(response.data['product_id'], self.product.id)
        self.assertEqual(
            response.data['exporter_company_id'], self.company(self.exporter).id
        )

    def test_importer_starts_a_conversation_from_an_exporter(self):
        response = self.start(self.importer, {'exporter_id': self.other_exporter.id})

        self.assertEqual(response.status_code, 201)
        conversation = Conversation.objects.get(id=response.data['id'])
        self.assertEqual(
            conversation.exporter_company, self.company(self.other_exporter)
        )
        self.assertIsNone(conversation.product)
        self.assertIsNone(response.data['product_id'])

    def test_no_price_request_is_needed(self):
        self.assertFalse(RFQ.objects.exists())

        response = self.start(self.importer, {'product_id': self.product.id})

        self.assertEqual(response.status_code, 201)

    def test_importer_sent_by_the_client_is_ignored(self):
        response = self.start(
            self.importer,
            {
                'product_id': self.product.id,
                'importer_company_id': self.company(self.other_importer).id,
            },
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            Conversation.objects.get().importer_company, self.company(self.importer)
        )


class ReuseConversationTests(ConversationTestCase):
    """JN-60: one conversation per Importer-Exporter pair. An existing
    conversation between the same Importer and Exporter is opened instead
    of creating a new one, whichever entry point is used."""

    def test_same_product_reuses_the_conversation(self):
        first = self.start(self.importer, {'product_id': self.product.id})
        second = self.start(self.importer, {'product_id': self.product.id})

        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(second.data['id'], first.data['id'])
        self.assertEqual(Conversation.objects.count(), 1)

    def test_another_product_of_the_same_exporter_reuses_the_conversation(self):
        first = self.start(self.importer, {'product_id': self.product.id})
        second = self.start(self.importer, {'product_id': self.second_product.id})

        self.assertEqual(second.status_code, 200)
        self.assertEqual(second.data['id'], first.data['id'])
        self.assertEqual(Conversation.objects.count(), 1)

    def test_exporter_entry_point_reuses_the_product_conversation(self):
        first = self.start(self.importer, {'product_id': self.product.id})
        second = self.start(self.importer, {'exporter_id': self.exporter.id})

        self.assertEqual(second.status_code, 200)
        self.assertEqual(second.data['id'], first.data['id'])

    def test_different_pairs_get_separate_conversations(self):
        ids = {
            self.start(self.importer, {'product_id': self.product.id}).data['id'],
            self.start(self.importer, {'product_id': self.other_product.id}).data['id'],
            self.start(self.other_importer, {'product_id': self.product.id}).data['id'],
        }

        self.assertEqual(len(ids), 3)
        self.assertEqual(
            set(
                Conversation.objects.values_list(
                    'importer_company__company_name', 'exporter_company__company_name'
                )
            ),
            {
                ('Marmara Imports', 'Anatolia Textiles'),
                ('Marmara Imports', 'Bosphorus Packaging'),
                ('Northstar Trading', 'Anatolia Textiles'),
            },
        )


class UnavailableProductTests(ConversationTestCase):
    """Product Owner decision: a conversation can be started even when the
    related product is unavailable."""

    @classmethod
    def setUpTestData(cls):
        super().setUpTestData()
        cls.unavailable_product = make_product(
            cls.exporter, Category.objects.get(), 'Old Fabric', is_available=False
        )

    def test_conversation_can_start_from_an_unavailable_product(self):
        response = self.start(self.importer, {'product_id': self.unavailable_product.id})

        self.assertEqual(response.status_code, 201)
        conversation = Conversation.objects.get(id=response.data['id'])
        self.assertEqual(conversation.product_id, self.unavailable_product.id)
        self.assertEqual(conversation.exporter_company, self.company(self.exporter))

    def test_unavailable_product_reuses_the_pair_conversation(self):
        first = self.start(self.importer, {'product_id': self.product.id})
        second = self.start(self.importer, {'product_id': self.unavailable_product.id})

        self.assertEqual(second.status_code, 200)
        self.assertEqual(second.data['id'], first.data['id'])


class ConversationValidationTests(ConversationTestCase):
    def assertRejected(self, response, field='non_field_errors'):
        self.assertEqual(response.status_code, 400)
        self.assertIn(field, response.data)
        self.assertFalse(Conversation.objects.exists())

    def test_product_and_exporter_together_are_rejected(self):
        response = self.start(
            self.importer,
            {'product_id': self.product.id, 'exporter_id': self.exporter.id},
        )

        self.assertRejected(response)
        self.assertEqual(
            str(response.data['non_field_errors'][0]),
            'Provide exactly one of product_id or exporter_id.',
        )

    def test_missing_product_and_exporter_are_rejected(self):
        response = self.start(self.importer, {})

        self.assertRejected(response)
        self.assertEqual(
            str(response.data['non_field_errors'][0]),
            'Provide exactly one of product_id or exporter_id.',
        )

    def test_unknown_or_invalid_product_is_rejected(self):
        for value in [999999, 'abc']:
            with self.subTest(product_id=value):
                self.assertRejected(
                    self.start(self.importer, {'product_id': value}), 'product_id'
                )

    def test_unknown_exporter_is_rejected(self):
        self.assertRejected(
            self.start(self.importer, {'exporter_id': 999999}), 'exporter_id'
        )

    def test_exporter_id_of_an_importer_is_rejected(self):
        self.assertRejected(
            self.start(self.importer, {'exporter_id': self.other_importer.id}),
            'exporter_id',
        )

    def test_individual_importer_starts_a_conversation(self):
        # Option A: importers are individuals and need no company.
        response = self.start(
            self.importer_without_company, {'product_id': self.product.id}
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            response.data['importer_id'], self.importer_without_company.id
        )
        conversation = Conversation.objects.get(id=response.data['id'])
        self.assertEqual(conversation.importer_user, self.importer_without_company)
        self.assertIsNone(conversation.importer_company)
        self.assertEqual(conversation.exporter_company, self.company(self.exporter))

    def test_individual_importer_gets_the_same_conversation_again(self):
        first = self.start(
            self.importer_without_company, {'product_id': self.product.id}
        )
        again = self.start(
            self.importer_without_company,
            {'exporter_id': self.exporter.id},
        )

        self.assertEqual(again.status_code, 200)
        self.assertEqual(again.data['id'], first.data['id'])
        self.assertEqual(Conversation.objects.count(), 1)

    def test_older_conversation_saved_by_company_is_reused(self):
        # A conversation saved before Option A has only the importer's
        # company. The importer gets it back; no duplicate is created.
        old = Conversation.objects.create(
            importer_company=self.company(self.importer),
            exporter_company=self.company(self.exporter),
        )

        response = self.start(self.importer, {'product_id': self.product.id})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['id'], old.id)
        self.assertEqual(response.data['importer_id'], self.importer.id)
        self.assertEqual(Conversation.objects.count(), 1)

    def test_client_cannot_choose_the_importer(self):
        response = self.start(
            self.importer_without_company,
            {
                'product_id': self.product.id,
                'importer_user_id': self.importer.id,
                'importer_id': self.importer.id,
            },
        )

        conversation = Conversation.objects.get(id=response.data['id'])
        self.assertEqual(conversation.importer_user, self.importer_without_company)

    def test_exporter_without_company_is_rejected(self):
        response = self.start(
            self.importer, {'product_id': self.product_without_company.id}
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data['detail'], 'Exporter company was not found.')
        self.assertFalse(Conversation.objects.exists())


class ConversationAccessTests(ConversationTestCase):
    def test_exporter_cannot_start_a_conversation(self):
        response = self.start(self.exporter, {'product_id': self.other_product.id})

        self.assertEqual(response.status_code, 403)
        self.assertEqual(
            response.data['detail'], 'Only importers can start conversations.'
        )
        self.assertFalse(Conversation.objects.exists())

    def test_anonymous_user_cannot_start_a_conversation(self):
        response = self.client.post(
            CONVERSATIONS_URL, {'product_id': self.product.id}, format='json'
        )

        self.assertEqual(response.status_code, 403)
        self.assertFalse(Conversation.objects.exists())

    def test_session_request_without_csrf_token_is_rejected(self):
        client = APIClient(enforce_csrf_checks=True)
        client.login(username='importer@example.com', password=PASSWORD)

        response = client.post(
            CONVERSATIONS_URL, {'product_id': self.product.id}, format='json'
        )

        self.assertEqual(response.status_code, 403)
        self.assertIn('CSRF', response.data['detail'])
        self.assertFalse(Conversation.objects.exists())

    def test_session_request_with_csrf_token_is_accepted(self):
        client = APIClient(enforce_csrf_checks=True)
        client.login(username='importer@example.com', password=PASSWORD)
        client.get('/api/v1/auth/session/')
        token = client.cookies['csrftoken'].value

        response = client.post(
            CONVERSATIONS_URL,
            {'product_id': self.product.id},
            format='json',
            HTTP_X_CSRFTOKEN=token,
        )

        self.assertEqual(response.status_code, 201)

    def test_get_lists_the_importers_conversations(self):
        # GET is the conversation list (tested in test_conversation_list).
        self.client.force_authenticate(self.importer)

        self.assertEqual(self.client.get(CONVERSATIONS_URL).status_code, 200)

    def test_put_is_not_allowed(self):
        self.client.force_authenticate(self.importer)

        self.assertEqual(self.client.put(CONVERSATIONS_URL, {}).status_code, 405)
