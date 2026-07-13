from django.urls import re_path

from . import views

urlpatterns = [
    # SPA catch-all: every non-API, non-admin path serves the React shell so
    # deep links and hard refreshes work with client-side routing.
    re_path(r"^.*$", views.spa_index, name="spa_index"),
]
