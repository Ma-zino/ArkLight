from django.contrib.auth import get_user_model
from rest_framework import serializers

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'display_name', 'email', 'first_name', 'last_name', 'role', 'date_joined', 'avatar', 'avatar_url']
        read_only_fields = ['id', 'date_joined', 'role']
        extra_kwargs = {'avatar': {'required': False}}

    def get_avatar_url(self, obj):
        request = self.context.get('request')
        if obj.avatar and request:
            return request.build_absolute_uri(obj.avatar.url)
        return None


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'display_name', 'role']
        extra_kwargs = {'role': {'required': False}}

    def create(self, validated_data):
        role = validated_data.pop('role', User.Roles.READER)
        user = User.objects.create_user(**validated_data)
        user.role = role
        user.save(update_fields=['role'])
        return user


class PublicUserSerializer(serializers.ModelSerializer):
    novels_count = serializers.SerializerMethodField()
    avatar_initials = serializers.SerializerMethodField()
    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'display_name', 'role', 'date_joined', 'novels_count', 'avatar_initials', 'avatar_url']

    def get_novels_count(self, obj):
        return obj.novels.count()

    def get_avatar_initials(self, obj):
        name = obj.display_name or obj.username
        parts = name.split()
        if len(parts) >= 2:
            return (parts[0][0] + parts[1][0]).upper()
        return name[:2].upper() if name else "??"

    def get_avatar_url(self, obj):
        request = self.context.get('request')
        if obj.avatar and request:
            return request.build_absolute_uri(obj.avatar.url)
        return None


class AdminUserSerializer(serializers.ModelSerializer):
    novels_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'role', 'date_joined', 'is_active', 'novels_count']
        read_only_fields = ['id', 'username', 'email', 'date_joined']

    def get_novels_count(self, obj):
        return obj.novels.count()
