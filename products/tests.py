import io
from decimal import Decimal
from unittest import mock

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import connection
from django.test import TestCase, override_settings
from django.urls import reverse
from PIL import Image
from rest_framework.test import APIClient

from .checks import check_supabase_storage_settings
from .models import Category, Company, Product, Profile

User = get_user_model()

# These models are managed=False (the tables live in Supabase), so Django
# does not create them in the test database. Create them for the tests.
UNMANAGED_MODELS = [Profile, Company, Category, Product]


def create_unmanaged_tables():
    existing = set(connection.introspection.table_names())

    with connection.schema_editor() as editor:
        for model in UNMANAGED_MODELS:
            if model._meta.db_table not in existing:
                editor.create_model(model)


def make_user(email, role):
    return User.objects.create_user(
        username=email,
        email=email,
        password='unused-in-these-tests',
        role=role,
    )


# Fake, non-secret values: the Supabase client itself is mocked.
STORAGE_CONFIGURED = override_settings(
    SUPABASE_URL='https://test-project.supabase.co',
    SUPABASE_SECRET_KEY='sb_secret_fake_value_for_tests',
)
STORAGE_NOT_CONFIGURED = override_settings(
    SUPABASE_URL=None,
    SUPABASE_SECRET_KEY=None,
)


@STORAGE_CONFIGURED
@mock.patch('products.storage.create_client')
class ProductDetailViewTests(TestCase):
    @classmethod
    def setUpClass(cls):
        create_unmanaged_tables()
        super().setUpClass()

    @classmethod
    def setUpTestData(cls):
        cls.importer = make_user('importer@example.com', 'importer')

        exporter_user = make_user('ayse@anatolia.example', 'exporter')
        cls.exporter_user = exporter_user

        profile = Profile.objects.create(
            user=exporter_user,
            full_name='Ayse Demir',
            role='exporter',
            phone_number='+90 212 555 0101',
        )
        cls.company = Company.objects.create(
            profile=profile,
            company_name='Anatolia Textiles',
            country='Türkiye',
            address='Export District 101, Istanbul',
        )
        category = Category.objects.create(name='Textiles & Fabrics')

        cls.product = Product.objects.create(
            exporter=exporter_user,
            category=category,
            name='Premium Cotton Fabric',
            description='Combed Turkish cotton fabric.',
            price=Decimal('4.80'),
            currency='USD',
            available_quantity=12000,
            measurement_unit='meters',
            is_available=True,
            image_path='products/first.jpg',
        )

        cls.unavailable_product = Product.objects.create(
            exporter=exporter_user,
            category=category,
            name='Discontinued Fabric',
            description='No longer offered.',
            price=Decimal('3.00'),
            currency='USD',
            available_quantity=10,
            measurement_unit='meters',
            is_available=False,
        )

    def setUp(self):
        self.client = APIClient()

    def detail_url(self, product_id):
        return reverse('product-detail', args=[product_id])

    def mock_signed_url(self, create_client, url='https://signed.example/img'):
        bucket = create_client.return_value.storage.from_.return_value
        bucket.create_signed_url.return_value = {'signedURL': url}
        return bucket

    def test_importer_gets_product_details(self, create_client):
        self.mock_signed_url(create_client)
        self.client.force_authenticate(self.importer)

        response = self.client.get(self.detail_url(self.product.id))

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data['id'], self.product.id)
        self.assertEqual(data['name'], 'Premium Cotton Fabric')
        self.assertEqual(data['category'], 'Textiles & Fabrics')
        self.assertEqual(data['description'], 'Combed Turkish cotton fabric.')
        self.assertEqual(data['price'], '4.80')
        self.assertEqual(data['currency'], 'USD')
        self.assertEqual(data['availableQuantity'], 12000)
        self.assertIsInstance(data['availableQuantity'], int)
        self.assertEqual(data['measurementUnit'], 'meters')
        self.assertEqual(data['availability'], 'Available')
        self.assertEqual(data['exporterName'], 'Anatolia Textiles')
        self.assertEqual(data['exporterCountry'], 'Türkiye')

    def test_details_include_associated_exporter_profile(self, create_client):
        self.mock_signed_url(create_client)
        self.client.force_authenticate(self.importer)

        response = self.client.get(self.detail_url(self.product.id))

        self.assertEqual(response.json()['exporter'], {
            'exporterId': self.product.exporter_id,
            'companyName': 'Anatolia Textiles',
            'country': 'Türkiye',
            'contactPerson': 'Ayse Demir',
            'email': 'ayse@anatolia.example',
            'phone': '+90 212 555 0101',
            'businessAddress': 'Export District 101, Istanbul',
        })

    def test_exporter_profile_returns_null_for_missing_optional_values(
        self, create_client
    ):
        self.mock_signed_url(create_client)
        user = make_user('basic@exporter.example', 'exporter')
        profile = Profile.objects.create(user=user, role='exporter')
        company = Company.objects.create(
            profile=profile,
            company_name='Basic Exports',
        )
        product = Product.objects.create(
            exporter=user,
            category=self.product.category,
            name='Plain Boxes',
            description='Cardboard boxes.',
            price=Decimal('1.00'),
            currency='USD',
            available_quantity=5,
            measurement_unit='pcs',
            is_available=True,
        )
        self.client.force_authenticate(self.importer)

        response = self.client.get(self.detail_url(product.id))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['exporter'], {
            'exporterId': user.id,
            'companyName': 'Basic Exports',
            'country': None,
            'contactPerson': None,
            'email': 'basic@exporter.example',
            'phone': None,
            'businessAddress': None,
        })

    def test_image_is_signed_url_of_first_image(self, create_client):
        bucket = self.mock_signed_url(create_client, 'https://signed.example/1')
        self.client.force_authenticate(self.importer)

        response = self.client.get(self.detail_url(self.product.id))

        self.assertEqual(response.json()['image'], 'https://signed.example/1')
        create_client.return_value.storage.from_.assert_called_with(
            'product-images'
        )
        bucket.create_signed_url.assert_called_once_with(
            'products/first.jpg', 3600
        )

    def test_image_is_null_when_product_has_no_image(self, create_client):
        Product.objects.filter(id=self.product.id).update(image_path=None)
        self.client.force_authenticate(self.importer)

        response = self.client.get(self.detail_url(self.product.id))

        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.json()['image'])
        create_client.assert_not_called()

    def test_product_and_exporter_are_loaded_in_one_query(self, create_client):
        self.mock_signed_url(create_client)
        self.client.force_authenticate(self.importer)

        # 1: product + category + exporter, profile and company
        # (select_related); the image path is a column of the product.
        with self.assertNumQueries(1):
            self.client.get(self.detail_url(self.product.id))

    def test_unknown_product_returns_404(self, create_client):
        self.client.force_authenticate(self.importer)

        response = self.client.get(self.detail_url(999999))

        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json(), {'detail': 'Product not found.'})

    def test_unavailable_product_returns_404(self, create_client):
        self.client.force_authenticate(self.importer)

        response = self.client.get(self.detail_url(self.unavailable_product.id))

        self.assertEqual(response.status_code, 404)

    def test_exporter_cannot_view_product_details(self, create_client):
        self.client.force_authenticate(self.exporter_user)

        response = self.client.get(self.detail_url(self.product.id))

        self.assertEqual(response.status_code, 403)

    def test_signed_out_user_cannot_view_product_details(self, create_client):
        response = self.client.get(self.detail_url(self.product.id))

        self.assertEqual(response.status_code, 403)


def make_catalogue():
    """An importer, an exporter with a company, a category and two
    products (one available, one not). Returns them in a dict."""
    importer = make_user('buyer@example.com', 'importer')
    exporter = make_user('seller@example.com', 'exporter')
    profile = Profile.objects.create(
        user=exporter,
        full_name='Mehmet Kaya',
        role='exporter',
    )
    company = Company.objects.create(
        profile=profile,
        company_name='Bosphorus Packaging',
        country='Türkiye',
    )
    category = Category.objects.create(name='Packaging')
    available = Product.objects.create(
        exporter=exporter,
        category=category,
        name='Kraft Boxes',
        description='Recycled kraft boxes.',
        price=Decimal('0.75'),
        currency='USD',
        available_quantity=5000,
        measurement_unit='pcs',
        is_available=True,
    )
    unavailable = Product.objects.create(
        exporter=exporter,
        category=category,
        name='Old Boxes',
        description='Discontinued.',
        price=Decimal('0.50'),
        currency='USD',
        available_quantity=1,
        measurement_unit='pcs',
        is_available=False,
    )
    return {
        'importer': importer,
        'exporter': exporter,
        'company': company,
        'category': category,
        'available': available,
        'unavailable': unavailable,
    }


def make_image_upload(name='product.png', image_format='PNG'):
    buffer = io.BytesIO()
    Image.new('RGB', (4, 4), 'red').save(buffer, format=image_format)
    return SimpleUploadedFile(
        name,
        buffer.getvalue(),
        content_type='image/png',
    )


class UnmanagedTablesTestCase(TestCase):
    @classmethod
    def setUpClass(cls):
        create_unmanaged_tables()
        super().setUpClass()


@STORAGE_CONFIGURED
@mock.patch('products.storage.create_client')
class ProductListViewTests(UnmanagedTablesTestCase):
    url = reverse('product-list')

    @classmethod
    def setUpTestData(cls):
        cls.data = make_catalogue()

    def setUp(self):
        self.client = APIClient()

    def test_importer_gets_available_products(self, create_client):
        bucket = create_client.return_value.storage.from_.return_value
        bucket.create_signed_urls.return_value = [{
            'path': 'products/boxes.png',
            'signedURL': 'https://signed.example/boxes',
            'error': None,
        }]
        Product.objects.filter(id=self.data['available'].id).update(
            image_path='products/boxes.png'
        )
        self.client.force_authenticate(self.data['importer'])

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), [{
            'id': self.data['available'].id,
            'name': 'Kraft Boxes',
            'category': 'Packaging',
            'price': '0.75',
            'currency': 'USD',
            'availableQuantity': 5000,
            'measurementUnit': 'pcs',
            'exporterName': 'Bosphorus Packaging',
            'exporterCountry': 'Türkiye',
            'availability': 'Available',
            'image': 'https://signed.example/boxes',
        }])

    def test_unavailable_products_are_not_listed(self, create_client):
        self.client.force_authenticate(self.data['importer'])

        ids = [p['id'] for p in self.client.get(self.url).json()]

        self.assertNotIn(self.data['unavailable'].id, ids)

    def test_image_is_null_when_product_has_no_image(self, create_client):
        self.client.force_authenticate(self.data['importer'])

        response = self.client.get(self.url)

        self.assertIsNone(response.json()[0]['image'])
        create_client.assert_not_called()

    def test_storage_error_returns_null_image_and_is_logged(
        self, create_client
    ):
        bucket = create_client.return_value.storage.from_.return_value
        bucket.create_signed_urls.side_effect = RuntimeError('storage down')
        Product.objects.filter(id=self.data['available'].id).update(
            image_path='products/boxes.png'
        )
        self.client.force_authenticate(self.data['importer'])

        with self.assertLogs('products.serializers', 'ERROR') as logs:
            response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.json()[0]['image'])
        output = '\n'.join(logs.output)
        self.assertIn('could not create a signed URL', output)
        # The secret key must never appear in the logs.
        self.assertNotIn('sb_secret_fake_value_for_tests', output)

    def test_all_image_links_are_created_in_one_storage_request(
        self, create_client
    ):
        # One request for the whole list, not one per product (JN-123
        # finding: the list slowed down by about 0.5 s per image).
        bucket = create_client.return_value.storage.from_.return_value
        second = Product.objects.create(
            exporter=self.data['available'].exporter,
            category=self.data['available'].category,
            name='Second Boxes',
            description='Boxes.',
            price=Decimal('1.00'),
            currency='USD',
            available_quantity=10,
            measurement_unit='pcs',
            is_available=True,
            image_path='products/second.png',
        )
        Product.objects.filter(id=self.data['available'].id).update(
            image_path='products/boxes.png'
        )
        bucket.create_signed_urls.return_value = [
            {'path': 'products/boxes.png', 'error': None,
             'signedURL': 'https://signed.example/boxes'},
            {'path': 'products/second.png', 'error': None,
             'signedURL': 'https://signed.example/second'},
        ]
        self.client.force_authenticate(self.data['importer'])

        response = self.client.get(self.url)

        images = {p['id']: p['image'] for p in response.json()}
        self.assertEqual(images[self.data['available'].id],
                         'https://signed.example/boxes')
        self.assertEqual(images[second.id], 'https://signed.example/second')
        bucket.create_signed_urls.assert_called_once_with(
            ['products/boxes.png', 'products/second.png'], 3600
        )
        bucket.create_signed_url.assert_not_called()
        create_client.assert_called_once()

    def test_one_failed_image_link_leaves_only_that_image_null(
        self, create_client
    ):
        bucket = create_client.return_value.storage.from_.return_value
        bucket.create_signed_urls.return_value = [{
            'path': 'products/boxes.png',
            'error': 'Object not found',
            'signedURL': None,
        }]
        Product.objects.filter(id=self.data['available'].id).update(
            image_path='products/boxes.png'
        )
        self.client.force_authenticate(self.data['importer'])

        with self.assertLogs('products.serializers', 'ERROR') as logs:
            response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.json()[0]['image'])
        self.assertIn('products/boxes.png', '\n'.join(logs.output))

    def test_exporter_cannot_browse_products(self, create_client):
        self.client.force_authenticate(self.data['exporter'])

        self.assertEqual(self.client.get(self.url).status_code, 403)

    def test_signed_out_user_cannot_browse_products(self, create_client):
        self.assertEqual(self.client.get(self.url).status_code, 403)



@STORAGE_CONFIGURED
@mock.patch('products.storage.create_client')
class MyProductsViewTests(UnmanagedTablesTestCase):
    """GET /api/v1/products/my/: the signed-in exporter's own products,
    available or not, with their image links created in one request."""

    url = reverse('my-products')

    @classmethod
    def setUpTestData(cls):
        cls.data = make_catalogue()
        other = make_user('other@exporter.example', 'exporter')
        cls.other_product = Product.objects.create(
            exporter=other,
            category=cls.data['category'],
            name='Other Exporter Boxes',
            description='Not mine.',
            price=Decimal('2.00'),
            currency='USD',
            available_quantity=3,
            measurement_unit='pcs',
            is_available=True,
            image_path='products/other.png',
        )
        Product.objects.filter(id=cls.data['available'].id).update(
            image_path='products/boxes.png'
        )
        Product.objects.filter(id=cls.data['unavailable'].id).update(
            image_path='products/old.png'
        )

    def setUp(self):
        self.client = APIClient()

    def test_exporter_gets_only_own_products_with_one_storage_request(
        self, create_client
    ):
        bucket = create_client.return_value.storage.from_.return_value
        bucket.create_signed_urls.return_value = [
            {'path': 'products/boxes.png', 'error': None,
             'signedURL': 'https://signed.example/boxes'},
            {'path': 'products/old.png', 'error': None,
             'signedURL': 'https://signed.example/old'},
        ]
        self.client.force_authenticate(self.data['exporter'])

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [(p['id'], p['image']) for p in response.json()],
            [(self.data['available'].id, 'https://signed.example/boxes'),
             (self.data['unavailable'].id, 'https://signed.example/old')],
        )
        bucket.create_signed_urls.assert_called_once_with(
            ['products/boxes.png', 'products/old.png'], 3600
        )
        bucket.create_signed_url.assert_not_called()

    def test_importer_cannot_list_my_products(self, create_client):
        self.client.force_authenticate(self.data['importer'])

        self.assertEqual(self.client.get(self.url).status_code, 403)
        create_client.assert_not_called()


@STORAGE_CONFIGURED
@mock.patch('products.storage.create_client')
class ProductSearchFilterTests(UnmanagedTablesTestCase):
    """Search and filter on GET /api/v1/products/ (JN-39 inputs)."""

    url = reverse('product-list')

    @classmethod
    def setUpTestData(cls):
        cls.data = make_catalogue()
        # make_catalogue: "Kraft Boxes" (available) and "Old Boxes"
        # (unavailable) from the supplier "Bosphorus Packaging".
        exporter = make_user('textiles@example.com', 'exporter')
        profile = Profile.objects.create(user=exporter, role='exporter')
        company = Company.objects.create(
            profile=profile,
            company_name='Anatolia Textiles',
            country='Türkiye',
        )
        cls.cotton = Product.objects.create(
            exporter=exporter,
            category=cls.data['category'],
            name='Cotton Fabric',
            description='Combed cotton.',
            price=Decimal('4.80'),
            currency='USD',
            available_quantity=12000,
            measurement_unit='meters',
            is_available=True,
        )
        # Its name contains the other supplier's name ("Packaging").
        cls.tape = Product.objects.create(
            exporter=exporter,
            category=cls.data['category'],
            name='Packaging Tape',
            description='Strong tape.',
            price=Decimal('1.20'),
            currency='USD',
            available_quantity=300,
            measurement_unit='rolls',
            is_available=True,
        )

    def setUp(self):
        self.client = APIClient()
        self.client.force_authenticate(self.data['importer'])

    def names(self, **params):
        response = self.client.get(self.url, params)
        self.assertEqual(response.status_code, 200)
        return [product['name'] for product in response.json()]

    def test_without_search_lists_all_available_products(self, create_client):
        self.assertEqual(
            self.names(),
            ['Kraft Boxes', 'Cotton Fabric', 'Packaging Tape'],
        )

    def test_search_by_product_name_is_case_insensitive_and_partial(
        self, create_client
    ):
        self.assertEqual(self.names(search='COTTON'), ['Cotton Fabric'])
        self.assertEqual(self.names(search='fab'), ['Cotton Fabric'])

    def test_everything_scope_matches_product_or_supplier_name(
        self, create_client
    ):
        # "Kraft Boxes" by supplier name, "Packaging Tape" by product name.
        self.assertEqual(
            self.names(search='packaging'),
            ['Kraft Boxes', 'Packaging Tape'],
        )
        self.assertEqual(
            self.names(search='packaging', scope='all'),
            ['Kraft Boxes', 'Packaging Tape'],
        )

    def test_suppliers_scope_matches_supplier_name_only(self, create_client):
        self.assertEqual(
            self.names(search='packaging', scope='suppliers'),
            ['Kraft Boxes'],
        )
        self.assertEqual(
            self.names(search='anatolia', scope='suppliers'),
            ['Cotton Fabric', 'Packaging Tape'],
        )

    def test_products_scope_matches_product_name_only(self, create_client):
        self.assertEqual(
            self.names(search='packaging', scope='rfqs'),
            ['Packaging Tape'],
        )
        self.assertEqual(self.names(search='anatolia', scope='rfqs'), [])

    def test_unavailable_products_never_match(self, create_client):
        self.assertEqual(self.names(search='old boxes'), [])

    def test_no_match_returns_empty_list(self, create_client):
        self.assertEqual(self.names(search='steel pipes'), [])

    def test_search_is_trimmed_and_blank_search_lists_everything(
        self, create_client
    ):
        self.assertEqual(self.names(search='  cotton  '), ['Cotton Fabric'])
        self.assertEqual(len(self.names(search='   ')), 3)

    def test_scope_without_search_lists_everything(self, create_client):
        self.assertEqual(len(self.names(scope='suppliers')), 3)

    def test_wildcard_characters_are_matched_literally(self, create_client):
        self.assertEqual(self.names(search='%'), [])
        self.assertEqual(self.names(search='_'), [])

    def test_results_keep_the_product_card_fields(self, create_client):
        response = self.client.get(self.url, {'search': 'cotton'})

        self.assertEqual(response.json(), [{
            'id': self.cotton.id,
            'name': 'Cotton Fabric',
            'category': 'Packaging',
            'price': '4.80',
            'currency': 'USD',
            'availableQuantity': 12000,
            'measurementUnit': 'meters',
            'exporterName': 'Anatolia Textiles',
            'exporterCountry': 'Türkiye',
            'availability': 'Available',
            'image': None,
        }])

    def test_invalid_scope_is_rejected(self, create_client):
        response = self.client.get(self.url, {'search': 'a', 'scope': 'rfq'})

        self.assertEqual(response.status_code, 400)
        self.assertIn('scope', response.json())

    def test_exporter_cannot_search_products(self, create_client):
        self.client.force_authenticate(self.data['exporter'])

        response = self.client.get(self.url, {'search': 'cotton'})

        self.assertEqual(response.status_code, 403)

    def test_signed_out_user_cannot_search_products(self, create_client):
        self.client.force_authenticate(None)

        response = self.client.get(self.url, {'search': 'cotton'})

        self.assertEqual(response.status_code, 403)
@STORAGE_CONFIGURED
@mock.patch('products.storage.create_client')
class ExporterWithoutCompanyTests(UnmanagedTablesTestCase):
    """Products whose exporter has no company (profile only) or no profile.

    The models allow both: Product.exporter is required, but a user's
    Profile and a profile's Company are separate one-to-one rows that may
    not exist. Expectations follow the current implementation:
    ProductListSerializer returns null exporterName/exporterCountry when
    the company is missing, and the nested Product Details "exporter"
    block is null when exporter.profile.company does not exist. The
    supplier-name search goes through the same optional relations.
    """

    list_url = reverse('product-list')

    @classmethod
    def setUpTestData(cls):
        # Control data: "Kraft Boxes" by "Bosphorus Packaging" (has a
        # company), plus the unavailable "Old Boxes".
        cls.data = make_catalogue()

        no_company = make_user('nocompany@example.com', 'exporter')
        Profile.objects.create(
            user=no_company,
            full_name='No Company Exporter',
            role='exporter',
        )
        cls.hemp = cls.make_product(no_company, 'Hemp Rope')

        no_profile = make_user('noprofile@example.com', 'exporter')
        cls.jute = cls.make_product(no_profile, 'Jute Sacks')

    @classmethod
    def make_product(cls, exporter, name):
        return Product.objects.create(
            exporter=exporter,
            category=cls.data['category'],
            name=name,
            description='Test product.',
            price=Decimal('2.00'),
            currency='USD',
            available_quantity=100,
            measurement_unit='pcs',
            is_available=True,
        )

    def setUp(self):
        self.client = APIClient()
        self.client.force_authenticate(self.data['importer'])

    def search(self, **params):
        response = self.client.get(self.list_url, params)
        self.assertEqual(response.status_code, 200)
        return response.json()

    def names(self, **params):
        return [product['name'] for product in self.search(**params)]

    def detail(self, product):
        return self.client.get(reverse('product-detail', args=[product.id]))

    # Product list / search

    def test_list_includes_products_without_company_or_profile(
        self, create_client
    ):
        products = {p['name']: p for p in self.search()}

        self.assertEqual(
            list(products),
            ['Kraft Boxes', 'Hemp Rope', 'Jute Sacks'],
        )
        for name in ['Hemp Rope', 'Jute Sacks']:
            self.assertIsNone(products[name]['exporterName'])
            self.assertIsNone(products[name]['exporterCountry'])
        self.assertEqual(
            products['Kraft Boxes']['exporterName'],
            'Bosphorus Packaging',
        )

    def test_suppliers_scope_does_not_crash_and_skips_them(
        self, create_client
    ):
        # They have no supplier (company) name, so a supplier search
        # cannot match them, even with their product name.
        self.assertEqual(self.names(search='hemp', scope='suppliers'), [])
        self.assertEqual(self.names(search='jute', scope='suppliers'), [])
        self.assertEqual(
            self.names(search='packaging', scope='suppliers'),
            ['Kraft Boxes'],
        )

    def test_product_name_search_still_finds_them_in_all_scope(
        self, create_client
    ):
        self.assertEqual(self.names(search='hemp'), ['Hemp Rope'])
        self.assertEqual(self.names(search='JUTE', scope='all'), ['Jute Sacks'])

    def test_all_scope_supplier_match_does_not_drop_or_add_them(
        self, create_client
    ):
        # "packaging" matches only the supplier "Bosphorus Packaging".
        self.assertEqual(self.names(search='packaging'), ['Kraft Boxes'])
        # "s" matches the product names "Kraft Boxes" and "Jute Sacks"
        # and the supplier name "Bosphorus Packaging": each product once.
        self.assertEqual(
            self.names(search='s', scope='all'),
            ['Kraft Boxes', 'Jute Sacks'],
        )

    def test_rfqs_scope_finds_them_by_product_name(self, create_client):
        self.assertEqual(self.names(search='rope', scope='rfqs'), ['Hemp Rope'])
        self.assertEqual(
            self.names(search='sacks', scope='rfqs'),
            ['Jute Sacks'],
        )

    # Product Details

    def test_details_with_profile_but_no_company(self, create_client):
        response = self.detail(self.hemp)

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data['id'], self.hemp.id)
        self.assertEqual(data['name'], 'Hemp Rope')
        self.assertIsNone(data['exporterName'])
        self.assertIsNone(data['exporterCountry'])
        self.assertIsNone(data['exporter'])

    def test_details_with_no_profile(self, create_client):
        response = self.detail(self.jute)

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data['id'], self.jute.id)
        self.assertEqual(data['name'], 'Jute Sacks')
        self.assertIsNone(data['exporterName'])
        self.assertIsNone(data['exporterCountry'])
        self.assertIsNone(data['exporter'])


@STORAGE_CONFIGURED
@mock.patch('products.views.upload_product_image')
class ProductCreateViewTests(UnmanagedTablesTestCase):
    url = reverse('product-list')

    @classmethod
    def setUpTestData(cls):
        cls.data = make_catalogue()

    def setUp(self):
        self.client = APIClient()

    def payload(self, **changes):
        # Same multipart fields that createProduct() in
        # frontend/src/services/productService.js sends.
        data = {
            'name': 'Corrugated Boxes',
            'description': 'Double-wall corrugated boxes.',
            'category_id': str(self.data['category'].id),
            'price': '1.20',
            'currency': 'USD',
            'available_quantity': '800',
            'measurement_unit': 'pcs',
            'availability': 'Available',
            'image': make_image_upload(),
        }
        data.update(changes)
        return data

    def post(self, data):
        return self.client.post(self.url, data, format='multipart')

    def test_exporter_creates_product(self, upload):
        upload.return_value = 'products/new.png'
        self.client.force_authenticate(self.data['exporter'])

        response = self.post(self.payload())

        self.assertEqual(response.status_code, 201)
        body = response.json()
        self.assertEqual(body['message'], 'Product created successfully.')
        self.assertEqual(body['product']['name'], 'Corrugated Boxes')
        self.assertEqual(body['product']['image_path'], 'products/new.png')

        product = Product.objects.get(id=body['product']['id'])
        self.assertEqual(product.exporter, self.data['exporter'])
        self.assertEqual(product.price, Decimal('1.20'))
        self.assertTrue(product.is_available)
        self.assertEqual(product.image_path, 'products/new.png')

    def test_unavailable_choice_is_stored(self, upload):
        upload.return_value = 'products/new.png'
        self.client.force_authenticate(self.data['exporter'])

        response = self.post(self.payload(availability='Unavailable'))

        self.assertEqual(response.status_code, 201)
        product = Product.objects.get(id=response.json()['product']['id'])
        self.assertFalse(product.is_available)

    def test_invalid_fields_are_rejected(self, upload):
        self.client.force_authenticate(self.data['exporter'])
        cases = {
            'price': {'price': '0'},
            'currency': {'currency': 'EUR'},
            'category_id': {'category_id': '999999'},
            'available_quantity': {'available_quantity': '0'},
            'image': {'image': SimpleUploadedFile(
                'notes.txt', b'not an image', content_type='text/plain'
            )},
        }
        before = Product.objects.count()

        for field, change in cases.items():
            with self.subTest(field=field):
                response = self.post(self.payload(**change))

                self.assertEqual(response.status_code, 400)
                self.assertIn(field, response.json())

        self.assertEqual(Product.objects.count(), before)
        upload.assert_not_called()

    def test_importer_cannot_create_product(self, upload):
        self.client.force_authenticate(self.data['importer'])

        response = self.post(self.payload())

        self.assertEqual(response.status_code, 403)
        upload.assert_not_called()

    def test_signed_out_user_cannot_create_product(self, upload):
        self.assertEqual(self.post(self.payload()).status_code, 403)
        upload.assert_not_called()

    def test_exporter_without_company_is_rejected(self, upload):
        # No profile at all, so no company.
        lone_exporter = make_user('lone@example.com', 'exporter')
        self.client.force_authenticate(lone_exporter)
        before = Product.objects.count()

        response = self.post(self.payload())

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json(),
            {'detail': 'Your account is not linked to a company.'},
        )
        self.assertEqual(Product.objects.count(), before)
        upload.assert_not_called()

    def test_exporter_with_profile_but_no_company_is_rejected(self, upload):
        exporter = make_user('profile-only@example.com', 'exporter')
        Profile.objects.create(
            user=exporter,
            full_name='Profile Only',
            role='exporter',
        )
        self.client.force_authenticate(exporter)
        before = Product.objects.count()

        response = self.post(self.payload())

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json(),
            {'detail': 'Your account is not linked to a company.'},
        )
        self.assertEqual(Product.objects.count(), before)
        upload.assert_not_called()

    def test_company_check_comes_before_field_validation(self, upload):
        # An invalid form from an exporter without a company gets the
        # company message, not field errors: nothing else is processed.
        lone_exporter = make_user('lone-invalid@example.com', 'exporter')
        self.client.force_authenticate(lone_exporter)

        response = self.post(self.payload(price='0', currency='EUR'))

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json(),
            {'detail': 'Your account is not linked to a company.'},
        )
        upload.assert_not_called()

    def test_upload_failure_rolls_back_and_is_logged(self, upload):
        upload.side_effect = RuntimeError('storage down')
        self.client.force_authenticate(self.data['exporter'])
        before = Product.objects.count()

        with self.assertLogs('products.views', 'ERROR') as logs:
            response = self.post(self.payload())

        self.assertEqual(response.status_code, 500)
        self.assertEqual(
            response.json(),
            {'detail': 'Product creation failed. Please try again.'},
        )
        self.assertEqual(Product.objects.count(), before)
        self.assertIn('Product creation failed', '\n'.join(logs.output))


@STORAGE_NOT_CONFIGURED
@mock.patch('products.storage.create_client')
class MissingSupabaseConfigurationTests(UnmanagedTablesTestCase):
    """SUPABASE_URL / SUPABASE_SECRET_KEY unset, as on the first Render
    deploy: product pages must keep working, without images."""

    @classmethod
    def setUpTestData(cls):
        cls.data = make_catalogue()
        Product.objects.filter(id=cls.data['available'].id).update(
            image_path='products/boxes.png'
        )

    def setUp(self):
        self.client = APIClient()

    def test_product_list_still_works_without_images(self, create_client):
        self.client.force_authenticate(self.data['importer'])

        with self.assertLogs('products.serializers', 'ERROR') as logs:
            response = self.client.get(reverse('product-list'))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()[0]['name'], 'Kraft Boxes')
        self.assertIsNone(response.json()[0]['image'])
        self.assertIn(
            'SUPABASE_URL, SUPABASE_SECRET_KEY', '\n'.join(logs.output)
        )
        create_client.assert_not_called()

    def test_product_details_still_work_without_image(self, create_client):
        self.client.force_authenticate(self.data['importer'])

        with self.assertLogs('products.serializers', 'ERROR'):
            response = self.client.get(
                reverse('product-detail', args=[self.data['available'].id])
            )

        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.json()['image'])

    def test_product_creation_fails_cleanly(self, create_client):
        self.client.force_authenticate(self.data['exporter'])
        before = Product.objects.count()

        with self.assertLogs('products.views', 'ERROR') as logs:
            response = self.client.post(
                reverse('product-list'),
                {
                    'name': 'Boxes',
                    'description': 'Boxes.',
                    'category_id': str(self.data['category'].id),
                    'price': '1.00',
                    'currency': 'USD',
                    'available_quantity': '10',
                    'measurement_unit': 'pcs',
                    'availability': 'Available',
                    'image': make_image_upload(),
                },
                format='multipart',
            )

        self.assertEqual(response.status_code, 500)
        self.assertEqual(Product.objects.count(), before)
        self.assertIn('SUPABASE_URL', '\n'.join(logs.output))
        create_client.assert_not_called()

    def test_system_check_names_missing_variables(self, create_client):
        warnings = check_supabase_storage_settings(None)

        self.assertEqual([w.id for w in warnings], ['products.W001'])
        self.assertIn('SUPABASE_URL, SUPABASE_SECRET_KEY', warnings[0].msg)

    def test_system_check_passes_when_configured(self, create_client):
        with STORAGE_CONFIGURED:
            self.assertEqual(check_supabase_storage_settings(None), [])
