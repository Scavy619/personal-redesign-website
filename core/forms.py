from django import forms

from .models import Post


class PostForm(forms.ModelForm):
    class Meta:
        model = Post
        fields = ["kind", "title", "tags", "content"]
        widgets = {
            "title": forms.TextInput(attrs={"placeholder": "Title"}),
            "tags": forms.TextInput(attrs={"placeholder": "dreams, tarot, astrology"}),
            "content": forms.Textarea(attrs={"rows": 14, "placeholder": "Write in markdown…"}),
        }
