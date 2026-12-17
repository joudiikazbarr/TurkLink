"""Tests for who can see and submit price requests (RFQs).

GET  /api/v1/products/rfqs/            Exporter: requests received for their own products
POST /api/v1/products/rfqs/            Importer: submit a price request for a product
GET  /api/v1/price-requests/received/  Exporter: received requests with the
                                       fields agreed in JN-53 (API_CONTRACTS.md 7.3)
"""
import datetime
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.utils.dateparse import parse_datetime
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from .models import RFQ, Category, Company, Product, Profile

User = get_user_model()

# These models are managed=False (the tables live in Supabase), so Django
# does not create them in the test database. Create them for the tests.
UNMANAGED_MODELS = [Profile, Company, Category, Product, RFQ]

# The checks on the rfqs table in database/erd/turklink_erd.dbml.
RFQ_TABLE_CHECKS = [
    "ALTER TABLE rfqs ADD CONSTRAINT rfqs_quantity_check CHECK (quantity > 0)",
    "ALTER TABLE rfqs ADD CONSTRAINT rfqs_status_check CHECK (status IN "
    "('pending', 'offers_received', 'pending_review', 'accepted', 'closed'))",
]

RFQS_URL = reverse('rfq-list-create')
RECEIVED_URL = reverse('received-price-requests')


def create_unmanaged_tables():
    existing = set(connection.introspection.table_names())

    with connection.schema_editor() as editor:
        for model in UNMANAGED_MODELS:
            if model._meta.db_table not in existing:
                editor.create_model(model)
                if model is RFQ:
                    for check in RFQ_TABLE_CHECKS:
                        editor.execute(check)


def make_user(email, role):
    return User.objects.create_user(
        username=email,
        email=email,
        password='unused-in-these-tests',
        role=role,
    )


def make_importer(email, company_name, full_name=None):
    user = make_user(email, 'importer')
    profile = Profile.objects.create(
        user=user, role='importer', full_name=full_name
    )
    company = Company.objects.create(profile=profile, company_name=company_name)
    return user, company


def make_product(exporter, category, name, is_available=True):
    return Product.objects.create(
        exporter=exporter,
        category=category,
        name=name,
        description=f'{name} for testing.',
        price=Decimal('10.00'),
        currency='USD',
        available_quantity=Decimal('1000'),
        measurement_unit='pieces',
        is_available=is_available,
    )


def make_request(buyer_company, product, quantity, created_at=None, **fields):
    rfq = RFQ.objects.create(
        buyer_company=buyer_company,
        product=product,
        quantity=quantity,
        status='pending',
        **fields,
    )
    if created_at is not None:
        RFQ.objects.filter(pk=rfq.pk).update(created_at=created_at)
    return rfq


class PriceRequestTestCase(TestCase):
    @classmethod
    def setUpClass(cls):
        create_unmanaged_tables()
        super().setUpClass()

    @classmethod
    def setUpTestData(cls):
        category = Category.objects.create(name='Textiles & Fabrics')

        cls.exporter_a = make_user('exporter-a@example.com', 'exporter')
        cls.exporter_b = make_user('exporter-b@example.com', 'exporter')
        cls.exporter_without_products = make_user(
            'exporter-c@example.com', 'exporter'
        )

        cls.importer_1, cls.company_1 = make_importer(
            'importer-1@example.com', 'Marmara Home Imports', 'Aylin Demir'
        )
        cls.importer_2, cls.company_2 = make_importer(
            'importer-2@example.com', 'Northstar Trading'
        )

        cls.cotton = make_product(cls.exporter_a, category, 'Cotton Fabric')
        cls.linen = make_product(cls.exporter_a, category, 'Linen Fabric')
        cls.denim = make_product(cls.exporter_b, category, 'Denim Fabric')
        cls.old_silk = make_product(
            cls.exporter_b, category, 'Old Silk', is_available=False
        )

        cls.start = start = datetime.datetime(
            2026, 12, 10, 9, 0, tzinfo=datetime.timezone.utc
        )
        cls.cotton_from_1 = make_request(
            cls.company_1, cls.cotton, 100, start,
            target_price=Decimal('4.20'),
            description='Please share your best price.',
        )
        # Importer 2 has no full name; these requests have no target price
        # and no message (Linen's message is blank).
        cls.cotton_from_2 = make_request(
            cls.company_2, cls.cotton, 200, start + datetime.timedelta(days=2)
        )
        cls.linen_from_2 = make_request(
            cls.company_2, cls.linen, 300, start + datetime.timedelta(days=1),
            description='',
        )
        cls.denim_from_1 = make_request(
            cls.company_1, cls.denim, 400, start + datetime.timedelta(days=3)
        )

    def setUp(self):
        self.client = APIClient()

    def sign_in(self, user):
        self.client.force_login(user)

    def received(self, user):
        self.sign_in(user)
        response = self.client.get(RFQS_URL)
        self.assertEqual(response.status_code, 200)
        return response.json()

    def submit(self, user, payload):
        self.sign_in(user)
        return self.client.post(RFQS_URL, payload, format='json')


class ReceivedPriceRequestVisibilityTests(PriceRequestTestCase):
    def test_exporter_sees_requests_for_all_their_own_products(self):
        requests = self.received(self.exporter_a)

        self.assertEqual(
            sorted((r['product_id'], r['quantity']) for r in requests),
            sorted([
                (self.cotton.id, 100),
                (self.cotton.id, 200),
                (self.linen.id, 300),
            ]),
        )

    def test_exporter_does_not_see_requests_for_other_exporters_products(self):
        exporter_a_requests = self.received(self.exporter_a)
        exporter_b_requests = self.received(self.exporter_b)

        self.assertNotIn(
            self.denim.id, [r['product_id'] for r in exporter_a_requests]
        )
        self.assertEqual(
            [(r['product_id'], r['quantity']) for r in exporter_b_requests],
            [(self.denim.id, 400)],
        )

    def test_exporter_sees_requests_from_every_importer(self):
        requests = self.received(self.exporter_a)

        cotton_quantities = sorted(
            r['quantity'] for r in requests if r['product_id'] == self.cotton.id
        )
        # One request from each of the two importers.
        self.assertEqual(cotton_quantities, [100, 200])

    def test_exporter_without_products_receives_no_requests(self):
        self.assertEqual(self.received(self.exporter_without_products), [])

    def test_newest_requests_are_listed_first(self):
        requests = self.received(self.exporter_a)

        self.assertEqual([r['quantity'] for r in requests], [200, 300, 100])

    def test_submitted_request_is_visible_only_to_the_product_owner(self):
        response = self.submit(
            self.importer_2,
            {'product_id': self.denim.id, 'quantity': 750},
        )
        self.assertEqual(response.status_code, 201)

        self.assertIn(
            (self.denim.id, 750),
            [(r['product_id'], r['quantity']) for r in self.received(self.exporter_b)],
        )
        self.assertNotIn(
            750, [r['quantity'] for r in self.received(self.exporter_a)]
        )


class PriceRequestAccessRestrictionTests(PriceRequestTestCase):
    def assertNoRequestCreated(self):
        self.assertEqual(RFQ.objects.count(), 4)

    def test_importer_cannot_view_received_requests(self):
        self.sign_in(self.importer_1)

        response = self.client.get(RFQS_URL)

        self.assertEqual(response.status_code, 403)
        self.assertEqual(
            response.json(),
            {'detail': 'Only exporters can view received price requests.'},
        )

    def test_signed_out_user_cannot_view_requests(self):
        response = self.client.get(RFQS_URL)

        self.assertEqual(response.status_code, 403)

    def test_signed_out_user_cannot_submit_a_request(self):
        response = self.client.post(
            RFQS_URL,
            {'product_id': self.cotton.id, 'quantity': 10},
            format='json',
        )

        self.assertEqual(response.status_code, 403)
        self.assertNoRequestCreated()

    def test_exporter_cannot_submit_a_request(self):
        response = self.submit(
            self.exporter_b,
            {'product_id': self.cotton.id, 'quantity': 10},
        )

        self.assertEqual(response.status_code, 403)
        self.assertEqual(
            response.json(),
            {'detail': 'Only importers can submit price requests.'},
        )
        self.assertNoRequestCreated()

    def test_request_is_saved_for_the_importers_own_company(self):
        response = self.submit(
            self.importer_1,
            {'product_id': self.linen.id, 'quantity': 50},
        )

        self.assertEqual(response.status_code, 201)
        rfq = RFQ.objects.get(product=self.linen, quantity=50)
        self.assertEqual(rfq.buyer_company_id, self.company_1.id)
        self.assertEqual(rfq.status, 'pending')

    def test_importer_cannot_submit_for_another_company_or_set_status(self):
        response = self.submit(
            self.importer_1,
            {
                'product_id': self.linen.id,
                'quantity': 60,
                'buyer_company': self.company_2.id,
                'buyer_company_id': self.company_2.id,
                'status': 'accepted',
            },
        )

        self.assertEqual(response.status_code, 201)
        rfq = RFQ.objects.get(product=self.linen, quantity=60)
        self.assertEqual(rfq.buyer_company_id, self.company_1.id)
        self.assertEqual(rfq.status, 'pending')

    def test_importer_without_company_cannot_submit(self):
        user = make_user('no-company@example.com', 'importer')
        Profile.objects.create(user=user, role='importer')

        response = self.submit(user, {'product_id': self.cotton.id, 'quantity': 10})

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json(), {'detail': 'Importer company was not found.'}
        )
        self.assertNoRequestCreated()

    def test_importer_without_profile_cannot_submit(self):
        user = make_user('no-profile@example.com', 'importer')

        response = self.submit(user, {'product_id': self.cotton.id, 'quantity': 10})

        self.assertEqual(response.status_code, 400)
        self.assertNoRequestCreated()

    def test_importer_cannot_request_an_unavailable_product(self):
        response = self.submit(
            self.importer_1,
            {'product_id': self.old_silk.id, 'quantity': 10},
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('product_id', response.json())
        self.assertNoRequestCreated()

    def test_importer_cannot_request_a_product_that_does_not_exist(self):
        response = self.submit(
            self.importer_1,
            {'product_id': 999999, 'quantity': 10},
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('product_id', response.json())
        self.assertNoRequestCreated()

    def test_submitting_without_csrf_token_is_rejected(self):
        client = APIClient(enforce_csrf_checks=True)
        client.force_login(self.importer_1)

        response = client.post(
            RFQS_URL,
            {'product_id': self.cotton.id, 'quantity': 10},
            format='json',
        )

        self.assertEqual(response.status_code, 403)
        self.assertNoRequestCreated()


class ReceivedPriceRequestsApiTests(PriceRequestTestCase):
    def received_list(self, user):
        self.sign_in(user)
        response = self.client.get(RECEIVED_URL)
        self.assertEqual(response.status_code, 200)
        return response.json()

    def by_id(self, requests):
        return {r['id']: r for r in requests}

    def test_request_has_the_jn53_fields(self):
        request = self.by_id(self.received_list(self.exporter_a))[
            self.cotton_from_1.id
        ]

        requested_at = request.pop('requested_at')
        self.assertEqual(parse_datetime(requested_at), self.start)
        self.assertEqual(request, {
            'id': self.cotton_from_1.id,
            'product_name': 'Cotton Fabric',
            'product_category': 'Textiles & Fabrics',
            'quantity': 100,
            'status': 'pending',
        })

    def test_fields_excluded_by_jn53_are_not_returned(self):
        # JN-53 (3.2): no Importer name or company, no message and no
        # additional details such as the target price.
        for request in self.received_list(self.exporter_a):
            for field in (
                'importer_name', 'importer_company', 'buyer_company',
                'message', 'description', 'target_price',
            ):
                self.assertNotIn(field, request)
            for value in (
                'Aylin Demir', 'Marmara Home Imports', 'Northstar Trading',
                'Please share your best price.', '4.20',
            ):
                self.assertNotIn(value, request.values())

    def test_exporter_receives_only_requests_for_own_products(self):
        self.assertEqual(
            set(self.by_id(self.received_list(self.exporter_a))),
            {self.cotton_from_1.id, self.cotton_from_2.id, self.linen_from_2.id},
        )
        self.assertEqual(
            [r['id'] for r in self.received_list(self.exporter_b)],
            [self.denim_from_1.id],
        )

    def test_exporter_without_products_receives_an_empty_list(self):
        self.assertEqual(self.received_list(self.exporter_without_products), [])

    def test_newest_requests_are_listed_first(self):
        self.assertEqual(
            [r['id'] for r in self.received_list(self.exporter_a)],
            [self.cotton_from_2.id, self.linen_from_2.id, self.cotton_from_1.id],
        )

    def test_submitted_request_appears_for_the_product_owner(self):
        response = self.submit(
            self.importer_1,
            {
                'product_id': self.denim.id,
                'quantity': 750,
                'target_price': '9.50',
                'message': 'Delivery in two batches?',
            },
        )
        self.assertEqual(response.status_code, 201)

        newest = self.received_list(self.exporter_b)[0]
        self.assertEqual(newest['product_name'], 'Denim Fabric')
        self.assertEqual(newest['product_category'], 'Textiles & Fabrics')
        self.assertEqual(newest['quantity'], 750)
        self.assertEqual(newest['status'], 'pending')
        self.assertNotIn('message', newest)
        self.assertNotIn('target_price', newest)
        self.assertNotIn(
            'Denim Fabric',
            [r['product_name'] for r in self.received_list(self.exporter_a)],
        )

    def test_importer_cannot_view_received_requests(self):
        self.sign_in(self.importer_1)

        response = self.client.get(RECEIVED_URL)

        self.assertEqual(response.status_code, 403)
        self.assertEqual(
            response.json(),
            {'detail': 'Only exporters can view received price requests.'},
        )

    def test_signed_out_user_cannot_view_received_requests(self):
        response = self.client.get(RECEIVED_URL)

        self.assertEqual(response.status_code, 403)

    def test_received_requests_are_read_only(self):
        self.sign_in(self.exporter_a)

        response = self.client.post(
            RECEIVED_URL,
            {'product_id': self.cotton.id, 'quantity': 10},
            format='json',
        )

        self.assertEqual(response.status_code, 405)
        self.assertEqual(RFQ.objects.count(), 4)

    def test_query_count_does_not_grow_with_the_number_of_requests(self):
        self.sign_in(self.exporter_a)
        with CaptureQueriesContext(connection) as three_requests:
            self.client.get(RECEIVED_URL)

        self.sign_in(self.exporter_b)
        with CaptureQueriesContext(connection) as one_request:
            self.client.get(RECEIVED_URL)

        self.assertEqual(len(three_requests), len(one_request))
