"""JSON API for the React frontend. Thin views: source modules and models
already produce the response shapes; see core/sources/__init__.py."""

from django.db.models import Count
from django.http import JsonResponse
from django.utils.text import slugify
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie

from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from ..analytics import build_games_analytics
from ..categories import CATEGORIES, MYSTIC
from ..models import Item, Post
from ..saving import save_detail_to_collection
from ..serializers import ItemSerializer, PostDetailSerializer, PostListSerializer
from ..sources import get_source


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
def item_update(request, item_id):
    """Update my rating/review on a saved item."""
    try:
        item = Item.objects.get(id=item_id)
    except Item.DoesNotExist:
        return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
    ser = ItemSerializer(item, data=request.data, partial=True)
    ser.is_valid(raise_exception=True)
    ser.save()
    return Response({"item": ser.data})


@api_view(["GET"])
def stats(request):
    counts = {c["category"]: c["n"] for c in
              Item.objects.values("category").annotate(n=Count("id"))}
    posts = Post.objects.filter(published=True).count()
    return Response({"counts": counts, "posts": posts})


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


@api_view(["GET"])
def post_detail(request, slug):
    try:
        post = Post.objects.get(slug=slug, published=True)
    except Post.DoesNotExist:
        return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
    return Response({"post": PostDetailSerializer(post).data})
