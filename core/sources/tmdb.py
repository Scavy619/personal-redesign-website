"""Movies — The Movie Database (TMDB) API (free key from themoviedb.org)."""

import os

from .base import cached_fetch

NAME = "TMDB"
BASE = "https://api.themoviedb.org/3"
IMG = "https://image.tmdb.org/t/p"


def _key():
    return os.environ.get("TMDB_API_KEY", "").strip()


def _card(m):
    poster = m.get("poster_path")
    year = (m.get("release_date") or "")[:4]
    return {
        "id": str(m["id"]),
        "title": m.get("title") or "Untitled",
        "cover": f"{IMG}/w500{poster}" if poster else None,
        "subtitle": year or None,
    }


def browse():
    if not _key():
        return []
    data = cached_fetch("tmdb", "popular", f"{BASE}/movie/popular", params={"api_key": _key()})
    return [_card(m) for m in (data or {}).get("results", [])]


def search(q):
    if not _key():
        return []
    data = cached_fetch(
        "tmdb", f"search:{q.lower()}", f"{BASE}/search/movie",
        params={"api_key": _key(), "query": q},
    )
    return [_card(m) for m in (data or {}).get("results", [])]


def detail(ext_id):
    if not _key():
        return None
    m = cached_fetch(
        "tmdb", f"movie:{ext_id}", f"{BASE}/movie/{ext_id}",
        params={"api_key": _key(), "append_to_response": "videos,credits,images",
                "include_image_language": "en,null"},
    )
    if not m or "id" not in m:
        return None

    crew = (m.get("credits") or {}).get("crew", [])
    cast = (m.get("credits") or {}).get("cast", [])
    directors = [c["name"] for c in crew if c.get("job") == "Director"]

    def money(n):
        return f"${n:,}" if n else None

    attrs = {
        "Released": m.get("release_date"),
        "Runtime": f"{m['runtime']} min" if m.get("runtime") else None,
        "Genres": [g["name"] for g in m.get("genres", [])],
        "Rating": f"{m.get('vote_average', 0):.1f}/10 ({m.get('vote_count', 0):,} votes)",
        "Director": directors,
        "Cast": [c["name"] for c in cast[:6]],
        "Studios": [c["name"] for c in m.get("production_companies", [])[:4]],
        "Budget": money(m.get("budget")),
        "Revenue": money(m.get("revenue")),
        "Status": m.get("status"),
    }

    videos = [
        {"title": v.get("name") or v["type"], "youtube_id": v["key"]}
        for v in (m.get("videos") or {}).get("results", [])
        if v.get("site") == "YouTube" and v.get("type") in ("Trailer", "Teaser", "Clip")
    ][:4]

    images = [
        f"{IMG}/w780{b['file_path']}"
        for b in (m.get("images") or {}).get("backdrops", [])[:8]
        if b.get("file_path")
    ]

    poster = m.get("poster_path")
    backdrop = m.get("backdrop_path")
    return {
        "id": str(m["id"]),
        "title": m.get("title") or "Untitled",
        "cover": f"{IMG}/w500{poster}" if poster else None,
        "backdrop": f"{IMG}/w1280{backdrop}" if backdrop else None,
        "summary": m.get("overview"),
        "attrs": attrs,
        "videos": videos,
        "images": images,
        "source_name": NAME,
        "source_url": f"https://www.themoviedb.org/movie/{ext_id}",
    }
