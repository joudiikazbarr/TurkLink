from django.contrib.auth import get_user_model
from django.contrib.sessions.models import Session
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

User = get_user_model()

PASSWORD = 'Str0ng-pass-for-tests'


class SessionTestMixin:
    def setUp(self):
        self.user = User.objects.create_user(
            username='buyer@example.com',
            email='buyer@example.com',
            password=PASSWORD,
            first_name='Buyer Name',
            role=User.Role.IMPORTER,
        )
        # enforce_csrf_checks makes the test client behave like a browser,
        # so the CSRF handling of logout is exercised too.
        self.client = APIClient(enforce_csrf_checks=True)

    def csrf_headers(self):
        token = self.client.cookies['csrftoken'].value
        return {'HTTP_X_CSRFTOKEN': token}

    def sign_in(self, remember_me=False):
        # Loading the session endpoint first sets the CSRF cookie,
        # as the frontend does on page load.
        self.client.get(reverse('session'))
        response = self.client.post(
            reverse('login'),
            {
                'email': self.user.email,
                'password': PASSWORD,
                'role': 'importer',
                'remember_me': remember_me,
            },
            format='json',
            **self.csrf_headers(),
        )
        self.assertEqual(response.status_code, 200)
        return response


class SessionViewTests(SessionTestMixin, TestCase):
    def test_signed_out_returns_401_and_sets_csrf_cookie(self):
        response = self.client.get(reverse('session'))

        self.assertEqual(response.status_code, 401)
        self.assertIn('csrftoken', response.cookies)

    def test_signed_in_returns_user(self):
        self.sign_in()

        response = self.client.get(reverse('session'))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, {
            'email': 'buyer@example.com',
            'role': 'importer',
            'full_name': 'Buyer Name',
        })

    def test_login_response_includes_user(self):
        response = self.sign_in()

        self.assertEqual(response.data['email'], 'buyer@example.com')
        self.assertEqual(response.data['role'], 'importer')
        self.assertEqual(response.data['full_name'], 'Buyer Name')


class LogoutViewTests(SessionTestMixin, TestCase):
    def test_logout_deletes_server_session_and_cookie(self):
        self.sign_in()
        session_key = self.client.cookies['sessionid'].value
        self.assertTrue(Session.objects.filter(session_key=session_key).exists())

        response = self.client.post(reverse('logout'), **self.csrf_headers())

        self.assertEqual(response.status_code, 200)
        self.assertFalse(Session.objects.filter(session_key=session_key).exists())
        # The browser is told to drop the session cookie.
        self.assertEqual(response.cookies['sessionid'].value, '')
        self.assertEqual(response.cookies['sessionid']['max-age'], 0)

    def test_protected_views_refuse_after_logout(self):
        self.sign_in()
        self.client.post(reverse('logout'), **self.csrf_headers())

        self.assertEqual(self.client.get(reverse('session')).status_code, 401)
        self.assertEqual(self.client.get(reverse('protected')).status_code, 403)

    def test_old_session_cookie_cannot_be_reused(self):
        self.sign_in()
        old_session_key = self.client.cookies['sessionid'].value
        self.client.post(reverse('logout'), **self.csrf_headers())

        # Replay the cookie captured before sign-out.
        self.client.cookies['sessionid'] = old_session_key

        self.assertEqual(self.client.get(reverse('session')).status_code, 401)

    def test_logout_when_signed_out_returns_401(self):
        self.client.get(reverse('session'))

        response = self.client.post(reverse('logout'), **self.csrf_headers())

        self.assertEqual(response.status_code, 401)

    def test_logout_without_csrf_token_is_rejected_and_keeps_session(self):
        self.sign_in()

        response = self.client.post(reverse('logout'))

        # 403 (not 401), so the frontend does not mistake it for
        # "already signed out" while the session is still alive.
        self.assertEqual(response.status_code, 403)
        self.assertEqual(self.client.get(reverse('session')).status_code, 200)

    def test_logout_rejects_get(self):
        self.sign_in()

        response = self.client.get(reverse('logout'))

        self.assertEqual(response.status_code, 405)
        self.assertEqual(self.client.get(reverse('session')).status_code, 200)

    def test_remember_me_off_uses_browser_session_cookie(self):
        self.sign_in(remember_me=False)

        self.assertEqual(self.client.cookies['sessionid']['max-age'], '')

    def test_remember_me_on_uses_persistent_cookie(self):
        self.sign_in(remember_me=True)

        self.assertNotEqual(self.client.cookies['sessionid']['max-age'], '')
