from django.db.models import F
from rest_framework import filters, generics, permissions, viewsets
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from .models import Arc, Chapter, Comment, Favorite, Novel, Review, Tag
from .permissions import IsCreatorOrAdmin
from .serializers import (
    ArcSerializer,
    ChapterSerializer,
    CommentSerializer,
    NovelDetailSerializer,
    NovelListSerializer,
    ReviewSerializer,
    TagSerializer,
)


def ensure_user_can_edit(user, novel: Novel):
    if getattr(user, "is_staff", False):
        return
    role = getattr(user, "role", None)
    if role == User.Roles.ADMIN:
        return
    if role == User.Roles.CREATOR and novel.author_id == getattr(user, "id", None):
        return
    raise PermissionDenied("You can only manage your own novels.")


class TagViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Tag.objects.all()
    serializer_class = TagSerializer
    permission_classes = [permissions.AllowAny]


class NovelViewSet(viewsets.ModelViewSet):
    queryset = (
        Novel.objects.select_related("author")
        .prefetch_related("tags", "arcs__chapters", "chapters", "favorites", "comments")
        .all()
    )
    permission_classes = [IsCreatorOrAdmin]
    lookup_field = "slug"
    filter_backends = [filters.SearchFilter]
    search_fields = ["title", "summary"]

    def get_serializer_class(self):
        if self.action == "list":
            return NovelListSerializer
        return NovelDetailSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        author_id = self.request.query_params.get("author_id")
        if author_id:
            queryset = queryset.filter(author_id=author_id)
        return queryset

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        Novel.objects.filter(pk=instance.pk).update(view_count=F("view_count") + 1)
        instance.refresh_from_db(fields=["view_count"])
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)


class ArcViewSet(viewsets.ModelViewSet):
    queryset = Arc.objects.select_related("novel").prefetch_related("chapters")
    serializer_class = ArcSerializer
    permission_classes = [IsCreatorOrAdmin]

    def get_queryset(self):
        queryset = super().get_queryset()
        novel_id = self.request.query_params.get("novel")
        if novel_id:
            queryset = queryset.filter(novel_id=novel_id)
        return queryset

    def perform_create(self, serializer):
        ensure_user_can_edit(self.request.user, serializer.validated_data["novel"])
        serializer.save()

    def perform_update(self, serializer):
        novel = serializer.validated_data.get("novel") or serializer.instance.novel
        ensure_user_can_edit(self.request.user, novel)
        serializer.save()


class ChapterViewSet(viewsets.ModelViewSet):
    queryset = Chapter.objects.select_related("novel", "arc")
    serializer_class = ChapterSerializer
    permission_classes = [IsCreatorOrAdmin]
    filter_backends = [filters.SearchFilter]
    search_fields = ["title"]

    def get_queryset(self):
        queryset = super().get_queryset()
        novel_slug = self.request.query_params.get("novel")
        if novel_slug:
            queryset = queryset.filter(novel__slug=novel_slug)
        return queryset

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        Chapter.objects.filter(pk=instance.pk).update(view_count=F("view_count") + 1)
        instance.refresh_from_db(fields=["view_count"])
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    def perform_create(self, serializer):
        ensure_user_can_edit(self.request.user, serializer.validated_data["novel"])
        serializer.save()

    def perform_update(self, serializer):
        novel = serializer.validated_data.get("novel") or serializer.instance.novel
        ensure_user_can_edit(self.request.user, novel)
        serializer.save()


class ReviewViewSet(viewsets.ModelViewSet):
    """
    Anyone can LIST / RETRIEVE reviews for a novel.
    Only authenticated users can CREATE their own review.
    Users can only UPDATE / DELETE their own review.
    """
    serializer_class = ReviewSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        queryset = Review.objects.select_related("user", "novel")
        novel_slug = self.request.query_params.get("novel")
        if novel_slug:
            queryset = queryset.filter(novel__slug=novel_slug)
        return queryset

    def perform_create(self, serializer):
        novel_id = self.request.data.get("novel")
        if not novel_id:
            raise ValidationError({"novel": "This field is required."})
        if Review.objects.filter(novel_id=novel_id, user=self.request.user).exists():
            raise ValidationError({"detail": "You have already reviewed this novel."})
        serializer.save(user=self.request.user, novel_id=novel_id)

    def perform_update(self, serializer):
        if serializer.instance.user != self.request.user:
            raise PermissionDenied("You can only edit your own reviews.")
        serializer.save()

    def perform_destroy(self, instance):
        if instance.user != self.request.user:
            raise PermissionDenied("You can only delete your own reviews.")
        instance.delete()


# ─── Favorites ───────────────────────────────────────────────────────────────

class FavoriteToggleView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, slug):
        novel = generics.get_object_or_404(Novel, slug=slug)
        fav, created = Favorite.objects.get_or_create(user=request.user, novel=novel)
        if not created:
            fav.delete()
        return Response({
            "favorited": created,
            "favorites_count": novel.favorites.count(),
        })


class FavoriteListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = NovelListSerializer

    def get_queryset(self):
        return (
            Novel.objects.filter(favorites__user=self.request.user)
            .select_related("author")
            .prefetch_related("tags", "chapters", "favorites", "comments")
        )


# ─── Comments ────────────────────────────────────────────────────────────────

class NovelCommentListCreateView(generics.ListCreateAPIView):
    serializer_class = CommentSerializer

    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        return (
            Comment.objects.filter(
                novel__slug=self.kwargs["slug"],
                chapter__isnull=True,
                parent__isnull=True,
            )
            .select_related("user")
            .prefetch_related("replies__user")
        )

    def create(self, request, *args, **kwargs):
        novel = generics.get_object_or_404(Novel, slug=self.kwargs["slug"])
        parent_id = request.data.get("parent")
        parent = None
        if parent_id:
            parent = generics.get_object_or_404(Comment, id=parent_id, novel=novel)
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user=request.user, novel=novel, parent=parent)
        return Response(serializer.data, status=201)


class ChapterCommentListCreateView(generics.ListCreateAPIView):
    serializer_class = CommentSerializer

    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        return (
            Comment.objects.filter(
                chapter_id=self.kwargs["pk"],
                parent__isnull=True,
            )
            .select_related("user")
            .prefetch_related("replies__user")
        )

    def create(self, request, *args, **kwargs):
        chapter = generics.get_object_or_404(Chapter, pk=self.kwargs["pk"])
        parent_id = request.data.get("parent")
        parent = None
        if parent_id:
            parent = generics.get_object_or_404(Comment, id=parent_id, chapter=chapter)
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user=request.user, chapter=chapter, parent=parent)
        return Response(serializer.data, status=201)


class CommentDestroyView(generics.DestroyAPIView):
    permission_classes = [permissions.IsAuthenticated]
    queryset = Comment.objects.all()

    def perform_destroy(self, instance):
        user = self.request.user
        is_admin = (
            getattr(user, "role", None) == User.Roles.ADMIN
            or getattr(user, "is_staff", False)
        )
        if instance.user != user and not is_admin:
            raise PermissionDenied("You can only delete your own comments.")
        instance.delete()


# ─── Admin ────────────────────────────────────────────────────────────────────

class AdminNovelToggleFeatureView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, slug):
        user = request.user
        if not (
            getattr(user, "role", None) == User.Roles.ADMIN
            or getattr(user, "is_staff", False)
        ):
            raise PermissionDenied("Admin only.")
        novel = generics.get_object_or_404(Novel, slug=slug)
        novel.featured = not novel.featured
        novel.save(update_fields=["featured"])
        return Response({"featured": novel.featured})
