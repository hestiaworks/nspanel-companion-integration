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


if __name__ == "__main__":
    unittest.main()
