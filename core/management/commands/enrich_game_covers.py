"""Fill in cover art + Steam link for bulk-imported games (empty cover_url).

Resumable: skips items that already have a cover, so it can be re-run or
interrupted safely. Uses the shared ExternalCache so repeated lookups are free.
"""

import re
import time

from django.core.management.base import BaseCommand

from core.models import Item
from core.sources import steam


def _norm(s):
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()


class Command(BaseCommand):
    help = "Fetch Steam covers/links for games imported without artwork."

    def add_arguments(self, parser):
        parser.add_argument("--limit", type=int, default=0, help="Stop after N lookups (0 = all).")

    def handle(self, *args, **opts):
        qs = Item.objects.filter(category="games", cover_url="").order_by("title")
        total, hits, done = qs.count(), 0, 0
        self.stdout.write(f"{total} games without covers")

        for item in qs.iterator():
            if opts["limit"] and done >= opts["limit"]:
                break
            done += 1
            try:
                cards = steam.search(item.title)
            except Exception:
                cards = []
            want = _norm(item.title)
            match = next(
                (c for c in cards if _norm(c["title"]) == want),
                next((c for c in cards if want in _norm(c["title"]) or _norm(c["title"]) in want), None),
            )
            if match:
                item.cover_url = match["cover"] or ""
                if not item.external_id:
                    item.external_id = match["id"]
                    item.external_source = "Steam"
                item.save(update_fields=["cover_url", "external_id", "external_source", "updated_at"])
                hits += 1
                self.stdout.write(f"  + {item.title}")
            time.sleep(0.5)

        self.stdout.write(self.style.SUCCESS(f"done: {hits}/{done} matched ({total - done} remaining)"))
