"""Movies — Cinemeta API (Stremio's public movie catalog, no key needed).

Default movies source when TMDB_API_KEY is not set. Replaces the iTunes
Search API, which silently blocks many datacenter/server IPs (HTTP 200
with zero results for every search and lookup), leaving search and detail
dead in production. Ids are IMDB ids (tt…).
"""

from urllib.parse import quote

from .base import cached_fetch

NAME = "Cinemeta"
BASE = "https://v3-cinemeta.strem.io"


def _card(m):
    year = str(m.get("releaseInfo") or m.get("year") or "")[:4]
    return {
        "id": str(m["id"]),
        "title": m.get("name") or "Untitled",
        "cover": m.get("poster"),
        "subtitle": year or None,
    }


def browse():
    data = cached_fetch("cinemeta", "top", f"{BASE}/catalog/movie/top.json")
    return [_card(m) for m in (data or {}).get("metas", [])[:24] if m.get("id")]


def search(q):
    data = cached_fetch("cinemeta", f"search:{q.lower()}",
                        f"{BASE}/catalog/movie/top/search={quote(q)}.json")
    return [_card(m) for m in (data or {}).get("metas", [])[:24] if m.get("id")]


def detail(ext_id):
    data = cached_fetch("cinemeta", f"movie:{ext_id}",
                        f"{BASE}/meta/movie/{quote(str(ext_id))}.json")
    m = (data or {}).get("meta")
    if not m:
        return None

    attrs = {
        "Released": (m.get("released") or "")[:10] or None,
        "Genres": m.get("genres") or m.get("genre"),
        "Runtime": m.get("runtime"),
        "Director": m.get("director"),
        "Cast": (m.get("cast") or [])[:6],
        "IMDB rating": m.get("imdbRating"),
        "Awards": m.get("awards"),
    }

    videos = [
        {"title": "Trailer", "youtube_id": t["source"]}
        for t in (m.get("trailers") or [])[:4]
        if t.get("source")
    ]

    return {
        "id": str(ext_id),
        "title": m.get("name") or "Untitled",
        "cover": m.get("poster"),
        "backdrop": m.get("background"),
        "summary": m.get("description"),
        "attrs": attrs,
        "videos": videos,
        "images": [],
        "source_name": NAME,
        "source_url": f"https://www.imdb.com/title/{ext_id}/"
        if str(ext_id).startswith("tt") else None,
    }
