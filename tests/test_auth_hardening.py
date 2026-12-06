"""Audit fixes: long passwords, timing-safe login, email normalisation,
background reset email, and the streaming body-size limit."""
from __future__ import annotations

import os
import sys
from unittest import mock

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))


@pytest.fixture
def m():
    import main
    main.limiter.reset()
    main._login_failures.clear()
    with mock.patch.object(main, "log_security_event"):
        yield main


def test_register_rejects_password_over_72_bytes(m):
    client = TestClient(m.app)
    with mock.patch.object(m, "get_user_by_email", return_value=None), \
         mock.patch.object(m, "create_user") as create:
        r = client.post("/api/auth/register", json={"email": "a@b.co", "password": "Aa1!" + "x" * 80})
    assert r.status_code == 400
    assert "72" in r.json()["detail"]
    create.assert_not_called()


def test_register_rejects_malformed_email(m):
    client = TestClient(m.app)
    with mock.patch.object(m, "create_user") as create:
        r = client.post("/api/auth/register", json={"email": "not-an-email", "password": "GoodPass1!"})
    assert r.status_code == 400
    create.assert_not_called()


def test_register_stores_lowercased_email(m):
    client = TestClient(m.app)
    with mock.patch.object(m, "get_user_by_email", return_value=None), \
         mock.patch.object(m, "create_user", return_value=5) as create, \
         mock.patch.object(m, "_issue_verification_email"), \
         mock.patch.object(m, "get_user_role", return_value="user"):
        r = client.post("/api/auth/register", json={"email": "  Climber@Example.COM ", "password": "GoodPass1!"})
    assert r.status_code == 200
    assert create.call_args.args[0] == "climber@example.com"


def test_login_with_long_password_is_401_not_500(m):
    client = TestClient(m.app)
    stored = m.hash_password("short-Pass1!")
    with mock.patch.object(m, "get_user_by_email", return_value=(1, "a@b.co", stored, 0, None, True)), \
         mock.patch.object(m, "increment_failed_login"), \
         mock.patch("database._connect"):
        r = client.post("/api/auth/login", json={"email": "a@b.co", "password": "y" * 200})
    assert r.status_code == 401


def test_login_for_unknown_email_still_runs_bcrypt(m):
    client = TestClient(m.app)
    with mock.patch.object(m, "get_user_by_email", return_value=None), \
         mock.patch.object(m, "verify_password", return_value=True) as verify:
        r = client.post("/api/auth/login", json={"email": "ghost@b.co", "password": "whatever1!"})
    assert r.status_code == 401  # a dummy-hash "match" must never sign anyone in
    verify.assert_called_once_with("whatever1!", m._DUMMY_HASH)


def test_forgot_password_sends_in_background(m):
    client = TestClient(m.app)
    with mock.patch.object(m, "_send_password_reset") as send:
        r = client.post("/api/auth/forgot-password", json={"email": "  Someone@B.co"})
    assert r.status_code == 200
    send.assert_called_once_with("someone@b.co")


def test_chunked_body_over_limit_is_rejected(m):
    client = TestClient(m.app)

    def chunks():
        for _ in range(12):
            yield b"x" * 1024

    r = client.post("/api/triage", content=chunks(), headers={"content-type": "application/json"})
    assert r.status_code == 413


def test_non_numeric_content_length_is_400(m):
    client = TestClient(m.app)
    r = client.post("/api/triage", content=b"{}",
                    headers={"content-type": "application/json", "content-length": "abc"})
    assert r.status_code in (400, 413)
