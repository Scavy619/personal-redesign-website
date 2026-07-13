import requests

from datetime import timedelta

from django.utils import timezone

DEFAULT_TTL_HOURS = 24
HEADERS = {"Accept": "application/json", "User-Agent": "gamersParadise/1.0"}


def cached_fetch(source, cache_key, url, params=None, ttl_hours=DEFAULT_TTL_HOURS,
                 json_body=None):
    """Fetch JSON from a public API through the ExternalCache table.

    Secrets (API keys) belong in `params`, never in `cache_key`.
    Best-effort on both sides: a down database never blocks a fetch, and a
    failed fetch falls back to a stale cache row when one exists.
    `json_body` switches the request to a POST (GraphQL APIs like AniList);
    the response is cached under `cache_key` the same as a GET.
    """
    from core.models import ExternalCache

    row = None
    try:
        row = ExternalCache.objects.filter(source=source, endpoint_key=cache_key).first()
        if row and timezone.now() - row.fetched_at < timedelta(hours=ttl_hours):
            return row.payload
    except Exception:
        row = None

    try:
        if json_body is not None:
            res = requests.post(url, json=json_body, params=params, headers=HEADERS, timeout=12)
        else:
            res = requests.get(url, params=params, headers=HEADERS, timeout=12)
        if res.status_code != 200:
            return row.payload if row else None
        payload = res.json()
    except Exception:
        return row.payload if row else None

    try:
        ExternalCache.objects.update_or_create(
            source=source,
            endpoint_key=cache_key,
            defaults={"payload": payload, "fetched_at": timezone.now()},
        )
    except Exception:
        pass
    return payload
