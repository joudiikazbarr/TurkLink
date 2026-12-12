from decimal import Decimal
from unittest import mock

from django.contrib.auth import get_user_model
from django.db import connection
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from .models import Category, Company, Product, ProductImage, Profile

User = get_user_model()

# These models are managed=False (the tables live in Supabase), so Django
# does not create them in the test database. Create them for the tests.
UNMANAGED_MODELS = [Profile, Company, Category, Product, ProductImage]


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


@mock.patch('products.serializers.create_client')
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
            company=cls.company,
            category=category,
            name='Premium Cotton Fabric',
            description='Combed Turkish cotton fabric.',
            price=Decimal('4.80'),
            currency='USD',
            available_quantity=12000,
            measurement_unit='meters',
            is_available=True,
        )
        ProductImage.objects.create(
            product=cls.product,
            storage_path='products/first.jpg',
        )
        ProductImage.objects.create(
            product=cls.product,
            storage_path='products/second.jpg',
        )

        cls.unavailable_product = Product.objects.create(
            company=cls.company,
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
            company=company,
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
        ProductImage.objects.filter(product=self.product).delete()
        self.client.force_authenticate(self.importer)

        response = self.client.get(self.detail_url(self.product.id))

        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.json()['image'])
        create_client.assert_not_called()

    def test_product_and_exporter_are_loaded_in_one_query(self, create_client):
        self.mock_signed_url(create_client)
        self.client.force_authenticate(self.importer)

        # 1: product + category + company + profile + user (select_related)
        # 2: the product's first image
        with self.assertNumQueries(2):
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
