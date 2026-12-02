"""The admin's header on a phone, as drawn in the "Module header" design.

One line: ☰ (or ‹ back on a sub-page), the name, its status and at most one
icon. Save and Revert leave the header for a bar at the bottom that is only
there when there is something to say. Find panels can be closed on a phone.
"""

from __future__ import annotations

import re
import unittest

from test_frontend_contract import SCRIPT

SOURCE = SCRIPT.read_text()


def phone_css() -> str:
    start = SOURCE.index("@media (max-width:600px) {\n  :host { --page-inset:16px;")
    depth, i = 0, SOURCE.index("{", start)
    while True:
        depth += {"{": 1, "}": -1}.get(SOURCE[i], 0)
        if depth == 0:
            return SOURCE[start:i]
        i += 1


def method(name: str) -> str:
    start = SOURCE.index(f"  {name}(")
    return SOURCE[start:SOURCE.index("\n  }\n", start)]


class HeaderTest(unittest.TestCase):
    def test_every_screen_offers_home_assistants_menu_or_a_way_back(self):
        home = SOURCE[SOURCE.index('this.shadowRoot.innerHTML = `<style>${STYLES}</style>\n      <header class="app-bar">'):]
        self.assertIn("data-ha-menu", home[:600])
        self.assertIn('aria-label="Back to NSPanel Companion"', method("integrationsRoute"))
        self.assertIn('aria-label="Back to panels"', method("workspaceChrome"))
        self.assertIn('new Event("hass-toggle-menu", { bubbles: true, composed: true })', SOURCE)

    def test_refresh_is_an_icon_with_a_name(self):
        self.assertEqual(2, SOURCE.count('id="refresh" class="quiet small bar-action" type="button" aria-label="Refresh"'))

    def test_the_save_controls_live_in_their_own_bar(self):
        chrome = method("workspaceChrome")
        self.assertIn('<div class="save-bar${idle ? " idle" : ""}">', chrome)
        self.assertLess(chrome.index('class="save-bar'), chrome.index('id="save-workspace"'))
        self.assertIn('classList.toggle("idle"', method("refreshSaveBar"))

    def test_on_a_phone_the_header_is_one_line_and_the_save_bar_sits_at_the_bottom(self):
        css = phone_css()
        self.assertNotIn(".app-bar .spacer { flex:0 0 100%", css, "the spacer no longer breaks the bar into two rows")
        self.assertRegex(css, r"\.save-bar \{[^}]*position:fixed;[^}]*bottom:0")
        self.assertIn("env(safe-area-inset-bottom", css)
        self.assertRegex(css, r"\.save-bar\.idle \{ display:none; \}")
        self.assertRegex(css, r"\.bar-label \{ display:none; \}")

    def test_header_and_tabs_stay_together_at_the_top(self):
        self.assertIn('<div class="chrome">', method("workspaceChrome"))
        self.assertRegex(phone_css(), r"\.chrome \{[^}]*position:sticky; top:0")


class FindPanelsTest(unittest.TestCase):
    def test_its_close_button_clears_the_notch(self):
        self.assertRegex(phone_css(), r"\.dialog \.dialog-head \{[^}]*env\(safe-area-inset-top")

    def test_back_closes_it(self):
        self.assertIn("history.pushState({ nspanelDialog: this.finderStep }, \"\")", method("async openPanelFinder"))
        self.assertIn("history.back()", method("closePanelFinder"))
        # A step left over from before a reload must not count as this one.
        self.assertNotIn('nspanelDialog === "finder"', SOURCE)
        self.assertNotIn('nspanelDialog !== "finder"', SOURCE)
        handler = SOURCE[SOURCE.index("this.routeHandler = "):]
        handler = handler[:handler.index("};") + 2]
        self.assertIn("this.panelFinderOpen", handler)



class PhoneLayoutTest(unittest.TestCase):
    """Found checking every page at 390px on 2 Dec 2026."""

    def test_a_scanned_panels_actions_take_their_own_line(self):
        # Side by side they ran 160px past a phone's edge and pushed the whole
        # Integrations page sideways.
        css = phone_css()
        self.assertIn(".adb-device { flex-wrap:wrap;", css)
        self.assertIn(".adb-actions { flex:1 1 100%;", css)

    def test_units_sit_inside_their_box(self):
        # As words after the box they wrapped onto a line of their own.
        for name, unit in (("screen_off_after_seconds", "seconds"), ("wifi_reconnect_below_dbm", "dBm"),
                           ("talkback_gain", "%")):
            with self.subTest(name=name):
                self.assertRegex(SOURCE, rf'<input name="{name}"[^>]*data-unit="{re.escape(unit)}"')
        self.assertNotRegex(SOURCE, r'type="number"[^>]*value="\$\{[^}]*\}"> (seconds|dBm|%)')
        self.assertIn('<span class="stp-unit">${unit}</span>', SOURCE)


class SaveRoomTest(unittest.TestCase):
    def test_room_for_the_save_bar_follows_it_in_webkit(self):
        # :has(.save-bar:not(.idle)) was not re-matched by WebKit when the bar
        # appeared in place; a class on the element is.
        self.assertNotIn(":has(.save-bar", SOURCE)
        self.assertIn(":host(.save-room) .chrome ~ main", SOURCE)
        self.assertIn("this.markSaveRoom();", method("refreshSaveBar"))
        self.assertIn("this.markSaveRoom();", method("bind"))


if __name__ == "__main__":
    unittest.main()
