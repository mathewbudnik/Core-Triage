"""Real-DB tests for the rehab-plan helpers + endpoints."""
from __future__ import annotations

import os
import sys
import unittest

from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from database import (  # noqa: E402
    _connect,
    check_rehab_exercise,
    create_or_reuse_rehab_plan,
    get_active_rehab_plan,
    get_rehab_checkoff_dates,
    init_db,
)
from main import app  # noqa: E402

app.state.limiter.enabled = False  # churn register/login without tripping the 5/min auth limit

_TEST_PASSWORD = "Rehab!Test1pw"


def _cleanup_user(email: str) -> None:
    with _connect() as conn, conn.cursor() as cur:
        cur.execute("DELETE FROM users WHERE email = %s;", (email,))
        conn.commit()


def _register_and_login(email: str) -> str:
    c = TestClient(app)
    r = c.post("/api/auth/register", json={"email": email, "password": _TEST_PASSWORD})
    assert r.status_code == 200, r.text
    r = c.post("/api/auth/login", json={"email": email, "password": _TEST_PASSWORD})
    assert r.status_code == 200, r.text
    return r.json()["token"]


def _uid(email: str) -> int:
    with _connect() as conn, conn.cursor() as cur:
        cur.execute("SELECT id FROM users WHERE email = %s;", (email,))
        return cur.fetchone()[0]


class RehabPlanHelperTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        init_db()

    def setUp(self):
        self.email = "rehab_plan_db@coretriage.local"
        _cleanup_user(self.email)
        _register_and_login(self.email)
        self.uid = _uid(self.email)

    def tearDown(self):
        _cleanup_user(self.email)

    def test_create_and_get_active(self):
        plan = create_or_reuse_rehab_plan(self.uid, None, "Finger")
        self.assertEqual(plan["region"], "Finger")
        self.assertEqual(plan["status"], "active")
        active = get_active_rehab_plan(self.uid)
        self.assertEqual(active["id"], plan["id"])

    def test_same_region_reuses_and_preserves_start(self):
        first = create_or_reuse_rehab_plan(self.uid, None, "Finger")
        again = create_or_reuse_rehab_plan(self.uid, None, "Finger")
        self.assertEqual(first["id"], again["id"])
        self.assertEqual(first["plan_started_at"], again["plan_started_at"])

    def test_different_region_supersedes(self):
        first = create_or_reuse_rehab_plan(self.uid, None, "Finger")
        second = create_or_reuse_rehab_plan(self.uid, None, "Shoulder")
        self.assertNotEqual(first["id"], second["id"])
        active = get_active_rehab_plan(self.uid)
        self.assertEqual(active["id"], second["id"])
        self.assertEqual(active["region"], "Shoulder")

    def test_checkoff_dates_distinct_desc(self):
        check_rehab_exercise(self.uid, "Finger:1:A", "Finger", 1, "2026-06-10")
        check_rehab_exercise(self.uid, "Finger:1:B", "Finger", 1, "2026-06-10")  # same day
        check_rehab_exercise(self.uid, "Finger:1:A", "Finger", 1, "2026-06-11")
        dates = get_rehab_checkoff_dates(self.uid)
        self.assertEqual(dates, ["2026-06-11", "2026-06-10"])


class RehabPlanEndpointTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        init_db()

    def setUp(self):
        self.email = "rehab_plan_api@coretriage.local"
        _cleanup_user(self.email)
        self.token = _register_and_login(self.email)
        self.uid = _uid(self.email)
        self.client = TestClient(app)

    def tearDown(self):
        _cleanup_user(self.email)

    def _auth(self):
        return {"Authorization": f"Bearer {self.token}"}

    def test_no_plan_returns_nulls(self):
        r = self.client.get("/api/rehab/plan?date=2026-06-11", headers=self._auth())
        self.assertEqual(r.status_code, 200, r.text)
        body = r.json()
        self.assertIsNone(body["plan"])
        self.assertEqual(body["streak"], 0)
        self.assertEqual(body["last7"]["count"], 0)

    def test_create_then_get_plan_with_phase_and_streak(self):
        r = self.client.post("/api/rehab/plan", json={"region": "Finger"}, headers=self._auth())
        self.assertEqual(r.status_code, 200, r.text)
        self.assertEqual(r.json()["plan"]["region"], "Finger")
        # one check-off today -> streak 1, last7 count 1
        check_rehab_exercise(self.uid, "Finger:1:A", "Finger", 1, "2026-06-11")
        r = self.client.get("/api/rehab/plan?date=2026-06-11", headers=self._auth())
        body = r.json()
        self.assertEqual(body["plan"]["region"], "Finger")
        self.assertEqual(body["phase"]["phase"], 1)   # brand-new plan -> phase 1
        self.assertEqual(body["streak"], 1)
        self.assertEqual(body["last7"]["count"], 1)
        self.assertTrue(body["last7"]["days"][6])      # today

    def test_requires_auth(self):
        r = TestClient(app).get("/api/rehab/plan?date=2026-06-11")
        self.assertIn(r.status_code, (401, 403))


class SevereClosesPlanTests(unittest.TestCase):
    """A severe check is a clinical referral, so it closes a same-region plan."""

    @classmethod
    def setUpClass(cls):
        init_db()

    def setUp(self):
        self.email = "rehab_plan_close@coretriage.local"
        self.other = "rehab_plan_close_other@coretriage.local"
        for e in (self.email, self.other):
            _cleanup_user(e)
        self.token = _register_and_login(self.email)
        self.other_token = _register_and_login(self.other)
        self.client = TestClient(app)

    def tearDown(self):
        for e in (self.email, self.other):
            _cleanup_user(e)

    def _auth(self, token=None):
        return {"Authorization": f"Bearer {token or self.token}"}

    def test_close_same_region_ends_the_plan(self):
        create_or_reuse_rehab_plan(_uid(self.email), None, "Finger")
        r = self.client.post("/api/rehab/plan/close", json={"region": "Finger"}, headers=self._auth())
        self.assertEqual(r.status_code, 200, r.text)
        self.assertEqual(r.json(), {"closed": 1})
        self.assertIsNone(get_active_rehab_plan(_uid(self.email)))
        with _connect() as conn, conn.cursor() as cur:
            cur.execute("SELECT status FROM rehab_plans WHERE user_id = %s;", (_uid(self.email),))
            self.assertEqual(cur.fetchone()[0], "referred")

    def test_close_other_region_keeps_the_plan(self):
        plan = create_or_reuse_rehab_plan(_uid(self.email), None, "Finger")
        r = self.client.post("/api/rehab/plan/close", json={"region": "Elbow"}, headers=self._auth())
        self.assertEqual(r.json(), {"closed": 0})
        self.assertEqual(get_active_rehab_plan(_uid(self.email))["id"], plan["id"])

    def test_close_does_not_touch_another_user(self):
        plan = create_or_reuse_rehab_plan(_uid(self.other), None, "Finger")
        r = self.client.post("/api/rehab/plan/close", json={"region": "Finger"}, headers=self._auth())
        self.assertEqual(r.json(), {"closed": 0})
        self.assertEqual(get_active_rehab_plan(_uid(self.other))["id"], plan["id"])

    def test_close_rejects_bad_region(self):
        for region in ("", "x" * 51):
            r = self.client.post("/api/rehab/plan/close", json={"region": region}, headers=self._auth())
            self.assertEqual(r.status_code, 400)

    def test_close_requires_auth(self):
        r = self.client.post("/api/rehab/plan/close", json={"region": "Finger"})
        self.assertIn(r.status_code, (401, 403))


if __name__ == "__main__":
    unittest.main()
