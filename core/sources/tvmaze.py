"""TV Shows — TVmaze API (no key needed).

Replaces the iTunes Search API for the TV tab, which silently blocks many
datacenter/server IPs (HTTP 200 with zero results for every search and
lookup). Ids are TVmaze show ids.
"""

import re

from .base import cached_fetch

NAME = "TVmaze"
BASE = "https://api.tvmaze.com"


def _card(s):
    year = (s.get("premiered") or "")[:4]
    return {
        "id": str(s["id"]),
        "title": s.get("name") or "Untitled",
        "cover": (s.get("image") or {}).get("original") or (s.get("image") or {}).get("medium"),
        "subtitle": year or None,
    }


def browse():
    # TVmaze has no "top" endpoint; its first index page holds 250 shows,
    # so rank those by rating for a stable, cacheable default listing.
    data = cached_fetch("tvmaze", "index:0", f"{BASE}/shows", params={"page": 0})
    shows = sorted(
        (s for s in (data or []) if s.get("id")),
        key=lambda s: (s.get("rating") or {}).get("average") or 0,
        reverse=True,
    )
    return [_card(s) for s in shows[:24]]


def search(q):
    data = cached_fetch("tvmaze", f"search:{q.lower()}", f"{BASE}/search/shows",
                        params={"q": q})
    return [_card(r["show"]) for r in (data or []) if (r.get("show") or {}).get("id")][:24]


def detail(ext_id):
    data = cached_fetch("tvmaze", f"show:{ext_id}", f"{BASE}/shows/{ext_id}")
    if not (data or {}).get("id"):
        return None
    s = data

    network = (s.get("network") or s.get("webChannel") or {}).get("name")
    ended = (s.get("ended") or "")[:4]
    premiered = (s.get("premiered") or "")[:4]
    attrs = {
        "Status": s.get("status"),
        "Genres": s.get("genres"),
        "Premiered": s.get("premiered"),
        "Years": f"{premiered} – {ended or 'present'}" if premiered else None,
        "Network": network,
        "Runtime": f"{s['runtime']} min" if s.get("runtime") else None,
        "Rating": (s.get("rating") or {}).get("average"),
        "Language": s.get("language"),
    }

    summary = re.sub(r"<[^>]+>", "", s.get("summary") or "").strip()

    return {
        "id": str(ext_id),
        "title": s.get("name") or "Untitled",
        "cover": (s.get("image") or {}).get("original"),
        "backdrop": None,
        "summary": summary or None,
        "attrs": attrs,
        "videos": [],
        "images": [],
        "source_name": NAME,
        "source_url": s.get("officialSite") or s.get("url"),
    }
