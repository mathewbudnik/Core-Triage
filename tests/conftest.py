"""Shared test setup.

main.py loads .env, so without this every test that registers an account
sends a real verification email through Resend (and errors go to Sentry).
Tests must never reach those services, whatever the local .env holds.
"""
import pytest


@pytest.fixture(autouse=True)
def _no_outbound_email_or_error_reports(monkeypatch):
    monkeypatch.delenv("RESEND_API_KEY", raising=False)
    monkeypatch.delenv("SENTRY_DSN", raising=False)


@pytest.fixture(autouse=True)
def _tokens_not_revoked(request, monkeypatch):
    """Most tests mock the DB per helper; treat every user's token version as
    0 so a valid token stays valid. Tests of revocation opt out with the
    `real_token_version` marker and patch it themselves."""
    if request.node.get_closest_marker("real_token_version"):
        return
    import main
    monkeypatch.setattr(main, "get_token_version", lambda user_id: 0)


@pytest.fixture(autouse=True)
def _llm_ceiling_not_reached(monkeypatch):
    """Keep tests off the app-wide LLM counter table; chat tests patch it."""
    from src import llm
    monkeypatch.setattr(llm, "allow_call", lambda: True)
