"""AniList GraphQL API (no key needed) — fallback for Jikan.

api.jikan.moe regularly loses its connection to MyAnimeList and returns
504 for anything not in its edge cache. When that happens jikan.py falls
back here. Cards keep MyAnimeList ids (AniList's `idMal`) so results from
the two sources interchange freely; entries without a MAL id are skipped.
"""

import re

from .base import cached_fetch

NAME = "AniList"
API = "https://graphql.anilist.co"

CARD_FIELDS = """
      idMal
      format
      startDate { year }
      title { english romaji }
      coverImage { extraLarge large }
"""

DETAIL_QUERY = """
query ($idMal: Int, $type: MediaType) {
  Media(idMal: $idMal, type: $type) {
    idMal
    title { english romaji }
    description(asHtml: false)
    coverImage { extraLarge large }
    bannerImage
    format status averageScore genres
    episodes duration season seasonYear
    chapters volumes
    startDate { year } endDate { year }
    studios(isMain: true) { nodes { name } }
    staff(perPage: 6) { edges { role node { name { full } } } }
    trailer { id site }
    siteUrl
  }
}
"""


def _gql(cache_key, query, variables):
    return cached_fetch("anilist", cache_key, API,
                        json_body={"query": query, "variables": variables})


def _title(m):
    t = m.get("title") or {}
    return t.get("english") or t.get("romaji") or "Untitled"


def _card(m):
    year = (m.get("startDate") or {}).get("year")
    sub = " · ".join(str(p) for p in [m.get("format"), year] if p)
    img = m.get("coverImage") or {}
    return {
        "id": str(m["idMal"]),
        "title": _title(m),
        "cover": img.get("extraLarge") or img.get("large"),
        "subtitle": sub or None,
    }


def _cards(data):
    media = (((data or {}).get("data") or {}).get("Page") or {}).get("media") or []
    return [_card(m) for m in media if m.get("idMal")]


def browse(kind):
    query = ("query ($type: MediaType) { Page(perPage: 30) "
             "{ media(type: $type, sort: SCORE_DESC) {%s} } }" % CARD_FIELDS)
    data = _gql(f"top:{kind}", query, {"type": kind.upper()})
    return _cards(data)[:24]


def search(kind, q):
    query = ("query ($q: String, $type: MediaType) { Page(perPage: 30) "
             "{ media(search: $q, type: $type) {%s} } }" % CARD_FIELDS)
    data = _gql(f"search:{kind}:{q.lower()}", query, {"q": q, "type": kind.upper()})
    return _cards(data)[:24]


def detail(kind, ext_id):
    try:
        id_mal = int(ext_id)
    except (TypeError, ValueError):
        return None
    data = _gql(f"{kind}:{ext_id}", DETAIL_QUERY, {"idMal": id_mal, "type": kind.upper()})
    m = ((data or {}).get("data") or {}).get("Media")
    if not m:
        return None

    attrs = {
        "Type": m.get("format"),
        "Status": (m.get("status") or "").replace("_", " ").title() or None,
        "Score": f"{m['averageScore'] / 10:.1f} (AniList)" if m.get("averageScore") else None,
        "Genres": m.get("genres") or [],
    }
    start = (m.get("startDate") or {}).get("year")
    end = (m.get("endDate") or {}).get("year")
    if kind == "anime":
        attrs.update({
            "Episodes": m.get("episodes"),
            "Season": f"{m['season'].title()} {m.get('seasonYear') or ''}".strip()
            if m.get("season") else None,
            "Studios": [s["name"] for s in ((m.get("studios") or {}).get("nodes") or [])],
            "Duration": f"{m['duration']} min per ep" if m.get("duration") else None,
        })
    else:
        authors = [
            e["node"]["name"]["full"]
            for e in ((m.get("staff") or {}).get("edges") or [])
            if re.search(r"story|art", e.get("role") or "", re.I)
        ]
        attrs.update({
            "Chapters": m.get("chapters"),
            "Volumes": m.get("volumes"),
            "Published": f"{start} – {end or 'ongoing'}" if start else None,
            "Authors": authors,
        })

    videos = []
    trailer = m.get("trailer") or {}
    if trailer.get("site") == "youtube" and trailer.get("id"):
        videos.append({"title": "Trailer", "youtube_id": trailer["id"]})

    summary = re.sub(r"<br\s*/?>", "\n", m.get("description") or "")
    summary = re.sub(r"<[^>]+>", "", summary).strip()

    img = m.get("coverImage") or {}
    return {
        "id": str(ext_id),
        "title": _title(m),
        "cover": img.get("extraLarge") or img.get("large"),
        "backdrop": m.get("bannerImage"),
        "summary": summary or None,
        "attrs": attrs,
        "videos": videos,
        "images": [],
        "source_name": NAME,
        "source_url": m.get("siteUrl"),
    }
