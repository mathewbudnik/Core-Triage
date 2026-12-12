"""Demo login: off unless DEMO_MODE=true; demo users can't message the coach."""
from __future__ import annotations

import os
import sys
import unittest
from unittest import mock

from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

DEMO_EMAIL = "demo+abc123@demo.coretriage.local"


class DemoLoginTests(unittest.TestCase):
    def setUp(self):
        from main import app, create_token
        self.client = TestClient(app)
        self.create_token = create_token
        self.create_demo_user = mock.patch("main.demo.create_demo_user", return_value=(42, DEMO_EMAIL)).start()
        for name in ("log_security_event", "get_user_role", "is_email_verified",
                     "get_display_name", "get_leaderboard_private", "get_subscription_state"):
            mock.patch(f"main.{name}").start()
        mock.patch("main.get_user_tier", return_value="pro").start()
        mock.patch("main.get_avatar", return_value=("bolt", "teal")).start()

    def tearDown(self):
        mock.patch.stopall()

    def test_demo_disabled_by_default(self):
        with mock.patch.dict(os.environ, {"DEMO_MODE": "false"}):
            r = self.client.post("/api/auth/demo")
        self.assertEqual(r.status_code, 404)
        self.create_demo_user.assert_not_called()

    def test_demo_enabled_returns_session(self):
        with mock.patch.dict(os.environ, {"DEMO_MODE": "true"}):
            r = self.client.post("/api/auth/demo")
        self.assertEqual(r.status_code, 200)
        body = r.json()
        self.assertTrue(body["token"])
        self.assertEqual(body["user"]["id"], 42)
        self.assertEqual(body["user"]["email"], DEMO_EMAIL)
        self.assertFalse(body["user"]["disclaimer_accepted"])

    def test_demo_at_capacity_returns_503(self):
        from src import demo
        self.create_demo_user.side_effect = demo.DemoCapacityError("full")
        with mock.patch.dict(os.environ, {"DEMO_MODE": "true"}):
            r = self.client.post("/api/auth/demo")
        self.assertEqual(r.status_code, 503)

    def test_demo_user_cannot_message_coach(self):
        token = self.create_token(42, DEMO_EMAIL)
        send = mock.patch("main.send_coach_message").start()
        r = self.client.post(
            "/api/coach/message",
            headers={"Authorization": f"Bearer {token}"},
            json={"content": "hello coach"},
        )
        self.assertEqual(r.status_code, 403)
        send.assert_not_called()


class DemoStyleTagTests(unittest.TestCase):
    def test_every_send_gets_one_style(self):
        import random

        from src.demo import DEMO_STYLE_WEIGHTS, _tag_styles
        climbs = {"boulder": {"V5": {"s": 3, "f": 1, "p": 0}, "V3": {"s": 0, "f": 0, "p": 2}}}
        out = _tag_styles(climbs, random.Random(1))
        self.assertEqual(sum(out["boulder"]["V5"]["styles"].values()), 3)
        self.assertEqual(out["boulder"]["V3"]["styles"], {})
        self.assertTrue(set(out["boulder"]["V5"]["styles"]) <= set(DEMO_STYLE_WEIGHTS))


class DemoCheckinSeedTests(unittest.TestCase):
    def test_creates_ten_checkins_for_the_ten_days_before_today(self):
        from datetime import date, timedelta

        from src import demo
        conn = mock.MagicMock()
        cur = conn.__enter__.return_value.cursor.return_value.__enter__.return_value
        cur.fetchone.side_effect = [(0,), (7,)]
        with mock.patch("src.demo._connect", return_value=conn.__enter__.return_value), \
                mock.patch("src.demo.cleanup_expired"), \
                mock.patch("src.demo.upsert_checkin") as upsert:
            conn.__enter__.return_value.__enter__.return_value = conn.__enter__.return_value
            user_id, _ = demo.create_demo_user()
        today = date.today()
        calls = [c.args for c in upsert.call_args_list]
        self.assertEqual(len(calls), 10)
        self.assertEqual(
            [c[1] for c in calls],
            [(today - timedelta(days=n)).isoformat() for n in range(10, 0, -1)],
        )
        self.assertEqual([c[2] for c in calls], [3, 4, 4, 5, 3, 4, 2, 4, 5, 4])
        self.assertTrue(all(c[3] is None and c[0] == user_id for c in calls))
        self.assertNotIn(today.isoformat(), [c[1] for c in calls])


if __name__ == "__main__":
    unittest.main()
