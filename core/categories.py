"""Tab configuration. The six media tabs are backed by public APIs; the
Mystic tab (journal/blog) is our own content and has its own routes."""

CATEGORIES = {
    "games": {
        "label": "Games",
        "tagline": "My library of 750+ games",
        "accent": "#8b5cf6",
        "placeholder": "Search games…",
        "icon": "🎮",
    },
    "movies": {
        "label": "Movies",
        "tagline": "Movies I've watched, with my verdicts",
        "accent": "#f43f5e",
        "placeholder": "Search movies…",
        "icon": "🎬",
    },
    "books": {
        "label": "Books",
        "tagline": "Books I've read and collected",
        "accent": "#f59e0b",
        "placeholder": "Search books…",
        "icon": "📚",
    },
    "manga": {
        "label": "Manga",
        "tagline": "Manga I'm reading and following",
        "accent": "#ec4899",
        "placeholder": "Search manga…",
        "icon": "📖",
    },
    "tv-anime": {
        "label": "Anime",
        "tagline": "Anime I've watched, with trailers",
        "accent": "#06b6d4",
        "placeholder": "Search anime…",
        "icon": "⛩️",
    },
    "tv": {
        "label": "TV Shows",
        "tagline": "Shows I've watched",
        "accent": "#a855f7",
        "placeholder": "Search TV shows…",
        "icon": "📺",
    },
    "sports": {
        "label": "Sports",
        "tagline": "Teams I follow",
        "accent": "#22c55e",
        "placeholder": "Search teams…",
        "icon": "🏆",
    },
}

MYSTIC = {
    "label": "Mystic",
    "tagline": "Journal entries and blog posts",
    "accent": "#eab308",
    "icon": "🔮",
}


def nav_tabs():
    tabs = [
        {"href": f"/{slug}/", "slug": slug, **cfg}
        for slug, cfg in CATEGORIES.items()
    ]
    tabs.append({"href": "/mystic/", "slug": "mystic", **MYSTIC})
    return tabs
