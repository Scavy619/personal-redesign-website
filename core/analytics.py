"""Analytics helpers: flatten the games collection into chart-ready dicts."""

import re

from .models import Item


def build_games_analytics():
    """Flatten every saved game's freeform attrs into a chart-ready dict."""
    games = []
    for it in Item.objects.filter(category=Item.Category.GAMES).order_by("title"):
        a = it.attrs or {}

        def listy(val):
            if isinstance(val, (list, tuple)):
                return [str(v) for v in val]
            return [str(val)] if val else []

        year = a.get("Released")
        if isinstance(year, str):
            year = year[:4]
        try:
            year = int(year) if year else None
        except (TypeError, ValueError):
            year = None

        steam_pct, steam_label = None, ""
        m = re.match(r"(\d+)%(?:\s*\((.*)\))?", str(a.get("Steam rating") or ""))
        if m:
            steam_pct = int(m.group(1))
            steam_label = m.group(2) or ""

        metacritic = a.get("Metacritic")
        try:
            metacritic = int(metacritic) if metacritic is not None else None
        except (TypeError, ValueError):
            metacritic = None

        games.append({
            "id": it.id,
            "title": it.title,
            "cover": it.cover_url,
            "summary": it.summary,
            "platform": a.get("Platform") or ", ".join(listy(a.get("Platforms"))[:4]),
            "launcher": a.get("Launcher") or "",
            "genres": listy(a.get("Genres")),
            "year": year,
            "metacritic": metacritic,
            "steam": steam_pct,
            "steamLabel": steam_label,
            "dev": ", ".join(listy(a.get("Developers"))),
            "pub": ", ".join(listy(a.get("Publishers"))),
            "esrb": a.get("Age rating") or "",
            "rating": it.rating,
            "myStatus": a.get("My status") or "",
        })
    return games
