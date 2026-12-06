"""Startup must refuse to run with a missing or placeholder SECRET_KEY
anywhere that isn't explicitly local development or tests."""
from __future__ import annotations

import os
import sys
import unittest
from unittest import mock

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

PLACEHOLDER = "dev-secret-change-in-prod"


class StartupChecksTests(unittest.TestCase):
    def _reload_main(self):
        # main.py runs its checks at import time; reload under patched env.
        if "main" in sys.modules:
            del sys.modules["main"]
        import main  # noqa: F401

    def _assert_refuses(self, env):
        with mock.patch.dict(os.environ, env, clear=False):
            with self.assertRaises(RuntimeError) as cm:
                self._reload_main()
        self.assertIn("SECRET_KEY", str(cm.exception))

    def test_placeholder_in_production_raises(self):
        self._assert_refuses({"ENVIRONMENT": "production", "SECRET_KEY": PLACEHOLDER})

    def test_placeholder_in_unknown_environment_raises(self):
        self._assert_refuses({"ENVIRONMENT": "staging", "SECRET_KEY": PLACEHOLDER})

    def test_placeholder_on_render_raises_even_if_environment_says_development(self):
        self._assert_refuses({"ENVIRONMENT": "development", "RENDER": "true", "SECRET_KEY": PLACEHOLDER})

    def test_short_secret_in_production_raises(self):
        self._assert_refuses({"ENVIRONMENT": "production", "SECRET_KEY": "short"})

    def test_strong_secret_in_production_starts(self):
        with mock.patch.dict(os.environ, {"ENVIRONMENT": "production", "SECRET_KEY": "a" * 64}, clear=False):
            self._reload_main()

    def test_development_allows_placeholder(self):
        with mock.patch.dict(os.environ, {"ENVIRONMENT": "development", "SECRET_KEY": PLACEHOLDER}, clear=False):
            os.environ.pop("RENDER", None)
            self._reload_main()


if __name__ == "__main__":
    unittest.main()
