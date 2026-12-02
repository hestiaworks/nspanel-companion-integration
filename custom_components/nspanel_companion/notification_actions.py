"""Questions put to panels, and who answered them.

A notification with buttons is a question; the first answer settles it and
every later tap, on any panel, is told so. The log lives in memory for a
day: enough for a panel that missed the answer to learn of it on its next
tap, without the integration remembering anything across a restart.
"""

from __future__ import annotations

from collections.abc import Awaitable, Callable, Iterable
from dataclasses import dataclass, field
from enum import Enum
from typing import Any

KEEP_SECONDS = 24 * 3600
EVENT = "nspanel_companion_notification_action"


class Outcome(Enum):
    ACCEPTED = "accepted"
    ALREADY = "already"
    UNKNOWN = "unknown"
    NOT_OFFERED = "not_offered"


@dataclass(frozen=True)
class Answer:
    notification_id: str
    tag: str | None
    action: str | None
    action_title: str | None
    by: str | None
    result: str | None


@dataclass
class _Entry:
    tag: str | None
    titles: dict[str, str]
    sent_at: float
    answer: Answer | None = None


@dataclass
class ActionLog:
    _entries: dict[str, _Entry] = field(default_factory=dict)
    _newest: dict[str, str] = field(default_factory=dict)

    def _forget(self, now: float) -> None:
        for nid in [n for n, e in self._entries.items() if now - e.sent_at > KEEP_SECONDS]:
            tag = self._entries.pop(nid).tag
            if tag is not None and self._newest.get(tag) == nid:
                del self._newest[tag]

    def sent(self, payload: dict[str, Any], now: float) -> None:
        """Remember a notification as it went to panels."""
        tag = payload.get("tag")
        titles = {a["action"]: a["title"] for a in payload.get("actions") or []}
        if tag is None and not titles:
            return
        self._forget(now)
        self._entries[payload["id"]] = _Entry(tag, titles, now)
        if tag is not None:
            self._newest[tag] = payload["id"]

    def answer(self, notification_id: str, action: str, by: str, now: float) -> tuple[Outcome, Answer | None]:
        self._forget(now)
        entry = self._entries.get(notification_id)
        if entry is None:
            return Outcome.UNKNOWN, None
        if entry.answer is not None:
            return Outcome.ALREADY, entry.answer
        if entry.tag is not None and self._newest.get(entry.tag) != notification_id:
            # Replaced by a newer question with the same tag: nobody answered this one.
            return Outcome.ALREADY, Answer(notification_id, entry.tag, None, None, None, None)
        if action not in entry.titles:
            return Outcome.NOT_OFFERED, None
        entry.answer = Answer(notification_id, entry.tag, action, entry.titles[action], by, None)
        return Outcome.ACCEPTED, entry.answer

    def clear(self, tag: str, result: str | None, now: float) -> bool:
        """Close a tag's question; False when it was already answered (nothing to do)."""
        self._forget(now)
        nid = self._newest.get(tag)
        entry = self._entries.get(nid) if nid else None
        if entry is None:
            return True  # not known here (a restart?), panels may still hold it
        if entry.answer is not None:
            return False
        entry.answer = Answer(nid, tag, None, None, None, result)
        return True


def answered_message(a: Answer, already: bool) -> dict[str, Any]:
    return {
        "type": "notification_answered", "id": a.notification_id, "tag": a.tag,
        "action": a.action, "action_title": a.action_title, "by": a.by, "result": a.result,
        **({"already": True} if already else {}),
    }


def cleared_message(tag: str, result: str | None) -> dict[str, Any]:
    return {"type": "notification_cleared", "tag": tag, "result": result or ""}


async def handle(
    data: dict[str, Any],
    sender: str,
    *,
    sender_name: str,
    sender_device: str | None,
    log: ActionLog,
    connected: Iterable[str],
    tell: Callable[[str, dict[str, Any]], Awaitable[None]],
    fire: Callable[[str, dict[str, Any]], None],
    record_event: Callable[[str, str, str], None],
    now: float,
) -> None:
    """A panel's answer to a question: the first one fires the event, nothing else acts.

    Deliberately calls no service. The answer reaches automations only as
    the event, and every panel hears it whatever its notification-sync
    setting, because it closes a question rather than syncing read state.
    """
    nid, action, tag = data.get("id"), data.get("action"), data.get("tag")
    if not isinstance(nid, str) or not isinstance(action, str):
        record_event(sender, "Ignored a notification answer: malformed", "warn")
        return
    outcome, answer = log.answer(nid, action, sender_name, now)
    if outcome is Outcome.NOT_OFFERED:
        record_event(sender, f"Ignored a notification answer: {action!r} was not offered", "warn")
    elif outcome is Outcome.ACCEPTED:
        fire(EVENT, {
            "tag": answer.tag, "action": answer.action, "notification_id": nid,
            "panel_id": sender, "panel_name": sender_name, "device_id": sender_device,
        })
        message = answered_message(answer, False)
        for panel in connected:
            await tell(panel, message)
    else:
        known = answer or Answer(nid, tag if isinstance(tag, str) else None, None, None, None, None)
        await tell(sender, answered_message(known, True))
