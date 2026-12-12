"""Real-DB tests for /api/readiness and /api/checkin."""
from __future__ import annotations

import os
import sys
import unittest
from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from database import _connect, create_or_reuse_rehab_plan, init_db  # noqa: E402
from main import app  # noqa: E402

app.state.limiter.enabled = False

_PW = "Ready!Test1pw"
_EMAIL = "readiness_api@coretriage.local"


def _today() -> str:
    return datetime.now(UTC).date().isoformat()


def _days_ago(n: int) -> str:
    return (datetime.now(UTC).date() - timedelta(days=n)).isoformat()


def _cleanup() -> None:
    with _connect() as conn, conn.cursor() as cur:
        cur.execute("DELETE FROM users WHERE email = %s;", (_EMAIL,))
        conn.commit()


class ReadinessApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        init_db()

    def setUp(self):
        _cleanup()
        self.c = TestClient(app)
        r = self.c.post("/api/auth/register", json={"email": _EMAIL, "password": _PW})
        assert r.status_code == 200, r.text
        r = self.c.post("/api/auth/login", json={"email": _EMAIL, "password": _PW})
        self.h = {"Authorization": f"Bearer {r.json()['token']}"}
        with _connect() as conn, conn.cursor() as cur:
            cur.execute("SELECT id FROM users WHERE email = %s;", (_EMAIL,))
            self.uid = cur.fetchone()[0]

    def tearDown(self):
        _cleanup()

    def _post(self, **body):
        return self.c.post("/api/checkin", json=body, headers=self.h)

    def _count(self) -> int:
        with _connect() as conn, conn.cursor() as cur:
            cur.execute("SELECT COUNT(*) FROM daily_checkins WHERE user_id = %s;", (self.uid,))
            return cur.fetchone()[0]

    def test_get_before_checkin(self):
        r = self.c.get("/api/readiness", params={"date": _today()}, headers=self.h)
        self.assertEqual(r.status_code, 200, r.text)
        b = r.json()
        self.assertFalse(b["checked_in"])
        self.assertIsNone(b["score"])
        self.assertEqual(len(b["history"]), 7)

    def test_post_and_overwrite(self):
        r = self._post(date=_today(), feel=4, pain=None)
        self.assertEqual(r.status_code, 200, r.text)
        self.assertTrue(r.json()["checked_in"])
        self.assertEqual(r.json()["score"], 81)
        r = self._post(date=_today(), feel=2, pain=None)
        self.assertEqual(r.json()["score"], 63)
        self.assertEqual(self._count(), 1)

    def test_pain_ignored_without_plan(self):
        r = self._post(date=_today(), feel=4, pain=6)
        self.assertEqual(r.status_code, 200, r.text)
        self.assertIsNone(r.json()["checkin"]["pain"])

    def test_pain_with_plan_triggers_safety(self):
        create_or_reuse_rehab_plan(self.uid, None, "Finger")
        r = self._post(date=_today(), feel=4, pain=7)
        self.assertEqual(r.status_code, 200, r.text)
        b = r.json()
        self.assertTrue(b["safety"])
        self.assertLessEqual(b["score"], 35)

    def test_training_date_guard_allows_one_day_ahead(self):
        # The client's local date can be a day ahead of UTC; +2 is rejected.
        body = {"session_type": "bouldering", "duration_min": 30, "intensity": 5}
        ok = self.c.post("/api/training", json={**body, "date": _days_ago(-1)}, headers=self.h)
        self.assertEqual(ok.status_code, 200, ok.text)
        bad = self.c.post("/api/training", json={**body, "date": _days_ago(-2)}, headers=self.h)
        self.assertEqual(bad.status_code, 400, bad.text)

    def test_validation(self):
        for body in (
            {"date": _today(), "feel": 0, "pain": None},
            {"date": _today(), "feel": 6, "pain": None},
            {"date": _today(), "feel": 3, "pain": -1},
            {"date": _today(), "feel": 3, "pain": 11},
            {"date": "2020-01-01", "feel": 3, "pain": None},
            {"date": "not-a-date", "feel": 3, "pain": None},
        ):
            self.assertEqual(self._post(**body).status_code, 422, body)
        self.assertEqual(self._post(date=_days_ago(1), feel=3, pain=None).status_code, 200)
        r = self.c.get("/api/readiness", params={"date": "2020-01-01"}, headers=self.h)
        self.assertEqual(r.status_code, 422)

    def test_auth_required(self):
        self.assertEqual(self.c.get("/api/readiness", params={"date": _today()}).status_code, 401)
        r = self.c.post("/api/checkin", json={"date": _today(), "feel": 3, "pain": None})
        self.assertEqual(r.status_code, 401)

    def test_delete_user_cascades(self):
        self._post(date=_today(), feel=3, pain=None)
        self.assertEqual(self._count(), 1)
        _cleanup()
        with _connect() as conn, conn.cursor() as cur:
            cur.execute("SELECT COUNT(*) FROM daily_checkins WHERE user_id = %s;", (self.uid,))
            self.assertEqual(cur.fetchone()[0], 0)

    def test_trained_yesterday_in_factors(self):
        with _connect() as conn, conn.cursor() as cur:
            cur.execute(
                "INSERT INTO training_logs (user_id, date, session_type, duration_min, intensity) "
                "VALUES (%s, %s, 'bouldering', 60, 6);",
                (self.uid, _days_ago(1)),
            )
            conn.commit()
        r = self._post(date=_today(), feel=3, pain=None)
        labels = [f["label"] for f in r.json()["factors"]]
        self.assertIn("Trained yesterday", labels)


if __name__ == "__main__":
    unittest.main()
