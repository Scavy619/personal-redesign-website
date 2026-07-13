from django.contrib import admin

from .models import ExternalCache, Item, Post

admin.site.site_header = "Gamer's Paradise — Database"
admin.site.site_title = "Gamer's Paradise DB"
admin.site.index_title = "Manage your data"


@admin.register(Item)
class ItemAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "external_source", "created_at")
    list_filter = ("category", "external_source")
    search_fields = ("title", "summary")
    prepopulated_fields = {"slug": ("title",)}
    readonly_fields = ("created_at", "updated_at")


@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ("title", "kind", "published", "created_at")
    list_filter = ("kind", "published")
    search_fields = ("title", "content", "tags")
    prepopulated_fields = {"slug": ("title",)}
    readonly_fields = ("created_at", "updated_at")


@admin.register(ExternalCache)
class ExternalCacheAdmin(admin.ModelAdmin):
    list_display = ("source", "endpoint_key", "fetched_at")
    list_filter = ("source",)
    search_fields = ("endpoint_key",)
