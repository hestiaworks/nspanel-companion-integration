"""The panel's dashboard card.

The card's decisions — which entity is which, what a wifi reading is called,
which history points count — are pure functions exported from the module,
and are run here under Node against the real file. The element itself is
checked by the preview harness, where a browser is.
"""

import json
from pathlib import Path
import shutil
import subprocess
import unittest

ROOT = Path(__file__).parents[1] / "custom_components/nspanel_companion"
CARD = ROOT / "frontend/nspanel-companion-card.js"
NODE = shutil.which("node")


def run(expression: str):
    """Evaluate one expression against the module; return its JSON value."""
    script = (
        f"const card = await import({json.dumps(CARD.as_uri())});\n"
        f"process.stdout.write(JSON.stringify({expression}));"
    )
    result = subprocess.run(
        [NODE, "--input-type=module", "-e", script],
        capture_output=True, text=True, timeout=30,
    )
    if result.returncode:
        raise AssertionError(result.stderr)
    return json.loads(result.stdout)


@unittest.skipUnless(NODE, "node is not installed")
class WifiBand(unittest.TestCase):
    def test_the_bands_are_the_admin_lists(self):
        self.assertEqual(
            ["Strong", "Good", "Weak", "Poor"],
            run("[-48, -60, -70, -80].map((d) => card.wifiBand(d).word)"),
        )

    def test_the_edges_belong_to_the_better_band(self):
        self.assertEqual(
            ["Strong", "Good", "Weak"],
            run("[-55, -67, -73].map((d) => card.wifiBand(d).word)"),
        )

    def test_no_reading_has_no_word(self):
        self.assertIsNone(run("card.wifiBand(Number.NaN)"))


ENTITIES = {
    "sensor.lr_wifi": {"entity_id": "sensor.lr_wifi", "device_id": "dev-lr",
                       "platform": "nspanel_companion", "translation_key": "wifi_signal"},
    "switch.lr_screen": {"entity_id": "switch.lr_screen", "device_id": "dev-lr",
                         "platform": "nspanel_companion", "translation_key": "screen"},
    "sensor.office_wifi": {"entity_id": "sensor.office_wifi", "device_id": "dev-office",
                           "platform": "nspanel_companion", "translation_key": "wifi_signal"},
    "switch.lamp": {"entity_id": "switch.lamp", "device_id": "dev-lr",
                   "platform": "hue", "translation_key": "screen"},
}


@unittest.skipUnless(NODE, "node is not installed")
class PanelEntities(unittest.TestCase):
    def roles(self, device):
        return run(f"card.panelEntities({json.dumps(ENTITIES)}, {json.dumps(device)})")

    def test_by_role_not_by_name(self):
        # The owner may rename an entity; its translation key does not move.
        self.assertEqual(
            {"wifi_signal": "sensor.lr_wifi", "screen": "switch.lr_screen"},
            self.roles("dev-lr"),
        )

    def test_another_integrations_entity_on_the_same_device_is_ignored(self):
        self.assertNotIn("switch.lamp", self.roles("dev-lr").values())

    def test_an_unknown_device_has_no_entities(self):
        # The card then says the panel was not found instead of throwing.
        self.assertEqual({}, self.roles("dev-gone"))


@unittest.skipUnless(NODE, "node is not installed")
class History(unittest.TestCase):
    def test_compressed_rows_become_points(self):
        rows = [{"s": "-50", "lu": 1000}, {"s": "-52", "lu": 1060}]
        self.assertEqual(
            [{"t": 1000000, "v": -50}, {"t": 1060000, "v": -52}],
            run(f"card.historyPoints({json.dumps(rows)})"),
        )

    def test_unavailable_and_empty_states_are_breaks_not_zero(self):
        # Zero would look like a collapse; dropping them would draw a line
        # straight across the outage as if the panel had been reading.
        rows = [{"s": "-50", "lu": 1000}, {"s": "unavailable", "lu": 1030},
                {"s": "", "lu": 1040}, {"s": "unknown", "lu": 1050}, {"s": "-52", "lu": 1060}]
        self.assertEqual([-50, None, None, None, -52],
                         run(f"card.historyPoints({json.dumps(rows)}).map((p) => p.v)"))

    def test_extremes_ignore_the_breaks(self):
        points = [{"t": 1, "v": 5}, {"t": 2, "v": None}, {"t": 3, "v": 1}]
        self.assertEqual(
            {"min": {"t": 3, "v": 1}, "max": {"t": 1, "v": 5}},
            run(f"card.extremes({json.dumps(points)})"),
        )

    def test_only_breaks_have_no_extremes(self):
        self.assertIsNone(run('card.extremes([{t: 1, v: null}])'))

    def test_extremes_carry_their_times(self):
        points = [{"t": 1, "v": 5}, {"t": 2, "v": 9}, {"t": 3, "v": 1}]
        self.assertEqual(
            {"min": {"t": 3, "v": 1}, "max": {"t": 2, "v": 9}},
            run(f"card.extremes({json.dumps(points)})"),
        )

    def test_no_points_no_extremes(self):
        self.assertIsNone(run("card.extremes([])"))


@unittest.skipUnless(NODE, "node is not installed")
class Sparkline(unittest.TestCase):
    def test_a_flat_reading_is_a_line_through_the_middle(self):
        # A dark room reads the same all day; no division by zero.
        path = run("card.sparkPath([{t: 0, v: 7}, {t: 10, v: 7}], 100, 40)")
        self.assertEqual("M0.0 20.0 L100.0 20.0", path)

    def test_low_values_sit_low(self):
        path = run("card.sparkPath([{t: 0, v: 0}, {t: 10, v: 10}], 100, 40)")
        self.assertEqual("M0.0 38.0 L100.0 2.0", path)

    def test_fewer_than_two_points_draw_nothing(self):
        self.assertEqual("", run("card.sparkPath([{t: 0, v: 1}], 100, 40)"))

    def test_an_outage_breaks_the_line(self):
        path = run("card.sparkPath([{t: 0, v: 0}, {t: 2, v: 5}, {t: 5, v: null},"
                   " {t: 8, v: 5}, {t: 10, v: 10}], 100, 40)")
        # The last reading holds until the outage begins: history records changes only.
        self.assertEqual("M0.0 38.0 L20.0 20.0 L50.0 20.0 M80.0 20.0 L100.0 2.0", path)

    def test_a_flat_reading_with_an_outage_stays_in_the_middle(self):
        path = run("card.sparkPath([{t: 0, v: 7}, {t: 5, v: null}, {t: 10, v: 7}], 100, 40)")
        self.assertEqual("M0.0 20.0 L50.0 20.0 M100.0 20.0", path)

    def test_lone_readings_between_outages_still_draw(self):
        # Each reading held until its outage: something visible, not an empty path.
        path = run("card.sparkPath([{t: 0, v: 1}, {t: 3, v: null}, {t: 5, v: 4}, {t: 8, v: null}], 100, 40)")
        self.assertEqual("M0.0 38.0 L37.5 38.0 M62.5 2.0 L100.0 2.0", path)

    def test_an_outage_at_the_start_draws_from_the_first_reading(self):
        path = run("card.sparkPath([{t: 0, v: null}, {t: 5, v: 0}, {t: 10, v: 10}], 100, 40)")
        self.assertEqual("M50.0 38.0 L100.0 2.0", path)

    def test_fewer_than_two_readings_draw_nothing_whatever_the_breaks(self):
        self.assertEqual("", run("card.sparkPath([{t: 0, v: 1}, {t: 5, v: null}], 100, 40)"))

    def test_the_area_closes_each_stretch_to_the_floor(self):
        area = run("card.sparkArea([{t: 0, v: 0}, {t: 2, v: 5}, {t: 5, v: null},"
                   " {t: 8, v: 5}, {t: 10, v: 10}], 100, 40)")
        self.assertEqual(
            "M0.0 38.0 L20.0 20.0 L50.0 20.0 L50.0 40 L0.0 40 Z M80.0 20.0 L100.0 2.0 L100.0 40 L80.0 40 Z", area)


@unittest.skipUnless(NODE, "node is not installed")
class Ago(unittest.TestCase):
    def test_wording(self):
        self.assertEqual(
            ["just now", "12 min ago", "3 h ago"],
            run("[30e3, 12 * 60e3, 3 * 3600e3].map((d) => card.agoText(1e9 - d, 1e9))"),
        )

    def test_a_day_or_more_is_counted_in_days(self):
        self.assertEqual(
            ["23 h ago", "1 d ago", "2 d ago", "3 d ago"],
            run("[23, 24, 50, 72].map((h) => card.agoText(1e9 - h * 3600e3, 1e9))"),
        )


@unittest.skipUnless(NODE, "node is not installed")
class Ticking(unittest.TestCase):
    """"12 min ago" is drawn once; without a clock of its own it never moves."""

    TIMERS = """
      const timers = new Map();
      let next = 1;
      globalThis.setInterval = (fn, ms) => { timers.set(next, { fn, ms }); return next++; };
      globalThis.clearInterval = (id) => { timers.delete(id); };
    """

    def test_a_connected_card_moves_its_times_once_a_minute_without_a_redraw(self):
        # A full redraw would take keyboard focus off a button every minute.
        result = drive(self.TIMERS + """
          const el = make();
          el.setConfig({ device_id: "dev" });
          el.hass = fakeHass([["binary_sensor.a", "approach"]]);
          el.connectedCallback();
          const [timer] = timers.values();
          const before = el.renders;
          timer.fn();
          return { count: timers.size, ms: timer.ms, redrawn: el.renders - before,
                   age: el.nodes["approach-age"]?.textContent ?? null };
        """)
        self.assertEqual(1, result["count"])
        self.assertLessEqual(result["ms"], 60000)
        self.assertEqual(0, result["redrawn"])
        self.assertRegex(result["age"], r"ago|just now")

    def test_a_removed_card_stops_its_clock(self):
        result = drive(self.TIMERS + """
          const el = make();
          el.setConfig({ device_id: "dev" });
          el.hass = fakeHass([["binary_sensor.a", "approach"]]);
          el.connectedCallback();
          el.disconnectedCallback();
          el.connectedCallback();
          el.disconnectedCallback();
          return timers.size;
        """)
        self.assertEqual(0, result)

    def test_a_tick_while_held_leaves_the_control_alone(self):
        result = drive(self.TIMERS + """
          const el = make();
          el.setConfig({ device_id: "dev" });
          el.hass = fakeHass([["binary_sensor.a", "approach"]]);
          el.connectedCallback();
          el._hold("drag");
          const before = el.renders;
          [...timers.values()][0].fn();
          const during = el.renders - before;
          el._release("drag");
          return { during, after: el.renders - before };
        """)
        self.assertEqual({"during": 0, "after": 0}, result)


@unittest.skipUnless(NODE, "node is not installed")
class Locale(unittest.TestCase):
    """Times and numbers as the user set them in their Home Assistant profile."""

    AT = "new Date(2026, 10, 30, 14, 5).getTime()"

    def time(self, locale):
        text = run(f"card.timeText({self.AT}, {json.dumps(locale)})")
        return text.replace("\u202f", " ")

    def test_a_24_hour_choice_wins_over_the_language(self):
        self.assertEqual("14:05", self.time({"language": "en-US", "time_format": "24"}))

    def test_a_12_hour_choice_wins_over_the_language(self):
        # British English writes it lower-case; the clock is what matters.
        self.assertEqual("2:05 pm", self.time({"language": "en-GB", "time_format": "12"}).lower())

    def test_language_follows_the_languages_own_clock(self):
        self.assertEqual("2:05 PM", self.time({"language": "en-US", "time_format": "language"}))
        self.assertEqual("14:05", self.time({"language": "en-GB", "time_format": "language"}))

    def test_no_locale_is_todays_browser_time(self):
        self.assertEqual(
            run(f"new Date({self.AT}).toLocaleTimeString([], {{ hour: '2-digit', minute: '2-digit' }})"),
            run(f"card.timeText({self.AT}, undefined)"),
        )

    def test_numbers_follow_the_language(self):
        self.assertEqual("1.234,5", run('card.numberText(1234.5, { language: "de", number_format: "language" })'))
        self.assertEqual("1,234.5", run('card.numberText(1234.5, { language: "en", number_format: "language" })'))

    def test_numbers_follow_an_explicit_format(self):
        self.assertEqual("1.234,5", run('card.numberText(1234.5, { language: "en", number_format: "decimal_comma" })'))
        self.assertEqual("1234.5", run('card.numberText(1234.5, { language: "en", number_format: "none" })'))

    def test_no_locale_is_todays_number(self):
        self.assertEqual(run("(1234.5).toLocaleString()"), run("card.numberText(1234.5, undefined)"))

    def test_the_card_reads_the_locale_from_hass(self):
        html = drive("""
          const el = make();
          el.setConfig({ device_id: "dev" });
          const hass = fakeHass([["sensor.l", "ambient_light"]]);
          hass.states["sensor.l"].state = "1234.5";
          hass.locale = { language: "de", number_format: "language", time_format: "24" };
          el.hass = hass;
          return el.html;
        """)
        self.assertIn("1.234,5", html)


@unittest.skipUnless(NODE, "node is not installed")
class OfflineSince(unittest.TestCase):
    """A panel off for days must not read as off since this afternoon."""

    LOCALE = {"language": "en-GB", "time_format": "24", "number_format": "language"}
    NOW = "new Date(2026, 11, 1, 9, 30).getTime()"

    def since(self, at):
        return run(f"card.offlineText({at}, {self.NOW}, {json.dumps(self.LOCALE)})")

    def test_today_is_the_time_alone(self):
        self.assertEqual("Offline since 08:05", self.since("new Date(2026, 11, 1, 8, 5).getTime()"))

    def test_yesterday_says_so(self):
        self.assertEqual("Offline since yesterday 23:10", self.since("new Date(2026, 10, 30, 23, 10).getTime()"))

    def test_older_carries_the_date(self):
        self.assertEqual("Offline since 28 Nov, 23:10", self.since("new Date(2026, 10, 28, 23, 10).getTime()"))

    def test_the_date_is_in_the_users_language(self):
        text = run(f"card.offlineText(new Date(2026, 10, 28, 23, 10).getTime(), {self.NOW},"
                   ' { language: "en-US", time_format: "24" })')
        self.assertEqual("Offline since Nov 28, 23:10", text)


class Registration(unittest.TestCase):
    def test_the_module_is_loaded_for_every_user(self):
        const = (ROOT / "const.py").read_text()
        frontend = (ROOT / "frontend.py").read_text()
        self.assertIn('CARD_MODULE_URL = "/nspanel_companion/frontend/nspanel-companion-card.js?v=', const)
        self.assertIn("add_extra_js_url(hass, CARD_MODULE_URL)", frontend)

    def test_the_roles_it_reads_are_the_integrations_translation_keys(self):
        keys = {key for platform in json.loads((ROOT / "translations/en.json").read_text())["entity"].values()
                for key in platform}
        roles = set(run("card.ROLES")) if NODE else set()
        if roles:
            self.assertEqual(set(), roles - keys)


class CardContract(unittest.TestCase):
    """What the element must do that only a browser could show, pinned in source."""

    source = CARD.read_text() if CARD.exists() else ""

    def test_it_defines_the_element_once(self):
        self.assertIn('customElements.define("nspanel-companion-card"', self.source)
        self.assertIn('customElements.get("nspanel-companion-card")', self.source)

    def test_it_calls_only_the_services_the_entities_offer(self):
        for call in ('"switch", "turn_on"', '"switch", "turn_off"', '"number", "set_value"',
                     '"select", "select_option"', '"button", "press"'):
            with self.subTest(call=call):
                self.assertIn(call, self.source)

    def test_restart_confirms_inside_the_card(self):
        self.assertIn("Tap again to restart", self.source)
        self.assertNotIn("confirm(", self.source)

    def test_brightness_is_sent_on_release_not_while_dragging(self):
        self.assertIn('addEventListener("change"', self.source)
        self.assertIn('this._hold("drag")', self.source)

    def test_an_unknown_panel_is_said_not_thrown(self):
        self.assertIn("This panel was not found", self.source)

    def test_colours_come_from_the_theme(self):
        import re
        body = self.source.split("const STYLE = `", 1)[1].split("`;", 1)[0]
        literals = re.findall(r"#[0-9a-fA-F]{3,8}\b", body)
        self.assertEqual([], literals, "colours must come from Home Assistant's theme variables")
    def test_it_is_offered_in_the_card_picker(self):
        self.assertIn("window.customCards", self.source)
        self.assertIn('type: "nspanel-companion-card"', self.source)
        self.assertIn('name: "NSPanel Companion"', self.source)

    def test_the_editor_picks_a_device_of_this_integration(self):
        self.assertIn('customElements.define("nspanel-companion-card-editor"', self.source)
        self.assertIn('device: { integration: "nspanel_companion" }', self.source)
        self.assertIn('"config-changed"', self.source)

@unittest.skipUnless(NODE, "node is not installed")
class RealHistory(unittest.TestCase):
    """What Home Assistant actually sends: only changes, never a closing row."""

    def test_a_reading_that_never_moved_is_a_flat_line_across_the_day(self):
        # One row: the state at the start of the window, unchanged since.
        path = run(
            "card.sparkPath(card.anchored([{t: 0, v: 7}], 7, 100), 100, 40, 0, 100)")
        self.assertEqual("M0.0 20.0 L100.0 20.0", path)

    def test_the_line_runs_to_now_not_to_the_last_change(self):
        # Last change at a quarter of the window: the line still reaches the end.
        path = run(
            "card.sparkPath(card.anchored([{t: 0, v: 0}, {t: 25, v: 10}], 10, 100), 100, 40, 0, 100)")
        self.assertTrue(path.endswith("L100.0 2.0"), path)
        self.assertIn("L25.0 2.0", path)

    def test_a_reading_back_from_an_outage_runs_on_to_now(self):
        path = run("card.sparkPath(card.anchored([{t: 0, v: 0}, {t: 25, v: null}, {t: 50, v: 10}], 10, 100),"
                   " 100, 40, 0, 100)")
        self.assertEqual("M0.0 38.0 L25.0 38.0 M50.0 2.0 L100.0 2.0", path)

    def test_an_unreadable_live_value_does_not_extend_the_line(self):
        self.assertEqual(
            [{"t": 0, "v": 1}],
            run("card.anchored([{t: 0, v: 1}], Number.NaN, 100)"),
        )


FAKE = r"""
const calls = [];
const fakeHass = (ids) => ({
  devices: { dev: { id: "dev", name: "Panel" }, other: { id: "other", name: "Other" } },
  areas: {},
  entities: Object.fromEntries(ids.map(([id, key, device]) => [id,
    { entity_id: id, device_id: device ?? "dev", platform: "nspanel_companion", translation_key: key }])),
  states: Object.fromEntries(ids.map(([id]) => [id, { state: "-50", last_changed: "2026-10-04T10:00:00Z", attributes: {} }])),
  callWS: (message) => { calls.push(message.entity_ids); return new Promise((done) => { pending.push(done); }); },
  callService: () => {},
});
const pending = [];
const make = () => {
  const el = new card.NSPanelCompanionCard();
  el.renders = 0;
  el.nodes = {};
  el.attachShadow = () => { el.shadowRoot = { set innerHTML(v) { el.renders += 1; el.html = v; el.nodes = {}; for (const [, id] of v.matchAll(/id="([^"]+)"/g)) el.nodes[id] = { id, textContent: "", addEventListener() {} }; }, getElementById: (id) => el.nodes[id] ?? null }; };
  return el;
};
const settle = () => new Promise((done) => setTimeout(done, 0));
"""


def drive(body: str):
    return run("await (async () => {" + FAKE + body + "})()")


@unittest.skipUnless(NODE, "node is not installed")
class Holding(unittest.TestCase):
    """While someone is using a control, updates wait instead of rebuilding it."""

    def test_an_update_while_held_waits_and_lands_on_release(self):
        result = drive("""
          const el = make();
          el.setConfig({ device_id: "dev" });
          const hass = fakeHass([["sensor.w", "wifi_signal"]]);
          el.hass = hass;
          const before = el.renders;
          el._hold("select");
          el.hass = { ...hass, states: { "sensor.w": { state: "-60", last_changed: "2026-10-04T11:00:00Z", attributes: {} } } };
          const during = el.renders;
          el._release("select");
          return { held: during - before, after: el.renders - during };
        """)
        self.assertEqual({"held": 0, "after": 1}, result)

    def test_a_drag_that_ends_where_it_began_still_lets_go(self):
        # No change event fires for it; pointerup must release on its own.
        source = CARD.read_text()
        for event in ("pointerup", "pointercancel", "blur"):
            with self.subTest(event=event):
                self.assertIn(f'addEventListener("{event}"', source)

    def test_history_arriving_while_held_does_not_redraw(self):
        result = drive("""
          const el = make();
          el.setConfig({ device_id: "dev" });
          el.hass = fakeHass([["sensor.w", "wifi_signal"]]);
          el._hold("drag");
          const before = el.renders;
          pending.shift()([]);
          await settle();
          return el.renders - before;
        """)
        self.assertEqual(0, result)


@unittest.skipUnless(NODE, "node is not installed")
class OfflineControls(unittest.TestCase):
    """Greyed out is not enough: a keyboard could still reach and press them."""

    PANEL = """
      const el = make();
      el.setConfig({ device_id: "dev" });
      const hass = fakeHass([["binary_sensor.c", "connected"], ["switch.s", "screen"],
        ["number.b", "brightness"], ["select.p", "page"], ["button.r", "restart_app"],
        ["button.l", "reload_layout"]]);
      hass.states["select.p"].attributes = { options: ["Home", "Lights"] };
      hass.states["binary_sensor.c"].state = STATE;
      el.hass = hass;
      return el.html;
    """

    def html(self, state):
        return drive(self.PANEL.replace("STATE", json.dumps(state)))

    def test_offline_the_controls_are_inert_and_disabled(self):
        import re
        html = self.html("off")
        self.assertRegex(html, r'<div class="controls" inert>')
        tags = re.findall(r"<(?:input|select|button)\b[^>]*>", html)
        self.assertEqual(5, len(tags), tags)
        for tag in tags:
            with self.subTest(tag=tag):
                self.assertRegex(tag, r"\sdisabled[\s>]")

    def test_online_they_work(self):
        import re
        html = self.html("on")
        self.assertNotIn("inert", html)
        for tag in re.findall(r"<(?:input|select|button)\b[^>]*>", html):
            with self.subTest(tag=tag):
                self.assertNotRegex(tag, r"\sdisabled[\s>]")


@unittest.skipUnless(NODE, "node is not installed")
class HistoryFollowsTheEntities(unittest.TestCase):
    def test_enabling_a_reading_fetches_its_history_at_once(self):
        result = drive("""
          const el = make();
          el.setConfig({ device_id: "dev" });
          el.hass = fakeHass([["sensor.w", "wifi_signal"]]);
          pending.shift()({});
          await settle();
          el.hass = fakeHass([["sensor.w", "wifi_signal"], ["sensor.l", "ambient_light"]]);
          return calls;
        """)
        self.assertEqual([["sensor.w"], ["sensor.w", "sensor.l"]], result)

    def test_a_reply_for_the_previous_panel_is_discarded(self):
        result = drive("""
          const el = make();
          el.setConfig({ device_id: "dev" });
          const both = fakeHass([["sensor.w", "wifi_signal"], ["sensor.o", "wifi_signal", "other"]]);
          el.hass = both;
          el.setConfig({ device_id: "other" });
          el.hass = both;
          pending.shift()({ "sensor.w": [{ s: "-50", lu: 1 }, { s: "-51", lu: 2 }] });
          await settle();
          return { kept: Object.keys(el._history), calls };
        """)
        self.assertEqual([], result["kept"])
        self.assertEqual([["sensor.w"], ["sensor.o"]], result["calls"])



if __name__ == "__main__":
    unittest.main()
