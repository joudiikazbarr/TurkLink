"""Tests for sending and retrieving text messages in a conversation.

POST /api/v1/conversations/                             (API_CONTRACTS.md 9.2)
GET  /api/v1/conversations/{conversation_id}/messages/  (API_CONTRACTS.md 9.3)
POST /api/v1/conversations/{conversation_id}/messages/  (API_CONTRACTS.md 9.4)
"""
import datetime
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db import connection
from django.test import TestCase
from django.test.utils import CaptureQueriesContext
from django.urls import reverse
from django.utils.dateparse import parse_datetime
from rest_framework.test import APIClient

from .models import RFQ, Category, Company, Conversation, Message, Product, Profile

User = get_user_model()

# These models are managed=False (the tables live in Supabase), so Django
# does not create them in the test database. Create them for the tests.
UNMANAGED_MODELS = [Profile, Company, Category, Product, RFQ, Conversation, Message]

# The check on the conversations table in database/erd/turklink_erd.dbml.
CONVERSATION_TABLE_CHECK = (
    "ALTER TABLE conversations ADD CONSTRAINT conversations_participants_check "
    "CHECK (importer_company_id <> exporter_company_id)"
)

START = datetime.datetime(2026, 12, 10, 9, 0, tzinfo=datetime.timezone.utc)


def create_unmanaged_tables():
    existing = set(connection.introspection.table_names())

    with connection.schema_editor() as editor:
        for model in UNMANAGED_MODELS:
            if model._meta.db_table not in existing:
                editor.create_model(model)
                if model is Conversation:
                    editor.execute(CONVERSATION_TABLE_CHECK)


def make_member(email, role, company_name, full_name=''):
    # Registration saves the Full Name in first_name.
    user = User.objects.create_user(
        username=email,
        email=email,
        password='unused-in-these-tests',
        role=role,
        first_name=full_name,
    )
    profile = Profile.objects.create(user=user, role=role)
    company = Company.objects.create(profile=profile, company_name=company_name)
    return user, company


def make_message(conversation, sender_company, text, minutes):
    message = Message.objects.create(
        conversation=conversation,
        sender_company=sender_company,
        message_text=text,
    )
    Message.objects.filter(pk=message.pk).update(
        created_at=START + datetime.timedelta(minutes=minutes)
    )
    return message


def messages_url(conversation_id):
    return reverse('conversation-messages', args=[conversation_id])


class MessagingTestCase(TestCase):
    @classmethod
    def setUpClass(cls):
        create_unmanaged_tables()
        super().setUpClass()

    @classmethod
    def setUpTestData(cls):
        cls.importer, cls.importer_company = make_member(
            'importer@example.com', 'importer', 'Marmara Home Imports',
            full_name='Aylin Demir',
        )
        cls.exporter, cls.exporter_company = make_member(
            'exporter@example.com', 'exporter', 'Anatolia Textiles'
        )
        cls.other_importer, cls.other_importer_company = make_member(
            'other-importer@example.com', 'importer', 'Northstar Trading'
        )
        cls.other_exporter, cls.other_exporter_company = make_member(
            'other-exporter@example.com', 'exporter', 'Bosphorus Packaging'
        )

        cls.conversation = Conversation.objects.create(
            importer_company=cls.importer_company,
            exporter_company=cls.exporter_company,
        )
        cls.other_conversation = Conversation.objects.create(
            importer_company=cls.other_importer_company,
            exporter_company=cls.exporter_company,
        )
        cls.empty_conversation = Conversation.objects.create(
            importer_company=cls.importer_company,
            exporter_company=cls.other_exporter_company,
        )

        # Created out of order on purpose: the list must follow sent time.
        cls.reply = make_message(
            cls.conversation, cls.exporter_company,
            'Hi! How can we help?', minutes=5,
        )
        cls.hello = make_message(
            cls.conversation, cls.importer_company, 'Hello', minutes=0,
        )
        cls.follow_up = make_message(
            cls.conversation, cls.importer_company,
            'Do you ship to Izmir?', minutes=9,
        )
        cls.other_message = make_message(
            cls.other_conversation, cls.other_importer_company,
            'Message in another conversation', minutes=1,
        )

    def setUp(self):
        self.client = APIClient()

    def get_messages(self, user, conversation_id):
        self.client.force_login(user)
        return self.client.get(messages_url(conversation_id))

    def send(self, user, conversation_id, payload):
        self.client.force_login(user)
        return self.client.post(messages_url(conversation_id), payload, format='json')

    def assertNoMessageSaved(self):
        self.assertEqual(Message.objects.count(), 4)

    def set_conversation_updated_at(self, value):
        Conversation.objects.filter(id=self.conversation.id).update(updated_at=value)

    def conversation_updated_at(self):
        return Conversation.objects.get(id=self.conversation.id).updated_at


class RetrieveMessagesTests(MessagingTestCase):
    def test_participant_gets_the_conversation_messages_oldest_first(self):
        response = self.get_messages(self.importer, self.conversation.id)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [m['id'] for m in response.json()],
            [self.hello.id, self.reply.id, self.follow_up.id],
        )

    def test_message_has_the_jn67_fields(self):
        response = self.get_messages(self.importer, self.conversation.id)
        hello, reply = response.json()[:2]

        self.assertEqual(parse_datetime(hello.pop('sent_at')), START)
        self.assertEqual(hello, {
            'id': self.hello.id,
            'conversation_id': self.conversation.id,
            'message_text': 'Hello',
            'sender_id': self.importer.id,
            # An importer is shown by their Full Name (Option A, PO R3),
            # also in conversations saved before Option A, by company.
            'sender_name': 'Aylin Demir',
            'sender_role': 'importer',
        })
        # The sender role tells sent and received messages apart. sender_id
        # is the sender's user id.
        self.assertEqual(reply['sender_id'], self.exporter.id)
        self.assertEqual(reply['sender_name'], 'Anatolia Textiles')
        self.assertEqual(reply['sender_role'], 'exporter')

    def test_both_participants_see_the_same_messages(self):
        importer_view = self.get_messages(self.importer, self.conversation.id)
        exporter_view = self.get_messages(self.exporter, self.conversation.id)

        self.assertEqual(exporter_view.status_code, 200)
        self.assertEqual(importer_view.json(), exporter_view.json())

    def test_messages_from_other_conversations_are_not_included(self):
        response = self.get_messages(self.exporter, self.conversation.id)

        self.assertNotIn(self.other_message.id, [m['id'] for m in response.json()])

    def test_conversation_without_messages_returns_an_empty_list(self):
        response = self.get_messages(self.importer, self.empty_conversation.id)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), [])

    def test_non_participants_cannot_read_the_conversation(self):
        for user in (self.other_importer, self.other_exporter):
            with self.subTest(user=user.email):
                response = self.get_messages(user, self.conversation.id)

                self.assertEqual(response.status_code, 404)
                self.assertEqual(
                    response.json(), {'detail': 'Conversation not found.'}
                )

    def test_unknown_conversation_returns_404(self):
        response = self.get_messages(self.importer, 999999)

        self.assertEqual(response.status_code, 404)

    def test_user_without_company_cannot_read_messages(self):
        user = User.objects.create_user(
            username='no-company@example.com',
            email='no-company@example.com',
            password='unused-in-these-tests',
            role='importer',
        )

        response = self.get_messages(user, self.conversation.id)

        self.assertEqual(response.status_code, 404)

    def test_signed_out_user_cannot_read_messages(self):
        response = self.client.get(messages_url(self.conversation.id))

        self.assertEqual(response.status_code, 403)

    def test_query_count_does_not_grow_with_the_number_of_messages(self):
        self.client.force_login(self.importer)
        with CaptureQueriesContext(connection) as three_messages:
            self.client.get(messages_url(self.conversation.id))

        self.client.force_login(self.other_importer)
        with CaptureQueriesContext(connection) as one_message:
            self.client.get(messages_url(self.other_conversation.id))

        self.assertEqual(len(three_messages), len(one_message))


class SendMessageTests(MessagingTestCase):
    def test_importer_sends_a_message(self):
        response = self.send(
            self.importer, self.conversation.id, {'message_text': 'Can you send a quote?'}
        )

        self.assertEqual(response.status_code, 201)
        body = response.json()
        self.assertIsNotNone(parse_datetime(body.pop('sent_at')))
        message = Message.objects.get(id=body['id'])
        self.assertEqual(body, {
            'id': message.id,
            'conversation_id': self.conversation.id,
            'message_text': 'Can you send a quote?',
            'sender_id': self.importer.id,
            'sender_name': 'Aylin Demir',
            'sender_role': 'importer',
        })
        self.assertEqual(message.conversation_id, self.conversation.id)
        self.assertEqual(message.sender_user_id, self.importer.id)
        # An importer who has a company keeps it on the message too.
        self.assertEqual(message.sender_company_id, self.importer_company.id)

    def test_exporter_replies_in_the_conversation(self):
        response = self.send(
            self.exporter, self.conversation.id, {'message_text': 'Yes, we do.'}
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['sender_id'], self.exporter.id)
        self.assertEqual(response.json()['sender_role'], 'exporter')
        self.assertEqual(response.json()['sender_name'], 'Anatolia Textiles')
        message = Message.objects.get(id=response.json()['id'])
        self.assertEqual(message.sender_user_id, self.exporter.id)
        self.assertEqual(message.sender_company_id, self.exporter_company.id)

    def test_sent_message_is_saved_and_received_by_the_other_participant(self):
        sent = self.send(
            self.importer, self.conversation.id, {'message_text': 'New message'}
        ).json()

        # The Exporter opens the conversation, and it is reopened later.
        for user in (self.exporter, self.importer):
            with self.subTest(user=user.email):
                messages = self.get_messages(user, self.conversation.id).json()

                self.assertEqual(messages[-1], sent)

    def test_message_text_is_trimmed(self):
        response = self.send(
            self.importer, self.conversation.id, {'message_text': '   Hello again  '}
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['message_text'], 'Hello again')

    def test_empty_message_is_refused(self):
        for payload in ({'message_text': ''}, {'message_text': '   '}, {}):
            with self.subTest(payload=payload):
                response = self.send(self.importer, self.conversation.id, payload)

                self.assertEqual(response.status_code, 400)
                self.assertIn('message_text', response.json())
                self.assertNoMessageSaved()

    def test_sender_cannot_be_changed_in_the_request(self):
        response = self.send(
            self.importer,
            self.conversation.id,
            {
                'message_text': 'Sent as myself',
                'sender_id': self.exporter_company.id,
                'sender_company_id': self.exporter_company.id,
                'sender_company': self.exporter_company.id,
                'conversation_id': self.other_conversation.id,
            },
        )

        self.assertEqual(response.status_code, 201)
        message = Message.objects.get(id=response.json()['id'])
        self.assertEqual(message.sender_company_id, self.importer_company.id)
        self.assertEqual(message.conversation_id, self.conversation.id)

    def test_non_participants_cannot_send(self):
        for user in (self.other_importer, self.other_exporter):
            with self.subTest(user=user.email):
                response = self.send(
                    user, self.conversation.id, {'message_text': 'Intruder'}
                )

                self.assertEqual(response.status_code, 404)
                self.assertNoMessageSaved()

    def test_cannot_send_to_an_unknown_conversation(self):
        response = self.send(self.importer, 999999, {'message_text': 'Hello'})

        self.assertEqual(response.status_code, 404)
        self.assertNoMessageSaved()

    def test_signed_out_user_cannot_send(self):
        response = self.client.post(
            messages_url(self.conversation.id),
            {'message_text': 'Hello'},
            format='json',
        )

        self.assertEqual(response.status_code, 403)
        self.assertNoMessageSaved()

    def test_sending_without_csrf_token_is_rejected(self):
        client = APIClient(enforce_csrf_checks=True)
        client.force_login(self.importer)

        response = client.post(
            messages_url(self.conversation.id),
            {'message_text': 'Hello'},
            format='json',
        )

        self.assertEqual(response.status_code, 403)
        self.assertNoMessageSaved()


class MessageLengthTests(MessagingTestCase):
    """Product Owner decision: at most 1024 characters, counted after
    surrounding whitespace is removed."""

    def test_message_of_exactly_1024_characters_is_accepted(self):
        text = 'a' * 1024

        response = self.send(self.importer, self.conversation.id, {'message_text': text})

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['message_text'], text)
        self.assertEqual(
            len(Message.objects.get(id=response.json()['id']).message_text), 1024
        )

    def test_message_of_1025_characters_is_refused(self):
        response = self.send(
            self.importer, self.conversation.id, {'message_text': 'a' * 1025}
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json(),
            {'message_text': ['Ensure this field has no more than 1024 characters.']},
        )
        self.assertNoMessageSaved()

    def test_length_is_counted_after_trimming_surrounding_whitespace(self):
        text = 'a' * 1024

        response = self.send(
            self.importer, self.conversation.id, {'message_text': f'  \n {text} \t '}
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['message_text'], text)


class ConversationActivityTests(MessagingTestCase):
    """Sending a message updates the conversation's updated_at, so a
    conversation list can show the most recent activity first."""

    OLD = datetime.datetime(2000, 1, 1, tzinfo=datetime.timezone.utc)

    def setUp(self):
        super().setUp()
        self.set_conversation_updated_at(self.OLD)

    def test_sending_a_message_updates_the_conversation(self):
        response = self.send(
            self.exporter, self.conversation.id, {'message_text': 'Quote attached soon.'}
        )

        self.assertEqual(response.status_code, 201)
        message = Message.objects.get(id=response.json()['id'])
        updated_at = self.conversation_updated_at()
        self.assertGreater(updated_at, self.OLD)
        self.assertEqual(updated_at, message.created_at)

    def test_sending_does_not_update_other_conversations(self):
        Conversation.objects.filter(id=self.empty_conversation.id).update(updated_at=self.OLD)

        self.send(self.importer, self.conversation.id, {'message_text': 'Hello'})

        self.assertEqual(
            Conversation.objects.get(id=self.empty_conversation.id).updated_at, self.OLD
        )

    def test_refused_message_does_not_update_the_conversation(self):
        for payload in ({'message_text': 'a' * 1025}, {'message_text': '   '}, {}):
            with self.subTest(payload=payload):
                response = self.send(self.importer, self.conversation.id, payload)

                self.assertEqual(response.status_code, 400)
                self.assertEqual(self.conversation_updated_at(), self.OLD)

    def test_non_participant_request_does_not_update_the_conversation(self):
        response = self.send(
            self.other_exporter, self.conversation.id, {'message_text': 'Intrusion'}
        )

        self.assertEqual(response.status_code, 404)
        self.assertEqual(self.conversation_updated_at(), self.OLD)

    def test_reading_messages_does_not_update_the_conversation(self):
        response = self.get_messages(self.importer, self.conversation.id)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.conversation_updated_at(), self.OLD)


class StartConversationThenMessageTests(MessagingTestCase):
    """A conversation started with POST /api/v1/conversations/ is used
    for messages straight away."""

    @classmethod
    def setUpTestData(cls):
        super().setUpTestData()
        category = Category.objects.create(name='Packaging')
        cls.product = Product.objects.create(
            exporter=cls.other_exporter,
            category=category,
            name='Kraft Boxes',
            description='Kraft Boxes for testing.',
            price=Decimal('10.00'),
            currency='USD',
            available_quantity=Decimal('1000'),
            measurement_unit='pieces',
            is_available=True,
        )

    def test_importer_starts_a_conversation_and_sends_the_first_message(self):
        self.client.force_login(self.other_importer)

        started = self.client.post(
            '/api/v1/conversations/', {'product_id': self.product.id}, format='json'
        )

        self.assertEqual(started.status_code, 201)
        conversation_id = started.json()['id']
        self.assertEqual(started.json()['importer_id'], self.other_importer.id)
        self.assertEqual(
            started.json()['exporter_company_id'], self.other_exporter_company.id
        )

        sent = self.send(self.other_importer, conversation_id, {'message_text': 'Hello'})
        self.assertEqual(sent.status_code, 201)
        self.assertEqual(
            [m['message_text'] for m in self.get_messages(
                self.other_exporter, conversation_id
            ).json()],
            ['Hello'],
        )
