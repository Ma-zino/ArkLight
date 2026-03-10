from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """Custom user that tracks the role used across the platform."""

    class Roles(models.TextChoices):
        ADMIN = "admin", "Admin"
        CREATOR = "creator", "Creator"
        READER = "reader", "Reader"
        VIP = "vip", "VIP"

    role = models.CharField(
        max_length=20,
        choices=Roles.choices,
        default=Roles.READER,
        help_text="Determines the default permissions and UI experience.",
    )
    display_name = models.CharField(
        max_length=150,
        blank=True,
        help_text="Public name shown on comments, ratings, etc.",
    )
    avatar = models.ImageField(
        upload_to="avatars/",
        blank=True,
        null=True,
        help_text="Profile picture; falls back to initials when absent.",
    )

    def __str__(self) -> str:
        return self.display_name or self.username