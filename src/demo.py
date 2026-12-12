"""Throwaway demo accounts so visitors can try the app without signing up.

Enabled only when DEMO_MODE=true. Each "Try the demo" click creates its own
account pre-filled with ~30 days of training history, so visitors never share
state. Demo accounts use a non-routable email domain (no mail is ever sent),
are hidden from the leaderboard, and are deleted after DEMO_TTL_HOURS — the
cleanup runs every time a new demo account is created.
"""
from __future__ import annotations

import json
import os
import random
import secrets
from datetime import date, timedelta

import bcrypt

from database import _connect, upsert_checkin
from src.seed_climbers import SEED_PERSONAS, generate_initial_history

DEMO_EMAIL_DOMAIN = "demo.coretriage.local"
DEMO_TTL_HOURS = 24
# Cap on demo accounts alive at once, so a script can't fill the database.
DEMO_MAX_LIVE = int(os.getenv("DEMO_MAX_LIVE", "200"))
# Security-log retention promised by the privacy policy.
SECURITY_LOG_RETENTION_DAYS = 90


# Feel (1-5) for the 10 days before today, oldest first. Today is left for the visitor.
DEMO_CHECKIN_FEELS = [3, 4, 4, 5, 3, 4, 2, 4, 5, 4]


class DemoCapacityError(RuntimeError):
    """Too many live demo accounts right now."""

# Style mix for the demo climber's sends, so the pentagon has a real shape:
# strong on power and crimps, with technique and mobility as the gaps.
DEMO_STYLE_WEIGHTS = {
    "powerful": 0.34,
    "crimpy": 0.30,
    "dynamic": 0.18,
    "technical": 0.12,
    "mobility": 0.06,
}


def _tag_styles(climbs: dict, rng: random.Random) -> dict:
    """Add a `styles` count to every grade entry, one style per send."""
    names = list(DEMO_STYLE_WEIGHTS)
    weights = list(DEMO_STYLE_WEIGHTS.values())
    for grades in (climbs or {}).values():
        for entry in grades.values():
            sends = int(entry.get("s", 0) or 0)
            styles: dict[str, int] = {}
            for style in rng.choices(names, weights=weights, k=sends):
                styles[style] = styles.get(style, 0) + 1
            entry["styles"] = styles
    return climbs


def is_enabled() -> bool:
    return os.getenv("DEMO_MODE", "false").lower() == "true"


def is_demo_email(email: str) -> bool:
    return email.lower().endswith("@" + DEMO_EMAIL_DOMAIN)


def cleanup_expired() -> None:
    """Delete expired demo accounts and security-log rows past retention.
    Runs at startup and before each new demo account."""
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "DELETE FROM users WHERE email LIKE %s AND created_at < NOW() - make_interval(hours => %s);",
                (f"%@{DEMO_EMAIL_DOMAIN}", DEMO_TTL_HOURS),
            )
            cur.execute(
                "DELETE FROM security_log WHERE created_at < NOW() - make_interval(days => %s);",
                (SECURITY_LOG_RETENTION_DAYS,),
            )
        conn.commit()


def create_demo_user() -> tuple[int, str]:
    """Delete expired demo accounts, then create and seed a fresh one.

    Returns (user_id, email). Raises DemoCapacityError past DEMO_MAX_LIVE.
    """
    persona = next(p for p in SEED_PERSONAS if p.cohort == "intermediate")
    suffix = secrets.token_hex(6)
    email = f"demo+{suffix}@{DEMO_EMAIL_DOMAIN}"
    # Pre-set so visitors aren't stopped by the "pick a display name" prompt.
    # Display names are unique, so keep a short suffix.
    display_name = f"Demo climber {suffix[:4]}"
    # Nobody can log in with this password; access is only via /api/auth/demo.
    pw_hash = bcrypt.hashpw(secrets.token_bytes(32), bcrypt.gensalt(rounds=4)).decode()

    cleanup_expired()
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT COUNT(*) FROM users WHERE email LIKE %s;", (f"%@{DEMO_EMAIL_DOMAIN}",))
            if cur.fetchone()[0] >= DEMO_MAX_LIVE:
                raise DemoCapacityError("Too many live demo accounts")
            cur.execute(
                """
                INSERT INTO users (
                    email, password_hash, is_seed, display_name, avatar_icon, avatar_color,
                    leaderboard_private, tier, email_verified, created_at
                )
                VALUES (%s, %s, FALSE, %s, %s, %s, TRUE, 'free', TRUE, NOW())
                RETURNING id;
                """,
                (email, pw_hash, display_name, persona.avatar_icon, persona.avatar_color),
            )
            user_id = cur.fetchone()[0]
            cur.execute(
                "INSERT INTO athlete_profiles (user_id, experience_level) VALUES (%s, %s) "
                "ON CONFLICT (user_id) DO NOTHING;",
                (user_id, persona.cohort),
            )
            seed = secrets.randbits(32)
            history = generate_initial_history(persona, days=30, rng_seed=seed)
            style_rng = random.Random(seed)
            for row in history:
                cur.execute(
                    """
                    INSERT INTO training_logs
                        (user_id, date, session_type, duration_min, intensity, grades_sent, notes, climbs, created_at)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s::jsonb, %s)
                    ON CONFLICT (user_id, date) DO NOTHING;
                    """,
                    # created_at = the session's date, since the stats windows
                    # ("this week", "this month") filter on created_at.
                    (user_id, row["date"], row["session_type"], row["duration_min"],
                     row["intensity"], row["grades_sent"], row["notes"],
                     json.dumps(_tag_styles(row.get("climbs") or {}, style_rng)), row["date"]),
                )
        conn.commit()
    # Same "today" as the history above (date.today()).
    today = date.today()
    for offset, feel in zip(range(len(DEMO_CHECKIN_FEELS), 0, -1), DEMO_CHECKIN_FEELS):
        upsert_checkin(user_id, (today - timedelta(days=offset)).isoformat(), feel, None)
    return user_id, email
