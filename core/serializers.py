from rest_framework import serializers

from .models import Item, Post


class ItemSerializer(serializers.ModelSerializer):
    attrs = serializers.JSONField(required=False, read_only=True)
    rating = serializers.IntegerField(required=False, allow_null=True, min_value=1, max_value=10)

    class Meta:
        model = Item
        fields = [
            "id", "category", "title", "slug", "cover_url", "summary",
            "external_source", "external_id", "attrs", "rating", "review",
            "created_at",
        ]
        read_only_fields = [
            "id", "category", "title", "slug", "cover_url", "summary",
            "external_source", "external_id", "attrs", "created_at",
        ]


class PostListSerializer(serializers.ModelSerializer):
    tag_list = serializers.ListField(child=serializers.CharField(), read_only=True)

    class Meta:
        model = Post
        fields = ["id", "kind", "title", "slug", "tag_list", "created_at"]


class PostDetailSerializer(serializers.ModelSerializer):
    tag_list = serializers.ListField(child=serializers.CharField(), read_only=True)
    attrs = serializers.JSONField(required=False)

    class Meta:
        model = Post
        fields = [
            "id", "kind", "title", "slug", "content", "tags", "tag_list",
            "attrs", "published", "created_at", "updated_at",
        ]
        read_only_fields = ["slug", "published"]
