from django.contrib import admin

from .models import Arc, Chapter, Comment, Favorite, Novel, Tag


@admin.register(Tag)
class TagAdmin(admin.ModelAdmin):
    list_display = ("name", "slug")
    search_fields = ("name",)


class ChapterInline(admin.TabularInline):
    model = Chapter
    extra = 0
    fields = ("number", "title", "arc", "is_published")


@admin.register(Novel)
class NovelAdmin(admin.ModelAdmin):
    list_display = ("title", "author", "status", "featured", "language_code", "view_count", "created_at")
    list_filter = ("status", "language_code", "featured", "created_at")
    search_fields = ("title", "summary", "author__username")
    prepopulated_fields = {"slug": ("title",)}
    filter_horizontal = ("tags",)
    inlines = [ChapterInline]


@admin.register(Arc)
class ArcAdmin(admin.ModelAdmin):
    list_display = ("title", "novel", "order")
    list_filter = ("novel",)
    ordering = ("novel", "order")


@admin.register(Chapter)
class ChapterAdmin(admin.ModelAdmin):
    list_display = ("title", "novel", "number", "view_count", "is_published")
    list_filter = ("novel", "is_published")
    search_fields = ("title", "novel__title")
    ordering = ("novel", "number")

@admin.register(Favorite)
class FavoriteAdmin(admin.ModelAdmin):
    list_display = ("user", "novel", "created_at")


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ("user", "novel", "chapter", "parent", "created_at")
    search_fields = ("content", "user__username")
