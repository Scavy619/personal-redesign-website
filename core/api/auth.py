"""Session auth for the SPA: open signup, login, logout, whoami."""

from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.views.decorators.csrf import csrf_protect

from rest_framework import status
from rest_framework.decorators import api_view, throttle_classes
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle


class SignupThrottle(AnonRateThrottle):
    rate = "5/hour"


def _user_payload(user):
    return {"username": user.username, "is_staff": user.is_staff}


@api_view(["POST"])
@csrf_protect
@throttle_classes([SignupThrottle])
def signup(request):
    username = str(request.data.get("username") or "").strip()
    password = str(request.data.get("password") or "")
    if not username or not password:
        return Response(
            {"detail": "Username and password are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if len(username) > 150:
        return Response(
            {"detail": "Username is too long."}, status=status.HTTP_400_BAD_REQUEST
        )
    if User.objects.filter(username__iexact=username).exists():
        return Response(
            {"detail": "That username is taken."}, status=status.HTTP_400_BAD_REQUEST
        )
    try:
        validate_password(password, user=User(username=username))
    except ValidationError as e:
        return Response(
            {"detail": " ".join(e.messages)}, status=status.HTTP_400_BAD_REQUEST
        )
    user = User.objects.create_user(username=username, password=password)
    login(request, user)
    return Response({"user": _user_payload(user)}, status=status.HTTP_201_CREATED)


@api_view(["POST"])
@csrf_protect
def login_view(request):
    username = str(request.data.get("username") or "").strip()
    password = str(request.data.get("password") or "")
    user = authenticate(request, username=username, password=password)
    if user is None:
        return Response(
            {"detail": "Invalid username or password."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    login(request, user)
    return Response({"user": _user_payload(user)})


@api_view(["POST"])
@csrf_protect
def logout_view(request):
    logout(request)
    return Response({"ok": True})


@api_view(["GET"])
def me(request):
    u = request.user
    return Response({"user": _user_payload(u) if u.is_authenticated else None})
