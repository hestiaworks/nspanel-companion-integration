"""A panel is told why it was refused, and "still starting" is not a refusal.

The app erased its own pairing on any 401. Home Assistant answered 401 for the
moments between registering the panel endpoints and loading the registry
behind them, so a power cut could unpair a panel. Now that window answers
503, and a real refusal says which kind it is: only "revoked" and
"unknown_panel" mean the pairing is gone.
"""

from __future__ import annotations

import hashlib
import unittest
from pathlib import Path

import integration_module  # noqa: F401  registers the package registry.py imports from
from test_registry import PanelRegistry

HTTP = (Path(__file__).parents[1] / "custom_components/nspanel_companion/http.py").read_text()


def registry_with(**record):
    registry = PanelRegistry.__new__(PanelRegistry)
    registry._panels = {"panel-abcd": {
        "panel_id": "panel-abcd",
        "token_hash": hashlib.sha256(b"good-token").hexdigest(),
        **record,
    }}
    return registry


class RefusalTest(unittest.TestCase):
    def test_a_good_token_is_not_refused(self):
        self.assertIsNone(registry_with().refusal("panel-abcd", "good-token"))

    def test_each_refusal_names_its_reason(self):
        self.assertEqual("unknown_panel", registry_with().refusal("panel-zzzz", "good-token"))
        self.assertEqual("revoked", registry_with(revoked=True).refusal("panel-abcd", "good-token"))
        self.assertEqual("bad_token", registry_with().refusal("panel-abcd", "other-token"))

    def test_authenticate_still_agrees(self):
        registry = registry_with()
        self.assertTrue(registry.authenticate("panel-abcd", "good-token"))
        self.assertFalse(registry.authenticate("panel-abcd", "other-token"))


class EndpointContractTest(unittest.TestCase):
    def view(self, name):
        start = HTTP.index(f"class {name}(")
        end = HTTP.find("\nclass ", start + 1)
        return HTTP[start:end if end != -1 else None]

    def test_both_panel_endpoints_answer_503_while_starting(self):
        for name in ("PanelSyncView", "PanelWebSocketView"):
            with self.subTest(view=name):
                body = self.view(name)
                self.assertIn("except NotReady", body)
                self.assertIn("return _not_ready()", body)
        helper = HTTP[HTTP.index("def _not_ready("):HTTP.index("def _refused(")]
        self.assertIn("status=503", helper)

    def test_both_panel_endpoints_say_why_they_refused(self):
        for name in ("PanelSyncView", "PanelWebSocketView"):
            with self.subTest(view=name):
                body = self.view(name)
                self.assertIn("if reason := registry.refusal(panel_id, token):", body)
                self.assertIn("return _refused(reason)", body)
                self.assertNotIn("registry.authenticate(", body)
        helper = HTTP[HTTP.index("def _refused("):HTTP.index("class PanelWebSocketView(")]
        self.assertIn('"reason": reason', helper)
        self.assertIn("status=401", helper)

    def test_a_bad_request_is_not_a_refusal(self):
        # The sync view used to turn every ValueError — a malformed body, a
        # registry that was not there yet — into 401.
        self.assertNotIn("except ValueError as err:\n            return web.json_response({\"error\": str(err)}, status=401)",
                         self.view("PanelSyncView"))


if __name__ == "__main__":
    unittest.main()
