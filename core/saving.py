"""Shared logic for saving a source-module detail dict into the collection."""

from django.utils.text import slugify

from .models import Item


def save_detail_to_collection(category, ext_id, d):
    """Persist a source `detail()` dict as an Item. Returns (item, created)."""
    slug = f"{slugify(d['title'])[:280] or 'item'}-{ext_id}".lower()
    return Item.objects.get_or_create(
        category=category,
        slug=slug,
        defaults={
            "title": d["title"],
            "cover_url": d["cover"] or "",
            "summary": (d["summary"] or "")[:2000],
            "external_source": d["source_name"],
            "external_id": str(ext_id),
            "attrs": {k: v for k, v in d["attrs"].items() if v},
        },
    )
