from django.contrib.auth import login, logout
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework.permissions import IsAuthenticated
from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.views import APIView
from rest_framework.response import Response

from .serializers import RegisterSerializer, LoginSerializer


def user_payload(user):
    return {
        'email': user.email,
        'role': user.role,
        'full_name': user.first_name,
    }


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(
            data=request.data,
            context={'request': request}
        )

        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data['user']
        remember_me = serializer.validated_data['remember_me']

        login(request._request, user)

        if not remember_me:
            request._request.session.set_expiry(0)

        return Response(
            {
                'message': 'Login successful.',
                **user_payload(user),
            },
            status=status.HTTP_200_OK
        )


class LogoutView(APIView):
    """End the current session on the server.

    django.contrib.auth.logout() flushes the session: its row is deleted
    from the session store and the session key is rotated, so the old
    session cookie can never be reused. SessionMiddleware then deletes
    the now-empty session cookie from the browser.
    """

    # Checked by hand instead of with IsAuthenticated: with session auth
    # DRF answers 403 for both "not signed in" and "CSRF check failed".
    # Returning 401 for a missing session lets the frontend tell "already
    # signed out" apart from a rejected request that left the session alive.
    permission_classes = [AllowAny]

    def post(self, request):
        if not request.user.is_authenticated:
            return Response(
                {'detail': 'Authentication credentials were not provided.'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        logout(request._request)

        return Response(
            {'message': 'Logout successful.'},
            status=status.HTTP_200_OK
        )


@method_decorator(ensure_csrf_cookie, name='dispatch')
class SessionView(APIView):
    """Report whether the browser holds a valid session.

    The frontend calls this on load to restore a signed-in user after a
    refresh. It also makes sure the CSRF cookie is set, so the following
    login or logout POST can send the X-CSRFToken header.
    """

    permission_classes = [AllowAny]

    def get(self, request):
        if not request.user.is_authenticated:
            return Response(
                {'detail': 'Authentication credentials were not provided.'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        return Response(user_payload(request.user))


class ProtectedView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({
            'message': 'You are authenticated.',
            'email': request.user.email,
            'role': request.user.role,
        })