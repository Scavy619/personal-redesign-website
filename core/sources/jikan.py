"""TV Anime and Manga — Jikan API (MyAnimeList data, no key needed).

Exposes two client objects with the standard interface:
  jikan.anime  and  jikan.manga

Jikan periodically loses its connection to MyAnimeList and 504s on any
request missing from its edge cache. Plain URLs (no query params) are the
most likely to be cached, so we never send `limit=`; whenever Jikan comes
back empty we fall back to AniList (same MAL ids, see anilist.py).
"""

from . import anilist
from .base import cached_fetch

BASE = "https://api.jikan.moe/v4"


class _Jikan:
    def __init__(self, kind):
        self.kind = kind  # "anime" | "manga"
        self.NAME = "MyAnimeList"

    def _card(self, e):
        img = ((e.get("images") or {}).get("jpg") or {})
        year = e.get("year") or (e.get("published") or {}).get("prop", {}).get("from", {}).get("year")
        sub = " · ".join(str(p) for p in [e.get("type"), year] if p)
        return {
            "id": str(e["mal_id"]),
            "title": e.get("title_english") or e.get("title") or "Untitled",
            "cover": img.get("large_image_url") or img.get("image_url"),
            "subtitle": sub or None,
        }

    def browse(self):
        data = cached_fetch("jikan", f"top:{self.kind}", f"{BASE}/top/{self.kind}")
        cards = [self._card(e) for e in (data or {}).get("data", [])[:24]]
        return cards or anilist.browse(self.kind)

    def search(self, q):
        data = cached_fetch(
            "jikan", f"search:{self.kind}:{q.lower()}", f"{BASE}/{self.kind}",
            params={"q": q},
        )
        cards = [self._card(e) for e in (data or {}).get("data", [])[:24]]
        return cards or anilist.search(self.kind, q)

    def detail(self, ext_id):
        full = cached_fetch("jikan", f"{self.kind}:{ext_id}", f"{BASE}/{self.kind}/{ext_id}/full")
        e = (full or {}).get("data")
        if not e:
            return anilist.detail(self.kind, ext_id)

        pics = cached_fetch("jikan", f"pics:{self.kind}:{ext_id}", f"{BASE}/{self.kind}/{ext_id}/pictures")

        def names(field):
            return [x["name"] for x in e.get(field) or [] if x.get("name")]

        attrs = {
            "Type": e.get("type"),
            "Status": e.get("status"),
            "Score": f"{e['score']} ({e.get('scored_by', 0):,} users)" if e.get("score") else None,
            "Rank": f"#{e['rank']}" if e.get("rank") else None,
            "Genres": names("genres") + names("themes"),
        }
        if self.kind == "anime":
            attrs.update({
                "Episodes": e.get("episodes"),
                "Aired": (e.get("aired") or {}).get("string"),
                "Season": f"{e.get('season', '').title()} {e.get('year')}" if e.get("season") else None,
                "Studios": names("studios"),
                "Source": e.get("source"),
                "Duration": e.get("duration"),
                "Age rating": e.get("rating"),
            })
        else:
            attrs.update({
                "Chapters": e.get("chapters"),
                "Volumes": e.get("volumes"),
                "Published": (e.get("published") or {}).get("string"),
                "Authors": [a["name"] for a in e.get("authors") or []],
                "Serialization": [s["name"] for s in e.get("serializations") or []],
            })

        videos = []
        trailer = e.get("trailer") or {}
        if trailer.get("youtube_id"):
            videos.append({"title": "Trailer", "youtube_id": trailer["youtube_id"]})

        img = ((e.get("images") or {}).get("jpg") or {})
        images = [
            (p.get("jpg") or {}).get("large_image_url")
            for p in (pics or {}).get("data", [])[:8]
        ]
        images = [i for i in images if i]

        return {
            "id": str(e["mal_id"]),
            "title": e.get("title_english") or e.get("title") or "Untitled",
            "cover": img.get("large_image_url") or img.get("image_url"),
            "backdrop": None,
            "summary": e.get("synopsis"),
            "attrs": attrs,
            "videos": videos,
            "images": images,
            "source_name": self.NAME,
            "source_url": e.get("url"),
        }


anime = _Jikan("anime")
manga = _Jikan("manga")
