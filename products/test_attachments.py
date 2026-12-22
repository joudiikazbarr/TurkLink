"""Tests for chat attachment previews (JN-81).

POST /api/v1/conversations/{conversation_id}/attachments/  (API_CONTRACTS.md 10.1)

Product Owner decision: attachments are previews only, and saving them in
Supabase is allowed. A saved preview belongs to its uploader: it is not a
message, it does not change the conversation, and it is never returned to
the other participant. The messages API stays exactly as it was.

Supabase Storage is replaced by an in-memory one; the real service is
never called.
"""
import io
from unittest import mock

from django.conf import settings
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import connection, transaction
from django.test import override_settings
from django.test.utils import CaptureQueriesContext
from django.urls import reverse
from PIL import Image
from rest_framework.test import APIClient

from .models import ConversationAttachmentPreview
from .test_messages import START, MessagingTestCase, messages_url

MAX_SIZE = 5 * 1024 * 1024
PDF = b'%PDF-1.4\n%%EOF\n'
PREVIEW_TABLE = ConversationAttachmentPreview._meta.db_table
PREVIEW_FIELDS = {
    'id', 'conversation_id', 'file_name', 'file_type', 'file_size',
    'created_at', 'url',
}


def image_bytes(image_format):
    buffer = io.BytesIO()
    Image.new('RGB', (4, 4), 'red').save(buffer, image_format)
    return buffer.getvalue()


def upload(name, content, content_type='application/octet-stream'):
    return SimpleUploadedFile(name, content, content_type=content_type)


def attachments_url(conversation_id):
    return reverse('conversation-attachments', args=[conversation_id])


def create_preview_table():
    # managed=False, like the other chat tables: create it for the tests.
    if PREVIEW_TABLE not in connection.introspection.table_names():
        with connection.schema_editor() as editor:
            editor.create_model(ConversationAttachmentPreview)


class FakeStorage:
    """The parts of the Supabase client the chat attachments use."""

    def __init__(self):
        self.files = {}
        self.buckets = set()
        self.fail_upload = False
        self.fail_remove = False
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
        if self.fail_upload:
            raise RuntimeError('storage down')
        self.files[path] = (content, options['content-type'])

    def remove(self, paths):
        if self.fail_remove:
            raise RuntimeError('storage down')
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
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        create_preview_table()

    def setUp(self):
        super().setUp()
        self.storage = FakeStorage()
        patcher = mock.patch(
            'products.storage.create_client', return_value=self.storage
        )
        patcher.start()
        self.addCleanup(patcher.stop)

    def upload(self, user, data, conversation=None):
        conversation = conversation or self.conversation
        self.client.force_login(user)
        return self.client.post(
            attachments_url(conversation.id), data, format='multipart'
        )

    def assertNothingKept(self):
        self.assertNoMessageSaved()
        self.assertEqual(ConversationAttachmentPreview.objects.count(), 0)
        self.assertEqual(self.storage.files, {})


class UploadPreviewTests(AttachmentTestCase):
    def test_both_participants_can_save_a_preview(self):
        for user, company in (
            (self.importer, self.importer_company),
            (self.exporter, self.exporter_company),
        ):
            with self.subTest(user=user.email):
                response = self.upload(user, {'file': upload('Offer.pdf', PDF)})

                self.assertEqual(response.status_code, 201)
                body = response.json()
                preview = ConversationAttachmentPreview.objects.get(id=body['id'])
                self.assertEqual(preview.uploader_user_id, user.id)
                self.assertEqual(preview.uploader_company_id, company.id)
                self.assertEqual(preview.conversation_id, self.conversation.id)
                self.assertEqual(set(body), PREVIEW_FIELDS)
                self.assertEqual(body['conversation_id'], self.conversation.id)
                self.assertEqual(body['file_name'], 'Offer.pdf')
                self.assertEqual(body['file_type'], 'application/pdf')
                self.assertEqual(body['file_size'], len(PDF))
                self.assertEqual(
                    body['url'], f'https://signed/{preview.storage_path}'
                )

    def test_allowed_types_are_stored_unchanged_in_the_private_chat_bucket(self):
        for name, content, file_type in (
            ('a.pdf', PDF, 'application/pdf'),
            ('a.jpg', image_bytes('JPEG'), 'image/jpeg'),
            ('a.jpeg', image_bytes('JPEG'), 'image/jpeg'),
            ('A.PNG', image_bytes('PNG'), 'image/png'),
        ):
            with self.subTest(name=name):
                response = self.upload(self.importer, {'file': upload(name, content)})

                self.assertEqual(response.status_code, 201)
                preview = ConversationAttachmentPreview.objects.get(
                    id=response.json()['id']
                )
                self.assertEqual(preview.file_type, file_type)
                self.assertEqual(
                    self.storage.files[preview.storage_path], (content, file_type)
                )
                # A random name (a UUID) under the conversation and the
                # uploader's user id; never the name sent by the user.
                self.assertRegex(preview.storage_path, (
                    rf'^conversations/{self.conversation.id}/'
                    rf'{self.importer.id}/'
                    rf'[0-9a-f]{{8}}(-[0-9a-f]{{4}}){{3}}-[0-9a-f]{{12}}'
                    rf'\.{name.rsplit(".", 1)[1].lower()}$'
                ))

        self.assertEqual(self.storage.buckets, {'chat-attachments'})

    def test_signed_url_is_created_for_one_hour(self):
        response = self.upload(self.importer, {'file': upload('a.pdf', PDF)})

        preview = ConversationAttachmentPreview.objects.get(id=response.json()['id'])
        self.assertEqual(self.storage.sign_calls, [([preview.storage_path], 3600)])

    def test_storage_path_is_never_returned(self):
        response = self.upload(self.importer, {'file': upload('a.pdf', PDF)})

        preview = ConversationAttachmentPreview.objects.get(id=response.json()['id'])
        self.assertNotIn('storage_path', response.json())
        self.assertNotIn(preview.storage_path, response.json().values())

    def test_preview_is_saved_when_the_url_cannot_be_created(self):
        self.storage.create_signed_urls = mock.Mock(side_effect=RuntimeError('down'))

        with self.assertLogs('products.storage', 'ERROR'):
            response = self.upload(self.importer, {'file': upload('a.pdf', PDF)})

        self.assertEqual(response.status_code, 201)
        self.assertIsNone(response.json()['url'])
        self.assertEqual(ConversationAttachmentPreview.objects.count(), 1)


class PreviewIsNotAMessageTests(AttachmentTestCase):
    def test_upload_does_not_create_a_message(self):
        self.upload(self.importer, {'file': upload('a.pdf', PDF)})
        self.upload(self.exporter, {'file': upload('b.png', image_bytes('PNG'))})

        self.assertNoMessageSaved()
        self.assertEqual(ConversationAttachmentPreview.objects.count(), 2)

    def test_upload_does_not_change_the_conversation_activity(self):
        self.set_conversation_updated_at(START)

        response = self.upload(self.importer, {'file': upload('a.pdf', PDF)})

        self.assertEqual(response.status_code, 201)
        self.assertEqual(self.conversation_updated_at(), START)

    def test_upload_response_is_not_a_message(self):
        body = self.upload(self.importer, {'file': upload('a.pdf', PDF)}).json()

        for field in ('message_text', 'message_id', 'sender_id', 'sent_at'):
            self.assertNotIn(field, body)

    def test_other_participant_sees_no_trace_in_the_messages(self):
        before = self.get_messages(self.exporter, self.conversation.id).json()

        self.upload(self.importer, {'file': upload('secret-offer.pdf', PDF)})
        after = self.get_messages(self.exporter, self.conversation.id)

        self.assertEqual(after.status_code, 200)
        self.assertEqual(after.json(), before)
        self.assertNotIn('secret-offer', after.content.decode())
        self.assertNotIn('signed', after.content.decode())

    def test_uploader_sees_no_trace_in_the_messages_either(self):
        before = self.get_messages(self.importer, self.conversation.id).json()

        self.upload(self.importer, {'file': upload('a.pdf', PDF)})

        self.assertEqual(
            self.get_messages(self.importer, self.conversation.id).json(), before
        )

    def test_there_is_no_endpoint_to_read_previews(self):
        self.upload(self.importer, {'file': upload('a.pdf', PDF)})
        self.storage.sign_calls.clear()

        for user in (self.importer, self.exporter):
            with self.subTest(user=user.email):
                self.client.force_login(user)
                response = self.client.get(attachments_url(self.conversation.id))

                self.assertEqual(response.status_code, 405)
        self.assertEqual(self.storage.sign_calls, [])


class MessagesApiUnchangedTests(AttachmentTestCase):
    def test_messages_have_no_attachment_fields(self):
        self.upload(self.importer, {'file': upload('a.pdf', PDF)})

        for message in self.get_messages(self.importer, self.conversation.id).json():
            self.assertEqual(set(message), {
                'id', 'conversation_id', 'message_text', 'sender_id',
                'sender_name', 'sender_role', 'sent_at',
            })

    def test_reading_messages_does_not_query_the_preview_table(self):
        self.upload(self.importer, {'file': upload('a.pdf', PDF)})

        with CaptureQueriesContext(connection) as queries:
            response = self.get_messages(self.importer, self.conversation.id)

        self.assertEqual(response.status_code, 200)
        self.assertFalse(
            any(PREVIEW_TABLE in query['sql'] for query in queries.captured_queries)
        )

    def test_messages_work_without_the_preview_table(self):
        # PostgreSQL DDL is transactional: the table comes back when the
        # test's transaction is rolled back.
        with transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute(f'DROP TABLE {PREVIEW_TABLE}')

            read = self.get_messages(self.importer, self.conversation.id)
            sent = self.send(
                self.importer, self.conversation.id, {'message_text': 'Still works'}
            )

            self.assertEqual(read.status_code, 200)
            self.assertEqual(len(read.json()), 3)
            self.assertEqual(sent.status_code, 201)
            self.assertEqual(sent.json()['message_text'], 'Still works')

    def test_text_messages_are_sent_and_received_as_before(self):
        sent = self.send(self.importer, self.conversation.id, {'message_text': ' Hi '})

        self.assertEqual(sent.status_code, 201)
        self.assertEqual(sent.json()['message_text'], 'Hi')
        received = self.get_messages(self.exporter, self.conversation.id).json()
        self.assertEqual(received[-1], sent.json())
        self.assertEqual(self.storage.buckets, set())

    def test_messages_endpoint_does_not_store_files(self):
        self.client.force_login(self.importer)

        response = self.client.post(
            messages_url(self.conversation.id),
            {'message_text': 'With a file', 'file': upload('a.pdf', PDF)},
            format='multipart',
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['message_text'], 'With a file')
        self.assertNotIn('attachments', response.json())
        self.assertEqual(self.storage.uploads, 0)
        self.assertEqual(ConversationAttachmentPreview.objects.count(), 0)

    def test_message_with_only_a_file_is_still_refused(self):
        self.client.force_login(self.importer)

        response = self.client.post(
            messages_url(self.conversation.id),
            {'file': upload('a.pdf', PDF)},
            format='multipart',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('message_text', response.json())
        self.assertNothingKept()


class PreviewValidationTests(AttachmentTestCase):
    def assertRefused(self, file, message=None):
        response = self.upload(self.importer, {'file': file})

        self.assertEqual(response.status_code, 400)
        if message:
            self.assertEqual(response.json(), {'file': [message]})
        else:
            self.assertIn('file', response.json())
        self.assertNothingKept()

    def test_other_file_types_are_refused(self):
        for name in (
            'a.txt', 'a.docx', 'a.webp', 'a.svg', 'a.exe', 'a.pdf.html',
            'a.png.exe', 'pdf', 'a.pdf.',
        ):
            with self.subTest(name=name):
                self.assertRefused(
                    upload(name, PDF, 'application/pdf'),
                    'Unsupported file type. Only PDF, JPG, JPEG and PNG are allowed.',
                )

    def test_content_must_match_the_extension(self):
        for name, content in (
            ('fake.pdf', b'<html></html>'),
            ('fake.png', b'not an image'),
            ('fake.jpg', image_bytes('PNG')),
            ('fake.png', image_bytes('GIF')),
            ('a.pdf.png', PDF),
            ('cut.png', image_bytes('PNG')[:40]),
        ):
            with self.subTest(name=name):
                self.assertRefused(
                    upload(name, content),
                    'The file is damaged or its content does not match its type.',
                )

    def test_double_extension_uses_the_last_one(self):
        # Stored under a random name with the validated extension.
        response = self.upload(
            self.importer, {'file': upload('a.php.png', image_bytes('PNG'))}
        )

        self.assertEqual(response.status_code, 201)
        preview = ConversationAttachmentPreview.objects.get(id=response.json()['id'])
        self.assertRegex(preview.storage_path, r'/[0-9a-f-]{36}\.png$')

    def test_empty_file_is_refused(self):
        self.assertRefused(upload('a.pdf', b''), 'File is empty.')

    def test_size_limit_is_5_mb(self):
        self.assertRefused(
            upload('big.pdf', PDF.ljust(MAX_SIZE + 1, b' ')),
            'File exceeds the 5 MB limit.',
        )

        response = self.upload(
            self.importer, {'file': upload('max.pdf', PDF.ljust(MAX_SIZE, b' '))}
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['file_size'], MAX_SIZE)

    def test_a_file_is_required(self):
        response = self.upload(self.importer, {'message_text': 'No file'})

        self.assertEqual(response.status_code, 400)
        self.assertIn('file', response.json())
        self.assertNothingKept()

    def test_exactly_one_file_per_request(self):
        for data in (
            {'file': [upload('one.pdf', PDF), upload('two.pdf', PDF)]},
            {'file': upload('one.pdf', PDF), 'other': upload('two.pdf', PDF)},
        ):
            with self.subTest(fields=sorted(data)):
                response = self.upload(self.importer, data)

                self.assertEqual(response.status_code, 400)
                self.assertEqual(
                    response.json(),
                    {'file': ['Upload exactly one file per request.']},
                )
                self.assertNothingKept()

    def test_json_body_is_refused(self):
        self.client.force_login(self.importer)

        response = self.client.post(
            attachments_url(self.conversation.id), {'file': 'a.pdf'}, format='json'
        )

        self.assertEqual(response.status_code, 415)
        self.assertNothingKept()


class PreviewAccessTests(AttachmentTestCase):
    def test_non_participants_cannot_upload(self):
        for user in (self.other_importer, self.other_exporter):
            with self.subTest(user=user.email):
                response = self.upload(user, {'file': upload('a.pdf', PDF)})

                self.assertEqual(response.status_code, 404)
                self.assertEqual(
                    response.json(), {'detail': 'Conversation not found.'}
                )
                self.assertNothingKept()

    def test_unknown_conversation_returns_404(self):
        self.client.force_login(self.importer)

        response = self.client.post(
            attachments_url(999999), {'file': upload('a.pdf', PDF)},
            format='multipart',
        )

        self.assertEqual(response.status_code, 404)
        self.assertNothingKept()

    def test_preview_belongs_to_the_conversation_it_was_uploaded_to(self):
        response = self.upload(
            self.exporter,
            {'file': upload('a.pdf', PDF)},
            conversation=self.other_conversation,
        )

        preview = ConversationAttachmentPreview.objects.get(id=response.json()['id'])
        self.assertEqual(preview.conversation_id, self.other_conversation.id)
        self.assertEqual(
            self.get_messages(self.importer, self.conversation.id).status_code, 200
        )
        self.assertNoMessageSaved()

    def test_signed_out_user_cannot_upload(self):
        response = self.client.post(
            attachments_url(self.conversation.id),
            {'file': upload('a.pdf', PDF)},
            format='multipart',
        )

        self.assertEqual(response.status_code, 403)
        self.assertNothingKept()

    def test_upload_without_csrf_token_is_rejected(self):
        client = APIClient(enforce_csrf_checks=True)
        client.force_login(self.importer)

        response = client.post(
            attachments_url(self.conversation.id),
            {'file': upload('a.pdf', PDF)},
            format='multipart',
        )

        self.assertEqual(response.status_code, 403)
        self.assertNothingKept()


class PreviewFailureTests(AttachmentTestCase):
    def test_failed_upload_keeps_nothing(self):
        self.storage.fail_upload = True

        with self.assertLogs('products.views', 'ERROR') as logs:
            response = self.upload(self.importer, {'file': upload('secret.pdf', PDF)})

        self.assertEqual(response.status_code, 500)
        self.assertEqual(
            response.json(),
            {'detail': 'The file could not be saved. Please try again.'},
        )
        self.assertNotIn('secret', ''.join(logs.output))
        self.assertNothingKept()

    def test_failed_save_removes_the_uploaded_file(self):
        with mock.patch.object(
            ConversationAttachmentPreview.objects,
            'create',
            side_effect=RuntimeError('database down'),
        ), self.assertLogs('products.views', 'ERROR'):
            response = self.upload(self.importer, {'file': upload('a.pdf', PDF)})

        self.assertEqual(response.status_code, 500)
        self.assertEqual(self.storage.uploads, 1)
        self.assertNothingKept()

    def test_failed_cleanup_is_logged(self):
        self.storage.fail_remove = True

        with mock.patch.object(
            ConversationAttachmentPreview.objects,
            'create',
            side_effect=RuntimeError('database down'),
        ), self.assertLogs('products.views', 'ERROR') as logs:
            response = self.upload(self.importer, {'file': upload('a.pdf', PDF)})

        self.assertEqual(response.status_code, 500)
        self.assertEqual(ConversationAttachmentPreview.objects.count(), 0)
        self.assertIn('may be left in Supabase Storage', ''.join(logs.output))

    def test_missing_preview_table_returns_503_and_keeps_no_file(self):
        # PostgreSQL DDL is transactional: the table comes back when the
        # test's transaction is rolled back.
        with transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute(f'DROP TABLE {PREVIEW_TABLE}')

            with self.assertLogs('products.views', 'ERROR') as logs:
                response = self.upload(self.importer, {'file': upload('a.pdf', PDF)})

            self.assertEqual(response.status_code, 503)
            self.assertEqual(response['Content-Type'], 'application/json')
            self.assertEqual(response.json(), {
                'detail': (
                    'Attachment previews are not available right now. '
                    'Please try again later.'
                )
            })
            # The uploaded file is removed again.
            self.assertEqual(self.storage.uploads, 1)
            self.assertEqual(self.storage.files, {})
            self.assertNoMessageSaved()
            self.assertIn(
                'conversation_attachment_previews table does not exist',
                ''.join(logs.output),
            )

            # The messages still work in the same state.
            self.assertEqual(
                self.get_messages(self.importer, self.conversation.id).status_code,
                200,
            )

    def test_other_database_errors_still_return_500(self):
        from django.db.utils import ProgrammingError

        with mock.patch.object(
            ConversationAttachmentPreview.objects,
            'create',
            side_effect=ProgrammingError('permission denied'),
        ), self.assertLogs('products.views', 'ERROR'):
            response = self.upload(self.importer, {'file': upload('a.pdf', PDF)})

        self.assertEqual(response.status_code, 500)
        self.assertNothingKept()


class RealisticSignedUrlStorage(FakeStorage):
    """Signed URLs in Supabase's real form: the bucket and the storage path
    are part of the URL, followed by a per-file token."""

    def create_signed_urls(self, paths, expires_in):
        self.sign_calls.append((list(paths), expires_in))
        return [
            {
                'error': None,
                'path': path,
                'signedURL': (
                    'https://test-project.supabase.co/storage/v1/object/sign/'
                    f'chat-attachments/{path}?token=eyJhbGciOiJIUzI1NiJ9.test'
                ),
            }
            for path in paths
        ]


class SecretKeyNeverReturnedTests(AttachmentTestCase):
    """The Supabase Secret Key's value appears in no attachment upload
    response: not in the body and not in the headers, whatever the outcome.
    The storage and database errors below even carry the key in their
    message, to show that error text is never sent to the client."""

    def setUp(self):
        super().setUp()
        self.secret = settings.SUPABASE_SECRET_KEY
        self.assertTrue(self.secret)
        self.storage = RealisticSignedUrlStorage()
        patcher = mock.patch(
            'products.storage.create_client', return_value=self.storage
        )
        patcher.start()
        self.addCleanup(patcher.stop)

    def assertNoSecret(self, response):
        self.assertNotIn(self.secret.encode(), response.content)
        for header, value in response.items():
            self.assertNotIn(self.secret, f'{header}: {value}')

    def leaking_error(self):
        return RuntimeError(f'Storage refused the request for key {self.secret}')

    def test_successful_upload(self):
        response = self.upload(self.importer, {'file': upload('a.pdf', PDF)})

        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.json()['url'])
        self.assertNoSecret(response)

    def test_storage_path_is_only_inside_the_signed_url(self):
        # API_CONTRACTS.md 10.1: no field returns the path, but a Supabase
        # signed URL contains it.
        response = self.upload(self.importer, {'file': upload('a.pdf', PDF)})
        body = response.json()
        preview = ConversationAttachmentPreview.objects.get(id=body['id'])

        self.assertIn(preview.storage_path, body['url'])
        self.assertEqual(
            [key for key, value in body.items()
             if preview.storage_path in str(value)],
            ['url'],
        )
        self.assertEqual(self.storage.sign_calls[0][1], 3600)

    def test_validation_errors(self):
        for name, data in (
            ('no file', {}),
            ('unsupported type', {'file': upload('a.exe', b'MZ')}),
            ('empty file', {'file': upload('a.pdf', b'')}),
            ('over 5 MB', {'file': upload('a.pdf', PDF.ljust(MAX_SIZE + 1, b' '))}),
            ('content mismatch', {'file': upload('a.png', PDF)}),
            ('two files', {'file': [upload('a.pdf', PDF), upload('b.pdf', PDF)]}),
        ):
            with self.subTest(case=name):
                response = self.upload(self.importer, data)

                self.assertEqual(response.status_code, 400)
                self.assertNoSecret(response)

    def test_access_errors(self):
        signed_out = APIClient().post(
            attachments_url(self.conversation.id),
            {'file': upload('a.pdf', PDF)}, format='multipart',
        )
        no_csrf_client = APIClient(enforce_csrf_checks=True)
        no_csrf_client.force_login(self.importer)
        no_csrf = no_csrf_client.post(
            attachments_url(self.conversation.id),
            {'file': upload('a.pdf', PDF)}, format='multipart',
        )
        not_participant = self.upload(
            self.other_importer, {'file': upload('a.pdf', PDF)}
        )
        self.client.force_login(self.importer)
        unknown = self.client.post(
            attachments_url(999999), {'file': upload('a.pdf', PDF)},
            format='multipart',
        )
        json_body = self.client.post(
            attachments_url(self.conversation.id), {'file': 'a.pdf'},
            format='json',
        )

        for name, response, code in (
            ('signed out', signed_out, 403),
            ('no CSRF token', no_csrf, 403),
            ('not a participant', not_participant, 404),
            ('unknown conversation', unknown, 404),
            ('JSON body', json_body, 415),
        ):
            with self.subTest(case=name):
                self.assertEqual(response.status_code, code)
                self.assertNoSecret(response)

    def test_storage_upload_error(self):
        with mock.patch.object(
            self.storage, 'upload', side_effect=self.leaking_error()
        ), self.assertLogs('products.views', 'ERROR'):
            response = self.upload(self.importer, {'file': upload('a.pdf', PDF)})

        self.assertEqual(response.status_code, 500)
        self.assertNoSecret(response)

    def test_database_error(self):
        with mock.patch.object(
            ConversationAttachmentPreview.objects, 'create',
            side_effect=self.leaking_error(),
        ), self.assertLogs('products.views', 'ERROR'):
            response = self.upload(self.importer, {'file': upload('a.pdf', PDF)})

        self.assertEqual(response.status_code, 500)
        self.assertNoSecret(response)

    def test_signed_url_error(self):
        with mock.patch.object(
            self.storage, 'create_signed_urls', side_effect=self.leaking_error()
        ), self.assertLogs('products.storage', 'ERROR'):
            response = self.upload(self.importer, {'file': upload('a.pdf', PDF)})

        self.assertEqual(response.status_code, 201)
        self.assertIsNone(response.json()['url'])
        self.assertNoSecret(response)

    def test_missing_preview_table(self):
        with transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute(f'DROP TABLE {PREVIEW_TABLE}')

            with self.assertLogs('products.views', 'ERROR'):
                response = self.upload(self.importer, {'file': upload('a.pdf', PDF)})

            self.assertEqual(response.status_code, 503)
            self.assertNoSecret(response)
