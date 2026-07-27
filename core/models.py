from django.conf import settings
from django.contrib.postgres.indexes import GinIndex
from django.db import models
from django.db.models import Q
from django.utils import timezone


class Item(models.Model):
    """A saved media item from any tab.

    Category-specific fields live in `attrs` (jsonb), so each tab can grow
    its own "columns" freely without schema migrations.
    """

    class Category(models.TextChoices):
        GAMES = "games", "Games"
        MOVIES = "movies", "Movies"
        BOOKS = "books", "Books"
        MANGA = "manga", "Manga"
        TV_ANIME = "tv-anime", "Anime"
        TV = "tv", "TV Shows"
        SPORTS = "sports", "Sports"

    category = models.CharField(max_length=20, choices=Category.choices)
    title = models.CharField(max_length=300)
    slug = models.SlugField(max_length=340)
    cover_url = models.URLField(max_length=500, blank=True, default="")
    summary = models.TextField(blank=True, default="")
    external_source = models.CharField(max_length=40, blank=True, default="")
    external_id = models.CharField(max_length=64, blank=True, default="")
    attrs = models.JSONField(default=dict, blank=True)
    rating = models.PositiveSmallIntegerField(
        null=True, blank=True, help_text="My score, 1–10"
    )
    review = models.TextField(blank=True, default="", help_text="My review (markdown)")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["category", "slug"], name="uniq_item_category_slug"),
        ]
        indexes = [
            GinIndex(fields=["attrs"], name="items_attrs_gin"),
            models.Index(fields=["category"], name="items_category_idx"),
        ]

    def __str__(self):
        return f"[{self.get_category_display()}] {self.title}"


class Post(models.Model):
    """Mystic tab: personal journal entries and blog posts (markdown)."""

    class Kind(models.TextChoices):
        JOURNAL = "journal", "Journal entry"
        BLOG = "blog", "Blog post"
        BOOK = "book", "Book note"
        FOOTBALL = "football", "Football"
        CRICKET = "cricket", "Cricket"
        SPORT = "sport", "Other sports"

    kind = models.CharField(max_length=10, choices=Kind.choices, default=Kind.JOURNAL)
    title = models.CharField(max_length=300)
    slug = models.SlugField(max_length=340, unique=True)
    content = models.TextField(blank=True, default="", help_text="Markdown supported")
    tags = models.CharField(max_length=300, blank=True, default="", help_text="Comma-separated tags")
    attrs = models.JSONField(default=dict, blank=True)
    published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    @property
    def tag_list(self):
        return [t.strip() for t in self.tags.split(",") if t.strip()]

    def __str__(self):
        return f"[{self.get_kind_display()}] {self.title}"


class Comment(models.Model):
    """Member comment on a saved item's verdict or a post. One-level replies."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="comments"
    )
    item = models.ForeignKey(
        Item, null=True, blank=True, on_delete=models.CASCADE, related_name="comments"
    )
    post = models.ForeignKey(
        Post, null=True, blank=True, on_delete=models.CASCADE, related_name="comments"
    )
    parent = models.ForeignKey(
        "self", null=True, blank=True, on_delete=models.CASCADE, related_name="replies"
    )
    body = models.TextField(max_length=2000)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(item__isnull=False, post__isnull=True)
                    | Q(item__isnull=True, post__isnull=False)
                ),
                name="comment_exactly_one_target",
            ),
        ]

    def __str__(self):
        target = self.item or self.post
        return f"{self.user.username} on {target}: {self.body[:40]}"


class ExternalCache(models.Model):
    """Cache of raw responses from the public APIs so upstream sites are hit rarely."""

    source = models.CharField(max_length=40)
    endpoint_key = models.CharField(max_length=500)
    payload = models.JSONField()
    fetched_at = models.DateTimeField(default=timezone.now)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["source", "endpoint_key"], name="uniq_cache_source_key"),
        ]

    def __str__(self):
        return f"{self.source}: {self.endpoint_key}"
