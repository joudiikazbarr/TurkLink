from django.contrib.auth import authenticate, get_user_model
from django.db import transaction
from rest_framework import serializers

from products.models import Profile, Company

User = get_user_model()


class RegisterSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(
        source='first_name',
        max_length=100,
        write_only=True,
        trim_whitespace=True
    )

    email = serializers.EmailField(required=True)

    password = serializers.CharField(
        write_only=True
    )

    company_name = serializers.CharField(
        max_length=150,
        required=False,
        allow_blank=False,
        trim_whitespace=True,
        write_only=True
    )

    class Meta:
        model = User
        fields = (
            'full_name',
            'email',
            'password',
            'role',
            'company_name',
        )

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "An account with this email already exists."
            )
        return value

    def validate(self, attrs):
        role = attrs.get('role')
        company_name = attrs.get('company_name')

        if role == User.Role.EXPORTER and not company_name:
            raise serializers.ValidationError({
                'company_name': 'Company name is required for exporters.'
            })

        return attrs

    @transaction.atomic
    def create(self, validated_data):
        email = validated_data.pop('email')
        password = validated_data.pop('password')
        company_name = validated_data.pop('company_name', None)

        user = User.objects.create_user(
            username=email,
            email=email,
            password=password,
            **validated_data
        )

        if user.role == User.Role.EXPORTER:
            profile = Profile.objects.create(
                user=user,
                full_name=user.first_name,
                role=user.role
            )

            Company.objects.create(
                profile=profile,
                company_name=company_name,
                verification_status='pending'
            )

        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    role = serializers.ChoiceField(
        choices=User.Role.choices
    )

    remember_me = serializers.BooleanField(
        required=False,
        default=False
    )

    def validate(self, attrs):
        email = attrs.get('email')
        password = attrs.get('password')
        role = attrs.get('role')

        user = authenticate(
            request=self.context.get('request'),
            username=email,
            password=password
        )

        if user is None:
            raise serializers.ValidationError(
                "Invalid email or password."
            )

        if user.role != role:
            raise serializers.ValidationError(
                "The selected role does not match this account."
            )

        attrs['user'] = user
        return attrs