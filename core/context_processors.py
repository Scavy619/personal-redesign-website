from .categories import nav_tabs as _tabs


def nav_tabs(request):
    return {"nav_tabs": _tabs()}
