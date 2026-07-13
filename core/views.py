from django.shortcuts import render


def spa_index(request):
    """Serve the React SPA shell; client-side routing takes over from here."""
    return render(request, "core/index.html")
