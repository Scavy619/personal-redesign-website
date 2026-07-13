"""TV Shows — iTunes Search API (no key needed).

Same shape as itunes.py but for TV seasons/shows.
"""

from .base import cached_fetch

NAME = "iTunes"
BASE = "https://itunes.apple.com"


def _art(url, size=600):
    return url.replace("100x100", f"{size}x{size}") if url else None


def browse():
    data = cached_fetch("itunes-tv", "toptvseasons", f"{BASE}/us/rss/toptvseasons/limit=24/json")
    cards = []
    for e in ((data or {}).get("feed") or {}).get("entry") or []:
        tid = ((e.get("id") or {}).get("attributes") or {}).get("im:id")
        if not tid:
            continue
        imgs = e.get("im:image") or []
        img = imgs[-1]["label"].replace("170x170", "600x600") if imgs else None
        year = ((e.get("im:releaseDate") or {}).get("label") or "")[:4]
        cards.append({
            "id": str(tid),
            "title": (e.get("im:name") or {}).get("label") or "Untitled",
            "cover": img,
            "subtitle": year or None,
        })
    return cards


def search(q):
    data = cached_fetch("itunes-tv", f"search:{q.lower()}", f"{BASE}/search",
                        params={"term": q, "entity": "tvSeason", "limit": 24, "country": "US"})
    return [
        {
            "id": str(r["collectionId"]),
            "title": r.get("collectionName") or "Untitled",
            "cover": _art(r.get("artworkUrl100")),
            "subtitle": (r.get("releaseDate") or "")[:4] or None,
        }
        for r in (data or {}).get("results", [])
        if r.get("collectionId")
    ]


def detail(ext_id):
    data = cached_fetch("itunes-tv", f"season:{ext_id}", f"{BASE}/lookup", params={"id": ext_id})
    results = (data or {}).get("results") or []
    if not results:
        return None
    r = results[0]

    attrs = {
        "Released": (r.get("releaseDate") or "")[:10],
        "Genre": r.get("primaryGenreName"),
        "Rated": r.get("contentAdvisoryRating"),
        "Episodes": r.get("trackCount"),
        "Network / studio": r.get("artistName"),
        "Country": r.get("country"),
        "Price": f"{r['collectionHdPrice']} {r.get('currency', '')}".strip()
        if r.get("collectionHdPrice") else None,
    }

    return {
        "id": str(ext_id),
        "title": r.get("collectionName") or "Untitled",
        "cover": _art(r.get("artworkUrl100")),
        "backdrop": None,
        "summary": r.get("longDescription") or r.get("description"),
        "attrs": attrs,
        "videos": [],
        "images": [],
        "source_name": NAME,
        "source_url": r.get("collectionViewUrl"),
    }
