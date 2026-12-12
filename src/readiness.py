"""Pure readiness score: a 0-100 daily number from the check-in, training logs
and the active rehab plan. No DB, no FastAPI.

score = clamp(BASE + sum(factor deltas), 0, 100); today's pain >= 7 caps it at
PAIN_CAP. This is training guidance, never a clinical claim.
"""
from __future__ import annotations

from datetime import timedelta

from src.rehab import _to_date, rehab_phase

BASE = 75
PAIN_CAP = 35

FEEL_DELTAS = {1: -25, 2: -12, 3: 0, 4: 6, 5: 12}
FEEL_LABELS = {
    1: "You feel wrecked",
    2: "You feel sore",
    3: "You feel okay",
    4: "You feel good",
    5: "You feel fresh",
}
PHASE_DELTAS = {1: -15, 2: -8, 3: -3}

# (min score, key, label), highest first.
BANDS = (
    (80, "push", "Ready to push"),
    (60, "train", "Train normally"),
    (40, "easy", "Keep it easy"),
    (0, "rest", "Rest or rehab only"),
)

# Rehab plan regions come from src/hub_tips.py REHAB_REGIONS ("Finger", ...);
# triage matches "finger" case-insensitively. Compared lowercased.
FINGER_REGIONS = frozenset({"finger", "fingers", "pulley"})

ADVICE = {
    "push": {
        "none": "Good day for hard sessions or projecting. Warm up well.",
        "injury": "Train hard on the rest of your body. Keep the injured area on its rehab plan.",
        "finger": "Hard climbing is fine elsewhere. Skip max fingerboard work and keep to your rehab.",
    },
    "train": {
        "none": "Normal training today. Keep intensity where you planned it.",
        "injury": "Train as planned, but go easy on anything that loads the injured area.",
        "finger": "Train normally on easier holds. Avoid small crimps and hangs on the injured finger.",
    },
    "easy": {
        "none": "Keep it light: easy volume, technique work or mobility.",
        "injury": "Stay light today. Do your rehab work and skip hard efforts.",
        "finger": "Keep climbing easy on big holds. Do your finger rehab and skip crimping.",
    },
    "rest": {
        "none": "Take a rest day or do gentle mobility only.",
        "injury": "Rest or rehab only today. Skip hard training until this score recovers.",
        "finger": "Rest your hands today. Gentle rehab only, no hangs or climbing.",
    },
}


def _band(score: int) -> tuple[str, str]:
    for lo, key, label in BANDS:
        if score >= lo:
            return key, label
    return BANDS[-1][1], BANDS[-1][2]


def _day_load(t: dict) -> int:
    intensity = t.get("intensity")
    return t["duration_min"] * (5 if intensity is None else intensity)


def _load_factor(day, trained, first):
    if first is None or first > day - timedelta(days=21):
        return None
    chronic_days = [day - timedelta(days=i) for i in range(1, 29)]
    in_chronic = [d for d in chronic_days if d in trained]
    if len(in_chronic) < 4:
        return None
    chronic = sum(_day_load(trained[d]) for d in in_chronic)
    if chronic <= 0:
        return None
    acute = sum(_day_load(trained[day - timedelta(days=i)])
                for i in range(1, 8) if (day - timedelta(days=i)) in trained)
    # ratio = acute / (chronic / 4), compared in integers to avoid float drift
    if 5 * acute < chronic:
        return 5, "Load lighter than your average"
    if 40 * acute <= 13 * chronic:
        return 0, "Load about your usual"
    if 8 * acute <= 3 * chronic:
        return -10, "Load above your average"
    return -20, "Load well above your average"


def _rest_factor(day, trained):
    past = [d for d in trained if d < day]
    if not past:
        return None
    n = 0
    while (day - timedelta(days=n + 1)) in trained:
        n += 1
    if n == 1:
        return 0, "Trained yesterday"
    if n >= 2:
        return {2: -5, 3: -10}.get(n, -15), f"{n} days on in a row"
    if (day - timedelta(days=2)) in trained:
        return 5, "Rest day yesterday"
    last = max(past)
    return 0, f"Rested {(day - last).days - 1} days in a row"


def _pain_delta(p: int) -> int:
    if p <= 2:
        return 0
    if p <= 4:
        return -10
    if p <= 6:
        return -20
    return -30


def _plan_start(plan, today):
    """Plan start date, clamped to the client's local `today`: plan_started_at is
    a UTC timestamp, so an evening start in the Americas reads as tomorrow."""
    start = _to_date(plan.get("plan_started_at")) if plan else None
    if start is not None and today is not None:
        start = min(start, today)
    return start


def _safety(day, checkins, pain, start) -> bool:
    """`pain` is None when no plan is active for `day`; only pains dated on or
    after the plan start count toward the rising run."""
    if pain is not None and pain >= 7:
        return True
    recent = []
    for i in range(6, -1, -1):
        d = day - timedelta(days=i)
        if start is None or d < start:
            continue
        c = checkins.get(d)
        if c and c.get("pain") is not None:
            recent.append(c["pain"])
    if pain is None or len(recent) < 3:
        return False
    a, b, c = recent[-3:]
    return a < b < c and c - a >= 3


def score_day(day, checkins, trained, plan, first_trained=None, today=None):
    ci = checkins.get(day)
    if ci is None:
        return None
    if first_trained is None and trained:
        first_trained = min(trained)

    start = _plan_start(plan, today if today is not None else day)
    active = start is not None and start <= day
    # Pain only counts while a plan is active for this day.
    pain = ci.get("pain") if active else None

    factors: list[dict] = []
    missing: list[dict] = []

    def add(key, delta, label):
        factors.append({"key": key, "label": label, "delta": delta})

    add("feel", FEEL_DELTAS[ci["feel"]], FEEL_LABELS[ci["feel"]])

    load = _load_factor(day, trained, first_trained)
    if load:
        add("load", *load)
    else:
        missing.append({"key": "load", "label": "Load: not enough data yet. Log about 3 weeks of sessions."})

    rest = _rest_factor(day, trained)
    if rest:
        add("rest", *rest)
    else:
        missing.append({"key": "rest", "label": "Rest: log a session to count rest days."})

    if active:
        phase = rehab_phase(start, day)["phase"]
        add("injury", PHASE_DELTAS[phase], f"Rehab phase {phase} of 3")
        if pain is None:
            missing.append({"key": "pain", "label": "Pain: add today's pain."})
        else:
            add("pain", _pain_delta(pain), f"Pain {pain} of 10")
            earlier = [checkins[d]["pain"]
                       for d in (day - timedelta(days=i) for i in range(1, 8))
                       if d >= start and d in checkins and checkins[d].get("pain") is not None]
            if len(earlier) >= 2:
                mean = sum(earlier) / len(earlier)
                a = int(mean + 0.5)
                if pain - mean <= -2:
                    add("pain_trend", 5, f"Pain easing, {a} → {pain}")
                elif pain - mean >= 2:
                    add("pain_trend", -10, f"Pain rising, {a} → {pain}")

    score = max(0, min(100, BASE + sum(f["delta"] for f in factors)))
    if pain is not None and pain >= 7 and score > PAIN_CAP:
        # Listed so the factors still sum to the score (score > cap means no
        # 0/100 clamp applied, so BASE + sum(deltas) == the uncapped score).
        add("pain_cap", PAIN_CAP - score, f"Pain 7 or more caps the score at {PAIN_CAP}")
        score = PAIN_CAP
    band, label = _band(score)
    variant = "none"
    if active:
        variant = "finger" if str(plan.get("region", "")).strip().lower() in FINGER_REGIONS else "injury"
    return {
        "score": score,
        "band": band,
        "label": label,
        "advice": ADVICE[band][variant],
        "factors": factors,
        "missing": missing,
        "safety": _safety(day, checkins, pain, start),
    }


def readiness_payload(today, checkins, trained, plan, first_trained=None) -> dict:
    ci = checkins.get(today)
    scored = score_day(today, checkins, trained, plan, first_trained, today)
    body = {
        "date": today.isoformat(),
        "checked_in": ci is not None,
        "checkin": {"feel": ci["feel"], "pain": ci.get("pain")} if ci else None,
        "score": None, "band": None, "label": None, "advice": None,
        "factors": [], "missing": [], "safety": False,
    }
    if scored:
        body.update(scored)
    start = _plan_start(plan, today)
    if start is not None and start <= today:
        body["active_injury"] = {"region": plan["region"], "phase": rehab_phase(start, today)["phase"]}
    else:
        body["active_injury"] = None
    body["history"] = []
    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        s = score_day(d, checkins, trained, plan, first_trained, today)
        body["history"].append({"date": d.isoformat(), "score": s["score"] if s else None})
    return body
