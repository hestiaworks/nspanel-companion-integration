"""Putting a notification on a panel from an automation.

Targets resolve the way every Home Assistant action's do: a device, an
area, or an entity belonging to a panel. That is the reason Part A came
first — a panel is a device with an area, so nothing here invents a
scheme of its own.
"""

from datetime import datetime, timedelta, timezone
from pathlib import Path
import sys
import time
import types
import unittest
from unittest import mock

sys.path.insert(0, str(Path(__file__).parent))
from integration_module import load  # noqa: E402 - registers the package
import test_registry  # noqa: E402,F401 - installs the Home Assistant stubs

# What this module needs beyond what test_registry provides.
sys.modules["homeassistant.core"].ServiceCall = object
entity_registry = sys.modules.setdefault(
    "homeassistant.helpers.entity_registry",
    types.ModuleType("homeassistant.helpers.entity_registry"),
)
sys.modules["homeassistant.helpers"].entity_registry = entity_registry

notify_service = load("notify_service")
vol = notify_service.vol

DOMAIN = "nspanel_companion"


def device(device_id, panel_id, area_id=None):
    return types.SimpleNamespace(
        id=device_id, area_id=area_id, identifiers={(DOMAIN, panel_id)},
    )


DEVICES = [
    device("dev-living", "living-room", "ground-floor"),
    device("dev-hall", "hall", "ground-floor"),
    device("dev-bedroom", "bedroom", "upstairs"),
    # Not ours: a lamp in the same area must not become a panel.
    types.SimpleNamespace(id="dev-lamp", area_id="ground-floor", identifiers={("hue", "x")}),
    # Some integrations register identifiers with three parts; Home
    # Assistant accepts them, so one in the house must not break targeting.
    types.SimpleNamespace(id="dev-odd", area_id="ground-floor", identifiers={("legacy", "a", "b")}),
]
ENTITY_DEVICES = {"sensor.bedroom_panel_wifi_signal": "dev-bedroom"}


def resolve(target):
    return notify_service.resolve_panels(DEVICES, ENTITY_DEVICES, target)


class Targets(unittest.TestCase):
    def test_a_device_target_resolves_to_its_panel(self):
        self.assertEqual(["living-room"], resolve({"device_id": ["dev-living"]}))

    def test_an_area_target_resolves_to_every_panel_in_it(self):
        self.assertEqual({"living-room", "hall"}, set(resolve({"area_id": ["ground-floor"]})))

    def test_an_entity_target_resolves_to_its_panel(self):
        self.assertEqual(
            ["bedroom"], resolve({"entity_id": ["sensor.bedroom_panel_wifi_signal"]}))

    def test_a_target_naming_no_panel_resolves_to_nothing(self):
        self.assertEqual([], resolve({"area_id": ["garden"]}))
        self.assertEqual([], resolve({"device_id": ["dev-lamp"]}))

    def test_duplicates_are_collapsed(self):
        # A device and its area both named: one notification, not two.
        panels = resolve({"device_id": ["dev-living"], "area_id": ["ground-floor"]})
        self.assertEqual(len(panels), len(set(panels)))

    def test_a_single_string_is_accepted(self):
        # YAML lets an automation write one id without a list.
        self.assertEqual(["living-room"], resolve({"device_id": "dev-living"}))


class Payload(unittest.TestCase):
    def test_importance_defaults_to_normal(self):
        self.assertEqual("normal", notify_service.payload({"message": "hello"})["importance"])

    def test_an_unknown_importance_is_refused(self):
        with self.assertRaises(vol.Invalid):
            notify_service.payload({"message": "hello", "importance": "urgent"})

    def test_a_message_is_required(self):
        with self.assertRaises(vol.Invalid):
            notify_service.payload({"title": "no body"})

    def test_a_title_is_optional(self):
        self.assertEqual("", notify_service.payload({"message": "hello"})["title"])

    def test_a_doorbell_sound_is_refused(self):
        with self.assertRaises(vol.Invalid):
            notify_service.payload({"message": "hello", "sound": "chime_1"})

    def test_each_notification_has_its_own_id(self):
        first = notify_service.payload({"message": "a"})
        second = notify_service.payload({"message": "a"})
        self.assertNotEqual(first["id"], second["id"])



class Overrides(unittest.TestCase):
    """One notification may stay longer, or ring again, than the panel's settings say."""

    def test_neither_is_sent_unless_given(self):
        value = notify_service.payload({"message": "hello"})
        self.assertNotIn("duration", value)
        self.assertNotIn("repeat_every", value)

    def test_a_duration_is_seconds_within_the_panels_range(self):
        self.assertEqual(20, notify_service.payload({"message": "x", "duration": 20})["duration"])
        with self.assertRaises(vol.Invalid):
            notify_service.payload({"message": "x", "duration": 90})

    def test_repeats_use_the_settings_choices(self):
        value = notify_service.payload(
            {"message": "x", "importance": "important", "repeat_every": 120, "repeat_times": 5})
        self.assertEqual((120, 5), (value["repeat_every"], value["repeat_times"]))
        with self.assertRaises(vol.Invalid):
            notify_service.payload({"message": "x", "repeat_every": 45})

KEEP = {"action": "KEEP", "title": "Keep on", "style": "primary"}
OFF = {"action": "OFF", "title": "Turn off"}


class Buttons(unittest.TestCase):
    def test_buttons_imply_important_and_default_to_normal_style(self):
        v = notify_service.payload({"message": "m", "actions": [KEEP, OFF]})
        self.assertEqual("important", v["importance"])
        self.assertEqual("normal", v["actions"][1]["style"])
        self.assertEqual("m", v["message"])  # old apps still read these

    def test_button_rules(self):
        for bad in ([], [KEEP] * 4, [{"action": "keep", "title": "x"}],
                    [{"action": "A", "title": "x" * 25}],
                    [{"action": "A", "title": "x", "style": "loud"}], [KEEP, dict(KEEP)]):
            with self.subTest(bad=bad), self.assertRaises(vol.Invalid):
                notify_service.payload({"message": "m", "actions": bad})

    def test_tag_rule(self):
        self.assertEqual("backup_power_keep-1796", notify_service.payload(
            {"message": "m", "tag": "backup_power_keep-1796"})["tag"])
        for bad in ("Upper", "a b", "x" * 81, ""):
            with self.subTest(bad=bad), self.assertRaises(vol.Invalid):
                notify_service.payload({"message": "m", "tag": bad})

    def test_countdown_needs_an_offset_and_buttons(self):
        ok = notify_service.payload({
            "message": "m", "actions": [KEEP],
            "countdown": {"until": "2026-12-02T16:08:00+02:00", "label": "AC turns off in"}})
        self.assertEqual("AC turns off in", ok["countdown"]["label"])
        self.assertEqual("2026-12-02T16:08:00+02:00", ok["countdown"]["until"])
        for bad in ({"until": "2026-12-02T16:08:00"}, {"until": "soon"},
                    {"until": datetime(2026, 12, 2, 16, 8)},
                    {"until": "2026-12-02T16:08:00+02:00", "label": "x" * 41}):
            with self.subTest(bad=bad), self.assertRaises(vol.Invalid):
                notify_service.payload({"message": "m", "actions": [KEEP], "countdown": bad})
        with self.assertRaises(vol.Invalid):
            notify_service.payload({"message": "m", "countdown": {"until": "2026-12-02T16:08:00+02:00"}})

    def test_countdown_until_is_normalised_to_what_the_app_parses(self):
        want = "2026-12-02T16:08:00+02:00"
        aware = datetime(2026, 12, 2, 16, 8, 0, 123456, tzinfo=timezone(timedelta(hours=2)))
        for given in ("2026-12-02 16:08:00.123456+02:00",  # a template's rendering
                      "20261202T160800+0200", "2026-12-02T16:08:00+02:00", aware):
            with self.subTest(given=given):
                v = notify_service.payload({
                    "message": "m", "actions": [KEEP], "countdown": {"until": given}})
                self.assertEqual(want, v["countdown"]["until"])

    def test_a_plain_notification_carries_none_of_it(self):
        v = notify_service.payload({"message": "m"})
        self.assertTrue({"actions", "countdown", "tag"}.isdisjoint(v))


class EveryPanel(unittest.TestCase):
    def test_an_empty_target_is_every_panel(self):
        self.assertEqual({"living-room", "hall", "bedroom"}, set(resolve({})))
        self.assertEqual({"living-room", "hall", "bedroom"},
                         set(resolve({"device_id": [], "area_id": None})))

    def test_a_target_that_names_something_else_is_not_every_panel(self):
        self.assertEqual([], resolve({"entity_id": ["light.lamp"]}))
        self.assertEqual([], resolve({"area_id": ["garden"]}))


class Refusal(unittest.IsolatedAsyncioTestCase):
    async def test_a_bad_payload_is_a_readable_error(self):
        registered = {}
        hass = types.SimpleNamespace(
            data={}, services=types.SimpleNamespace(
                async_register=lambda domain, name, fn, **_: registered.setdefault(name, fn)))
        notify_service.async_register_services(hass)
        call = types.SimpleNamespace(data={"message": "m", "actions": []})
        with self.assertRaises(notify_service.ServiceValidationError) as caught:
            await registered["notify"](call)
        self.assertIn("actions", str(caught.exception))


class FakeSocket:
    def __init__(self, closed=False):
        self.closed = closed
        self.sent = []

    async def send_json(self, value):
        self.sent.append(value)


class Deliver(unittest.IsolatedAsyncioTestCase):
    def hass(self, sockets):
        return types.SimpleNamespace(data={DOMAIN: {"panel_sockets": sockets}})

    async def test_an_absent_panel_is_not_an_error(self):
        # The automation did its part. A panel that was unplugged missed it,
        # like a phone that was off. Nothing is queued and nothing raises.
        delivered = await notify_service.deliver(self.hass({}), ["not-connected"], {"message": "x"})
        self.assertEqual(0, delivered)

    async def test_each_connected_panel_gets_one_message(self):
        living, hall = FakeSocket(), FakeSocket(closed=True)
        delivered = await notify_service.deliver(
            self.hass({"living-room": living, "hall": hall}),
            ["living-room", "hall"], {"message": "x"},
        )
        self.assertEqual(1, delivered)
        self.assertEqual([{"type": "notification", "data": {"message": "x"}}], living.sent)
        self.assertEqual([], hall.sent)


class Clear(unittest.IsolatedAsyncioTestCase):
    async def test_clear_reaches_every_connected_panel_whatever_its_sync_setting(self):
        registered = {}
        living, hall = FakeSocket(), FakeSocket()
        hass = types.SimpleNamespace(
            data={DOMAIN: {"panel_sockets": {"living-room": living, "hall": hall},
                           "layouts": {"hall": {"notifications": {"sync": False}}}}},
            services=types.SimpleNamespace(
                async_register=lambda domain, name, fn, **_: registered.setdefault(name, fn)))
        notify_service.async_register_services(hass)
        await registered["clear_notification"](types.SimpleNamespace(data={"tag": "t", "result": "Done"}))
        expected = [{"type": "notification_cleared", "tag": "t", "result": "Done"}]
        self.assertEqual(expected, living.sent)
        self.assertEqual(expected, hall.sent)


class Records(unittest.IsolatedAsyncioTestCase):
    async def test_a_notify_with_buttons_can_be_answered(self):
        registered = {}
        living = FakeSocket()
        hass = types.SimpleNamespace(
            data={DOMAIN: {"panel_sockets": {"living-room": living}}},
            services=types.SimpleNamespace(
                async_register=lambda domain, name, fn, **_: registered.setdefault(name, fn)))
        with mock.patch.object(notify_service, "panels_for_targets", lambda hass, target: ["living-room"]):
            notify_service.async_register_services(hass)
            await registered["notify"](types.SimpleNamespace(data={
                "message": "AC turns off", "actions": [KEEP, OFF], "tag": "ac-1"}))
        sent_id = living.sent[0]["data"]["id"]
        outcome, answer = notify_service.action_log(hass).answer(sent_id, "KEEP", "Alice", time.time())
        self.assertEqual(load("notification_actions").Outcome.ACCEPTED, outcome)
        self.assertEqual("KEEP", answer.action)


class PanelLookup(unittest.TestCase):
    """Home Assistant stops supporting reads of device_registry.devices in 2027.9."""

    def test_panels_come_from_this_integrations_own_devices(self):
        registry = mock.Mock(spec=[])  # any attribute read, such as .devices, fails
        living = types.SimpleNamespace(id="dev-living", area_id=None, identifiers={(DOMAIN, "living-room")})
        by_entry = {"entry-1": [living]}
        hass = types.SimpleNamespace(config_entries=types.SimpleNamespace(
            async_entries=lambda domain: [types.SimpleNamespace(entry_id="entry-1")] if domain == DOMAIN else []))
        dr = notify_service.dr
        with mock.patch.object(dr, "async_get", lambda hass: registry, create=True), \
                mock.patch.object(dr, "async_entries_for_config_entry",
                                  lambda reg, entry_id: by_entry[entry_id] if reg is registry else [], create=True), \
                mock.patch.object(notify_service.er, "async_get", lambda hass: mock.Mock(), create=True):
            self.assertEqual(["living-room"], notify_service.panels_for_targets(hass, {}))


class SharedId(unittest.TestCase):
    """notify.send_message reaches each panel's entity separately; the id must not differ."""

    def test_one_call_gives_every_panel_the_same_id(self):
        data = {"message": "Leak", "title": "Kitchen", "importance": "important"}
        self.assertEqual(notify_service.shared_id("ctx1", data), notify_service.shared_id("ctx1", dict(data)))

    def test_a_different_message_in_the_same_run_is_a_different_notification(self):
        self.assertNotEqual(notify_service.shared_id("ctx1", {"message": "a"}),
                            notify_service.shared_id("ctx1", {"message": "b"}))

    def test_normal_and_important_in_one_call_stay_apart(self):
        self.assertNotEqual(
            notify_service.shared_id("ctx1", {"message": "a", "importance": "normal"}),
            notify_service.shared_id("ctx1", {"message": "a", "importance": "important"}))

    def test_without_a_context_it_is_random(self):
        self.assertIsNone(notify_service.shared_id(None, {"message": "a"}))

    def test_a_given_id_is_used(self):
        self.assertEqual("abc", notify_service.payload({"message": "a"}, notification_id="abc")["id"])


if __name__ == "__main__":
    unittest.main()
