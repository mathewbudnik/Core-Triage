"""Rate-limit key uses an unforgeable client IP; logins are throttled per email."""
from __future__ import annotations

import os
import sys
from unittest import mock

from fastapi.testclient import TestClient
from starlette.requests import Request

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))


def _request(headers: dict[str, str], peer: str = "10.0.0.1") -> Request:
    scope = {
        "type": "http",
        "headers": [(k.lower().encode(), v.encode()) for k, v in headers.items()],
        "client": (peer, 1234),
    }
    return Request(scope)


def test_spoofed_x_forwarded_for_is_ignored():
    from main import _get_client_ip
    assert _get_client_ip(_request({"X-Forwarded-For": "1.2.3.4"})) == "10.0.0.1"


def test_cloudflare_header_wins():
    from main import _get_client_ip
    req = _request({"CF-Connecting-IP": "203.0.113.9", "X-Forwarded-For": "1.2.3.4"})
    assert _get_client_ip(req) == "203.0.113.9"


def test_failures_are_throttled_per_email_and_ip_but_owner_can_still_sign_in():
    import main
    main._login_failures.clear()
    main.limiter.reset()
    client = TestClient(main.app)
    stored = main.hash_password("Right-pass1!")
    user = (7, "victim@example.com", stored, 0, None, True)
    statuses = []
    with mock.patch.object(main, "get_user_by_email", return_value=user), \
         mock.patch.object(main, "increment_failed_login"), \
         mock.patch.object(main, "log_security_event"), \
         mock.patch("database._connect"), \
         mock.patch.object(main, "reset_failed_login"), \
         mock.patch.object(main, "update_last_login"), \
         mock.patch.object(main, "_session_response", return_value={"token": "t"}):
        for _ in range(11):
            # Bypass the per-IP route limit so only the throttle applies.
            main.limiter.reset()
            r = client.post(
                "/api/auth/login",
                json={"email": "Victim@Example.com", "password": "wrong-guess1!"},
                headers={"CF-Connecting-IP": "198.51.100.7"},
            )
            statuses.append(r.status_code)
        owner = client.post(
            "/api/auth/login",
            json={"email": "victim@example.com", "password": "Right-pass1!"},
            headers={"CF-Connecting-IP": "203.0.113.50"},
        )
    main._login_failures.clear()
    assert statuses[:10] == [401] * 10
    assert statuses[10] == 429
    assert owner.status_code == 200
