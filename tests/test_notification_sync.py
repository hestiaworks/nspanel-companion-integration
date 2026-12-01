"""Read, unread and deleted, told to the other panels."""

from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).parent))
from integration_module import load  # noqa: E402

sync = load("notification_sync")


def layout(on=True):
    return {"notifications": {"sync": on}}


class Parse(unittest.TestCase):
    def test_a_well_formed_message_is_read(self):
        self.assertEqual(("read", ["a", "b"]),
                         sync.parse({"type": "notification_sync", "action": "read", "ids": ["a", "b"]}))

    def test_an_unknown_action_is_refused(self):
        with self.assertRaises(ValueError):
            sync.parse({"action": "archive", "ids": ["a"]})

    def test_ids_must_be_a_non_empty_list_of_short_strings(self):
        for ids in (None, [], "a", [1], [""], ["x" * 65]):
            with self.subTest(ids=ids), self.assertRaises(ValueError):
                sync.parse({"action": "read", "ids": ids})

    def test_more_than_a_hundred_ids_is_refused(self):
        with self.assertRaises(ValueError):
            sync.parse({"action": "delete", "ids": [str(n) for n in range(101)]})


class Audience(unittest.TestCase):
    def test_other_connected_panels_with_sync_on(self):
        layouts = {"lr": layout(), "office": layout(), "bed": layout(False)}
        self.assertEqual(["office"], sync.audience("lr", ["lr", "office", "bed"], layouts.get))

    def test_a_layout_without_the_field_counts_as_on(self):
        layouts = {"lr": {}, "office": {"notifications": {}}}
        self.assertEqual(["office"], sync.audience("lr", ["lr", "office"], layouts.get))
        self.assertTrue(sync.sync_on(None))


class Replay(unittest.TestCase):
    def test_actions_come_back_in_order(self):
        log = sync.SyncLog()
        log.record("read", ["a"], now=0)
        log.record("delete", ["a"], now=1)
        self.assertEqual([{"action": "read", "ids": ["a"]}, {"action": "delete", "ids": ["a"]}],
                         log.replay(now=2))

    def test_only_the_last_hundred_are_kept(self):
        log = sync.SyncLog()
        for n in range(105):
            log.record("read", [str(n)], now=n)
        replay = log.replay(now=200)
        self.assertEqual(100, len(replay))
        self.assertEqual(["5"], replay[0]["ids"])

    def test_actions_older_than_a_day_are_not_replayed(self):
        log = sync.SyncLog()
        log.record("read", ["old"], now=0)
        log.record("read", ["new"], now=sync.REPLAY_SECONDS)
        self.assertEqual([{"action": "read", "ids": ["new"]}],
                         log.replay(now=sync.REPLAY_SECONDS + 1))



class Handler(unittest.IsolatedAsyncioTestCase):
    """A panel's notification_sync message, as the panel socket hands it on."""

    def setUp(self):
        self.layouts = {"lr": layout(), "office": layout(), "hall": layout(), "bed": layout(False)}
        self.told = []
        self.events = []
        self.log = sync.SyncLog()

    async def tell(self, target, message):
        self.told.append((target, message))

    async def handle(self, data, sender="lr", connected=("lr", "office", "bed")):
        await sync.handle(
            data, sender,
            layout_of=self.layouts.get,
            connected=list(connected),
            log=self.log,
            tell=self.tell,
            record_event=lambda *event: self.events.append(event),
            now=1000.0,
        )

    async def test_it_is_forwarded_to_the_other_sharing_panels_and_recorded(self):
        await self.handle({"type": "notification_sync", "action": "read", "ids": ["n1"]})
        self.assertEqual(
            [("office", {"type": "notification_sync", "action": "read", "ids": ["n1"]})], self.told)
        self.assertEqual([{"action": "read", "ids": ["n1"]}], self.log.replay(now=1001))
        self.assertEqual([], self.events)

    async def test_only_connected_panels_hear_it(self):
        await self.handle({"type": "notification_sync", "action": "delete", "ids": ["n1"]},
                          connected=("lr",))
        self.assertEqual([], self.told)
        # Still recorded: the others catch up from the replay when they connect.
        self.assertEqual([{"action": "delete", "ids": ["n1"]}], self.log.replay(now=1001))

    async def test_a_panel_that_does_not_share_is_ignored(self):
        await self.handle({"type": "notification_sync", "action": "read", "ids": ["n1"]}, sender="bed")
        self.assertEqual([], self.told)
        self.assertEqual([], self.log.replay(now=1001))

    async def test_a_malformed_message_is_logged_not_forwarded(self):
        await self.handle({"type": "notification_sync", "action": "archive", "ids": ["n1"]})
        self.assertEqual([], self.told)
        self.assertEqual([], self.log.replay(now=1001))
        [(panel, message, level)] = self.events
        self.assertEqual(("lr", "warn"), (panel, level))
        self.assertIn("Ignored a notification sync message", message)


class ReplayOnConnect(unittest.TestCase):
    def test_a_sharing_panel_is_sent_what_it_missed(self):
        log = sync.SyncLog()
        log.record("read", ["n1"], now=0)
        self.assertEqual(
            {"type": "notification_sync_replay", "actions": [{"action": "read", "ids": ["n1"]}]},
            sync.replay_message(layout(), log, now=1),
        )

    def test_the_replay_is_sent_even_when_empty(self):
        # The panel sends what it did while offline only once the replay is
        # in, so an empty replay must still arrive to say so.
        self.assertEqual({"type": "notification_sync_replay", "actions": []},
                         sync.replay_message(layout(), sync.SyncLog(), now=1))

    def test_a_panel_that_does_not_share_is_sent_nothing(self):
        self.assertIsNone(sync.replay_message(layout(False), sync.SyncLog(), now=1))


class Wiring(unittest.TestCase):
    """The panel socket needs aiohttp, which the tests do not have; that it
    hands these on is all that is left to read from its source."""

    SOURCE = (Path(__file__).parents[1]
              / "custom_components/nspanel_companion/http.py").read_text()

    def test_the_message_goes_to_the_handler_before_the_call_service_fallthrough(self):
        handled = self.SOURCE.index('data.get("type") == "notification_sync"')
        fallthrough = self.SOURCE.index('data.get("type") != "call_service"')
        self.assertLess(handled, fallthrough)
        self.assertIn("await handle_sync(", self.SOURCE[handled:fallthrough])

    def test_a_connecting_panel_is_offered_the_replay(self):
        self.assertIn("sync_replay_message(registry.layout(panel_id)", self.SOURCE)


if __name__ == "__main__":
    unittest.main()
