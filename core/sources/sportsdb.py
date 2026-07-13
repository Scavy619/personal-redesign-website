"""Sports — TheSportsDB API (free tier key "3" works out of the box)."""

import os

from .base import cached_fetch

NAME = "TheSportsDB"


def _base():
    key = os.environ.get("THESPORTSDB_API_KEY", "").strip() or "3"
    return f"https://www.thesportsdb.com/api/v1/json/{key}"


def _badge(t):
    return t.get("strBadge") or t.get("strTeamBadge")


def _card(t):
    return {
        "id": str(t["idTeam"]),
        "title": t.get("strTeam") or "Unknown team",
        "cover": _badge(t),
        "subtitle": t.get("strLeague"),
    }


BROWSE_LEAGUES = ["English Premier League", "NBA"]


def browse():
    cards = []
    for league in BROWSE_LEAGUES:
        data = cached_fetch(
            "sportsdb", f"league:{league}", f"{_base()}/search_all_teams.php",
            params={"l": league},
        )
        cards.extend(_card(t) for t in (data or {}).get("teams") or [])
    return cards[:24]


def search(q):
    data = cached_fetch(
        "sportsdb", f"search:{q.lower()}", f"{_base()}/searchteams.php", params={"t": q},
    )
    return [_card(t) for t in (data or {}).get("teams") or []]


def detail(ext_id):
    data = cached_fetch("sportsdb", f"team:{ext_id}", f"{_base()}/lookupteam.php", params={"id": ext_id})
    teams = (data or {}).get("teams") or []
    if not teams:
        return None
    t = teams[0]

    attrs = {
        "Sport": t.get("strSport"),
        "League": t.get("strLeague"),
        "Country": t.get("strCountry"),
        "Location": t.get("strLocation"),
        "Stadium": t.get("strStadium"),
        "Capacity": f"{int(t['intStadiumCapacity']):,}" if t.get("intStadiumCapacity") else None,
        "Formed": t.get("intFormedYear"),
        "Website": t.get("strWebsite"),
        "YouTube": t.get("strYoutube"),
    }

    images = [
        t.get(f"strFanart{i}") for i in range(1, 5)
    ] + [t.get("strStadiumThumb"), t.get("strTeamBanner") or t.get("strBanner")]
    images = [i for i in images if i]

    return {
        "id": str(t["idTeam"]),
        "title": t.get("strTeam") or "Unknown team",
        "cover": _badge(t),
        "backdrop": t.get("strFanart1"),
        "summary": t.get("strDescriptionEN"),
        "attrs": attrs,
        "videos": [],
        "images": images,
        "source_name": NAME,
        "source_url": f"https://www.thesportsdb.com/team/{ext_id}",
    }
