"""Finding Backup power's entities, so panels can show them read-only.

The sibling integration is found through the entity registry by the unique ids
it registers, never by name: on a real house the entity ids carry an area
prefix. Nothing here widens what a panel may control — the entities are only
added to the set that is streamed to it.
"""

from __future__ import annotations

from typing import Any, Iterable

PLATFORM = "backup_power"

ROLES = {
    "backup_power_state": "state",
    "backup_power_queue": "queue",
    "backup_power_next_outage_start": "next_start",
    "backup_power_next_outage_end": "next_end",
}


def roles(entries: Iterable[Any]) -> dict[str, str]:
    """Map role to entity id from registry entries, skipping disabled ones."""
    found: dict[str, str] = {}
    for entry in entries:
        if entry.platform != PLATFORM or entry.disabled_by:
            continue
        if role := ROLES.get(entry.unique_id):
            found[role] = entry.entity_id
    return found


def message(found: dict[str, str]) -> dict:
    """What a panel is told; an empty map means Backup power isn't installed."""
    return {"type": "backup_power", "entities": dict(found)}


def streamed(layout_entities: set[str], found: dict[str, str]) -> set[str]:
    """The layout's entities plus Backup power's, for streaming only."""
    return set(layout_entities) | set(found.values())
