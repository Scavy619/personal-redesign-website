"""Movies — iTunes Search API (no key needed).

Used automatically when TMDB_API_KEY is not set.
"""

from .base import cached_fetch

NAME = "iTunes"
BASE = "https://itunes.apple.com"


def _art(url, size=600):
    return url.replace("100x100", f"{size}x{size}") if url else None


def browse():
    data = cached_fetch("itunes", "topmovies", f"{BASE}/us/rss/topmovies/limit=24/json")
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
    data = cached_fetch("itunes", f"search:{q.lower()}", f"{BASE}/search",
                        params={"term": q, "entity": "movie", "limit": 24, "country": "US"})
    return [
        {
            "id": str(r["trackId"]),
            "title": r.get("trackName") or "Untitled",
            "cover": _art(r.get("artworkUrl100")),
            "subtitle": (r.get("releaseDate") or "")[:4] or None,
        }
        for r in (data or {}).get("results", [])
        if r.get("trackId")
    ]


def detail(ext_id):
    data = cached_fetch("itunes", f"movie:{ext_id}", f"{BASE}/lookup", params={"id": ext_id})
    results = (data or {}).get("results") or []
    if not results:
        return None
    r = results[0]

    runtime = r.get("trackTimeMillis")
    attrs = {
        "Released": (r.get("releaseDate") or "")[:10],
        "Genre": r.get("primaryGenreName"),
        "Rated": r.get("contentAdvisoryRating"),
        "Runtime": f"{runtime // 60000} min" if runtime else None,
        "Director": r.get("artistName"),
        "Country": r.get("country"),
        "Price": f"{r['trackHdPrice']} {r.get('currency', '')}".strip()
        if r.get("trackHdPrice") else None,
    }

    videos = []
    if r.get("previewUrl"):
        videos.append({"title": "Preview", "mp4": r["previewUrl"],
                       "thumb": _art(r.get("artworkUrl100"))})

    return {
        "id": str(ext_id),
        "title": r.get("trackName") or "Untitled",
        "cover": _art(r.get("artworkUrl100")),
        "backdrop": None,
        "summary": r.get("longDescription") or r.get("shortDescription"),
        "attrs": attrs,
        "videos": videos,
        "images": [],
        "source_name": NAME,
        "source_url": r.get("trackViewUrl"),
    }
