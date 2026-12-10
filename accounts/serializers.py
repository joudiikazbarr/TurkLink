from django.contrib.auth import authenticate
from django.contrib.auth import get_user_model
from rest_framework import serializers

User = get_user_model()


class RegisterSerializer(serializers.ModelSerializer):

    full_name = serializers.CharField(
        source='first_name',
        write_only=True
    )

    email = serializers.EmailField(required=True)
    
    password = serializers.CharField(
        write_only=True
    )

    class Meta:
        model = User
        fields = (
            'full_name',
            'email',
            'password',
            'role',
        )

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "An account with this email already exists."
            )
        return value

def create(self, validated_data):
    email = validated_data.pop('email')
    password = validated_data.pop('password')

    user = User.objects.create_user(
        username=email,
        email=email,
        password=password,
        **validated_data
    )

    return user


    from django.contrib.auth import authenticate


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