from django.http import HttpResponse
from django.views.decorators.cache import never_cache

from django.contrib.staticfiles import finders


@never_cache
def spa_index(request):
    """Serve the Vite-built SPA shell; client-side routing takes over.

    Vite generates index.html with content-hashed asset URLs, so serving its
    file directly keeps every import URL consistent (a Django-templated shell
    with differently-hashed names once caused the bundle to load twice).
    """
    path = finders.find("core/dist/index.html")
    if not path:
        return HttpResponse(
            "Frontend build missing — run `npm run build` in frontend/.",
            status=503,
        )
    with open(path, "rb") as f:
        return HttpResponse(f.read(), content_type="text/html")
