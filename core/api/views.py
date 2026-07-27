"""JSON API for the React frontend. Thin views: source modules and models
already produce the response shapes; see core/sources/__init__.py."""

from django.db.models import Count
from django.http import JsonResponse
from django.utils.text import slugify
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle

import time

from ..analytics import build_games_analytics
from ..categories import CATEGORIES, MYSTIC
from ..matching import parse_title_line, pick_best
from ..models import Comment, Item, Post
from ..saving import save_detail_to_collection
from ..serializers import (
    CommentSerializer,
    ItemSerializer,
    PostDetailSerializer,
    PostListSerializer,
)
from ..sources import get_source
from .permissions import IsStaff


class CommentThrottle(UserRateThrottle):
    rate = "10/min"


def _cfg_or_404(category):
    if category not in CATEGORIES:
        return None
    return CATEGORIES[category]


@ensure_csrf_cookie
def csrf(request):
    """Sets the csrftoken cookie so the SPA can send X-CSRFToken on POSTs."""
    return JsonResponse({"ok": True})


@api_view(["GET"])
def categories(request):
    return Response({
        "categories": [
            {"slug": slug, **cfg} for slug, cfg in CATEGORIES.items()
        ],
        "mystic": {"slug": "mystic", **MYSTIC},
    })


@api_view(["GET"])
def category_cards(request, category):
    if not _cfg_or_404(category):
        return Response({"detail": "Unknown category."}, status=status.HTTP_404_NOT_FOUND)
    q = request.GET.get("q", "").strip()
    src = get_source(category)
    try:
        cards = src.search(q) if q else src.browse()
    except Exception:
        cards = []
    return Response({"q": q, "cards": cards or []})


@api_view(["GET"])
def collection(request, category):
    if not _cfg_or_404(category):
        return Response({"detail": "Unknown category."}, status=status.HTTP_404_NOT_FOUND)
    qs = Item.objects.filter(category=category)
    if request.GET.get("all") != "1":
        qs = qs[:12]
    return Response({"items": ItemSerializer(qs, many=True).data})


@api_view(["GET"])
def tracked(request):
    """Items with personal tracking set (status/wishlist), across categories."""
    qs = Item.objects.filter(attrs__has_key="My status") | Item.objects.filter(attrs__has_key="Wishlist")
    return Response({"items": ItemSerializer(qs.distinct()[:60], many=True).data})


@api_view(["GET"])
def item_detail(request, category, ext_id):
    if not _cfg_or_404(category):
        return Response({"detail": "Unknown category."}, status=status.HTTP_404_NOT_FOUND)
    src = get_source(category)
    try:
        d = src.detail(ext_id)
    except Exception:
        d = None
    if not d:
        return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
    saved = Item.objects.filter(category=category, external_id=str(ext_id)).first()
    return Response({
        **d,
        "is_saved": saved is not None,
        "saved_item": ItemSerializer(saved).data if saved else None,
    })


@api_view(["POST"])
@csrf_protect
@permission_classes([IsStaff])
def item_save(request, category, ext_id):
    cfg = _cfg_or_404(category)
    if not cfg:
        return Response({"detail": "Unknown category."}, status=status.HTTP_404_NOT_FOUND)
    src = get_source(category)
    try:
        d = src.detail(ext_id)
    except Exception:
        d = None
    if not d:
        return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
    item, created = save_detail_to_collection(category, ext_id, d)
    return Response(
        {
            "item": ItemSerializer(item).data,
            "message": f"“{d['title']}” saved to your {cfg['label']} collection.",
        },
        status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
    )


@api_view(["GET"])
def saved_item_detail(request, category, item_id):
    if not _cfg_or_404(category):
        return Response({"detail": "Unknown category."}, status=status.HTTP_404_NOT_FOUND)
    try:
        item = Item.objects.get(id=item_id, category=category)
    except Item.DoesNotExist:
        return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
    return Response({"item": ItemSerializer(item).data})


@api_view(["PATCH"])
@csrf_protect
@permission_classes([IsStaff])
def item_update(request, item_id):
    """Update my rating/review, and/or merge keys into attrs (attrs_merge)."""
    try:
        item = Item.objects.get(id=item_id)
    except Item.DoesNotExist:
        return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
    ser = ItemSerializer(item, data=request.data, partial=True)
    ser.is_valid(raise_exception=True)
    ser.save()
    merge = request.data.get("attrs_merge")
    if isinstance(merge, dict):
        attrs = dict(item.attrs or {})
        for k, v in merge.items():
            if v is None:
                attrs.pop(str(k), None)
            else:
                attrs[str(k)] = v
        item.attrs = attrs
        item.save(update_fields=["attrs", "updated_at"])
    return Response({"item": ItemSerializer(item).data})


@api_view(["GET"])
def stats(request):
    """Aggregate stats for the profile + dashboard: one call, everything."""
    from django.db.models import Avg
    from django.db.models.functions import TruncMonth

    counts = {c["category"]: c["n"] for c in
              Item.objects.values("category").annotate(n=Count("id"))}
    posts = Post.objects.filter(published=True).count()

    rated_qs = Item.objects.filter(rating__isnull=False)
    avg_by_cat = {
        r["category"]: round(r["avg"], 1)
        for r in rated_qs.values("category").annotate(avg=Avg("rating"))
    }
    histogram = {str(n): 0 for n in range(1, 11)}
    for r in rated_qs.values("rating").annotate(n=Count("id")):
        histogram[str(r["rating"])] = r["n"]

    def listy(val):
        if isinstance(val, (list, tuple)):
            return [str(v) for v in val]
        return [s.strip() for s in str(val).split(",") if s.strip()] if val else []

    genre_count = {}
    for attrs in Item.objects.exclude(attrs={}).values_list("attrs", flat=True):
        for g in listy((attrs or {}).get("Genres")):
            genre_count[g] = genre_count.get(g, 0) + 1
    top_genres = sorted(genre_count.items(), key=lambda t: -t[1])[:12]

    growth = [
        {"month": r["m"].strftime("%Y-%m"), "n": r["n"]}
        for r in Item.objects.annotate(m=TruncMonth("created_at"))
        .values("m").annotate(n=Count("id")).order_by("m")
    ]

    activity = [
        {
            "type": "item", "category": it.category, "title": it.title,
            "id": it.id, "external_id": it.external_id, "cover": it.cover_url,
            "rating": it.rating, "at": it.created_at,
        }
        for it in Item.objects.order_by("-created_at")[:8]
    ] + [
        {"type": "post", "kind": p.kind, "title": p.title, "slug": p.slug, "at": p.created_at}
        for p in Post.objects.filter(published=True).order_by("-created_at")[:4]
    ]
    activity.sort(key=lambda a: a["at"], reverse=True)

    reviews = Item.objects.exclude(review="").count()
    return Response({
        "counts": counts,
        "posts": posts,
        "rated": rated_qs.count(),
        "reviews": reviews,
        "avg_by_category": avg_by_cat,
        "histogram": histogram,
        "top_genres": [{"genre": g, "n": n} for g, n in top_genres],
        "growth": growth,
        "activity": activity[:10],
    })


DISCOVER_CATEGORIES = ["games", "movies", "tv", "tv-anime"]


@api_view(["GET"])
def discover(request):
    """Discovery rows: trending per category + 'because you loved X'."""
    owned = {
        cat: set(Item.objects.filter(category=cat).values_list("external_id", flat=True))
        for cat in DISCOVER_CATEGORIES
    }

    def fresh(cat, cards):
        return [c for c in (cards or []) if str(c.get("id")) not in owned[cat]][:16]

    rows = []
    for cat in DISCOVER_CATEGORIES:
        src = get_source(cat)
        try:
            trending = fresh(cat, src.browse())
        except Exception:
            trending = []
        if trending:
            rows.append({"kind": "trending", "category": cat, "cards": trending})

        loved = (
            Item.objects.filter(category=cat, rating__isnull=False)
            .order_by("-rating", "-created_at").first()
        )
        if loved:
            genres = loved.attrs.get("Genres")
            genre = (genres[0] if isinstance(genres, list) and genres
                     else str(genres).split(",")[0].strip() if genres else None)
            if genre:
                try:
                    cards = fresh(cat, src.search(genre))
                except Exception:
                    cards = []
                if cards:
                    rows.append({
                        "kind": "because", "category": cat,
                        "seed": loved.title, "genre": genre, "cards": cards,
                    })
    return Response({"rows": rows})


@api_view(["POST"])
@csrf_protect
@permission_classes([IsStaff])
def quick_add(request, category):
    """Batch add-by-name: search, best-match, fetch details, save — per line."""
    if not _cfg_or_404(category):
        return Response({"detail": "Unknown category."}, status=status.HTTP_404_NOT_FOUND)
    titles = request.data.get("titles")
    if not isinstance(titles, list) or not titles:
        return Response({"detail": "Send {'titles': [...]}."}, status=status.HTTP_400_BAD_REQUEST)
    if len(titles) > 30:
        return Response({"detail": "Max 30 titles per batch."}, status=status.HTTP_400_BAD_REQUEST)

    src = get_source(category)
    results = []
    for i, raw in enumerate(titles):
        line = str(raw).strip()
        if not line:
            continue
        title, year = parse_title_line(line)
        entry = {"input": line}
        try:
            card = pick_best(src.search(title), title, year, strict=True)
            if not card:
                entry["status"] = "not_found"
            else:
                d = src.detail(card["id"])
                if not d:
                    entry["status"] = "not_found"
                else:
                    item, created = save_detail_to_collection(category, card["id"], d)
                    entry["status"] = "added" if created else "exists"
                    entry["matched_title"] = d["title"]
                    entry["item"] = ItemSerializer(item).data
        except Exception:
            entry["status"] = "error"
        results.append(entry)
        if i < len(titles) - 1:
            time.sleep(0.4)  # stay polite to rate-limited APIs (Jikan)
    return Response({"results": results})


@api_view(["POST"])
@csrf_protect
@permission_classes([IsStaff])
def manual_add(request, category):
    """Create a title by hand for anything the public APIs don't know."""
    cfg = _cfg_or_404(category)
    if not cfg:
        return Response({"detail": "Unknown category."}, status=status.HTTP_404_NOT_FOUND)
    title = str(request.data.get("title") or "").strip()
    if not title:
        return Response({"detail": "Title is required."}, status=status.HTTP_400_BAD_REQUEST)

    year = str(request.data.get("year") or "").strip()
    cover_url = str(request.data.get("cover_url") or "").strip()
    summary = str(request.data.get("summary") or "").strip()
    notes = str(request.data.get("notes") or "").strip()

    if not cover_url and request.data.get("fetch_cover", True):
        src = get_source(category)
        try:
            card = pick_best(src.search(title), title, int(year) if year.isdigit() else None)
            if card and card.get("cover"):
                cover_url = card["cover"]
        except Exception:
            pass

    attrs = {k: v for k, v in {"Released": year, "Notes": notes}.items() if v}
    base = f"{slugify(title)[:280] or 'item'}-manual"
    slug, n = base, 2
    while Item.objects.filter(category=category, slug=slug).exists():
        slug, n = f"{base}-{n}", n + 1
    item = Item.objects.create(
        category=category,
        title=title,
        slug=slug,
        cover_url=cover_url,
        summary=summary[:2000],
        external_source="manual",
        external_id="",
        attrs=attrs,
    )
    return Response(
        {
            "item": ItemSerializer(item).data,
            "message": f"“{title}” added to your {cfg['label']} collection.",
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET"])
def games_analytics(request):
    return Response({"games": build_games_analytics()})


@api_view(["GET", "POST"])
@csrf_protect
def posts(request):
    if request.method == "GET":
        qs = Post.objects.filter(published=True)
        kind = request.GET.get("kind", "").strip()
        if kind:
            qs = qs.filter(kind__in=kind.split(","))
        return Response({"posts": PostListSerializer(qs, many=True).data})

    if not (request.user.is_authenticated and request.user.is_staff):
        return Response({"detail": "Admin access required."}, status=status.HTTP_403_FORBIDDEN)
    ser = PostDetailSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    post = Post(**ser.validated_data)
    base = slugify(post.title)[:300] or "post"
    slug, n = base, 2
    while Post.objects.filter(slug=slug).exists():
        slug, n = f"{base}-{n}", n + 1
    post.slug = slug
    post.save()
    return Response(
        {"post": PostDetailSerializer(post).data, "message": "Entry created."},
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET", "POST"])
@csrf_protect
def comments(request):
    if request.method == "GET":
        item_id = request.GET.get("item")
        post_id = request.GET.get("post")
        if bool(item_id) == bool(post_id):
            return Response(
                {"detail": "Pass exactly one of ?item= or ?post=."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        qs = Comment.objects.select_related("user")
        qs = qs.filter(item_id=item_id) if item_id else qs.filter(post_id=post_id)
        return Response({"comments": CommentSerializer(qs, many=True).data})

    if not request.user.is_authenticated:
        return Response({"detail": "Log in to comment."}, status=status.HTTP_403_FORBIDDEN)
    if not CommentThrottle().allow_request(request, None):
        return Response(
            {"detail": "Too many comments — slow down a little."},
            status=status.HTTP_429_TOO_MANY_REQUESTS,
        )
    ser = CommentSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    comment = ser.save(user=request.user)
    return Response(
        {"comment": CommentSerializer(comment).data}, status=status.HTTP_201_CREATED
    )


@api_view(["DELETE"])
@csrf_protect
def comment_detail(request, comment_id):
    try:
        comment = Comment.objects.get(id=comment_id)
    except Comment.DoesNotExist:
        return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
    u = request.user
    if not (u.is_authenticated and (u.is_staff or comment.user_id == u.id)):
        return Response(
            {"detail": "You can only delete your own comments."},
            status=status.HTTP_403_FORBIDDEN,
        )
    comment.delete()
    return Response({"ok": True})


@api_view(["GET"])
def post_detail(request, slug):
    try:
        post = Post.objects.get(slug=slug, published=True)
    except Post.DoesNotExist:
        return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
    return Response({"post": PostDetailSerializer(post).data})
