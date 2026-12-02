"""Which of Backup power's entities plays which role, found through the registry."""

from pathlib import Path
import sys
import types
import unittest

sys.path.insert(0, str(Path(__file__).parent))
from integration_module import load  # noqa: E402 - registers the package

link = load("backup_power_link")


def entry(eid, uid, platform="backup_power", disabled_by=None):
    return types.SimpleNamespace(entity_id=eid, unique_id=uid, platform=platform, disabled_by=disabled_by)


class Roles(unittest.TestCase):
    def test_roles_come_from_unique_ids_not_names(self):
        got = link.roles([
            entry("sensor.utility_backup_power_state", "backup_power_state"),
            entry("sensor.utility_backup_power_queue", "backup_power_queue"),
            entry("sensor.other_state", "backup_power_state", platform="other"),
        ])
        self.assertEqual({"state": "sensor.utility_backup_power_state",
                          "queue": "sensor.utility_backup_power_queue"}, got)

    def test_all_four_roles(self):
        got = link.roles([
            entry("sensor.a", "backup_power_next_outage_start"),
            entry("sensor.b", "backup_power_next_outage_end"),
        ])
        self.assertEqual({"next_start": "sensor.a", "next_end": "sensor.b"}, got)

    def test_disabled_entries_are_skipped(self):
        self.assertEqual({}, link.roles([entry("sensor.s", "backup_power_state", disabled_by="user")]))

    def test_not_installed_is_an_empty_map(self):
        self.assertEqual({"type": "backup_power", "entities": {}}, link.message(link.roles([])))

    def test_streamed_adds_roles_without_touching_the_controlled_set(self):
        layout = {"light.hall"}
        self.assertEqual({"light.hall", "sensor.s"}, link.streamed(layout, {"state": "sensor.s"}))
        self.assertEqual({"light.hall"}, layout)


if __name__ == "__main__":
    unittest.main()
