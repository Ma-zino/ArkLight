from datetime import timedelta

from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User
from .serializers import (
    AdminUserSerializer,
    PublicUserSerializer,
    RegisterSerializer,
    UserSerializer,
)


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self):
        return self.request.user


class PublicProfileView(generics.RetrieveAPIView):
    serializer_class = PublicUserSerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = "username"
    queryset = User.objects.all()


class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        current = request.data.get("current_password") or request.data.get("old_password", "")
        new = request.data.get("new_password", "")
        if not request.user.check_password(current):
            return Response({"detail": "Current password is incorrect."}, status=400)
        if len(new) < 8:
            return Response({"detail": "New password must be at least 8 characters."}, status=400)
        request.user.set_password(new)
        request.user.save()
        return Response({"detail": "Password changed successfully."})


# ─── Admin helpers ────────────────────────────────────────────────────────────

def _require_admin(user):
    if not user or not user.is_authenticated:
        raise PermissionDenied("Authentication required.")
    if not (
        getattr(user, "role", None) == User.Roles.ADMIN
        or getattr(user, "is_staff", False)
    ):
        raise PermissionDenied("Admin access required.")


class AdminUserListView(generics.ListAPIView):
    serializer_class = AdminUserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        _require_admin(self.request.user)
        return User.objects.all().order_by("-date_joined")


class AdminUserDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        _require_admin(request.user)

    def _get_user(self, pk):
        try:
            return User.objects.get(pk=pk)
        except User.DoesNotExist:
            return None

    def patch(self, request, pk):
        instance = self._get_user(pk)
        if not instance:
            return Response(status=404)
        allowed = {"role", "is_active"}
        data = {k: v for k, v in request.data.items() if k in allowed}
        for field, value in data.items():
            setattr(instance, field, value)
        if data:
            instance.save(update_fields=list(data.keys()))
        return Response(AdminUserSerializer(instance).data)

    def delete(self, request, pk):
        instance = self._get_user(pk)
        if not instance:
            return Response(status=404)
        if instance == request.user:
            raise PermissionDenied("You cannot delete your own account via admin.")
        instance.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminStatsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        _require_admin(request.user)
        from apps.library.models import Chapter, Comment, Novel
        week_ago = timezone.now() - timedelta(days=7)
        return Response({
            "total_users": User.objects.count(),
            "total_novels": Novel.objects.count(),
            "total_chapters": Chapter.objects.count(),
            "total_comments": Comment.objects.count(),
            "new_users_week": User.objects.filter(date_joined__gte=week_ago).count(),
            "new_novels_week": Novel.objects.filter(created_at__gte=week_ago).count(),
        })
