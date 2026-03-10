from django.db import migrations, models
from django.utils.text import slugify


def regenerate_broken_slugs(apps, schema_editor):
    """Fix novels whose slug doesn't match their title (e.g. generic "novel", "novel-2")."""
    Novel = apps.get_model('library', 'Novel')
    used_slugs = set(Novel.objects.values_list('slug', flat=True))

    for novel in Novel.objects.all():
        expected_base = slugify(novel.title, allow_unicode=True) or slugify(novel.title)
        if not expected_base:
            continue
        # Slug is already good – derived from the title
        if novel.slug == expected_base or novel.slug.startswith(expected_base + '-'):
            continue
        # Slug is generic (e.g. "novel", "novel-2") – regenerate
        used_slugs.discard(novel.slug)
        candidate = expected_base
        counter = 2
        while candidate in used_slugs:
            candidate = f"{expected_base}-{counter}"
            counter += 1
        novel.slug = candidate
        used_slugs.add(candidate)
        novel.save(update_fields=['slug'])


class Migration(migrations.Migration):

    dependencies = [
        ('library', '0006_add_featured_viewcount_favorite_comment'),
    ]

    operations = [
        migrations.AlterField(
            model_name='novel',
            name='slug',
            field=models.SlugField(max_length=280, unique=True, allow_unicode=True),
        ),
        migrations.RunPython(regenerate_broken_slugs, migrations.RunPython.noop),
    ]
