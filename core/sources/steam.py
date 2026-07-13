"""Games — Steam storefront API (no key needed).

Used automatically when RAWG_API_KEY is not set. Steam only knows its own
catalog (no Nintendo/PlayStation exclusives — "zelda" finds nothing), so
searches that come back empty fall through to CheapShark, which indexes
several PC stores. CheapShark-only results get a "cs-" id prefix so
detail() can route them.
"""

from .base import cached_fetch

NAME = "Steam"
BASE = "https://store.steampowered.com/api"
CDN = "https://cdn.cloudflare.steamstatic.com/steam/apps"
CHEAPSHARK = "https://www.cheapshark.com/api/1.0"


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
    cards = [
        {
            "id": str(i["id"]),
            "title": i.get("name") or "Untitled",
            "cover": _cover(i["id"]),
            "subtitle": None,
        }
        for i in (data or {}).get("items", [])
    ]
    return cards or _cheapshark_search(q)


def _cheapshark_search(q):
    data = cached_fetch("cheapshark", f"search:{q.lower()}", f"{CHEAPSHARK}/games",
                        params={"title": q, "limit": 24})
    cards = []
    for g in data or []:
        if not g.get("gameID"):
            continue
        appid = g.get("steamAppID")
        cards.append({
            "id": str(appid) if appid else f"cs-{g['gameID']}",
            "title": g.get("external") or "Untitled",
            "cover": _cover(appid) if appid else g.get("thumb"),
            "subtitle": None,
        })
    return cards


def _cheapshark_detail(game_id):
    data = cached_fetch("cheapshark", f"game:{game_id}", f"{CHEAPSHARK}/games",
                        params={"id": game_id})
    info = (data or {}).get("info") or {}
    if not info.get("title"):
        return None
    if info.get("steamAppID"):
        d = detail(info["steamAppID"])
        if d:
            return d

    deals = (data or {}).get("deals") or []
    prices = [float(d["price"]) for d in deals if d.get("price")]
    ever = ((data or {}).get("cheapestPriceEver") or {}).get("price")
    attrs = {
        "Best price now": f"${min(prices):.2f}" if prices else None,
        "Cheapest ever": f"${float(ever):.2f}" if ever else None,
        "Store deals": len(deals) or None,
    }
    return {
        "id": f"cs-{game_id}",
        "title": info["title"],
        "cover": info.get("thumb"),
        "backdrop": None,
        "summary": None,
        "attrs": attrs,
        "videos": [],
        "images": [],
        "source_name": "CheapShark",
        "source_url": f"https://www.cheapshark.com/redirect?dealID={deals[0]['dealID']}"
        if deals and deals[0].get("dealID") else None,
    }


def detail(ext_id):
    if str(ext_id).startswith("cs-"):
        return _cheapshark_detail(str(ext_id)[3:])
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
