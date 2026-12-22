from django.contrib.auth import authenticate, get_user_model
from django.db import IntegrityError, transaction
from rest_framework import serializers

from .jwt_auth import needs_second_factor
from .models import UserProfile

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()
    role = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ("id", "name", "email", "role")

    def get_name(self, obj):
        return obj.get_full_name() or obj.username

    def get_role(self, obj):
        from .permissions import get_role
        return get_role(obj)


class RegisterSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150, trim_whitespace=True)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        from django.contrib.auth.password_validation import validate_password
        from django.core.exceptions import ValidationError as DjangoValidationError
        # The unsaved user lets the validators reject a password built from the person's own name or email.
        candidate = User(username=attrs["email"], email=attrs["email"], first_name=attrs["name"])
        try:
            validate_password(attrs["password"], user=candidate)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"password": list(exc.messages)})
        return attrs

    def validate_email(self, value):
        value = value.lower().strip()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    @transaction.atomic
    def create(self, validated_data):
        name = validated_data["name"].strip()
        email = validated_data["email"]
        try:
            user = User.objects.create_user(
                username=email,
                email=email,
                password=validated_data["password"],
                first_name=name,
            )
        except IntegrityError:
            raise serializers.ValidationError({"email": "An account with this email already exists."})
        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        email = attrs["email"].lower().strip()
        user = authenticate(username=email, password=attrs["password"])
        if user is None:
            raise serializers.ValidationError("Invalid email or password.")
        if not user.is_active:
            raise serializers.ValidationError("This account is inactive.")
        if needs_second_factor(user):
            raise serializers.ValidationError("This account uses two-step verification. Sign in with the secure sign-in.")
        attrs["user"] = user
        return attrs


class ProfileSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="user.first_name", required=False)
    email = serializers.EmailField(source="user.email", read_only=True)
    personal_id = serializers.CharField(read_only=True)
    profile_completeness = serializers.SerializerMethodField()
    target_role = serializers.CharField()

    class Meta:
        model = UserProfile
        fields = (
            "id", "personal_id", "name", "email", "phone", "location", "college", "course",
            "semester", "target_role", "about", "avatar", "profile_completeness",
        )

    def get_profile_completeness(self, obj):
        values = (
            obj.user.first_name, obj.user.email, obj.phone, obj.location,
            obj.college, obj.course, obj.semester, obj.target_role, obj.about,
        )
        return round(sum(bool(value) for value in values) / len(values) * 100)

    def update(self, instance, validated_data):
        user_data = validated_data.pop("user", {})
        if "first_name" in user_data:
            instance.user.first_name = user_data["first_name"].strip()
            instance.user.save(update_fields=("first_name",))
        return super().update(instance, validated_data)
