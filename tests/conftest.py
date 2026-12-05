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
