"""Tests for sending and retrieving chat attachments (JN-81).

POST /api/v1/conversations/{conversation_id}/attachments/  (API_CONTRACTS.md 10.1)
POST /api/v1/conversations/{conversation_id}/messages/     (API_CONTRACTS.md 10.2)
GET  /api/v1/conversations/{conversation_id}/messages/     (API_CONTRACTS.md 9.3)

Supabase Storage is replaced by an in-memory one; the real service is
never called.
"""
import io
from unittest import mock

from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import connection
from django.test import override_settings
from django.test.utils import CaptureQueriesContext
from django.urls import reverse
from PIL import Image
from rest_framework.test import APIClient

from .models import Message, MessageAttachment
from .test_messages import START, MessagingTestCase, messages_url

MAX_SIZE = 5 * 1024 * 1024
PDF = b'%PDF-1.4\n%%EOF\n'


def image_bytes(image_format):
    buffer = io.BytesIO()
    Image.new('RGB', (4, 4), 'red').save(buffer, image_format)
    return buffer.getvalue()


def upload(name, content, content_type='application/octet-stream'):
    return SimpleUploadedFile(name, content, content_type=content_type)


def attachments_url(conversation_id):
    return reverse('conversation-attachments', args=[conversation_id])


class FakeStorage:
    """The parts of the Supabase client the chat attachments use."""

    def __init__(self):
        self.files = {}
        self.buckets = set()
        self.fail_upload_number = None
        self.uploads = 0
        self.sign_calls = []
        self.missing = set()

    @property
    def storage(self):
        return self

    def from_(self, bucket):
        self.buckets.add(bucket)
        return self

    def upload(self, path, content, options):
        self.uploads += 1
        if self.uploads == self.fail_upload_number:
            raise RuntimeError('storage down')
        self.files[path] = (content, options['content-type'])

    def remove(self, paths):
        for path in paths:
            del self.files[path]

    def create_signed_urls(self, paths, expires_in):
        self.sign_calls.append((list(paths), expires_in))
        return [
            {'error': 'Not found', 'path': path, 'signedURL': None}
            if path in self.missing
            else {'error': None, 'path': path, 'signedURL': f'https://signed/{path}'}
            for path in paths
        ]


@override_settings(
    SUPABASE_URL='https://test-project.supabase.co',
    SUPABASE_SECRET_KEY='sb_secret_fake_value_for_tests',
)
class AttachmentTestCase(MessagingTestCase):
    def setUp(self):
        super().setUp()
        self.storage = FakeStorage()
        patcher = mock.patch(
            'products.storage.create_client', return_value=self.storage
        )
        patcher.start()
        self.addCleanup(patcher.stop)

    def post(self, user, url, data):
        self.client.force_login(user)
        return self.client.post(url, data, format='multipart')

    def upload(self, user, data, conversation=None):
        conversation = conversation or self.conversation
        return self.post(user, attachments_url(conversation.id), data)

    def assertNothingKept(self):
        self.assertNoMessageSaved()
        self.assertEqual(MessageAttachment.objects.count(), 0)
        self.assertEqual(self.storage.files, {})


class SendAttachmentTests(AttachmentTestCase):
    def test_both_participants_can_send_an_attachment(self):
        for user, company in (
            (self.importer, self.importer_company),
            (self.exporter, self.exporter_company),
        ):
            with self.subTest(user=user.email):
                response = self.upload(user, {'file': upload('Offer.pdf', PDF)})

                self.assertEqual(response.status_code, 201)
                body = response.json()
                self.assertEqual(body['sender_id'], company.id)
                self.assertEqual(body['conversation_id'], self.conversation.id)
                self.assertIsNone(body['message_text'])

                saved = MessageAttachment.objects.get(message_id=body['id'])
                self.assertEqual(body['attachments'], [{
                    'id': saved.id,
                    'file_name': 'Offer.pdf',
                    'file_type': 'application/pdf',
                    'url': f'https://signed/{saved.storage_path}',
                }])

    def test_allowed_types_are_stored_unchanged_in_the_chat_bucket(self):
        for name, content, file_type in (
            ('a.pdf', PDF, 'application/pdf'),
            ('a.jpg', image_bytes('JPEG'), 'image/jpeg'),
            ('a.jpeg', image_bytes('JPEG'), 'image/jpeg'),
            ('A.PNG', image_bytes('PNG'), 'image/png'),
        ):
            with self.subTest(name=name):
                response = self.upload(self.importer, {'file': upload(name, content)})

                self.assertEqual(response.status_code, 201)
                saved = MessageAttachment.objects.get(message_id=response.json()['id'])
                self.assertEqual(saved.file_type, file_type)
                self.assertEqual(
                    self.storage.files[saved.storage_path], (content, file_type)
                )
                self.assertTrue(saved.storage_path.startswith(
                    f'conversations/{self.conversation.id}/'
                ))
                self.assertNotIn(name, saved.storage_path)

        self.assertEqual(self.storage.buckets, {'chat-attachments'})

    def test_messages_endpoint_sends_text_with_several_files(self):
        response = self.post(
            self.importer,
            messages_url(self.conversation.id),
            {
                'message_text': '  See attached  ',
                'file': [upload('one.pdf', PDF), upload('two.png', image_bytes('PNG'))],
            },
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['message_text'], 'See attached')
        self.assertEqual(
            [a['file_name'] for a in response.json()['attachments']],
            ['one.pdf', 'two.png'],
        )
        self.assertEqual(Message.objects.count(), 5)

    def test_sending_an_attachment_updates_the_conversation(self):
        self.set_conversation_updated_at(START)

        response = self.upload(self.importer, {'file': upload('a.pdf', PDF)})

        message = Message.objects.get(id=response.json()['id'])
        self.assertEqual(self.conversation_updated_at(), message.created_at)

    def test_plain_text_messages_do_not_use_storage(self):
        response = self.send(
            self.importer, self.conversation.id, {'message_text': 'Hello'}
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['attachments'], [])
        self.assertEqual(self.storage.buckets, set())


class AttachmentValidationTests(AttachmentTestCase):
    def assertRefused(self, data, field='file'):
        for url in (
            attachments_url(self.conversation.id),
            messages_url(self.conversation.id),
        ):
            with self.subTest(url=url):
                for file in data.get('file', []):
                    file.seek(0)
                response = self.post(self.importer, url, data)

                self.assertEqual(response.status_code, 400)
                self.assertIn(field, response.json())
                self.assertNothingKept()

    def test_other_file_types_are_refused(self):
        for name in ('a.txt', 'a.docx', 'a.webp', 'a.exe', 'a.pdf.html', 'pdf'):
            with self.subTest(name=name):
                self.assertRefused({'file': [upload(name, PDF, 'application/pdf')]})

    def test_content_must_match_the_extension(self):
        for name, content in (
            ('fake.pdf', b'<html></html>'),
            ('fake.png', b'not an image'),
            ('fake.jpg', image_bytes('PNG')),
            ('cut.png', image_bytes('PNG')[:40]),
        ):
            with self.subTest(name=name):
                self.assertRefused({'file': [upload(name, content)]})

    def test_empty_file_is_refused(self):
        self.assertRefused({'file': [upload('a.pdf', b'')]})

        response = self.upload(self.importer, {'file': upload('a.pdf', b'')})
        self.assertEqual(response.json(), {'file': ['a.pdf: File is empty.']})

    def test_size_limit_is_5_mb(self):
        self.assertRefused(
            {'file': [upload('big.pdf', PDF.ljust(MAX_SIZE + 1, b' '))]}
        )

        response = self.upload(
            self.importer, {'file': upload('max.pdf', PDF.ljust(MAX_SIZE, b' '))}
        )
        self.assertEqual(response.status_code, 201)

    def test_one_bad_file_refuses_the_whole_message(self):
        self.assertRefused({
            'message_text': 'Two files',
            'file': [upload('good.pdf', PDF), upload('bad.txt', b'text')],
        })

    def test_text_sent_with_a_file_is_limited_to_1024_characters(self):
        self.assertRefused(
            {'message_text': 'a' * 1025, 'file': [upload('a.pdf', PDF)]},
            field='message_text',
        )

    def test_attachments_endpoint_requires_a_file(self):
        response = self.upload(self.importer, {'message_text': 'No file'})

        self.assertEqual(response.status_code, 400)
        self.assertIn('file', response.json())
        self.assertNothingKept()


class AttachmentAccessTests(AttachmentTestCase):
    def test_non_participants_cannot_send(self):
        for user in (self.other_importer, self.other_exporter):
            for url in (
                attachments_url(self.conversation.id),
                messages_url(self.conversation.id),
            ):
                with self.subTest(user=user.email, url=url):
                    response = self.post(user, url, {'file': upload('a.pdf', PDF)})

                    self.assertEqual(response.status_code, 404)
                    self.assertNothingKept()

    def test_non_participants_do_not_get_attachment_urls(self):
        self.upload(self.importer, {'file': upload('a.pdf', PDF)})
        self.storage.sign_calls.clear()

        response = self.get_messages(self.other_importer, self.conversation.id)

        self.assertEqual(response.status_code, 404)
        self.assertEqual(self.storage.sign_calls, [])

    def test_signed_out_user_cannot_send(self):
        response = self.client.post(
            attachments_url(self.conversation.id),
            {'file': upload('a.pdf', PDF)},
            format='multipart',
        )

        self.assertEqual(response.status_code, 403)
        self.assertNothingKept()

    def test_sending_without_csrf_token_is_rejected(self):
        client = APIClient(enforce_csrf_checks=True)
        client.force_login(self.importer)

        response = client.post(
            attachments_url(self.conversation.id),
            {'file': upload('a.pdf', PDF)},
            format='multipart',
        )

        self.assertEqual(response.status_code, 403)
        self.assertNothingKept()

    def test_attachments_endpoint_only_accepts_post(self):
        self.client.force_login(self.importer)

        response = self.client.get(attachments_url(self.conversation.id))

        self.assertEqual(response.status_code, 405)


class RetrieveAttachmentTests(AttachmentTestCase):
    def test_both_participants_get_the_attachment_with_its_message(self):
        sent = self.upload(
            self.importer,
            {'message_text': 'Photo', 'file': upload('a.png', image_bytes('PNG'))},
        ).json()

        for user in (self.exporter, self.importer):
            with self.subTest(user=user.email):
                messages = self.get_messages(user, self.conversation.id).json()

                self.assertEqual(messages[-1], sent)
                self.assertEqual(messages[0]['attachments'], [])

    def test_attachments_of_other_conversations_are_not_included(self):
        self.upload(
            self.other_importer,
            {'file': upload('other.pdf', PDF)},
            conversation=self.other_conversation,
        )

        messages = self.get_messages(self.exporter, self.conversation.id).json()

        self.assertEqual([m['attachments'] for m in messages], [[], [], []])

    def test_queries_and_storage_calls_do_not_grow_with_attachments(self):
        def count():
            self.storage.sign_calls.clear()
            with CaptureQueriesContext(connection) as queries:
                self.get_messages(self.importer, self.conversation.id)
            self.assertEqual(len(self.storage.sign_calls), 1)
            self.assertEqual(self.storage.sign_calls[0][1], 3600)
            return len(queries)

        self.upload(self.importer, {'file': upload('a.pdf', PDF)})
        one = count()
        for _ in range(3):
            self.upload(self.importer, {'file': upload('a.pdf', PDF)})

        self.assertEqual(count(), one)

    def test_a_missing_file_only_loses_its_own_url(self):
        first = self.upload(self.importer, {'file': upload('a.pdf', PDF)}).json()
        self.upload(self.importer, {'file': upload('b.pdf', PDF)})
        self.storage.missing.add(
            MessageAttachment.objects.get(message_id=first['id']).storage_path
        )

        with self.assertLogs('products.storage', 'ERROR'):
            messages = self.get_messages(self.exporter, self.conversation.id).json()

        self.assertIsNone(messages[-2]['attachments'][0]['url'])
        self.assertIsNotNone(messages[-1]['attachments'][0]['url'])

    def test_messages_are_still_returned_when_storage_is_down(self):
        self.upload(self.importer, {'file': upload('a.pdf', PDF)})
        self.storage.create_signed_urls = mock.Mock(side_effect=RuntimeError('down'))

        with self.assertLogs('products.storage', 'ERROR'):
            response = self.get_messages(self.importer, self.conversation.id)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()), 4)
        self.assertIsNone(response.json()[-1]['attachments'][0]['url'])


class AttachmentFailureTests(AttachmentTestCase):
    def test_failed_upload_keeps_nothing(self):
        self.storage.fail_upload_number = 2

        with self.assertLogs('products.views', 'ERROR') as logs:
            response = self.upload(self.importer, {
                'file': [upload('secret-1.pdf', PDF), upload('secret-2.pdf', PDF)],
            })

        self.assertEqual(response.status_code, 500)
        self.assertEqual(
            response.json(),
            {'detail': 'The attachment could not be sent. Please try again.'},
        )
        self.assertNotIn('secret', ''.join(logs.output))
        self.assertNothingKept()

    def test_failed_save_removes_the_uploaded_file(self):
        with mock.patch.object(
            MessageAttachment, 'save', side_effect=RuntimeError('database down')
        ), self.assertLogs('products.views', 'ERROR'):
            response = self.upload(self.importer, {'file': upload('a.pdf', PDF)})

        self.assertEqual(response.status_code, 500)
        self.assertEqual(self.storage.uploads, 1)
        self.assertNothingKept()
