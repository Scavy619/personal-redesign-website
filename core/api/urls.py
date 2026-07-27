from django.urls import path

from . import auth, views

urlpatterns = [
    path("categories/", views.categories, name="api_categories"),
    path("csrf/", views.csrf, name="api_csrf"),
    path("auth/signup/", auth.signup, name="api_signup"),
    path("auth/login/", auth.login_view, name="api_login"),
    path("auth/logout/", auth.logout_view, name="api_logout"),
    path("auth/me/", auth.me, name="api_me"),
    path("comments/", views.comments, name="api_comments"),
    path("comments/<int:comment_id>/", views.comment_detail, name="api_comment_detail"),
    path("stats/", views.stats, name="api_stats"),
    path("discover/", views.discover, name="api_discover"),
    path("tracked/", views.tracked, name="api_tracked"),
    path("items/<int:item_id>/", views.item_update, name="api_item_update"),
    path("games/analytics/", views.games_analytics, name="api_games_analytics"),
    path("posts/", views.posts, name="api_posts"),
    path("posts/<slug:slug>/", views.post_detail, name="api_post_detail"),
    # Order matters: fixed segments must not be swallowed by <str:ext_id>.
    path("<str:category>/quick-add/", views.quick_add, name="api_quick_add"),
    path("<str:category>/manual-add/", views.manual_add, name="api_manual_add"),
    path("<str:category>/collection/", views.collection, name="api_collection"),
    path("<str:category>/saved/<int:item_id>/", views.saved_item_detail, name="api_saved_item"),
    path("<str:category>/<str:ext_id>/save/", views.item_save, name="api_item_save"),
    path("<str:category>/<str:ext_id>/", views.item_detail, name="api_item_detail"),
    path("<str:category>/", views.category_cards, name="api_category_cards"),
]
