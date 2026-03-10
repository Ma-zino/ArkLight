from rest_framework.permissions import SAFE_METHODS, BasePermission

from apps.accounts.models import User
from .models import Arc, Chapter, Novel


class IsCreatorOrAdmin(BasePermission):
    """Allow read-only for everyone, but restrict writes to creators/admins."""

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if getattr(user, "is_staff", False):
            return True
        if isinstance(user, User):
            return user.role in {User.Roles.ADMIN, User.Roles.CREATOR}
        return False

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        user = request.user
        if getattr(user, "is_staff", False):
            return True
        if not isinstance(user, User):
            return False
        if user.role == User.Roles.ADMIN:
            return True
        if isinstance(obj, Novel):
            return obj.author_id == user.id
        if isinstance(obj, Arc):
            return obj.novel.author_id == user.id
        if isinstance(obj, Chapter):
            return obj.novel.author_id == user.id
        return False