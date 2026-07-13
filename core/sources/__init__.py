"""Source clients: one module per public API, all exposing the same shape.

Each client provides:
  NAME         attribution name (e.g. "TMDB")
  browse()     default listing  -> list of card dicts
  search(q)    search results   -> list of card dicts
  detail(id)   one item         -> detail dict or None

Card:   {id, title, cover, subtitle}
Detail: {id, title, cover, backdrop, summary, attrs, videos, images,
         source_name, source_url}

Games and Movies work without any key (Steam / iTunes). If RAWG_API_KEY or
TMDB_API_KEY is set in .env, those richer sources take over automatically.
"""

import os

from . import itunes, jikan, openlibrary, rawg, sportsdb, steam, tmdb

SOURCES = {
    "books": openlibrary,
    "manga": jikan.manga,
    "tv-anime": jikan.anime,
    "sports": sportsdb,
}


def get_source(category):
    if category == "games":
        return rawg if os.environ.get("RAWG_API_KEY", "").strip() else steam
    if category == "movies":
        return tmdb if os.environ.get("TMDB_API_KEY", "").strip() else itunes
    return SOURCES[category]
