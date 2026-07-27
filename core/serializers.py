from rest_framework import serializers

from .models import Comment, Item, Post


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


class CommentSerializer(serializers.ModelSerializer):
    author = serializers.CharField(source="user.username", read_only=True)
    author_is_staff = serializers.BooleanField(source="user.is_staff", read_only=True)

    class Meta:
        model = Comment
        fields = [
            "id", "author", "author_is_staff", "body", "parent",
            "item", "post", "created_at",
        ]
        read_only_fields = ["id", "author", "author_is_staff", "created_at"]

    def validate(self, data):
        item, post = data.get("item"), data.get("post")
        if bool(item) == bool(post):
            raise serializers.ValidationError("Set exactly one of item or post.")
        if not str(data.get("body") or "").strip():
            raise serializers.ValidationError("Comment can't be empty.")
        parent = data.get("parent")
        if parent:
            if parent.parent_id is not None:
                raise serializers.ValidationError("Replies can only go one level deep.")
            if parent.item_id != (item.id if item else None) or (
                parent.post_id != (post.id if post else None)
            ):
                raise serializers.ValidationError("Reply target mismatch.")
        return data
