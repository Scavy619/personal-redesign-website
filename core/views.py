import re

import markdown as md

from django.contrib import messages
from django.http import Http404
from django.shortcuts import get_object_or_404, redirect, render
from django.utils.safestring import mark_safe
from django.utils.text import slugify

from .categories import CATEGORIES, MYSTIC
from .forms import PostForm
from .models import Item, Post
from .sources import get_source


def home(request):
    return render(request, "core/home.html")


def _category_or_404(category):
    if category not in CATEGORIES:
        raise Http404
    return CATEGORIES[category]


def category_view(request, category):
    cfg = _category_or_404(category)
    q = request.GET.get("q", "").strip()
    src = get_source(category)
    cards = src.search(q) if q else src.browse()
    saved = [] if q else Item.objects.filter(category=category)[:12]
    return render(request, "core/category.html", {
        "category": category,
        "cfg": cfg,
        "q": q,
        "cards": cards,
        "saved": saved,
    })


def detail_view(request, category, ext_id):
    cfg = _category_or_404(category)
    src = get_source(category)

    if request.method == "POST":
        d = src.detail(ext_id)
        if d:
            slug = f"{slugify(d['title'])[:280] or 'item'}-{ext_id}".lower()
            Item.objects.get_or_create(
                category=category,
                slug=slug,
                defaults={
                    "title": d["title"],
                    "cover_url": d["cover"] or "",
                    "summary": (d["summary"] or "")[:2000],
                    "external_source": d["source_name"],
                    "external_id": str(ext_id),
                    "attrs": {k: v for k, v in d["attrs"].items() if v},
                },
            )
            messages.success(request, f"“{d['title']}” saved to your {cfg['label']} collection.")
        return redirect(request.path)

    d = src.detail(ext_id)
    if not d:
        raise Http404
    attrs = [
        (k, ", ".join(str(x) for x in v) if isinstance(v, (list, tuple)) else v)
        for k, v in d["attrs"].items()
        if v not in (None, "", [])
    ]
    is_saved = Item.objects.filter(category=category, external_id=str(ext_id)).exists()
    return render(request, "core/detail.html", {
        "category": category,
        "cfg": cfg,
        "d": d,
        "attrs": attrs,
        "is_saved": is_saved,
    })


def mystic_list(request):
    posts = Post.objects.filter(published=True)
    return render(request, "core/mystic_list.html", {"cfg": MYSTIC, "posts": posts})


def mystic_detail(request, slug):
    post = get_object_or_404(Post, slug=slug, published=True)
    content_html = mark_safe(md.markdown(post.content, extensions=["extra", "sane_lists"]))
    return render(request, "core/mystic_detail.html", {
        "cfg": MYSTIC, "post": post, "content_html": content_html,
    })


def mystic_new(request):
    form = PostForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        post = form.save(commit=False)
        base = slugify(post.title)[:300] or "post"
        slug, n = base, 2
        while Post.objects.filter(slug=slug).exists():
            slug, n = f"{base}-{n}", n + 1
        post.slug = slug
        post.save()
        messages.success(request, "Entry created.")
        return redirect("mystic_detail", slug=post.slug)
    return render(request, "core/mystic_form.html", {"cfg": MYSTIC, "form": form})


def analytics(request):
    """Interactive analytics dashboard for the games collection."""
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
        })
    return render(request, "core/analytics.html", {"games": games})
