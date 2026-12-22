"""Tests for comparing products (POST /api/v1/products/compare/).

JN-74 (3.2.1) lists the comparison fields approved by the Product Owner;
API_CONTRACTS.md 6.2 documents the endpoint. Supabase Storage is mocked:
the real service is never called.
"""
from decimal import Decimal
from unittest import mock

from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.urls import reverse
from rest_framework.test import APIClient

from .models import Category, Company, Product, Profile
from .tests import (
    STORAGE_CONFIGURED,
    STORAGE_NOT_CONFIGURED,
    UnmanagedTablesTestCase,
    make_catalogue,
    make_user,
)

COMPARE_URL = reverse('product-compare')

# The approved comparison fields (JN-74 3.2.1) plus the product id.
COMPARISON_FIELDS = {
    'id',
    'image',
    'name',
    'category',
    'price',
    'currency',
    'availableQuantity',
    'measurementUnit',
    'availability',
    'exporterName',
}


def make_product(exporter, category, name, **fields):
    values = {
        'description': 'Test product.',
        'price': Decimal('2.00'),
        'currency': 'USD',
        'available_quantity': 100,
        'measurement_unit': 'pcs',
        'is_available': True,
    }
    values.update(fields)
    return Product.objects.create(
        exporter=exporter,
        category=category,
        name=name,
        **values,
    )


@STORAGE_CONFIGURED
@mock.patch('products.storage.create_client')
class ProductComparisonTests(UnmanagedTablesTestCase):
    @classmethod
    def setUpTestData(cls):
        # "Kraft Boxes" (available) and "Old Boxes" (unavailable), both by
        # "Bosphorus Packaging" in "Packaging".
        cls.data = make_catalogue()
        cls.boxes = cls.data['available']
        cls.unavailable = cls.data['unavailable']

        # A second exporter, in a different category.
        other_exporter = make_user('textiles@example.com', 'exporter')
        other_profile = Profile.objects.create(
            user=other_exporter,
            full_name='Ayse Demir',
            role='exporter',
        )
        Company.objects.create(
            profile=other_profile,
            company_name='Anatolia Textiles',
            country='Türkiye',
        )
        cls.cotton = make_product(
            other_exporter,
            Category.objects.create(name='Textiles & Fabrics'),
            'Cotton Fabric',
            price=Decimal('4.20'),
            available_quantity=1200,
            measurement_unit='m',
        )

        # An exporter with a profile but no company, and one with neither.
        no_company = make_user('nocompany@example.com', 'exporter')
        Profile.objects.create(
            user=no_company,
            full_name='No Company Exporter',
            role='exporter',
        )
        cls.hemp = make_product(
            no_company, cls.data['category'], 'Hemp Rope'
        )
        cls.jute = make_product(
            make_user('noprofile@example.com', 'exporter'),
            cls.data['category'],
            'Jute Sacks',
        )

    def setUp(self):
        self.client = APIClient()
        self.client.force_authenticate(self.data['importer'])

    def compare(self, product_ids):
        return self.client.post(
            COMPARE_URL,
            {'product_ids': product_ids},
            format='json',
        )

    def bucket(self, create_client):
        return create_client.return_value.storage.from_.return_value

    # Access

    def test_importer_can_compare_products(self, create_client):
        response = self.compare([self.boxes.id, self.cotton.id])

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [product['id'] for product in response.json()],
            [self.boxes.id, self.cotton.id],
        )

    def test_exporter_cannot_compare_products(self, create_client):
        self.client.force_authenticate(self.data['exporter'])

        response = self.compare([self.boxes.id, self.cotton.id])

        self.assertEqual(response.status_code, 403)
        self.assertEqual(
            response.json(),
            {'detail': 'Only importers can compare products.'},
        )

    def test_signed_out_user_cannot_compare_products(self, create_client):
        self.client.force_authenticate(None)

        response = self.compare([self.boxes.id, self.cotton.id])

        self.assertEqual(response.status_code, 403)

    def test_only_post_is_allowed(self, create_client):
        self.assertEqual(self.client.get(COMPARE_URL).status_code, 405)

    # Comparing available products

    def test_returns_the_approved_comparison_fields(self, create_client):
        response = self.compare([self.cotton.id, self.boxes.id])

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), [
            {
                'id': self.boxes.id,
                'image': None,
                'name': 'Kraft Boxes',
                'category': 'Packaging',
                'price': '0.75',
                'currency': 'USD',
                'availableQuantity': 5000,
                'measurementUnit': 'pcs',
                'availability': 'Available',
                'exporterName': 'Bosphorus Packaging',
            },
            {
                'id': self.cotton.id,
                'image': None,
                'name': 'Cotton Fabric',
                'category': 'Textiles & Fabrics',
                'price': '4.20',
                'currency': 'USD',
                'availableQuantity': 1200,
                'measurementUnit': 'm',
                'availability': 'Available',
                'exporterName': 'Anatolia Textiles',
            },
        ])

    def test_exporter_country_is_not_a_comparison_field(self, create_client):
        # Excluded by the Product Owner decision in JN-74 (3.2.1).
        response = self.compare([self.boxes.id, self.cotton.id])

        for product in response.json():
            self.assertEqual(set(product), COMPARISON_FIELDS)
            self.assertNotIn('exporterCountry', product)
            self.assertNotIn('description', product)

    def test_products_of_different_exporters_and_categories(self, create_client):
        response = self.compare([self.boxes.id, self.cotton.id])

        products = response.json()
        self.assertEqual(
            {product['exporterName'] for product in products},
            {'Bosphorus Packaging', 'Anatolia Textiles'},
        )
        self.assertEqual(
            {product['category'] for product in products},
            {'Packaging', 'Textiles & Fabrics'},
        )

    def test_more_than_two_products_can_be_compared(self, create_client):
        response = self.compare([self.boxes.id, self.cotton.id, self.hemp.id])

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()), 3)

    def test_a_repeated_id_is_returned_once(self, create_client):
        response = self.compare([self.boxes.id, self.cotton.id, self.boxes.id])

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [product['id'] for product in response.json()],
            [self.boxes.id, self.cotton.id],
        )

    def test_queries_do_not_grow_with_the_number_of_products(self, create_client):
        with CaptureQueriesContext(connection) as two:
            self.compare([self.boxes.id, self.cotton.id])

        with CaptureQueriesContext(connection) as four:
            self.compare(
                [self.boxes.id, self.cotton.id, self.hemp.id, self.jute.id]
            )

        self.assertEqual(len(two), len(four))

    # Unavailable and missing products

    def test_unavailable_product_is_not_compared(self, create_client):
        response = self.compare([self.boxes.id, self.unavailable.id])

        self.assertEqual(response.status_code, 404)
        self.assertEqual(
            response.json(),
            {'detail': 'One or more selected products were not found.'},
        )

    def test_product_removed_after_selection_is_not_compared(self, create_client):
        # Deleting a product linked to RFQs marks it unavailable.
        Product.objects.filter(id=self.cotton.id).update(is_available=False)

        response = self.compare([self.boxes.id, self.cotton.id])

        self.assertEqual(response.status_code, 404)

    def test_missing_product_is_not_found(self, create_client):
        response = self.compare([self.boxes.id, 999999])

        self.assertEqual(response.status_code, 404)
        self.assertEqual(
            response.json(),
            {'detail': 'One or more selected products were not found.'},
        )

    # Images

    def test_product_without_image_has_null_image(self, create_client):
        response = self.compare([self.boxes.id, self.cotton.id])

        self.assertEqual(
            [product['image'] for product in response.json()],
            [None, None],
        )
        self.bucket(create_client).create_signed_url.assert_not_called()
        self.bucket(create_client).create_signed_urls.assert_not_called()

    def test_product_image_is_a_signed_url_of_its_image_path(self, create_client):
        bucket = self.bucket(create_client)
        bucket.create_signed_urls.return_value = [{
            'path': 'products/boxes.png',
            'signedURL': 'https://signed.example/boxes',
            'error': None,
        }]
        Product.objects.filter(id=self.boxes.id).update(
            image_path='products/boxes.png'
        )

        response = self.compare([self.boxes.id, self.cotton.id])

        self.assertEqual(
            [product['image'] for product in response.json()],
            ['https://signed.example/boxes', None],
        )
        # The same link as in the product list: the product images bucket,
        # the stored path, valid for one hour.
        create_client.return_value.storage.from_.assert_called_with(
            'product-images'
        )
        bucket.create_signed_urls.assert_called_once_with(
            ['products/boxes.png'], 3600
        )

    def test_comparison_image_matches_the_product_list(self, create_client):
        self.bucket(create_client).create_signed_urls.return_value = [{
            'path': 'products/boxes.png',
            'signedURL': 'https://signed.example/boxes',
            'error': None,
        }]
        Product.objects.filter(id=self.boxes.id).update(
            image_path='products/boxes.png'
        )

        listed = {
            product['id']: product['image']
            for product in self.client.get(reverse('product-list')).json()
        }
        compared = self.compare([self.boxes.id, self.cotton.id]).json()

        for product in compared:
            self.assertEqual(product['image'], listed[product['id']])
        self.assertEqual(listed[self.boxes.id], 'https://signed.example/boxes')

    def test_image_link_failure_returns_null_image(self, create_client):
        self.bucket(create_client).create_signed_urls.side_effect = (
            RuntimeError('storage down')
        )
        Product.objects.filter(id=self.boxes.id).update(
            image_path='products/boxes.png'
        )

        with self.assertLogs('products.serializers', level='ERROR'):
            response = self.compare([self.boxes.id, self.cotton.id])

        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.json()[0]['image'])

    # Exporters without a company

    def test_exporter_without_company_has_null_exporter_name(self, create_client):
        response = self.compare([self.boxes.id, self.hemp.id, self.jute.id])

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            {
                product['name']: product['exporterName']
                for product in response.json()
            },
            {
                'Kraft Boxes': 'Bosphorus Packaging',
                'Hemp Rope': None,
                'Jute Sacks': None,
            },
        )

    # Invalid input

    def test_product_ids_are_required(self, create_client):
        response = self.client.post(COMPARE_URL, {}, format='json')

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json(),
            {'product_ids': ['This field is required.']},
        )

    def test_at_least_two_different_products_are_required(self, create_client):
        for product_ids in ([self.boxes.id], [self.boxes.id, self.boxes.id]):
            with self.subTest(product_ids=product_ids):
                response = self.compare(product_ids)

                self.assertEqual(response.status_code, 400)
                self.assertEqual(response.json(), {
                    'product_ids': [
                        'Select at least two different products to compare.'
                    ]
                })

    def test_invalid_product_ids_are_rejected(self, create_client):
        invalid_values = [
            [],
            None,
            'abc',
            self.boxes.id,
            {'id': self.boxes.id},
            [self.boxes.id, 'abc'],
            [self.boxes.id, 0],
            [self.boxes.id, -1],
            [self.boxes.id, 1.5],
            [self.boxes.id, None],
            [self.boxes.id, 2 ** 63],
        ]

        for product_ids in invalid_values:
            with self.subTest(product_ids=product_ids):
                response = self.compare(product_ids)

                self.assertEqual(response.status_code, 400)
                self.assertIn('product_ids', response.json())


@STORAGE_NOT_CONFIGURED
class ProductComparisonWithoutStorageTests(UnmanagedTablesTestCase):
    @classmethod
    def setUpTestData(cls):
        cls.data = make_catalogue()
        cls.other = make_product(
            cls.data['exporter'], cls.data['category'], 'Paper Bags'
        )

    def test_images_are_null_when_storage_is_not_configured(self):
        Product.objects.filter(id=self.data['available'].id).update(
            image_path='products/boxes.png'
        )
        client = APIClient()
        client.force_authenticate(self.data['importer'])

        with self.assertLogs('products.serializers', level='ERROR'):
            response = client.post(
                COMPARE_URL,
                {'product_ids': [self.data['available'].id, self.other.id]},
                format='json',
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [product['image'] for product in response.json()],
            [None, None],
        )
