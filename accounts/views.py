from rest_framework.permissions import IsAuthenticated
from django.contrib.auth import login
from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.views import APIView
from rest_framework.response import Response

from .serializers import RegisterSerializer, LoginSerializer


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
                'email': user.email,
                'role': user.role,
            },
            status=status.HTTP_200_OK
        )


class ProtectedView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({
            'message': 'You are authenticated.',
            'email': request.user.email,
            'role': request.user.role,
        })