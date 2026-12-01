"""Check now: ask GitHub for the newest panel release on demand.

The owner was offered 1.9.0 while 1.9.1 was out. The updater add-on answers
from an hourly cache and, when GitHub refused, kept its old answer without
saying so. Check now skips the cache, and the page says when GitHub was last
asked and, quietly, why it could not be.
"""

import json
from pathlib import Path
import os
import re
import shutil
import subprocess
import sys
import time
import types
import unittest

ROOT = Path(__file__).parents[1] / "custom_components/nspanel_companion"
package = types.ModuleType("nspanel_companion")
package.__path__ = [str(ROOT)]
sys.modules.setdefault("nspanel_companion", package)
sys.path.insert(0, str(Path(__file__).parent))

from test_updater_autopair import FakeResponse, FakeSession, make_registry  # noqa: E402

PANEL = ROOT / "frontend/nspanel-companion-panel.js"
WEBSOCKET = ROOT / "websocket.py"
NODE = shutil.which("node")
BASE = "http://192.0.2.10:8098"


def paired(session: FakeSession):
    registry = make_registry(session)
    registry._updater = {"base_url": BASE, "token": "tok"}
    registry._release = {
        "latest": {"version": "1.9.0"}, "checked_at": 100.0, "found_at": 100.0,
        "error": "", "retry_after": None, "note": "",
    }
    registry._release_attempt = 0.0
    return registry


class RegistryCheckTest(unittest.IsolatedAsyncioTestCase):
    async def test_the_timer_asks_the_plain_path(self):
        session = FakeSession({f"{BASE}/api/latest": FakeResponse(200, {
            "latest": {"version": "1.9.0"}, "checked_at": 200.0, "found_at": 100.0, "error": "",
        })}, FakeResponse(200, {}))
        await paired(session).async_check_release()
        self.assertEqual([f"{BASE}/api/latest"], session.gets)

    async def test_check_now_asks_for_a_refresh_and_takes_the_new_version(self):
        session = FakeSession({f"{BASE}/api/latest?refresh=1": FakeResponse(200, {
            "latest": {"version": "1.9.1"}, "checked_at": 300.0, "found_at": 300.0,
            "error": "", "retry_after": None,
        })}, FakeResponse(200, {}))
        release = await paired(session).async_check_release(refresh=True)
        self.assertEqual("1.9.1", release["latest"]["version"])
        self.assertEqual(300.0, release["checked_at"])
        self.assertEqual("", release["error"])

    async def test_a_refusal_keeps_the_version_and_says_when_to_retry(self):
        session = FakeSession({f"{BASE}/api/latest?refresh=1": FakeResponse(200, {
            "latest": {"version": "1.9.0"}, "checked_at": 400.0, "found_at": 100.0,
            "error": "GitHub's limit for this network is used up; try again after 11:40",
            "retry_after": 2400.0,
        })}, FakeResponse(200, {}))
        release = await paired(session).async_check_release(refresh=True)
        self.assertEqual("1.9.0", release["latest"]["version"])
        self.assertEqual(400.0, release["checked_at"])
        self.assertEqual(100.0, release["found_at"])
        self.assertEqual(2400.0, release["retry_after"])
        self.assertIn("used up", release["error"])

    async def test_nothing_learned_keeps_what_was_known(self):
        session = FakeSession({f"{BASE}/api/latest?refresh=1": FakeResponse(200, {
            "latest": None, "checked_at": 500.0, "error": "Could not resolve host",
        })}, FakeResponse(200, {}))
        release = await paired(session).async_check_release(refresh=True)
        self.assertEqual("1.9.0", release["latest"]["version"])
        self.assertEqual(100.0, release["found_at"])
        self.assertEqual("Could not resolve host", release["error"])

    async def test_an_older_add_on_is_told_apart_from_a_failure(self):
        session = FakeSession({f"{BASE}/api/latest?refresh=1": FakeResponse(404, {
            "error": "Not found",
        })}, FakeResponse(200, {}))
        release = await paired(session).async_check_release(refresh=True)
        self.assertIn("update the NSPanel Companion Updater add-on", release["error"])
        self.assertEqual("1.9.0", release["latest"]["version"])

    async def test_an_older_add_on_s_checked_at_is_when_the_version_was_found(self):
        session = FakeSession({f"{BASE}/api/latest": FakeResponse(200, {
            "latest": {"version": "1.9.1"}, "checked_at": 250.0, "error": "",
        })}, FakeResponse(200, {}))
        release = await paired(session).async_check_release()
        self.assertEqual(250.0, release["found_at"])

    async def test_an_unreachable_add_on_is_never_raised(self):
        session = FakeSession({}, FakeResponse(200, {}))
        release = await paired(session).async_check_release(refresh=True)
        self.assertIn("Connection refused", release["error"])
        self.assertEqual("1.9.0", release["latest"]["version"])


class WiringTest(unittest.TestCase):
    def test_the_button_calls_a_registered_admin_command(self):
        panel = PANEL.read_text()
        backend = WEBSOCKET.read_text()
        self.assertIn('type: "nspanel_companion/updater/check"', panel)
        self.assertIn('id="release-check"', panel)
        self.assertIn('querySelector("#release-check")', panel)
        handler = backend.split('"nspanel_companion/updater/check"')[0].rsplit("\n\n\n", 1)[-1]
        self.assertIn("require_admin", handler)
        self.assertIn("async_check_release(refresh=True)", backend)

    def test_the_automatic_check_still_reads_the_cache(self):
        init = (ROOT / "__init__.py").read_text()
        self.assertIn("await registry.async_check_release()", init)


def render(release: dict) -> str:
    script = r"""
import { readFileSync } from "node:fs";
globalThis.HTMLElement = class {};
globalThis.customElements = { get: () => true, define() {} };
const Panel = new Function(readFileSync(process.argv[1], "utf8") + "\nreturn NSPanelCompanionPanel;")();
const element = Object.create(Panel.prototype);
element.updater = { paired: {}, release: JSON.parse(process.argv[2]) };
process.stdout.write(element.releaseCheck());
"""
    result = subprocess.run(
        [NODE, "--input-type=module", "-e", script, str(PANEL), json.dumps(release)],
        capture_output=True, text=True, timeout=30, env={**os.environ, "TZ": "UTC"},
    )
    if result.returncode:
        raise AssertionError(result.stderr)
    return result.stdout


@unittest.skipUnless(NODE, "node is not installed")
class RenderTest(unittest.TestCase):
    def test_a_good_check_shows_only_when_and_the_button(self):
        html = render({"latest": {"version": "1.9.1"}, "checked_at": time.time(), "error": ""})
        self.assertRegex(html, r"Checked \d\d:\d\d<")
        self.assertIn("Check now", html)
        self.assertNotIn("Couldn", html)

    def test_a_rate_limit_says_when_to_retry_and_how_old_the_version_is(self):
        now = time.time()
        html = render({
            "latest": {"version": "1.9.0"}, "checked_at": now, "found_at": now - 3600,
            "error": "GitHub's limit for this network is used up; try again after 11:40",
            "retry_after": now + 1800,
        })
        self.assertRegex(
            html,
            r"Couldn&#39;t check GitHub: its limit for this network is used up; "
            r"try again after \d\d:\d\d · showing the version found at \d\d:\d\d",
        )

    def test_another_error_is_shown_as_it_came(self):
        html = render({"latest": None, "checked_at": time.time(), "error": "Could not resolve host"})
        self.assertIn("Couldn&#39;t check GitHub: Could not resolve host<", html)

    def test_never_checked_says_so(self):
        self.assertIn("Not checked yet", render({"latest": None, "error": ""}))

    def test_a_throttled_press_says_why_nothing_changed(self):
        html = render({"checked_at": time.time(), "error": "",
                       "note": "GitHub was asked 20 s ago; it can be asked again in 41 s"})
        self.assertTrue(re.search(r"asked again in 41 s", html))


if __name__ == "__main__":
    unittest.main()
