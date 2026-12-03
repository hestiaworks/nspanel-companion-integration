"""Trying each kind of alert on a real panel from the editor."""

from pathlib import Path
import sys
import types
import unittest

sys.path.insert(0, str(Path(__file__).parent))
from integration_module import load  # noqa: E402 - registers the package
import test_registry  # noqa: E402,F401 - installs the Home Assistant stubs

notifications = load("notifications")


def _stub(name: str, **attrs) -> types.ModuleType:
    module = sys.modules.setdefault(name, types.ModuleType(name))
    for key, value in attrs.items():
        if not hasattr(module, key):
            setattr(module, key, value)
    parent, _, child = name.rpartition(".")
    if parent in sys.modules:
        setattr(sys.modules[parent], child, module)
    return module


# What websocket.py needs beyond the shared stubs. The decorators pass the
# handler through, so a handler is a plain coroutine here.
_passthrough = lambda *_a, **_k: (lambda handler: handler)  # noqa: E731
_stub("homeassistant.core", callback=lambda handler: handler, ServiceCall=object)
_stub("homeassistant.helpers.entity_registry")
_stub("homeassistant.components")
_stub(
    "homeassistant.components.websocket_api",
    require_admin=lambda handler: handler,
    async_response=lambda handler: handler,
    websocket_command=_passthrough,
    async_register_command=lambda *_a: None,
)
_stub("homeassistant.components.zeroconf")
_stub("homeassistant.helpers.event", async_call_later=lambda *_a: None)
_stub("homeassistant.helpers.network", get_url=lambda *_a, **_k: "http://192.0.2.76:8123")
_stub("homeassistant.util")
_stub("homeassistant.util.dt")
_stub("zeroconf", ServiceStateChange=object)
_stub("zeroconf.asyncio", AsyncServiceBrowser=object)

websocket = load("websocket")


class QuietHours(unittest.TestCase):
    """The editor says when a test will be quiet, so nobody thinks it broke."""

    def block(self, enabled=True, start="22:00", end="07:00"):
        return notifications.normalize_notifications(
            {"dnd": {"enabled": enabled, "from": start, "to": end}}, {}, {})

    def test_inside_a_window_that_crosses_midnight(self):
        self.assertTrue(notifications.in_quiet_hours(self.block(), 2 * 60))

    def test_outside_it(self):
        self.assertFalse(notifications.in_quiet_hours(self.block(), 15 * 60))

    def test_a_disabled_window_is_never_quiet(self):
        self.assertFalse(notifications.in_quiet_hours(self.block(enabled=False), 2 * 60))

    def test_equal_ends_are_no_window(self):
        # The panel reads them the same way: the reading that cannot silence
        # a doorbell by accident.
        self.assertFalse(notifications.in_quiet_hours(self.block(start="09:00", end="09:00"), 9 * 60))

    def test_a_window_within_one_day(self):
        block = self.block(start="13:00", end="15:00")
        self.assertTrue(notifications.in_quiet_hours(block, 14 * 60))
        self.assertFalse(notifications.in_quiet_hours(block, 16 * 60))


class TestCallBook(unittest.TestCase):
    """A test call has nobody at the other end, so the server answers for it."""

    def setUp(self):
        self.book = notifications.TestCalls()

    def test_a_started_call_is_known(self):
        call_id = self.book.start("living-room")
        self.assertTrue(call_id.startswith("test-"))
        self.assertTrue(self.book.finish(call_id))

    def test_it_finishes_once(self):
        # The timeout and an answer can race; only one of them ends it.
        call_id = self.book.start("living-room")
        self.book.finish(call_id)
        self.assertFalse(self.book.finish(call_id))

    def test_a_real_call_is_not_a_test(self):
        self.assertFalse(self.book.finish("a1b2c3"))


class Contract(unittest.TestCase):
    ROOT = Path(__file__).parents[1] / "custom_components/nspanel_companion"

    def test_the_commands_exist_and_the_editor_calls_them(self):
        backend = (self.ROOT / "websocket.py").read_text()
        panel = (self.ROOT / "frontend/nspanel-companion-panel.js").read_text()
        for command in ("nspanel_companion/notifications/test", "nspanel_companion/notifications/play"):
            with self.subTest(command=command):
                self.assertIn(f'"{command}"', backend)
                self.assertIn(f'type: "{command}"', panel)

    def test_the_editor_saves_and_tests_a_question(self):
        backend = (self.ROOT / "websocket.py").read_text()
        panel = (self.ROOT / "frontend/nspanel-companion-panel.js").read_text()
        self.assertIn('"important", "question"]', backend)
        for field in ("notify_question_sound", "notify_question_volume", "notify_question_repeat_every",
                      "notify_question_repeat_times", "dnd_question"):
            with self.subTest(field=field):
                self.assertEqual(2, panel.count(f'"{field}"'), field)  # drawn once, read back once
        self.assertIn('["question", "Question"]', panel)

    def test_backup_power_features_say_when_the_module_is_missing(self):
        panel = (self.ROOT / "frontend/nspanel-companion-panel.js").read_text()
        self.assertIn('this._hass?.config?.components?.includes("backup_power")', panel)
        self.assertIn("Needs the Backup power integration", panel)
        # Greyed out, the saved choice is still submitted, so it survives a publish.
        self.assertIn('<input type="hidden" name="show_outage_pill" value="on">', panel)

    def test_an_answered_test_call_is_ended_by_the_server(self):
        # Otherwise answering leaves the panel connecting to nobody.
        http = (self.ROOT / "http.py").read_text()
        self.assertIn("test_calls.finish(", http)


if __name__ == "__main__":
    unittest.main()


class FakeSocket:
    def __init__(self):
        self.closed = False
        self.sent = []

    async def send_json(self, message):
        self.sent.append(message)


class TestQuestion(unittest.TestCase):
    """The editor's test question is a real one: valid, and answerable once recorded."""

    def test_it_is_a_valid_question_the_panel_can_answer(self):
        from datetime import datetime, timedelta, timezone
        actions = load("notification_actions")
        data = websocket.test_question(datetime(2026, 12, 3, 23, 30, tzinfo=timezone(timedelta(hours=2))))
        self.assertEqual("editor_test_question", data["tag"])
        self.assertEqual("2026-12-03T23:31:00+02:00", data["countdown"]["until"])
        self.assertEqual(["TEST_OK", "TEST_NO"], [a["action"] for a in data["actions"]])
        log = actions.ActionLog()
        log.sent(data, 0)
        outcome, answer = log.answer(data["id"], "TEST_OK", "Living Room", 1)
        self.assertEqual(actions.Outcome.ACCEPTED, outcome)
        self.assertEqual("OK", answer.action_title)


class TestCallMessage(unittest.IsolatedAsyncioTestCase):
    """The panel is told a test call is a test, so auto-answer leaves it ringing."""

    async def test_the_ring_is_marked_as_a_test(self):
        socket = FakeSocket()
        hass = types.SimpleNamespace(data={websocket.DOMAIN: {
            websocket.DATA_PANEL_SOCKETS: {"living-room": socket},
        }})
        later = []
        original = websocket.async_call_later
        websocket.async_call_later = lambda _hass, delay, action: later.append(delay)
        try:
            await websocket._ring_test_call(hass, "living-room", {"ring": "chime_1", "ring_volume": 40})
        finally:
            websocket.async_call_later = original
        [ring] = socket.sent
        self.assertEqual("intercom_ring", ring["type"])
        self.assertIs(True, ring["test"])
        self.assertEqual(("chime_1", 40), (ring["ring"], ring["ring_volume"]))
        self.assertEqual([notifications.TEST_CALL_SECONDS], later)
