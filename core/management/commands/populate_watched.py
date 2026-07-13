"""Populate the collections with Scavy's watched/read lists.

Idempotent: uses the same get_or_create save path as the API, so re-running
never duplicates. Prints a per-title report and lists misses at the end.
"""

import re
import time

from django.core.management.base import BaseCommand

from core.saving import save_detail_to_collection
from core.sources import get_source

MOVIES = [
    ("The Shawshank Redemption", 1994), ("The Godfather", 1972),
    ("The Dark Knight", 2008), ("The Godfather Part II", 1974),
    ("12 Angry Men", 1957), ("The Lord of the Rings: The Return of the King", 2003),
    ("Schindler's List", 1993), ("Pulp Fiction", 1994),
    ("The Lord of the Rings: The Fellowship of the Ring", 2001),
    ("The Good, the Bad and the Ugly", 1966), ("Forrest Gump", 1994),
    ("The Lord of the Rings: The Two Towers", 2002), ("Fight Club", 1999),
    ("Inception", 2010), ("Star Wars: Episode V - The Empire Strikes Back", 1980),
    ("The Matrix", 1999), ("Goodfellas", 1990),
    ("One Flew Over the Cuckoo's Nest", 1975), ("Seven", 1995),  # a.k.a. Se7en
    ("Interstellar", 2014),
]

TV = [
    ("Breaking Bad", 2008), ("Planet Earth II", 2016), ("Planet Earth", 2006),
    ("Band of Brothers", 2001), ("Chernobyl", 2019), ("The Wire", 2002),
    ("Bluey", 2018), ("Avatar: The Last Airbender", 2005),
    ("The Sopranos", 1999), ("Cosmos: A Spacetime Odyssey", 2014),
    ("Cosmos", 1980), ("Game of Thrones", 2011),
]

ANIME = [
    ("Attack on Titan", 2013), ("Fullmetal Alchemist: Brotherhood", 2009),
    ("Naruto", None), ("One Piece", None), ("Death Note", 2006),
]

BOOKS = [
    ("A Game of Thrones", None), ("Kafka on the Shore", None), ("Indica", None),
]

LISTS = [("movies", MOVIES), ("tv", TV), ("tv-anime", ANIME), ("books", BOOKS)]


def _norm(s):
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()


def _year_of(card):
    m = re.search(r"(19|20)\d\d", str(card.get("subtitle") or ""))
    return int(m.group(0)) if m else None


def pick_best(cards, title, year):
    """Best match: exact normalized title first, then year proximity, then rank."""
    want = _norm(title)
    scored = []
    for rank, c in enumerate(cards):
        got = _norm(c.get("title"))
        title_score = 0 if got == want else (1 if want in got or got in want else 2)
        cy = _year_of(c)
        year_score = 0 if (year and cy == year) else (1 if not year or not cy else 2)
        scored.append((title_score, year_score, rank, c))
    scored.sort(key=lambda t: t[:3])
    best = scored[0] if scored else None
    return best[3] if best and best[0] < 2 else (cards[0] if cards else None)


class Command(BaseCommand):
    help = "Populate movies/TV/anime/books collections with the shared watched lists."

    def handle(self, *args, **opts):
        misses = []
        for category, entries in LISTS:
            src = get_source(category)
            self.stdout.write(f"\n== {category} ({src.NAME}) ==")
            for title, year in entries:
                try:
                    cards = src.search(title)
                    card = pick_best(cards, title, year)
                    if not card:
                        raise LookupError("no search results")
                    d = src.detail(card["id"])
                    if not d:
                        raise LookupError("detail fetch failed")
                    item, created = save_detail_to_collection(category, card["id"], d)
                    flag = "+" if created else "="
                    self.stdout.write(f"  {flag} {title}  ->  {d['title']}")
                except Exception as e:
                    misses.append((category, title, str(e)))
                    self.stdout.write(self.style.WARNING(f"  ✗ {title}  ({e})"))
                time.sleep(0.8)  # be polite to public APIs (Jikan rate limits)

        if misses:
            self.stdout.write(self.style.WARNING(f"\n{len(misses)} misses:"))
            for cat, title, err in misses:
                self.stdout.write(f"  - [{cat}] {title}: {err}")
        else:
            self.stdout.write(self.style.SUCCESS("\nAll titles saved."))
