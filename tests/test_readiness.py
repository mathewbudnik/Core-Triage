"""Pure readiness score tests. Plain dict fixtures, no DB."""
from datetime import date, timedelta

import pytest

from src.readiness import (ADVICE, BASE, FEEL_DELTAS, _band,
                           readiness_payload, score_day)

D = date(2026, 12, 11)


def off(n):
    return D - timedelta(days=n)


def ci(feel=3, pain=None):
    return {"feel": feel, "pain": pain}


def plan(days=0, region="Elbow"):
    return {"region": region, "plan_started_at": off(days)}


def sess(mins=60, inten=5):
    return {"duration_min": mins, "intensity": inten}


def run(checkins=None, trained=None, p=None, first=None):
    c = {D: ci()} if checkins is None else checkins
    return score_day(D, c, trained or {}, p, first)


def fkeys(r):
    return [f["key"] for f in r["factors"]]


def fac(r, key):
    return next((f for f in r["factors"] if f["key"] == key), None)


def mkeys(r):
    return [m["key"] for m in r["missing"]]


@pytest.mark.parametrize("feel,delta", FEEL_DELTAS.items())
def test_feel(feel, delta):
    r = run({D: ci(feel)})
    assert r["score"] == BASE + delta
    assert fkeys(r) == ["feel"]
    assert mkeys(r) == ["load", "rest"]


def test_feel_labels():
    assert fac(run({D: ci(1)}), "feel")["label"] == "You feel wrecked"
    assert fac(run({D: ci(5)}), "feel")["label"] == "You feel fresh"


def test_no_checkin_is_none():
    assert score_day(D, {}, {}, None) is None


@pytest.mark.parametrize("acute,delta", [
    (79, 5),     # ratio 0.79
    (80, 0),     # 0.8
    (130, 0),    # 1.3
    (131, -10),  # 1.31
    (150, -10),  # 1.5
    (151, -20),  # 1.51
])
def test_load_boundaries(acute, delta):
    # chronic total 400 (intensity 1, so load == minutes), acute on day-1
    t = {off(1): sess(acute, 1), off(10): sess(400 - acute - 2, 1),
         off(15): sess(1, 1), off(22): sess(1, 1)}
    r = run({D: ci()}, t, first=off(25))
    assert fac(r, "load")["delta"] == delta


def test_load_labels():
    def lab(acute):
        t = {off(1): sess(acute, 1), off(10): sess(400 - acute - 2, 1),
             off(15): sess(1, 1), off(22): sess(1, 1)}
        return fac(run({D: ci()}, t, first=off(25)), "load")["label"]
    assert lab(79) == "Load lighter than your average"
    assert lab(100) == "Load about your usual"
    assert lab(140) == "Load above your average"
    assert lab(200) == "Load well above your average"


def test_load_gate_first_day():
    t = {off(1): sess(), off(10): sess(), off(15): sess(), off(20): sess()}
    assert fac(run(trained=t, first=off(20)), "load") is None
    assert fac(run(trained=t, first=off(21)), "load") is not None


def test_load_needs_four_trained_days():
    t = {off(1): sess(), off(10): sess(), off(15): sess()}
    r = run(trained=t, first=off(30))
    assert fac(r, "load") is None
    assert "load" in mkeys(r)


def test_session_today_not_in_acute():
    t = {off(1): sess(60, 1), off(10): sess(60, 1), off(15): sess(60, 1),
         off(22): sess(60, 1)}
    base = fac(run(trained=t, first=off(25)), "load")
    t[D] = sess(600, 10)
    assert fac(run(trained=t, first=off(25)), "load") == base


def test_first_trained_defaults_to_min():
    t = {off(1): sess(), off(10): sess(), off(15): sess(), off(25): sess()}
    assert fac(run(trained=t), "load") is not None


def test_zero_chronic_load_no_divide():
    t = {off(i): sess(60, 0) for i in (1, 5, 9, 13)}
    assert fac(run(trained=t, first=off(30)), "load") is None


@pytest.mark.parametrize("n,delta", [(1, 0), (2, -5), (3, -10), (4, -15), (6, -15)])
def test_rest_streak(n, delta):
    t = {off(i): sess() for i in range(1, n + 1)}
    f = fac(run(trained=t), "rest")
    assert f["delta"] == delta
    assert f["label"] == ("Trained yesterday" if n == 1 else f"{n} days on in a row")


def test_rest_day_yesterday():
    f = fac(run(trained={off(2): sess()}), "rest")
    assert f == {"key": "rest", "label": "Rest day yesterday", "delta": 5}


def test_rested_k_days():
    f = fac(run(trained={off(4): sess()}), "rest")
    assert f["delta"] == 0 and f["label"] == "Rested 3 days in a row"


def test_rest_missing_without_training():
    r = run()
    assert fac(r, "rest") is None and "rest" in mkeys(r)


@pytest.mark.parametrize("age,phase,delta", [(0, 1, -15), (14, 2, -8), (42, 3, -3)])
def test_injury_phase(age, phase, delta):
    f = fac(run(p=plan(age)), "injury")
    assert f["delta"] == delta and f["label"] == f"Rehab phase {phase} of 3"


def test_future_plan_no_injury():
    # A start after the scored day is inactive for earlier days (today is clamped).
    r = score_day(off(1), {off(1): ci(3, 5)}, {}, {"region": "Elbow", "plan_started_at": D + timedelta(days=1)}, None, D)
    assert fac(r, "injury") is None and fac(r, "pain") is None


@pytest.mark.parametrize("pain,delta", [(2, 0), (3, -10), (5, -20), (7, -30), (10, -30)])
def test_pain(pain, delta):
    f = fac(run({D: ci(3, pain)}, p=plan(60)), "pain")
    assert f["delta"] == delta and f["label"] == f"Pain {pain} of 10"


def test_pain_cap():
    r = run({D: ci(5, 7)}, p=plan(60))  # 75+12-3-30 = 54, capped to 35
    assert r["score"] == 35


def test_pain_missing():
    r = run({D: ci(3, None)}, p=plan(60))
    assert "pain" in mkeys(r)
    assert fac(r, "pain") is None


def test_factor_order():
    c = {D: ci(3, 3), off(1): ci(3, 5), off(2): ci(3, 5)}
    t = {off(1): sess()}
    r = run(c, t, plan(20))
    assert fkeys(r) == ["feel", "rest", "injury", "pain", "pain_trend"]


def test_trend_easing():
    c = {D: ci(3, 3), off(1): ci(3, 5), off(2): ci(3, 5)}
    f = fac(run(c, p=plan(60)), "pain_trend")
    assert f == {"key": "pain_trend", "label": "Pain easing, 5 → 3", "delta": 5}


def test_trend_rising_rounds_half_up():
    c = {D: ci(3, 5), off(1): ci(3, 2), off(2): ci(3, 3)}
    f = fac(run(c, p=plan(60)), "pain_trend")
    assert f["delta"] == -10 and f["label"] == "Pain rising, 3 → 5"


def test_trend_needs_two_earlier():
    c = {D: ci(3, 8), off(1): ci(3, 2)}
    assert fac(run(c, p=plan(60)), "pain_trend") is None


def test_safety_high_pain():
    assert run({D: ci(3, 7)}, p=plan(60))["safety"] is True


def test_safety_rising():
    c = {D: ci(3, 5), off(2): ci(3, 3), off(4): ci(3, 2)}
    assert run(c, p=plan(60))["safety"] is True


def test_safety_rise_of_two():
    c = {D: ci(3, 4), off(2): ci(3, 3), off(4): ci(3, 2)}
    assert run(c, p=plan(60))["safety"] is False


def test_safety_today_missing():
    c = {D: ci(3, None), off(1): ci(3, 5), off(2): ci(3, 2)}
    assert run(c, p=plan(60))["safety"] is False


def test_clamp():
    t = {off(i): sess() for i in range(1, 7)}
    assert run({D: ci(1, 6)}, t, plan(0))["score"] == 0  # 75-25-15-15-20 < 0
    assert run({D: ci(5)}, {off(2): sess()})["score"] == 92
    assert run({D: ci(5)})["score"] <= 100


@pytest.mark.parametrize("score,band,label", [
    (80, "push", "Ready to push"), (79, "train", "Train normally"),
    (60, "train", "Train normally"), (59, "easy", "Keep it easy"),
    (40, "easy", "Keep it easy"), (39, "rest", "Rest or rehab only"),
    (0, "rest", "Rest or rehab only"), (100, "push", "Ready to push"),
])
def test_bands(score, band, label):
    assert _band(score) == (band, label)


def test_band_in_result():
    r = run({D: ci(5)})  # 87
    assert (r["band"], r["label"]) == ("push", "Ready to push")


def test_advice_rules():
    for variants in ADVICE.values():
        assert set(variants) == {"none", "injury", "finger"}
        for s in variants.values():
            assert len(s) < 90 and "!" not in s
            assert "healing" not in s


def test_advice_variants():
    assert run()["advice"] == ADVICE["train"]["none"]
    r = run(p=plan(60, "Finger"))
    assert r["advice"] == ADVICE[r["band"]]["finger"]
    r = run(p=plan(60, "Elbow"))
    assert r["advice"] == ADVICE[r["band"]]["injury"]


def test_payload_no_checkin():
    b = readiness_payload(D, {off(2): ci(4)}, {}, plan(5, "Finger"))
    assert b["date"] == D.isoformat() and b["checked_in"] is False
    assert b["checkin"] is None
    assert all(b[k] is None for k in ("score", "band", "label", "advice"))
    assert b["factors"] == [] and b["missing"] == [] and b["safety"] is False
    assert b["active_injury"] == {"region": "Finger", "phase": 1}
    assert len(b["history"]) == 7
    assert b["history"][0]["date"] == off(6).isoformat()
    assert b["history"][-1]["date"] == D.isoformat()
    assert [x["score"] is None for x in b["history"]] == [
        True, True, True, True, False, True, True]


def test_payload_with_checkin():
    b = readiness_payload(D, {D: ci(4, 3)}, {}, plan(20, "Elbow"))
    assert b["checked_in"] is True and b["checkin"] == {"feel": 4, "pain": 3}
    assert b["active_injury"] == {"region": "Elbow", "phase": 2}
    assert b["score"] == b["history"][-1]["score"]
    assert readiness_payload(D, {D: ci()}, {}, None)["active_injury"] is None


def test_plan_start_ahead_of_local_day_is_clamped():
    # UTC timestamp for an evening start in the Americas reads as "tomorrow".
    p = {"region": "Elbow", "plan_started_at": "2026-12-12T02:00:00+00:00"}
    r = run({D: ci(3, 2)}, p=p)
    assert fac(r, "injury") == {"key": "injury", "label": "Rehab phase 1 of 3", "delta": -15}
    assert fac(r, "pain") is not None
    b = readiness_payload(D, {D: ci(3, 2)}, {}, p)
    assert b["active_injury"] == {"region": "Elbow", "phase": 1}
    assert b["history"][-1]["score"] == r["score"]
    assert all(h["score"] is None for h in b["history"][:-1])


def test_abandoned_plan_ignores_past_pain():
    c = {D: ci(3, 8)}
    r = run(c, p=None)
    assert r["score"] == BASE and r["safety"] is False
    assert fac(r, "pain_cap") is None


def test_old_pains_before_plan_start_not_in_trend():
    c = {D: ci(3, 2), off(1): ci(3, 6), off(2): ci(3, 6)}
    r = run(c, p=plan(0))
    assert fac(r, "pain_trend") is None


def test_old_pains_before_plan_start_not_in_safety():
    c = {D: ci(3, 6), off(1): ci(3, 4), off(2): ci(3, 1)}
    assert run(c, p=plan(0))["safety"] is False
    assert run(c, p=plan(5))["safety"] is True


def test_pain_cap_factor_keeps_sum_equal_to_score():
    r = run({D: ci(5, 7)}, p=plan(60))
    assert r["score"] == 35
    assert fac(r, "pain_cap")["delta"] == -19
    assert fkeys(r)[-1] == "pain_cap"
    assert 75 + sum(f["delta"] for f in r["factors"]) == r["score"]
