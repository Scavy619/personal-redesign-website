"""Tab configuration. The six media tabs are backed by public APIs; the
Mystic tab (journal/blog) is our own content and has its own routes."""

CATEGORIES = {
    "games": {
        "label": "Games",
        "tagline": "Trending and top-rated video games",
        "accent": "#8b5cf6",
        "placeholder": "Search games…",
        "icon": "🎮",
    },
    "movies": {
        "label": "Movies",
        "tagline": "Popular movies, with trailers",
        "accent": "#f43f5e",
        "placeholder": "Search movies…",
        "icon": "🎬",
    },
    "books": {
        "label": "Books",
        "tagline": "Explore the open library of books",
        "accent": "#f59e0b",
        "placeholder": "Search books…",
        "icon": "📚",
    },
    "manga": {
        "label": "Manga",
        "tagline": "Top manga from the community",
        "accent": "#ec4899",
        "placeholder": "Search manga…",
        "icon": "📖",
    },
    "tv-anime": {
        "label": "TV Anime",
        "tagline": "Top anime series, with trailers",
        "accent": "#06b6d4",
        "placeholder": "Search anime…",
        "icon": "⛩️",
    },
    "sports": {
        "label": "Sports",
        "tagline": "Teams, stadiums and leagues",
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
