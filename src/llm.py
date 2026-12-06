"""Which hosted model writes chat answers, plan coach notes and Hub tips.

Groq's free tier is preferred: set GROQ_API_KEY. OPENAI_API_KEY still works
as a paid alternative. With neither set, make_client() returns None and every
caller falls back to non-AI output (retrieved passages, static notes and tips).

LLM_MODEL overrides the default model for whichever provider is active.
"""
from __future__ import annotations

import logging
import os
from typing import Any

from openai import OpenAI

GROQ_BASE_URL = "https://api.groq.com/openai/v1"
GROQ_DEFAULT_MODEL = "openai/gpt-oss-120b"
OPENAI_DEFAULT_MODEL = "gpt-4o"
OPENAI_LIGHT_MODEL = "gpt-4o-mini"

# gpt-oss models reason before answering, and those tokens count against
# max_tokens. Without headroom a short answer can come back empty.
_REASONING_HEADROOM = 1024

logger = logging.getLogger(__name__)

# App-wide ceiling on LLM calls per UTC day (chat, plan coach notes, Hub
# tips together). Keep it under the provider's free daily quota.
GLOBAL_DAILY_CALLS = int(os.getenv("LLM_GLOBAL_DAILY_CALLS", "500"))

_provider: str | None = None
_model_override: str | None = None


def make_client() -> OpenAI | None:
    """Build the client for the configured provider, or None if no key is set."""
    global _provider, _model_override
    _model_override = os.getenv("LLM_MODEL") or None
    groq_key = os.getenv("GROQ_API_KEY")
    if groq_key:
        _provider = "groq"
        return OpenAI(api_key=groq_key, base_url=GROQ_BASE_URL)
    openai_key = os.getenv("OPENAI_API_KEY")
    if openai_key:
        _provider = "openai"
        return OpenAI(api_key=openai_key)
    _provider = None
    return None


def provider() -> str | None:
    return _provider


def request_options(max_tokens: int, light: bool = False) -> dict[str, Any]:
    """Model name, token budget and provider-specific fields for one call.

    `light` picks the cheaper OpenAI model for short, low-stakes text; Groq
    uses the same free model either way.
    """
    if _provider == "groq":
        model = _model_override or GROQ_DEFAULT_MODEL
        if model.startswith("openai/gpt-oss"):
            return {
                "model": model,
                "max_tokens": max_tokens + _REASONING_HEADROOM,
                "extra_body": {"reasoning_effort": "low"},
            }
        return {"model": model, "max_tokens": max_tokens}
    model = _model_override or (OPENAI_LIGHT_MODEL if light else OPENAI_DEFAULT_MODEL)
    return {"model": model, "max_tokens": max_tokens}


def allow_call() -> bool:
    """Count one LLM call against the app-wide daily ceiling.

    False means the ceiling is reached (or the counter can't be read): the
    caller should use its non-AI fallback instead of calling the model."""
    from database import consume_global_llm_call  # local: database imports nothing from here
    try:
        return consume_global_llm_call(GLOBAL_DAILY_CALLS)
    except Exception:
        logger.exception("LLM daily counter unavailable; skipping the model call")
        return False
