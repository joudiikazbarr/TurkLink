"""Individual importers (Option A), the conversation list (PO decision E1),
read markers and unread counts (N10).

The users are registered through the real registration API, so importers
have no profile and no company, exactly as in production.
"""
import datetime

from django.contrib.auth import get_user_model
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APIClient

from .models import Category, Conversation, ConversationAttachmentPreview, Message
from .test_attachments import PDF, FakeStorage, create_preview_table, upload
from .test_messages import MessagingTestCase, make_member, make_message
from unittest import mock

User = get_user_model()

LIST_URL = '/api/v1/conversations/'
UNREAD_URL = '/api/v1/conversations/unread-count/'
PASSWORD = 'Str0ng-local-test-pass!'


def read_url(conversation_id):
    return f'/api/v1/conversations/{conversation_id}/read/'


def messages_url(conversation_id):
    return f'/api/v1/conversations/{conversation_id}/messages/'


class IndividualImporterTestCase(MessagingTestCase):
    """Adds two importers registered through the API (individuals), a
    product of the exporter and a third exporter without a company."""

    @classmethod
    def setUpTestData(cls):
        super().setUpTestData()
        cls.category = Category.objects.create(name='Textiles & Fabrics')

        client = APIClient()
        for email, name in (
            ('ayse@example.com', 'Ayse Kaya'),
            ('omar@example.com', 'Omar Haddad'),
        ):
            response = client.post('/api/v1/auth/register/', {
                'full_name': name,
                'email': email,
                'password': PASSWORD,
                'role': 'importer',
            }, format='json')
            assert response.status_code == 201, response.content

        cls.ayse = User.objects.get(email='ayse@example.com')
        cls.omar = User.objects.get(email='omar@example.com')
        cls.lone_exporter = User.objects.create_user(
            username='lone@example.com', email='lone@example.com',
            password='unused', role='exporter',
        )

        from .models import Product
        cls.product = Product.objects.create(
            exporter=cls.exporter, category=cls.category, name='Cotton Fabric',
            description='Cotton.', price='5.00', currency='USD',
            available_quantity=100, measurement_unit='m', is_available=True,
        )

    def as_user(self, user):
        client = APIClient()
        client.force_login(user)
        return client

    def start(self, user):
        return self.as_user(user).post(
            LIST_URL, {'product_id': self.product.id}, format='json'
        )

    def send(self, user, conversation_id, text):
        return self.as_user(user).post(
            messages_url(conversation_id), {'message_text': text}, format='json'
        )


class IndividualImporterFlowTests(IndividualImporterTestCase):

    def test_registered_importer_has_no_profile_or_company(self):
        self.assertFalse(hasattr(self.ayse, 'profile'))

    def test_full_flow_price_request_chat_and_exporter_reply(self):
        price_request = self.as_user(self.ayse).post('/api/v1/price-requests/', {
            'product_id': self.product.id, 'quantity': 25,
        }, format='json')
        self.assertEqual(price_request.status_code, 201)

        received = self.as_user(self.exporter).get('/api/v1/price-requests/received/')
        item = next(i for i in received.json() if i['id'] == price_request.json()['id'])
        self.assertEqual(item['importer_name'], 'Ayse Kaya')
        self.assertNotIn('ayse@example.com', str(received.json()))

        started = self.start(self.ayse)
        self.assertEqual(started.status_code, 201)
        conversation_id = started.json()['id']

        sent = self.send(self.ayse, conversation_id, 'Hello, is 25 m possible?')
        self.assertEqual(sent.status_code, 201)
        self.assertEqual(sent.json()['sender_name'], 'Ayse Kaya')
        self.assertEqual(sent.json()['sender_role'], 'importer')
        self.assertEqual(sent.json()['sender_id'], self.ayse.id)

        reply = self.send(self.exporter, conversation_id, 'Yes, it is.')
        self.assertEqual(reply.status_code, 201)
        self.assertEqual(reply.json()['sender_name'], 'Anatolia Textiles')

        thread = self.as_user(self.ayse).get(messages_url(conversation_id)).json()
        self.assertEqual(
            [(m['sender_role'], m['sender_name'], m['message_text']) for m in thread],
            [('importer', 'Ayse Kaya', 'Hello, is 25 m possible?'),
             ('exporter', 'Anatolia Textiles', 'Yes, it is.')],
        )
        self.assertNotIn('ayse@example.com', str(thread))

        message = Message.objects.get(id=sent.json()['id'])
        self.assertEqual(message.sender_user, self.ayse)
        self.assertIsNone(message.sender_company)

    @override_settings(
        SUPABASE_URL='https://test-project.supabase.co',
        SUPABASE_SECRET_KEY='sb_secret_fake_value_for_tests',
    )
    def test_individual_importer_saves_a_private_attachment_preview(self):
        create_preview_table()
        storage = FakeStorage()
        conversation_id = self.start(self.ayse).json()['id']

        with mock.patch('products.storage.create_client', return_value=storage):
            response = self.as_user(self.ayse).post(
                f'/api/v1/conversations/{conversation_id}/attachments/',
                {'file': upload('Spec.pdf', PDF)}, format='multipart',
            )

        self.assertEqual(response.status_code, 201)
        preview = ConversationAttachmentPreview.objects.get(id=response.json()['id'])
        self.assertEqual(preview.uploader_user, self.ayse)
        self.assertIsNone(preview.uploader_company)
        self.assertTrue(preview.storage_path.startswith(
            f'conversations/{conversation_id}/{self.ayse.id}/'
        ))
        # Preview-only: no message, and the exporter never sees it.
        self.assertEqual(Message.objects.filter(conversation_id=conversation_id).count(), 0)
        exporter_view = self.as_user(self.exporter).get(messages_url(conversation_id))
        self.assertEqual(exporter_view.json(), [])


class IsolationTests(IndividualImporterTestCase):
    """Nobody but the two participants reaches a conversation (404), and
    a company can only take part on its own side."""

    def setUp(self):
        super().setUp()
        self.ayse_conversation = Conversation.objects.get(id=self.start(self.ayse).json()['id'])
        self.send(self.ayse, self.ayse_conversation.id, 'Private question')

    def test_non_participants_get_404_everywhere(self):
        message_id = self.ayse_conversation.messages.get().id
        for user in (self.omar, self.importer, self.other_exporter, self.lone_exporter):
            client = self.as_user(user)
            with self.subTest(user=user.email):
                cid = self.ayse_conversation.id
                self.assertEqual(client.get(messages_url(cid)).status_code, 404)
                self.assertEqual(client.post(
                    messages_url(cid), {'message_text': 'x'}, format='json'
                ).status_code, 404)
                self.assertEqual(client.post(
                    read_url(cid), {'last_read_message_id': message_id}, format='json'
                ).status_code, 404)
                self.assertEqual(client.post(
                    f'/api/v1/conversations/{cid}/attachments/', {}, format='multipart'
                ).status_code, 404)
                listed = [c['id'] for c in client.get(LIST_URL).json()]
                self.assertNotIn(cid, listed)
        self.assertEqual(self.ayse_conversation.messages.count(), 1)

    def test_exporter_cannot_reach_a_conversation_through_the_importer_side(self):
        # A legacy row whose importer company is an exporter's company
        # (not possible through the API) is still not the exporter's.
        odd = Conversation.objects.create(
            importer_company=self.other_exporter_company,
            exporter_company=self.exporter_company,
        )
        client = self.as_user(self.other_exporter)

        self.assertEqual(client.get(messages_url(odd.id)).status_code, 404)
        self.assertNotIn(odd.id, [c['id'] for c in client.get(LIST_URL).json()])

    def test_exporter_cannot_start_a_conversation(self):
        response = self.as_user(self.exporter).post(
            LIST_URL, {'product_id': self.product.id}, format='json'
        )
        self.assertEqual(response.status_code, 403)

    def test_signed_out_user_is_refused(self):
        client = APIClient()
        for method, url in (('get', LIST_URL), ('get', UNREAD_URL),
                            ('post', read_url(self.ayse_conversation.id))):
            with self.subTest(url=url):
                self.assertIn(getattr(client, method)(url).status_code, (401, 403))

    def test_csrf_is_enforced_for_read_markers(self):
        client = APIClient(enforce_csrf_checks=True)
        client.login(username='ayse@example.com', password=PASSWORD)
        message_id = self.ayse_conversation.messages.get().id

        response = client.post(
            read_url(self.ayse_conversation.id),
            {'last_read_message_id': message_id}, format='json',
        )

        self.assertEqual(response.status_code, 403)


class ConversationListTests(IndividualImporterTestCase):

    def test_list_items_have_only_the_e3_fields(self):
        conversation_id = self.start(self.ayse).json()['id']
        self.send(self.ayse, conversation_id, 'Hi')

        for user, name, role in ((self.ayse, 'Anatolia Textiles', 'exporter'),
                                 (self.exporter, 'Ayse Kaya', 'importer')):
            with self.subTest(user=user.email):
                item = next(c for c in self.as_user(user).get(LIST_URL).json()
                            if c['id'] == conversation_id)
                self.assertEqual(set(item), {
                    'id', 'counterpart_name', 'counterpart_role', 'product_id',
                    'product_name', 'last_activity_at', 'unread_count',
                })
                self.assertEqual(item['counterpart_name'], name)
                self.assertEqual(item['counterpart_role'], role)
                self.assertEqual(item['product_name'], 'Cotton Fabric')
                # No message preview (E3).
                self.assertNotIn('Hi', [str(v) for v in item.values()])

    def test_importer_sees_only_own_conversations_newest_first(self):
        # The legacy importer (with a company) has 2 conversations from the
        # fixtures; the conversation with messages is the most recent.
        Conversation.objects.filter(id=self.conversation.id).update(
            updated_at=datetime.datetime(2026, 12, 11, tzinfo=datetime.timezone.utc)
        )
        Conversation.objects.filter(id=self.empty_conversation.id).update(
            updated_at=datetime.datetime(2026, 12, 9, tzinfo=datetime.timezone.utc)
        )

        listed = self.as_user(self.importer).get(LIST_URL).json()

        self.assertEqual([c['id'] for c in listed],
                         [self.conversation.id, self.empty_conversation.id])
        self.assertEqual(listed[0]['counterpart_name'], 'Anatolia Textiles')
        self.assertIsNone(listed[0]['product_name'])

    def test_exporter_sees_conversations_of_its_company_only(self):
        listed = {c['id'] for c in self.as_user(self.exporter).get(LIST_URL).json()}

        self.assertEqual(listed, {self.conversation.id, self.other_conversation.id})

    def test_exporter_without_company_has_an_empty_list(self):
        response = self.as_user(self.lone_exporter).get(LIST_URL)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), [])

    def test_list_uses_a_constant_number_of_queries(self):
        from django.db import connection
        from django.test.utils import CaptureQueriesContext

        client = self.as_user(self.exporter)

        def count_queries():
            with CaptureQueriesContext(connection) as ctx:
                response = client.get(LIST_URL)
            return len(ctx.captured_queries), len(response.json())

        before = count_queries()
        for user in (self.ayse, self.omar):
            cid = self.start(user).json()['id']
            self.send(user, cid, 'Hello')
        after = count_queries()

        # Session, user, the exporter's profile and company, and one query
        # for the list with names, products and unread counts.
        self.assertEqual((before, after), ((5, 2), (5, 4)))


class UnreadCountTests(IndividualImporterTestCase):

    def setUp(self):
        super().setUp()
        self.cid = self.start(self.ayse).json()['id']

    def unread(self, user):
        return self.as_user(user).get(UNREAD_URL).json()['unread_count']

    def listed_unread(self, user, conversation_id):
        return next(c['unread_count'] for c in self.as_user(user).get(LIST_URL).json()
                    if c['id'] == conversation_id)

    def test_messages_from_the_other_side_are_unread_until_read(self):
        first = self.send(self.ayse, self.cid, 'One').json()
        self.send(self.ayse, self.cid, 'Two')

        # Own messages are never unread.
        self.assertEqual(self.unread(self.ayse), 0)
        self.assertEqual(self.listed_unread(self.exporter, self.cid), 2)

        read = self.as_user(self.exporter).post(
            read_url(self.cid), {'last_read_message_id': first['id']}, format='json'
        )
        self.assertEqual(read.status_code, 200)
        self.assertEqual(read.json(), {'conversation_id': self.cid, 'unread_count': 1})
        self.assertEqual(self.listed_unread(self.exporter, self.cid), 1)

        reply = self.send(self.exporter, self.cid, 'Answer').json()
        self.assertEqual(self.unread(self.ayse), 1)
        self.as_user(self.ayse).post(
            read_url(self.cid), {'last_read_message_id': reply['id']}, format='json'
        )
        self.assertEqual(self.unread(self.ayse), 0)

    def test_total_counts_all_own_conversations(self):
        self.send(self.ayse, self.cid, 'From Ayse')
        omar_cid = self.start(self.omar).json()['id']
        self.send(self.omar, omar_cid, 'From Omar')
        self.send(self.omar, omar_cid, 'Again')

        # The exporter also has the fixture conversations: their importer
        # messages (2 + 1) count as unread too, since no marker is set.
        self.assertEqual(self.unread(self.exporter), 1 + 2 + 3)
        self.assertEqual(self.unread(self.other_exporter), 0)
        self.assertEqual(self.unread(self.omar), 0)

    def test_marker_only_moves_forward(self):
        first = self.send(self.ayse, self.cid, 'One').json()
        second = self.send(self.ayse, self.cid, 'Two').json()
        client = self.as_user(self.exporter)

        client.post(read_url(self.cid), {'last_read_message_id': second['id']}, format='json')
        client.post(read_url(self.cid), {'last_read_message_id': first['id']}, format='json')

        conversation = Conversation.objects.get(id=self.cid)
        self.assertEqual(conversation.exporter_last_read_message_id, second['id'])
        # The other side's marker is untouched (no read receipts).
        self.assertIsNone(conversation.importer_last_read_message_id)
        self.assertEqual(self.listed_unread(self.exporter, self.cid), 0)

    def test_marker_must_be_a_message_of_this_conversation(self):
        other = make_message(self.other_conversation, self.other_importer_company, 'x', 2)

        for body in ({'last_read_message_id': other.id}, {'last_read_message_id': 0},
                     {'last_read_message_id': 'abc'}, {}):
            with self.subTest(body=body):
                response = self.as_user(self.ayse).post(read_url(self.cid), body, format='json')
                self.assertEqual(response.status_code, 400)

    def test_attachment_previews_never_count_as_unread(self):
        create_preview_table()
        ConversationAttachmentPreview.objects.create(
            conversation_id=self.cid, uploader_user=self.ayse, file_name='a.pdf',
            storage_path='conversations/x/y/a.pdf', file_type='application/pdf',
            file_size=10,
        )

        self.assertEqual(self.listed_unread(self.exporter, self.cid), 0)

    def test_read_response_never_shows_the_other_sides_marker(self):
        message = self.send(self.exporter, self.cid, 'Hi').json()

        response = self.as_user(self.ayse).post(
            read_url(self.cid), {'last_read_message_id': message['id']}, format='json'
        )

        self.assertNotIn('exporter_last_read_message_id', response.json())
        self.assertNotIn('importer_last_read_message_id', response.json())
