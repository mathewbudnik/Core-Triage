"""Coaching inquiries: validated, then emailed to the coach with the climber as reply-to."""
from __future__ import annotations

import unittest
from unittest import mock

from fastapi.testclient import TestClient

from main import COACH_EMAIL, app

app.state.limiter.enabled = False

GOOD = {"name": "Alex Climber", "email": "alex@example.com", "message": "Projecting V8, want a plan."}


class CoachingInquiryTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.send = mock.patch("main.send_email", return_value=True).start()
        self.addCleanup(mock.patch.stopall)

    def test_sends_to_coach_with_reply_to_climber(self):
        res = self.client.post("/api/coaching/inquiry", json=GOOD)
        self.assertEqual(res.status_code, 200)
        kwargs = self.send.call_args.kwargs
        self.assertEqual(kwargs["to"], COACH_EMAIL)
        self.assertEqual(kwargs["reply_to"], "alex@example.com")
        self.assertIn("Projecting V8", kwargs["text"])

    def test_escapes_html_in_the_email(self):
        self.client.post("/api/coaching/inquiry", json={**GOOD, "message": "<script>x</script>"})
        self.assertNotIn("<script>", self.send.call_args.kwargs["html"])

    def test_rejects_bad_email_and_empty_message(self):
        self.assertEqual(self.client.post("/api/coaching/inquiry", json={**GOOD, "email": "nope"}).status_code, 400)
        self.assertEqual(self.client.post("/api/coaching/inquiry", json={**GOOD, "message": "  "}).status_code, 400)
        self.send.assert_not_called()

    def test_honeypot_is_dropped_quietly(self):
        res = self.client.post("/api/coaching/inquiry", json={**GOOD, "honeypot": "x"})
        self.assertEqual(res.status_code, 200)
        self.send.assert_not_called()

    def test_reports_failure_when_email_does_not_send(self):
        self.send.return_value = False
        self.assertEqual(self.client.post("/api/coaching/inquiry", json=GOOD).status_code, 502)


if __name__ == "__main__":
    unittest.main()
