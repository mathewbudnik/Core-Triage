"""Tokens are revocable: a deleted user or a bumped token_version gets 401."""
from __future__ import annotations

import os
import sys
from datetime import UTC, datetime, timedelta
from unittest import mock

import jwt
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

pytestmark = pytest.mark.real_token_version


@pytest.fixture
def app_main():
    import main
    return main


def _get_me(main, token):
    client = TestClient(main.app)
    with mock.patch.object(main, "get_user_by_id", return_value=(7, "u@example.com", True, "pro")), \
         mock.patch.object(main, "get_user_tier", return_value="pro"), \
         mock.patch.object(main, "get_user_role", return_value="user"), \
         mock.patch.object(main, "is_email_verified", return_value=True), \
         mock.patch.object(main, "get_display_name", return_value=None), \
         mock.patch.object(main, "get_leaderboard_private", return_value=False), \
         mock.patch.object(main, "get_avatar", return_value=(None, None)), \
         mock.patch.object(main, "get_subscription_state", return_value=None):
        return client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})


def test_current_version_is_accepted(app_main):
    with mock.patch.object(app_main, "get_token_version", return_value=3):
        token = app_main.create_token(7, "u@example.com")
        assert _get_me(app_main, token).status_code == 200


def test_bumped_version_is_rejected(app_main):
    with mock.patch.object(app_main, "get_token_version", return_value=3):
        token = app_main.create_token(7, "u@example.com")
    with mock.patch.object(app_main, "get_token_version", return_value=4):
        assert _get_me(app_main, token).status_code == 401


def test_deleted_user_is_rejected(app_main):
    token = app_main.create_token(7, "u@example.com", token_version=0)
    with mock.patch.object(app_main, "get_token_version", return_value=None):
        assert _get_me(app_main, token).status_code == 401


def test_legacy_token_without_tv_still_works_at_version_zero(app_main):
    legacy = jwt.encode(
        {"sub": "7", "email": "u@example.com", "exp": datetime.now(UTC) + timedelta(hours=1)},
        app_main.SECRET_KEY, algorithm="HS256",
    )
    with mock.patch.object(app_main, "get_token_version", return_value=0):
        assert _get_me(app_main, legacy).status_code == 200


def test_forged_signature_is_rejected(app_main):
    forged = jwt.encode({"sub": "7", "email": "u@example.com", "tv": 0}, "not-the-secret-but-long-enough-for-hs256", algorithm="HS256")
    with mock.patch.object(app_main, "get_token_version", return_value=0):
        assert _get_me(app_main, forged).status_code == 401


def test_logout_everywhere_bumps_version(app_main):
    token = app_main.create_token(7, "u@example.com", token_version=0)
    client = TestClient(app_main.app)
    with mock.patch.object(app_main, "get_token_version", return_value=0), \
         mock.patch.object(app_main, "bump_token_version") as bump, \
         mock.patch.object(app_main, "log_security_event"):
        r = client.post("/api/auth/logout-everywhere", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    bump.assert_called_once_with(7)
