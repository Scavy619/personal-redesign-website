"""Games — Steam storefront API (no key needed).

Used automatically when RAWG_API_KEY is not set.
"""

from .base import cached_fetch

NAME = "Steam"
BASE = "https://store.steampowered.com/api"
CDN = "https://cdn.cloudflare.steamstatic.com/steam/apps"


def _cover(appid):
    return f"{CDN}/{appid}/header.jpg"


def browse():
    data = cached_fetch("steam", "featured", f"{BASE}/featuredcategories",
                        params={"cc": "US", "l": "english"})
    cards, seen = [], set()
    for section in ("top_sellers", "new_releases", "specials"):
        for g in ((data or {}).get(section) or {}).get("items", []):
            if g.get("id") in seen or not g.get("name"):
                continue
            seen.add(g["id"])
            cards.append({
                "id": str(g["id"]),
                "title": g["name"],
                "cover": g.get("header_image") or _cover(g["id"]),
                "subtitle": None,
            })
    return cards[:24]


def search(q):
    data = cached_fetch("steam", f"search:{q.lower()}", f"{BASE}/storesearch/",
                        params={"term": q, "cc": "US", "l": "english"})
    return [
        {
            "id": str(i["id"]),
            "title": i.get("name") or "Untitled",
            "cover": _cover(i["id"]),
            "subtitle": None,
        }
        for i in (data or {}).get("items", [])
    ]


def detail(ext_id):
    data = cached_fetch("steam", f"app:{ext_id}", f"{BASE}/appdetails",
                        params={"appids": ext_id, "cc": "US", "l": "english"})
    entry = (data or {}).get(str(ext_id)) or {}
    if not entry.get("success"):
        return None
    d = entry.get("data") or {}

    attrs = {
        "Released": (d.get("release_date") or {}).get("date"),
        "Genres": [g["description"] for g in d.get("genres") or []],
        "Developers": d.get("developers"),
        "Publishers": d.get("publishers"),
        "Metacritic": (d.get("metacritic") or {}).get("score"),
        "Platforms": [k.title() for k, v in (d.get("platforms") or {}).items() if v],
        "Price": (d.get("price_overview") or {}).get("final_formatted"),
        "Recommendations": f"{(d.get('recommendations') or {}).get('total', 0):,}"
        if d.get("recommendations") else None,
    }

    videos = []
    for m in (d.get("movies") or [])[:4]:
        src = (m.get("mp4") or {}).get("max") or (m.get("mp4") or {}).get("480")
        if src:
            videos.append({"title": m.get("name") or "Trailer", "mp4": src,
                           "thumb": m.get("thumbnail")})

    images = [s["path_full"] for s in (d.get("screenshots") or [])[:8] if s.get("path_full")]

    return {
        "id": str(ext_id),
        "title": d.get("name") or "Untitled",
        "cover": d.get("header_image") or _cover(ext_id),
        "backdrop": d.get("background_raw") or (images[0] if images else None),
        "summary": d.get("short_description"),
        "attrs": attrs,
        "videos": videos,
        "images": images,
        "source_name": NAME,
        "source_url": f"https://store.steampowered.com/app/{ext_id}",
    }
