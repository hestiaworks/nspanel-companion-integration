"""Read, unread and deleted, told to the other panels.

One notify call sends the same id to every panel, so a panel can name a
notification to the others. This module is the part with no Home Assistant
in it: what a valid message is, who hears it, and the short memory that lets
a panel that dropped off Wi-Fi catch up when it comes back.
"""

from __future__ import annotations

from collections import deque
from typing import Any, Awaitable, Callable, Iterable

ACTIONS = ("read", "unread", "delete")
#: Ids in one message. A panel keeps twenty; this is a guard, not a limit anyone meets.
MAX_IDS = 100
#: Actions remembered for panels that reconnect.
REPLAY_LIMIT = 100
REPLAY_SECONDS = 24 * 3600


def parse(data: dict[str, Any]) -> tuple[str, list[str]]:
    """The action and ids of a panel's message, or ValueError."""
    action = data.get("action")
    if action not in ACTIONS:
        raise ValueError("Unknown notification sync action")
    ids = data.get("ids")
    if not isinstance(ids, list) or not 0 < len(ids) <= MAX_IDS:
        raise ValueError(f"Notification ids must be a list of 1–{MAX_IDS}")
    if not all(isinstance(item, str) and 0 < len(item) <= 64 for item in ids):
        raise ValueError("Notification ids must be short strings")
    return action, list(ids)


def sync_on(layout: dict[str, Any] | None) -> bool:
    """Whether this panel shares; a layout from before the setting does."""
    block = (layout or {}).get("notifications") or {}
    return bool(block.get("sync", True))


def audience(
    sender: str,
    connected: Iterable[str],
    layout_of: Callable[[str], dict[str, Any] | None],
) -> list[str]:
    """Every other connected panel that shares."""
    return [panel for panel in connected if panel != sender and sync_on(layout_of(panel))]


class SyncLog:
    """The last actions, for a panel that missed them while offline.

    In memory only: lost on a restart, which costs at worst a stale unread
    item on a panel that was offline at the time.
    """

    def __init__(self) -> None:
        self._entries: deque[tuple[float, str, list[str]]] = deque(maxlen=REPLAY_LIMIT)

    def record(self, action: str, ids: list[str], now: float) -> None:
        self._entries.append((now, action, list(ids)))

    def replay(self, now: float) -> list[dict[str, Any]]:
        return [
            {"action": action, "ids": ids}
            for at, action, ids in self._entries
            if now - at <= REPLAY_SECONDS
        ]


def replay_message(layout: dict[str, Any] | None, log: SyncLog, now: float) -> dict[str, Any] | None:
    """What a connecting panel is sent, or None when it does not share.

    Sent even when empty: the panel holds back what it did while offline
    until the replay is in, so the replay cannot undo it.
    """
    if not sync_on(layout):
        return None
    return {"type": "notification_sync_replay", "actions": log.replay(now)}


async def handle(
    data: dict[str, Any],
    sender: str,
    *,
    layout_of: Callable[[str], dict[str, Any] | None],
    connected: Iterable[str],
    log: SyncLog,
    tell: Callable[[str, dict[str, Any]], Awaitable[None]],
    record_event: Callable[[str, str, str], None],
    now: float,
) -> None:
    """A panel's read, unread or delete: the same on every other panel that shares.

    The sender's layout is read each time, since the setting can change
    while the panel stays connected. A malformed message is dropped, not
    answered: the panel expects no reply, and its event list is where a
    misbehaving panel gets noticed.
    """
    if not sync_on(layout_of(sender)):
        return
    try:
        action, ids = parse(data)
    except ValueError as err:
        record_event(sender, f"Ignored a notification sync message: {err}", "warn")
        return
    log.record(action, ids, now)
    for other in audience(sender, connected, layout_of):
        await tell(other, {"type": "notification_sync", "action": action, "ids": ids})
