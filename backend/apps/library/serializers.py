from rest_framework import serializers

from .models import Arc, Chapter, Comment, Favorite, Novel, Review, Tag


class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ["id", "name", "slug"]


class ReviewSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    display_name = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = [
            "id", "username", "display_name",
            "rating_writing", "rating_updates", "rating_story",
            "rating_character", "rating_world", "rating", "text", "created_at",
        ]
        read_only_fields = ["id", "username", "display_name", "rating", "created_at"]

    def get_display_name(self, obj):
        return obj.user.display_name or obj.user.username


class CommentSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    display_name = serializers.SerializerMethodField()
    replies = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = ["id", "username", "display_name", "content", "parent", "replies", "created_at"]
        read_only_fields = ["id", "username", "display_name", "replies", "created_at"]

    def get_display_name(self, obj):
        return obj.user.display_name or obj.user.username

    def get_replies(self, obj):
        # Only top-level comments carry their replies
        if obj.parent_id is not None:
            return []
        qs = obj.replies.select_related("user").all()
        return CommentSerializer(qs, many=True).data


class ChapterSerializer(serializers.ModelSerializer):
    arc_title = serializers.CharField(source="arc.title", read_only=True)
    novel_title = serializers.CharField(source="novel.title", read_only=True)
    novel_slug = serializers.CharField(source="novel.slug", read_only=True)

    class Meta:
        model = Chapter
        fields = [
            "id", "novel", "novel_title", "arc", "arc_title", "novel_slug",
            "number", "title", "content", "word_count", "view_count",
            "is_published", "published_at", "created_at", "updated_at",
        ]
        read_only_fields = ["word_count", "view_count", "created_at", "updated_at"]


class ArcSerializer(serializers.ModelSerializer):
    chapters = ChapterSerializer(many=True, read_only=True)

    class Meta:
        model = Arc
        fields = ["id", "novel", "title", "order", "summary", "chapters"]


class NovelListSerializer(serializers.ModelSerializer):
    tags = TagSerializer(many=True, read_only=True)
    author_name = serializers.SerializerMethodField()
    author_id = serializers.IntegerField(source="author.id", read_only=True)
    chapters_count = serializers.SerializerMethodField()
    avg_rating = serializers.SerializerMethodField()
    reviews_count = serializers.SerializerMethodField()
    favorites_count = serializers.SerializerMethodField()
    comments_count = serializers.SerializerMethodField()
    is_favorited = serializers.SerializerMethodField()

    class Meta:
        model = Novel
        fields = [
            "id", "title", "slug", "author_id", "author_name",
            "summary", "cover_image", "status", "work_type", "language_code",
            "tags", "chapters_count", "avg_rating", "reviews_count",
            "favorites_count", "comments_count", "is_favorited",
            "view_count", "featured", "published_at", "created_at",
        ]
        read_only_fields = ["slug", "view_count", "created_at", "published_at"]

    def get_author_name(self, obj):
        return obj.author.display_name or obj.author.username

    def get_chapters_count(self, obj):
        return obj.chapters.count()

    def get_avg_rating(self, obj):
        return obj.avg_rating

    def get_reviews_count(self, obj):
        return obj.reviews.count()

    def get_favorites_count(self, obj):
        return obj.favorites.count()

    def get_comments_count(self, obj):
        return obj.comments.count()

    def get_is_favorited(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        return obj.favorites.filter(user=request.user).exists()


class NovelDetailSerializer(serializers.ModelSerializer):
    tags = TagSerializer(many=True, read_only=True)
    arcs = ArcSerializer(many=True, read_only=True)
    author_name = serializers.SerializerMethodField()
    author_id = serializers.IntegerField(source="author.id", read_only=True)
    chapters_count = serializers.SerializerMethodField()
    avg_rating = serializers.SerializerMethodField()
    reviews_count = serializers.SerializerMethodField()
    favorites_count = serializers.SerializerMethodField()
    comments_count = serializers.SerializerMethodField()
    is_favorited = serializers.SerializerMethodField()
    reviews = ReviewSerializer(many=True, read_only=True)

    class Meta:
        model = Novel
        fields = [
            "id", "title", "slug", "author_id", "author_name",
            "summary", "description", "cover_image", "status", "work_type",
            "language_code", "tags", "arcs", "chapters_count", "avg_rating",
            "reviews_count", "favorites_count", "comments_count", "is_favorited",
            "view_count", "featured", "reviews", "published_at", "created_at", "updated_at",
        ]
        read_only_fields = ["slug", "view_count", "created_at", "updated_at"]

    def get_author_name(self, obj):
        return obj.author.display_name or obj.author.username

    def get_chapters_count(self, obj):
        return obj.chapters.count()

    def get_avg_rating(self, obj):
        return obj.avg_rating

    def get_reviews_count(self, obj):
        return obj.reviews.count()

    def get_favorites_count(self, obj):
        return obj.favorites.count()

    def get_comments_count(self, obj):
        return obj.comments.count()

    def get_is_favorited(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        return obj.favorites.filter(user=request.user).exists()
