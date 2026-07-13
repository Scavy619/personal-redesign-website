"""Games — RAWG Video Games Database API (free key from rawg.io/apidocs)."""

import os

from .base import cached_fetch

NAME = "RAWG"
BASE = "https://api.rawg.io/api"


def _key():
    return os.environ.get("RAWG_API_KEY", "").strip()


def _card(g):
    year = (g.get("released") or "")[:4]
    return {
        "id": str(g["id"]),
        "title": g.get("name") or "Untitled",
        "cover": g.get("background_image"),
        "subtitle": year or None,
    }


def _list(cache_key, params):
    if not _key():
        return []
    data = cached_fetch("rawg", cache_key, f"{BASE}/games", params={**params, "key": _key()})
    return [_card(g) for g in (data or {}).get("results", [])]


def browse():
    return _list("browse", {"ordering": "-added", "page_size": 24})


def search(q):
    return _list(f"search:{q.lower()}", {"search": q, "page_size": 24})


def detail(ext_id):
    if not _key():
        return None
    key = {"key": _key()}
    g = cached_fetch("rawg", f"game:{ext_id}", f"{BASE}/games/{ext_id}", params=key)
    if not g or "id" not in g:
        return None

    shots = cached_fetch("rawg", f"shots:{ext_id}", f"{BASE}/games/{ext_id}/screenshots", params=key)
    movies = cached_fetch("rawg", f"movies:{ext_id}", f"{BASE}/games/{ext_id}/movies", params=key)

    def names(field, inner=None):
        vals = g.get(field) or []
        return [v[inner]["name"] if inner else v["name"] for v in vals if v]

    attrs = {
        "Released": g.get("released"),
        "Rating": f"{g.get('rating')}/5 ({g.get('ratings_count', 0):,} ratings)" if g.get("rating") else None,
        "Metacritic": g.get("metacritic"),
        "Genres": names("genres"),
        "Platforms": names("platforms", inner="platform"),
        "Developers": names("developers"),
        "Publishers": names("publishers"),
        "Average playtime": f"{g['playtime']} hours" if g.get("playtime") else None,
        "Age rating": (g.get("esrb_rating") or {}).get("name"),
        "Website": g.get("website"),
    }

    videos = []
    for m in (movies or {}).get("results", [])[:4]:
        src = (m.get("data") or {}).get("max") or (m.get("data") or {}).get("480")
        if src:
            videos.append({"title": m.get("name") or "Trailer", "mp4": src, "thumb": m.get("preview")})

    images = [s["image"] for s in (shots or {}).get("results", []) if s.get("image")][:8]

    return {
        "id": str(g["id"]),
        "title": g.get("name") or "Untitled",
        "cover": g.get("background_image"),
        "backdrop": g.get("background_image_additional") or g.get("background_image"),
        "summary": g.get("description_raw"),
        "attrs": attrs,
        "videos": videos,
        "images": images,
        "source_name": NAME,
        "source_url": f"https://rawg.io/games/{g.get('slug', ext_id)}",
    }
