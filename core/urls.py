from django.urls import path
from django.views.generic import RedirectView

from . import views

urlpatterns = [
    path("", views.home, name="home"),
    path("games/analytics/", views.analytics, name="analytics"),
    path("analytics/", RedirectView.as_view(url="/games/analytics/", permanent=False)),
    path("mystic/", views.mystic_list, name="mystic_list"),
    path("mystic/new/", views.mystic_new, name="mystic_new"),
    path("mystic/<slug:slug>/", views.mystic_detail, name="mystic_detail"),
    path("<str:category>/", views.category_view, name="category"),
    path("<str:category>/<str:ext_id>/", views.detail_view, name="detail"),
]
