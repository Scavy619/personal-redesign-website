"""Books — Open Library API (no key needed)."""

from .base import cached_fetch

NAME = "Open Library"
BASE = "https://openlibrary.org"
COVERS = "https://covers.openlibrary.org/b/id"


def _cover(cover_id, size="L"):
    return f"{COVERS}/{cover_id}-{size}.jpg" if cover_id else None


def browse():
    data = cached_fetch("openlibrary", "subject:fantasy", f"{BASE}/subjects/fantasy.json", params={"limit": 24})
    cards = []
    for w in (data or {}).get("works", []):
        cards.append({
            "id": w["key"].removeprefix("/works/"),
            "title": w.get("title") or "Untitled",
            "cover": _cover(w.get("cover_id")),
            "subtitle": ", ".join(a["name"] for a in w.get("authors", [])[:2]) or None,
        })
    return cards


def search(q):
    data = cached_fetch(
        "openlibrary", f"search:{q.lower()}", f"{BASE}/search.json",
        params={"q": q, "limit": 24, "fields": "key,title,author_name,cover_i,first_publish_year"},
    )
    cards = []
    for d in (data or {}).get("docs", []):
        if not d.get("key", "").startswith("/works/"):
            continue
        sub = ", ".join(d.get("author_name", [])[:2])
        if d.get("first_publish_year"):
            sub = f"{sub} · {d['first_publish_year']}" if sub else str(d["first_publish_year"])
        cards.append({
            "id": d["key"].removeprefix("/works/"),
            "title": d.get("title") or "Untitled",
            "cover": _cover(d.get("cover_i")),
            "subtitle": sub or None,
        })
    return cards


def detail(ext_id):
    w = cached_fetch("openlibrary", f"work:{ext_id}", f"{BASE}/works/{ext_id}.json")
    if not w or "key" not in w:
        return None

    desc = w.get("description")
    if isinstance(desc, dict):
        desc = desc.get("value")

    authors = []
    for a in (w.get("authors") or [])[:3]:
        akey = ((a.get("author") or {}).get("key") or "").removeprefix("/authors/")
        if not akey:
            continue
        adata = cached_fetch("openlibrary", f"author:{akey}", f"{BASE}/authors/{akey}.json", ttl_hours=24 * 7)
        if adata and adata.get("name"):
            authors.append(adata["name"])

    ratings = cached_fetch("openlibrary", f"ratings:{ext_id}", f"{BASE}/works/{ext_id}/ratings.json")
    avg = ((ratings or {}).get("summary") or {}).get("average")

    covers = [c for c in w.get("covers", []) if isinstance(c, int) and c > 0]

    attrs = {
        "Authors": authors,
        "First published": w.get("first_publish_date"),
        "Rating": f"{avg:.2f}/5" if avg else None,
        "Subjects": (w.get("subjects") or [])[:10],
        "Places": (w.get("subject_places") or [])[:6],
    }

    return {
        "id": ext_id,
        "title": w.get("title") or "Untitled",
        "cover": _cover(covers[0]) if covers else None,
        "backdrop": None,
        "summary": desc,
        "attrs": attrs,
        "videos": [],
        "images": [_cover(c) for c in covers[1:7]],
        "source_name": NAME,
        "source_url": f"{BASE}/works/{ext_id}",
    }
