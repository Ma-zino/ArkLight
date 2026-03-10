from django.conf import settings
from django.db import models
from django.db.models import Avg
from django.utils.text import slugify


class Tag(models.Model):
    name = models.CharField(max_length=64, unique=True)
    slug = models.SlugField(max_length=80, unique=True, blank=True)

    class Meta:
        ordering = ["name"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return self.name


class Novel(models.Model):
    class Statuses(models.TextChoices):
        ONGOING = "ongoing", "Ongoing"
        COMPLETED = "completed", "Completed"
        HIATUS = "hiatus", "Hiatus"

    class WorkTypes(models.TextChoices):
        ORIGINAL = "original", "مؤلفة"
        TRANSLATED = "translated", "مترجمة"

    title = models.CharField(max_length=255)
    slug = models.SlugField(max_length=280, unique=True, allow_unicode=True)
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="novels",
    )
    summary = models.TextField(help_text="Short synopsis shown in catalog views.")
    description = models.TextField(blank=True, help_text="Full description for the novel detail page.")
    cover_image = models.ImageField(upload_to="covers/", blank=True, null=True)
    status = models.CharField(max_length=20, choices=Statuses.choices, default=Statuses.ONGOING)
    work_type = models.CharField(max_length=20, choices=WorkTypes.choices, default=WorkTypes.ORIGINAL)
    language_code = models.CharField(max_length=10, default="ar", help_text="BCP47 language code (ar, ar-MA, etc.)")
    tags = models.ManyToManyField(Tag, blank=True, related_name="novels")
    featured = models.BooleanField(default=False, help_text="Pin this novel to the featured section.")
    view_count = models.PositiveIntegerField(default=0)
    published_at = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.title, allow_unicode=True) or slugify(self.title) or 'novel'
            slug_candidate = base_slug
            counter = 1
            while type(self).objects.filter(slug=slug_candidate).exclude(pk=self.pk).exists():
                slug_candidate = f"{base_slug}-{counter}"
                counter += 1
            self.slug = slug_candidate
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return self.title

    @property
    def avg_rating(self):
        result = self.reviews.aggregate(avg=Avg("rating"))["avg"]
        return round(result, 1) if result else None


class Arc(models.Model):
    novel = models.ForeignKey(Novel, on_delete=models.CASCADE, related_name="arcs")
    title = models.CharField(max_length=255)
    order = models.PositiveIntegerField(default=1)
    summary = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["order"]
        unique_together = ("novel", "order")

    def __str__(self) -> str:
        return f"{self.novel.title} - {self.title}"


class Chapter(models.Model):
    novel = models.ForeignKey(Novel, on_delete=models.CASCADE, related_name="chapters")
    arc = models.ForeignKey(Arc, on_delete=models.SET_NULL, null=True, blank=True, related_name="chapters")
    number = models.PositiveIntegerField(help_text="Sequential number used in URLs.")
    title = models.CharField(max_length=255)
    content = models.TextField(help_text="Full chapter text - supports Arabic content.")
    word_count = models.PositiveIntegerField(default=0)
    view_count = models.PositiveIntegerField(default=0)
    is_published = models.BooleanField(default=True)
    published_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["number"]
        unique_together = ("novel", "number")

    def save(self, *args, **kwargs):
        if not self.word_count and self.content:
            self.word_count = len(self.content.split())
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"{self.novel.title} - Chapter {self.number}: {self.title}"


class Review(models.Model):
    novel = models.ForeignKey(Novel, on_delete=models.CASCADE, related_name="reviews")
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="reviews",
    )
    rating_writing = models.PositiveSmallIntegerField(default=5, help_text="Writing Quality")
    rating_updates = models.PositiveSmallIntegerField(default=5, help_text="Stability of Updates")
    rating_story = models.PositiveSmallIntegerField(default=5, help_text="Story Development")
    rating_character = models.PositiveSmallIntegerField(default=5, help_text="Character Design")
    rating_world = models.PositiveSmallIntegerField(default=5, help_text="World Background")
    rating = models.FloatField(default=5.0, help_text="Overall calculated rating 1-5")
    text = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        unique_together = ("novel", "user")

    def save(self, *args, **kwargs):
        self.rating = (
            self.rating_writing + self.rating_updates + self.rating_story
            + self.rating_character + self.rating_world
        ) / 5.0
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"{self.user} - {self.novel.title} ({self.rating:.1f}★)"


class Favorite(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="favorites"
    )
    novel = models.ForeignKey(Novel, on_delete=models.CASCADE, related_name="favorites")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("user", "novel")
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.user} → {self.novel}"


class Comment(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="comments"
    )
    novel = models.ForeignKey(
        Novel, on_delete=models.CASCADE, related_name="comments", null=True, blank=True
    )
    chapter = models.ForeignKey(
        Chapter, on_delete=models.CASCADE, related_name="comments", null=True, blank=True
    )
    parent = models.ForeignKey(
        "self", on_delete=models.CASCADE, null=True, blank=True, related_name="replies"
    )
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self) -> str:
        target = f"novel {self.novel_id}" if self.novel_id else f"chapter {self.chapter_id}"
        return f"{self.user} on {target}"
