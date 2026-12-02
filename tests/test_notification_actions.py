"""The log of questions asked of panels and the first answer to each."""

from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).parent))
from integration_module import load  # noqa: E402 - registers the package

acts = load("notification_actions")


class Answering(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.log = acts.ActionLog()
        sent(self.log)
        self.told, self.fired, self.events = [], [], []

    async def tell(self, panel, msg):
        self.told.append((panel, msg))

    async def answer(self, nid, action, sender):
        await acts.handle(
            {"type": "notification_action", "id": nid, "tag": "t", "action": action}, sender,
            sender_name={"kitchen": "Kitchen panel", "hall": "Hall panel"}[sender],
            sender_device=f"dev-{sender}", log=self.log, connected=["kitchen", "hall"],
            tell=self.tell, fire=lambda e, d: self.fired.append((e, d)),
            record_event=lambda *a: self.events.append(a), now=1,
        )

    async def test_an_answer_fires_once_and_closes_every_panel(self):
        await self.answer("n1", "KEEP", sender="kitchen")
        self.assertEqual([(acts.EVENT, {"tag": "t", "action": "KEEP", "notification_id": "n1", "panel_id": "kitchen",
                                        "panel_name": "Kitchen panel", "device_id": "dev-kitchen"})], self.fired)
        self.assertEqual({"kitchen", "hall"}, {p for p, m in self.told if m["type"] == "notification_answered"})
        self.assertEqual("Keep on", self.told[0][1]["action_title"])

    async def test_a_second_answer_fires_nothing_and_tells_only_its_sender(self):
        await self.answer("n1", "KEEP", sender="kitchen"); self.fired.clear(); self.told.clear()
        await self.answer("n1", "OFF", sender="hall")
        self.assertEqual([], self.fired)
        self.assertEqual([("hall", True, "Kitchen panel")], [(p, m.get("already"), m["by"]) for p, m in self.told])

    async def test_an_action_not_offered_fires_nothing(self):
        await self.answer("n1", "REBOOT", sender="kitchen")
        self.assertEqual(([], []), (self.fired, self.told)); self.assertEqual("warn", self.events[0][2])

    async def test_an_unknown_id_is_already_closed(self):
        await self.answer("never-sent", "KEEP", sender="kitchen")
        self.assertEqual([], self.fired); self.assertTrue(self.told[0][1]["already"])

    async def test_a_malformed_answer_is_only_noted(self):
        await acts.handle({"type": "notification_action", "id": 5}, "kitchen", sender_name="K", sender_device=None,
                          log=self.log, connected=["kitchen"], tell=self.tell, fire=lambda e, d: self.fired.append(d),
                          record_event=lambda *a: self.events.append(a), now=1)
        self.assertEqual(([], []), (self.fired, self.told)); self.assertEqual("warn", self.events[0][2])


def sent(log, nid="n1", tag="t", actions=(("KEEP", "Keep on"), ("OFF", "Turn off")), now=0):
    log.sent({"id": nid, "tag": tag, "actions": [{"action": a, "title": t, "style": "normal"} for a, t in actions]}, now)


class Answers(unittest.TestCase):
    def test_first_answer_wins(self):
        log = acts.ActionLog(); sent(log)
        self.assertEqual(acts.Outcome.ACCEPTED, log.answer("n1", "KEEP", "Kitchen panel", 1)[0])
        outcome, first = log.answer("n1", "OFF", "Hall panel", 2)
        self.assertEqual((acts.Outcome.ALREADY, "Keep on", "Kitchen panel"), (outcome, first.action_title, first.by))

    def test_an_older_id_of_a_tag_is_superseded(self):
        log = acts.ActionLog(); sent(log, "n1"); sent(log, "n2")
        outcome, a = log.answer("n1", "KEEP", "Kitchen panel", 1)
        self.assertEqual(acts.Outcome.ALREADY, outcome); self.assertIsNone(a.by)

    def test_unknown_and_not_offered(self):
        log = acts.ActionLog(); sent(log)
        self.assertEqual(acts.Outcome.UNKNOWN, log.answer("zzz", "KEEP", "p", 1)[0])
        self.assertEqual(acts.Outcome.NOT_OFFERED, log.answer("n1", "REBOOT", "p", 1)[0])

    def test_forgotten_after_a_day(self):
        log = acts.ActionLog(); sent(log, now=0)
        self.assertEqual(acts.Outcome.UNKNOWN, log.answer("n1", "KEEP", "p", acts.KEEP_SECONDS + 1)[0])

    def test_a_plain_notification_is_not_recorded(self):
        log = acts.ActionLog(); log.sent({"id": "n1"}, 0)
        self.assertEqual(acts.Outcome.UNKNOWN, log.answer("n1", "KEEP", "p", 1)[0])


class Clear(unittest.TestCase):
    def test_clear_after_an_answer_is_a_no_op_and_a_late_tap_after_a_clear_is_already(self):
        log = acts.ActionLog(); sent(log); log.answer("n1", "KEEP", "p", 1)
        self.assertFalse(log.clear("t", "Kept on — answered on iPhone", 2))
        log2 = acts.ActionLog(); sent(log2)
        self.assertTrue(log2.clear("t", "Kept on — answered on iPhone", 2))
        outcome, a = log2.answer("n1", "KEEP", "p", 3)
        self.assertEqual((acts.Outcome.ALREADY, "Kept on — answered on iPhone"), (outcome, a.result))

    def test_clear_of_a_tag_never_seen_still_goes_out(self):   # HA restarted; panels may hold it
        self.assertTrue(acts.ActionLog().clear("t", None, 0))


class Messages(unittest.TestCase):
    def test_messages(self):
        self.assertEqual({"type": "notification_cleared", "tag": "t", "result": ""}, acts.cleared_message("t", None))
        a = acts.Answer("n1", "t", "KEEP", "Keep on", "Kitchen panel", None)
        self.assertNotIn("already", acts.answered_message(a, False))
        self.assertTrue(acts.answered_message(a, True)["already"])


if __name__ == "__main__":
    unittest.main()
