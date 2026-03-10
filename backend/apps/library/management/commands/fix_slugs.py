"""Management command: regenerate slugs for novels with generic/broken slugs."""
from django.core.management.base import BaseCommand
from django.utils.text import slugify

from apps.library.models import Novel


class Command(BaseCommand):
    help = "Regenerate slugs for novels whose slug doesn't match their title."

    def handle(self, *args, **options):
        fixed = 0
        used_slugs = set(Novel.objects.values_list('slug', flat=True))

        for novel in Novel.objects.all():
            expected_base = slugify(novel.title, allow_unicode=True) or slugify(novel.title)
            if not expected_base:
                continue
            if novel.slug == expected_base or novel.slug.startswith(expected_base + '-'):
                continue

            used_slugs.discard(novel.slug)
            candidate = expected_base
            counter = 2
            while candidate in used_slugs:
                candidate = f"{expected_base}-{counter}"
                counter += 1

            self.stdout.write(f'  "{novel.title}": {novel.slug!r} → {candidate!r}')
            novel.slug = candidate
            used_slugs.add(candidate)
            novel.save(update_fields=['slug'])
            fixed += 1

        self.stdout.write(self.style.SUCCESS(f"Done. Fixed {fixed} novel slug(s)."))
