"""Seed the items table with a few popular titles per tab.

Usage: python manage.py seed
Tabs whose API key is missing (games/movies without keys) are skipped.
"""

from django.core.management.base import BaseCommand
from django.utils.text import slugify

from core.categories import CATEGORIES
from core.models import Item
from core.sources import get_source

PER_CATEGORY = 8


class Command(BaseCommand):
    help = "Fill each tab's collection with a few popular titles from its public API"

    def handle(self, *args, **options):
        for category in CATEGORIES:
            src = get_source(category)
            cards = src.browse()[:PER_CATEGORY]
            if not cards:
                self.stdout.write(self.style.WARNING(
                    f"{category}: nothing fetched (missing API key or network issue) — skipped"
                ))
                continue
            created = 0
            for card in cards:
                slug = f"{slugify(card['title'])[:280] or 'item'}-{card['id']}".lower()
                _, was_created = Item.objects.get_or_create(
                    category=category,
                    slug=slug,
                    defaults={
                        "title": card["title"],
                        "cover_url": card["cover"] or "",
                        "summary": "",
                        "external_source": src.NAME,
                        "external_id": str(card["id"]),
                        "attrs": {"subtitle": card.get("subtitle") or ""},
                    },
                )
                created += was_created
            self.stdout.write(self.style.SUCCESS(
                f"{category}: {created} new items ({len(cards)} fetched)"
            ))
