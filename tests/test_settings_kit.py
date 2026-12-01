"""The panel editor's save bar and number boxes match the heating modules.

Boiler, Underfloor heating and Room Thermostat share one settings kit: − / +
on every number, Save and Revert greyed out with nothing to save, "✓ Saved"
after a save, and a value out of range named in the bar, one tap from its
field. The NSPanel editor came first and had none of it.
"""

from __future__ import annotations

import re
import unittest

from test_frontend_contract import NODE, SCRIPT, panel_function


@unittest.skipUnless(NODE, "node is not installed")
class Steppers(unittest.TestCase):
    def test_every_number_box_gets_less_and_more(self):
        html = panel_function("withSteppers", """helper(
          '<label>Go dark after<input name="screen_off_after_seconds" type="number" min="10" max="600" value="30"> seconds</label>'
          + '<input name="code" inputmode="numeric">')""")
        self.assertEqual(1, html.count('class="stp"'))
        self.assertIn('data-sb="-1"', html)
        self.assertIn('data-sb="1"', html)
        self.assertIn('<input name="code" inputmode="numeric">', html)

    def test_the_buttons_are_not_labelable(self):
        # A <button> inside <label> becomes the label's control: tapping the
        # words "Go dark after" would press −. Spans are not labelable, and the
        # keyboard already has the arrow keys on the box itself.
        html = panel_function("withSteppers", """helper(
          '<label>X<input name="n" type="number" min="0" max="10" value="5"></label>')""")
        self.assertNotIn("<button", html)
        self.assertIn('aria-hidden="true"', html)

    def test_an_end_of_the_range_greys_out_its_button(self):
        result = panel_function("withSteppers", """[
          helper('<input name="n" type="number" min="0" max="10" value="0">'),
          helper('<input name="n" type="number" min="0" max="10" value="10">'),
          helper('<input name="n" type="number" min="0" max="10" value="5">'),
        ]""")
        self.assertRegex(result[0], r'data-sb="-1"[^>]*data-off')
        self.assertNotRegex(result[0], r'data-sb="1"[^>]*data-off')
        self.assertRegex(result[1], r'data-sb="1"[^>]*data-off')
        self.assertNotIn("data-off", result[2])

    def test_stepping_moves_by_the_step_and_stays_in_range(self):
        result = panel_function("stepNumber", """[
          helper("30", 1, { step: 10, min: 10, max: 600 }),
          helper("33", 1, { step: 10, min: 10, max: 600 }),
          helper("600", 1, { step: 10, min: 10, max: 600 }),
          helper("10", -1, { step: 10, min: 10, max: 600 }),
          helper("-70", -1, { step: 1, min: -90, max: -40 }),
          helper("", 1, { step: 1, min: 3, max: 30 }),
          helper("abc", 1, { step: 1, min: 0, max: 10 }),
        ]""")
        self.assertEqual([40, 40, 600, 10, -71, 4, None], result)

    def test_big_ranges_take_bigger_steps(self):
        steps = panel_function("STEPS", "helper")
        self.assertEqual(100, steps["dark_below"])
        self.assertEqual(100, steps["bright_above"])
        self.assertEqual(15, steps["notify_idle_close_seconds"])


@unittest.skipUnless(NODE, "node is not installed")
class SaveBar(unittest.TestCase):
    def state(self, **kwargs):
        import json
        return panel_function("saveStateHtml", f"helper({json.dumps(kwargs)})")

    def test_nothing_to_save(self):
        self.assertIn("No unsaved changes", self.state(dirty=0, saved=False, problem=None))

    def test_unsaved_changes_are_counted(self):
        self.assertIn("1 unsaved change<", self.state(dirty=1, saved=False, problem=None))
        self.assertIn("3 unsaved changes", self.state(dirty=3, saved=False, problem=None))

    def test_a_save_is_confirmed(self):
        html = self.state(dirty=0, saved=True, problem=None)
        self.assertIn("✓ Saved", html)
        self.assertIn(" ok", html)

    def test_a_problem_is_a_button_to_its_field(self):
        html = self.state(dirty=2, saved=False, problem={"field": "talkback_gain", "msg": "Talkback microphone gain: 50–300"})
        self.assertIn("<button", html)
        self.assertIn("data-goto-problem", html)
        self.assertIn("1 problem — Talkback microphone gain: 50–300", html)


@unittest.skipUnless(NODE, "node is not installed")
class Limits(unittest.TestCase):
    def problem(self, fields):
        import json
        return panel_function("limitProblem", f"helper({json.dumps(fields)})")

    def test_in_range_and_empty_boxes_pass(self):
        # An empty box is the default (numberField), not a mistake.
        self.assertIsNone(self.problem([
            {"name": "a", "label": "A", "raw": "30", "min": "10", "max": "600"},
            {"name": "b", "label": "B", "raw": "", "min": "10", "max": "600"},
        ]))

    def test_the_first_value_out_of_range_is_named(self):
        self.assertEqual(
            {"field": "talkback_gain", "msg": "Talkback microphone gain: 50–300"},
            self.problem([
                {"name": "a", "label": "A", "raw": "30", "min": "10", "max": "600"},
                {"name": "talkback_gain", "label": "Talkback microphone gain", "raw": "400", "min": "50", "max": "300"},
                {"name": "c", "label": "C", "raw": "0", "min": "10", "max": "600"},
            ]))

    def test_negative_ranges_read_plainly(self):
        self.assertEqual(
            {"field": "w", "msg": "Poor below: −90 to −40"},
            self.problem([{"name": "w", "label": "Poor below", "raw": "-20", "min": "-90", "max": "-40"}]))

    def test_a_comma_is_a_decimal_point(self):
        self.assertIsNone(self.problem([{"name": "a", "label": "A", "raw": "12,5", "min": "10", "max": "20"}]))


class Wiring(unittest.TestCase):
    source = SCRIPT.read_text()

    def test_every_render_draws_the_steppers(self):
        # The panel editor and the integrations screen; home has no number boxes.
        self.assertEqual(2, self.source.count("innerHTML = withSteppers("))

    def test_save_and_revert_wait_for_a_change(self):
        chrome = self.source[self.source.index("workspaceChrome(tab) {"):]
        chrome = chrome[:chrome.index("</nav>")]
        self.assertIn("saveStateHtml(", chrome)
        self.assertRegex(chrome, r'id="revert-workspace" \$\{this\.busy \|\| !dirty \? "disabled" : ""\}')
        self.assertRegex(chrome, r'id="save-workspace" class="primary" \$\{this\.busy \|\| !dirty \? "disabled" : ""\}')

    def test_a_save_checks_the_limits_first_and_is_confirmed(self):
        save = self.source[self.source.index("  async saveWorkspace() {"):]
        save = save[:save.index("\n  }\n")]
        self.assertLess(save.index("this.findProblem()"), save.index("this.renamePanel("))
        self.assertIn("this.savedAt = Date.now()", save)

    def test_choosing_an_entity_counts_as_a_change(self):
        # The search box has no name, so the bar's input listener never saw a
        # chosen entity; with Save greyed out it could not have been saved.
        picker = self.source[self.source.index('querySelectorAll("[data-entity-search]")'):]
        picker = picker[:picker.index('querySelectorAll("[data-widget-drag]")')]
        self.assertGreaterEqual(picker.count("this.markDirty("), 2)

    def change_listener(self):
        start = self.source.index("  constructor() {")
        body = self.source[start:self.source.index("\n  }\n", start)]
        self.assertIn('this.shadowRoot.addEventListener("input"', body)
        return body

    def test_the_change_listener_is_added_once(self):
        # It used to be added in bind(), to the shadow root, which outlives
        # every render: after N renders a keystroke redrew the bar N times.
        self.change_listener()
        bind = self.source[self.source.index("  bind() {"):]
        bind = bind[:bind.index("\n  }\n")]
        self.assertNotIn('addEventListener("input", (event) => {\n        const target', bind)
        self.assertNotIn('nav.tabs")?.parentNode', bind)

    def test_renaming_a_page_counts_as_a_change(self):
        # The title box has no name, so it never counted; with Save waiting
        # for a change, a renamed page could not be saved.
        self.assertIn("dataset.pageTitle", self.change_listener())

    def test_a_tap_on_less_or_more_does_not_reach_the_box(self):
        # Inside a <label> the tap would focus the box and raise a phone's keyboard.
        body = self.change_listener()
        self.assertIn('this.shadowRoot.addEventListener("click"', body)
        self.assertIn(".stp > .sb", body[body.index('addEventListener("click"'):])

    def test_a_problem_belongs_to_the_panel_being_edited(self):
        # Kept on the editor, it goes when the editor closes; on the element it
        # followed you into the next panel you opened.
        self.assertNotIn("this.problem", self.source)
        self.assertIn("this.editor.problem = this.findProblem()", self.source)

    def test_the_stepper_is_laid_out_where_the_box_was(self):
        self.assertIn("label > :is(input,select,textarea,.stp)", self.source)
        self.assertNotRegex(self.source, r"label > :is\(input,select,textarea\) \{")


if __name__ == "__main__":
    unittest.main()
