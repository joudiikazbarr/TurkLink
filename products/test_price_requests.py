import datetime
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db import connection
from django.test import TestCase
from django.test.utils import CaptureQueriesContext
from django.urls import Resolver404, resolve, reverse
from django.utils.dateparse import parse_datetime
from rest_framework.test import APIClient

from .models import RFQ, Category, Company, Product, Profile
from .serializers import PRICE_REQUEST_MESSAGE_MAX_LENGTH

User = get_user_model()

PASSWORD = 'unused-in-these-tests'
CREATE_URL = '/api/v1/price-requests/'
RECEIVED_URL = '/api/v1/price-requests/received/'

# These models are managed=False (the tables live in Supabase), so Django
# does not create them in the test database. Create them for the tests.
UNMANAGED_MODELS = [Profile, Company, Category, Product, RFQ]

# The checks on the rfqs table, as in database/erd/turklink_erd.dbml and
# the verified Supabase schema.
RFQ_TABLE_CHECKS = [
    "ALTER TABLE rfqs ADD CONSTRAINT rfqs_quantity_check CHECK (quantity > 0)",
    "ALTER TABLE rfqs ADD CONSTRAINT rfqs_status_check CHECK (status IN "
    "('pending', 'offers_received', 'pending_review', 'accepted', 'closed'))",
]


def create_unmanaged_tables():
    existing = set(connection.introspection.table_names())

    with connection.schema_editor() as editor:
        for model in UNMANAGED_MODELS:
            if model._meta.db_table not in existing:
                editor.create_model(model)
                if model is RFQ:
                    for check in RFQ_TABLE_CHECKS:
                        editor.execute(check)


def make_user(email, role, full_name=None, company_name=None):
    user = User.objects.create_user(
        username=email,
        email=email,
        password=PASSWORD,
        role=role,
    )
    if company_name is not None:
        profile = Profile.objects.create(
            user=user,
            full_name=full_name,
            role=role,
        )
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


class PriceRequestTestCase(TestCase):
    @classmethod
    def setUpClass(cls):
        create_unmanaged_tables()
        super().setUpClass()

    @classmethod
    def setUpTestData(cls):
        cls.importer = make_user(
            'importer@example.com', 'importer',
            full_name='Aylin Demir', company_name='Marmara Imports',
        )
        cls.other_importer = make_user(
            'importer2@example.com', 'importer',
            full_name='Emre Kaya', company_name='Northstar Trading',
        )
        cls.importer_without_company = make_user(
            'nocompany@example.com', 'importer',
        )
        cls.exporter = make_user(
            'exporter@example.com', 'exporter',
            full_name='Selin Yilmaz', company_name='Anatolia Textiles',
        )
        cls.other_exporter = make_user(
            'exporter2@example.com', 'exporter',
            full_name='Mert Aksoy', company_name='Bosphorus Packaging',
        )
        cls.category = Category.objects.create(name='Textiles & Fabrics')
        cls.product = make_product(cls.exporter, cls.category, 'Cotton Fabric')
        cls.other_product = make_product(
            cls.other_exporter, cls.category, 'Kraft Boxes'
        )
        cls.unavailable_product = make_product(
            cls.exporter, cls.category, 'Old Linen', is_available=False
        )

    def setUp(self):
        self.client = APIClient()

    def submit(self, user, **data):
        self.client.force_authenticate(user)
        payload = {'product_id': self.product.id, 'quantity': 10}
        payload.update(data)
        return self.client.post(CREATE_URL, payload, format='json')


class PriceRequestRouteTests(TestCase):
    def test_contract_routes_resolve(self):
        self.assertEqual(reverse('price-request-create'), CREATE_URL)
        self.assertEqual(reverse('price-requests-received'), RECEIVED_URL)
        self.assertEqual(
            resolve(CREATE_URL).func.view_class.__name__,
            'PriceRequestCreateView',
        )
        self.assertEqual(
            resolve(RECEIVED_URL).func.view_class.__name__,
            'ReceivedPriceRequestsView',
        )

    def test_old_products_rfqs_route_does_not_exist(self):
        with self.assertRaises(Resolver404):
            resolve('/api/v1/products/rfqs/')


class SubmitPriceRequestTests(PriceRequestTestCase):
    def test_importer_can_submit_a_price_request(self):
        response = self.submit(
            self.importer,
            quantity=3000,
            target_price='4.20',
            message='Please share your best price.',
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            set(response.data),
            {'id', 'product_id', 'quantity', 'target_price', 'message', 'status'},
        )
        self.assertIsNotNone(response.data['id'])
        self.assertEqual(response.data['status'], 'pending')
        self.assertEqual(response.data['product_id'], self.product.id)
        self.assertEqual(response.data['quantity'], 3000)
        self.assertEqual(response.data['target_price'], '4.20')
        self.assertEqual(response.data['message'], 'Please share your best price.')

        price_request = RFQ.objects.get(id=response.data['id'])
        self.assertEqual(
            price_request.buyer_company, self.importer.profile.company
        )
        self.assertEqual(price_request.product, self.product)
        self.assertEqual(price_request.status, 'pending')
        self.assertEqual(price_request.description, 'Please share your best price.')

    def test_target_price_and_message_are_optional(self):
        response = self.submit(self.importer)

        self.assertEqual(response.status_code, 201)
        self.assertIsNone(response.data['target_price'])
        self.assertIsNone(response.data['message'])

    def test_status_sent_by_the_client_is_ignored(self):
        response = self.submit(self.importer, status='accepted')

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['status'], 'pending')
        self.assertEqual(RFQ.objects.get().status, 'pending')

    def test_buyer_company_sent_by_the_client_is_ignored(self):
        other_company = self.other_importer.profile.company
        response = self.submit(
            self.importer,
            buyer_company=other_company.id,
            buyer_company_id=other_company.id,
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            RFQ.objects.get().buyer_company, self.importer.profile.company
        )

    def test_each_request_is_a_separate_request_for_one_product(self):
        first = self.submit(self.importer)
        second = self.submit(self.importer, product_id=self.other_product.id)

        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 201)
        self.assertNotEqual(first.data['id'], second.data['id'])
        self.assertEqual(
            sorted(RFQ.objects.values_list('product_id', flat=True)),
            sorted([self.product.id, self.other_product.id]),
        )

    def test_quantity_must_be_a_positive_integer(self):
        for quantity in [0, -5, 2147483648, 'ten', '']:
            with self.subTest(quantity=quantity):
                response = self.submit(self.importer, quantity=quantity)
                self.assertEqual(response.status_code, 400)
                self.assertIn('quantity', response.data)

        self.assertEqual(self.submit(self.importer, quantity=2147483647).status_code, 201)

    def test_quantity_is_required(self):
        self.client.force_authenticate(self.importer)
        response = self.client.post(
            CREATE_URL, {'product_id': self.product.id}, format='json'
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('quantity', response.data)

    def test_target_price_cannot_be_negative(self):
        response = self.submit(self.importer, target_price='-0.01')

        self.assertEqual(response.status_code, 400)
        self.assertIn('target_price', response.data)

    def test_target_price_of_zero_is_accepted(self):
        response = self.submit(self.importer, target_price='0')

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['target_price'], '0.00')

    def test_target_price_must_fit_the_column(self):
        response = self.submit(self.importer, target_price='12345678901.00')

        self.assertEqual(response.status_code, 400)
        self.assertIn('target_price', response.data)

    def test_message_length_is_limited(self):
        too_long = self.submit(
            self.importer, message='x' * (PRICE_REQUEST_MESSAGE_MAX_LENGTH + 1)
        )
        at_limit = self.submit(
            self.importer, message='x' * PRICE_REQUEST_MESSAGE_MAX_LENGTH
        )

        self.assertEqual(too_long.status_code, 400)
        self.assertIn('message', too_long.data)
        self.assertEqual(at_limit.status_code, 201)

    def test_product_is_required_and_must_exist_and_be_available(self):
        cases = {
            'missing': {'product_id': None},
            'nonexistent': {'product_id': 999999},
            'unavailable': {'product_id': self.unavailable_product.id},
        }
        for label, data in cases.items():
            with self.subTest(label):
                response = self.submit(self.importer, **data)
                self.assertEqual(response.status_code, 400)
                self.assertIn('product_id', response.data)

        self.assertFalse(RFQ.objects.exists())

    def test_importer_without_company_is_rejected(self):
        # This user has no profile at all.
        response = self.submit(self.importer_without_company)

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data['detail'], 'Importer company was not found.')
        self.assertFalse(RFQ.objects.exists())

    def test_importer_with_profile_but_no_company_is_rejected(self):
        user = make_user('profile-only@example.com', 'importer')
        Profile.objects.create(user=user, full_name='Profile Only', role='importer')

        response = self.submit(user)

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data['detail'], 'Importer company was not found.')
        self.assertFalse(RFQ.objects.exists())

    def test_exporter_cannot_submit_a_price_request(self):
        response = self.submit(self.exporter)

        self.assertEqual(response.status_code, 403)
        self.assertFalse(RFQ.objects.exists())

    def test_anonymous_user_cannot_submit_a_price_request(self):
        response = self.client.post(
            CREATE_URL,
            {'product_id': self.product.id, 'quantity': 1},
            format='json',
        )

        self.assertEqual(response.status_code, 403)
        self.assertFalse(RFQ.objects.exists())

    def test_session_request_without_csrf_token_is_rejected(self):
        client = APIClient(enforce_csrf_checks=True)
        client.login(username='importer@example.com', password=PASSWORD)

        response = client.post(
            CREATE_URL,
            {'product_id': self.product.id, 'quantity': 1},
            format='json',
        )

        self.assertEqual(response.status_code, 403)
        self.assertIn('CSRF', response.data['detail'])
        self.assertFalse(RFQ.objects.exists())

    def test_get_is_not_allowed_on_the_submit_route(self):
        self.client.force_authenticate(self.importer)

        self.assertEqual(self.client.get(CREATE_URL).status_code, 405)


class ReceivedPriceRequestsTests(PriceRequestTestCase):
    @classmethod
    def setUpTestData(cls):
        super().setUpTestData()
        importer_company = cls.importer.profile.company
        other_company = cls.other_importer.profile.company
        cls.older = RFQ.objects.create(
            buyer_company=importer_company,
            product=cls.product,
            quantity=3000,
            target_price=Decimal('4.20'),
            description='Please share your best price.',
            status='pending',
        )
        cls.newer = RFQ.objects.create(
            buyer_company=other_company,
            product=cls.product,
            quantity=50,
            status='pending',
        )
        cls.for_other_exporter = RFQ.objects.create(
            buyer_company=importer_company,
            product=cls.other_product,
            quantity=7,
            status='pending',
        )

    def get_received(self, user):
        self.client.force_authenticate(user)
        return self.client.get(RECEIVED_URL)

    def test_exporter_sees_only_requests_for_own_products(self):
        response = self.get_received(self.exporter)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            {item['id'] for item in response.data},
            {self.older.id, self.newer.id},
        )

        other = self.get_received(self.other_exporter)
        self.assertEqual(
            [item['id'] for item in other.data], [self.for_other_exporter.id]
        )

    def test_newest_requests_come_first(self):
        response = self.get_received(self.exporter)

        self.assertEqual(
            [item['id'] for item in response.data],
            [self.newer.id, self.older.id],
        )

    def test_response_fields(self):
        response = self.get_received(self.exporter)
        item = next(i for i in response.data if i['id'] == self.older.id)

        self.assertEqual(
            set(item),
            {
                'id', 'product_id', 'product_name', 'product_category',
                'importer_name', 'importer_company', 'quantity',
                'target_price', 'message', 'requested_at', 'status',
            },
        )
        self.assertEqual(item['product_id'], self.product.id)
        self.assertEqual(item['product_name'], 'Cotton Fabric')
        self.assertEqual(item['product_category'], 'Textiles & Fabrics')
        self.assertEqual(item['importer_name'], 'Aylin Demir')
        self.assertEqual(item['importer_company'], 'Marmara Imports')
        self.assertEqual(item['quantity'], 3000)
        self.assertEqual(item['target_price'], '4.20')
        self.assertEqual(item['message'], 'Please share your best price.')
        self.assertEqual(item['status'], 'pending')
        self.assertIsNotNone(item['requested_at'])

    def test_missing_full_name_is_returned_as_null(self):
        profile = self.other_importer.profile
        profile.full_name = None
        profile.save(update_fields=['full_name'])

        response = self.get_received(self.exporter)
        item = next(i for i in response.data if i['id'] == self.newer.id)

        self.assertIsNone(item['importer_name'])
        self.assertEqual(item['importer_company'], 'Northstar Trading')

    def test_exporter_with_no_requests_gets_an_empty_list(self):
        exporter = make_user(
            'exporter3@example.com', 'exporter',
            full_name='New Seller', company_name='New Exports',
        )

        response = self.get_received(exporter)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, [])

    def test_importer_cannot_view_received_requests(self):
        response = self.get_received(self.importer)

        self.assertEqual(response.status_code, 403)

    def test_anonymous_user_cannot_view_received_requests(self):
        response = self.client.get(RECEIVED_URL)

        self.assertEqual(response.status_code, 403)

    def test_post_is_not_allowed_on_the_received_route(self):
        self.client.force_authenticate(self.exporter)

        response = self.client.post(RECEIVED_URL, {}, format='json')

        self.assertEqual(response.status_code, 405)


class ReceivedPriceRequestVisibilityTests(PriceRequestTestCase):
    """Visibility across several products, importers and request dates."""

    @classmethod
    def setUpTestData(cls):
        super().setUpTestData()
        cls.linen = make_product(cls.exporter, cls.category, 'Linen Fabric')
        importer_company = cls.importer.profile.company
        other_company = cls.other_importer.profile.company
        cls.start = start = datetime.datetime(
            2026, 12, 10, 9, 0, tzinfo=datetime.timezone.utc
        )

        def make_request(company, product, quantity, days):
            rfq = RFQ.objects.create(
                buyer_company=company,
                product=product,
                quantity=quantity,
                status='pending',
            )
            RFQ.objects.filter(pk=rfq.pk).update(
                created_at=start + datetime.timedelta(days=days)
            )
            return rfq

        # Created in this order, but with request dates out of id order.
        cls.cotton_day_0 = make_request(importer_company, cls.product, 100, 0)
        cls.cotton_day_2 = make_request(other_company, cls.product, 200, 2)
        cls.linen_day_1 = make_request(other_company, cls.linen, 300, 1)
        cls.boxes_day_3 = make_request(importer_company, cls.other_product, 400, 3)

    def received_ids(self, user):
        self.client.force_authenticate(user)
        response = self.client.get(RECEIVED_URL)
        self.assertEqual(response.status_code, 200)
        return [item['id'] for item in response.data]

    def test_exporter_sees_requests_for_all_own_products_from_every_importer(self):
        self.assertEqual(
            set(self.received_ids(self.exporter)),
            {self.cotton_day_0.id, self.cotton_day_2.id, self.linen_day_1.id},
        )
        self.assertEqual(
            self.received_ids(self.other_exporter), [self.boxes_day_3.id]
        )

    def test_requests_are_ordered_by_request_date_not_by_id(self):
        self.assertEqual(
            self.received_ids(self.exporter),
            [self.cotton_day_2.id, self.linen_day_1.id, self.cotton_day_0.id],
        )

    def test_requested_at_is_the_request_creation_date(self):
        self.client.force_authenticate(self.exporter)
        response = self.client.get(RECEIVED_URL)
        requested = {
            item['id']: parse_datetime(item['requested_at'])
            for item in response.data
        }

        self.assertEqual(requested[self.cotton_day_0.id], self.start)
        self.assertEqual(
            requested[self.linen_day_1.id],
            self.start + datetime.timedelta(days=1),
        )

    def test_query_count_does_not_grow_with_the_number_of_requests(self):
        # The product, category and Importer company/profile are loaded in
        # the same query, so the number of queries stays the same.
        self.client.force_authenticate(self.exporter)
        with CaptureQueriesContext(connection) as three_requests:
            response = self.client.get(RECEIVED_URL)
        self.assertEqual(len(response.data), 3)

        self.client.force_authenticate(self.other_exporter)
        with CaptureQueriesContext(connection) as one_request:
            response = self.client.get(RECEIVED_URL)
        self.assertEqual(len(response.data), 1)

        self.assertEqual(len(three_requests), len(one_request))

    def test_submitted_request_is_visible_only_to_the_product_owner(self):
        response = self.submit(
            self.other_importer, product_id=self.other_product.id, quantity=750
        )
        self.assertEqual(response.status_code, 201)
        new_id = response.data['id']

        self.assertIn(new_id, self.received_ids(self.other_exporter))
        self.assertNotIn(new_id, self.received_ids(self.exporter))


class ProductWithPriceRequestDeleteTests(PriceRequestTestCase):
    def test_product_with_a_price_request_is_marked_unavailable_not_deleted(self):
        RFQ.objects.create(
            buyer_company=self.importer.profile.company,
            product=self.product,
            quantity=5,
            status='pending',
        )
        self.client.force_authenticate(self.exporter)

        response = self.client.delete(f'/api/v1/products/{self.product.id}/')

        self.assertEqual(response.status_code, 200)
        self.product.refresh_from_db()
        self.assertFalse(self.product.is_available)
        self.assertTrue(RFQ.objects.filter(product=self.product).exists())
