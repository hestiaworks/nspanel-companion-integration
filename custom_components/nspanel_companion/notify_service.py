"""The notify action: put a notification on one panel, an area's, or several.

Targets are Home Assistant's own — devices, areas, or an entity belonging to
a panel — because a panel is a device with an area. Delivery is to panels
that are connected now. Nothing is queued: a notification that arrives when
a panel next connects, hours later, is news about something already over.
"""

from __future__ import annotations

from collections.abc import Iterable
from datetime import UTC, datetime
from typing import Any
import hashlib
import re
import time
import uuid

import voluptuous as vol

from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import device_registry as dr, entity_registry as er

from .const import DATA_NOTIFICATION_ACTIONS, DATA_PANEL_SOCKETS, DOMAIN
from .notification_actions import ActionLog, cleared_message
from .notifications import BANNER_SECONDS, NOTIFICATION_SOUNDS, REPEAT_EVERY, REPEAT_TIMES

SERVICE_NOTIFY = "notify"
SERVICE_CLEAR = "clear_notification"
IMPORTANCE = ("normal", "important")
ACTION_RE = re.compile(r"^[A-Z0-9_]{1,64}$")
TAG_RE = re.compile(r"^[a-z0-9_.:-]{1,80}$")
BUTTON_STYLES = ("primary", "destructive", "normal")
MAX_BUTTONS = 3


def _aware_timestamp(value: Any) -> str:
    """An ISO timestamp that says its offset, in the one form the app parses.

    Python reads forms the app's parser rejects: the space a template renders
    between date and time, basic digits, "+0200". Re-emit it as
    YYYY-MM-DDTHH:MM:SS+HH:MM; a countdown has no use for fractions.
    """
    try:
        moment = value if isinstance(value, datetime) else datetime.fromisoformat(value)
    except (TypeError, ValueError):
        raise vol.Invalid("must be an ISO timestamp") from None
    if moment.tzinfo is None:
        raise vol.Invalid("must include a UTC offset, such as +02:00")
    return moment.replace(microsecond=0).isoformat()


def _distinct_actions(buttons: list[dict[str, Any]]) -> list[dict[str, Any]]:
    names = [button["action"] for button in buttons]
    if len(set(names)) != len(names):
        raise vol.Invalid("each button needs its own action name")
    return buttons


_BUTTON = vol.Schema(
    {
        vol.Required("action"): vol.All(str, vol.Match(ACTION_RE)),
        vol.Required("title"): vol.All(str, vol.Length(min=1, max=24)),
        vol.Optional("style", default="normal"): vol.In(BUTTON_STYLES),
    },
    extra=vol.REMOVE_EXTRA,
)
_COUNTDOWN = vol.Schema(
    {
        vol.Required("until"): _aware_timestamp,
        vol.Optional("label", default=""): vol.All(str, vol.Length(max=40)),
    },
    extra=vol.REMOVE_EXTRA,
)

_PAYLOAD = vol.Schema(
    {
        vol.Required("message"): vol.All(str, vol.Length(min=1, max=1000)),
        vol.Optional("title", default=""): vol.All(str, vol.Length(max=120)),
        vol.Optional("importance", default="normal"): vol.In(IMPORTANCE),
        # Overrides the type's sound for this one notification.
        vol.Optional("sound"): vol.In(NOTIFICATION_SOUNDS),
        # And how long its banner stays, or how it repeats if important.
        vol.Optional("duration"): vol.All(vol.Coerce(int), vol.Range(min=BANNER_SECONDS[0], max=BANNER_SECONDS[1])),
        vol.Optional("repeat_every"): vol.All(vol.Coerce(int), vol.In(REPEAT_EVERY)),
        vol.Optional("repeat_times"): vol.All(vol.Coerce(int), vol.In(REPEAT_TIMES)),
        # A question: one to three buttons, answered once, optionally against a clock.
        vol.Optional("tag"): vol.All(str, vol.Match(TAG_RE)),
        vol.Optional("actions"): vol.All(
            [_BUTTON], vol.Length(min=1, max=MAX_BUTTONS), _distinct_actions),
        vol.Optional("countdown"): _COUNTDOWN,
    },
    extra=vol.REMOVE_EXTRA,
)


def shared_id(context_id: str | None, data: dict[str, Any]) -> str | None:
    """One id for one notification, however many panels it reaches.

    notify.send_message calls each target entity separately, so an id made
    per call would differ on every panel, and reading it on one could not
    clear it on the others. Every entity in one call shares the call's
    context; the importance and text keep apart two different notifications
    sent from the same automation run.
    """
    if not context_id:
        return None
    key = "|".join([context_id, str(data.get("importance", "normal")),
                    str(data.get("title", "")), str(data.get("message", ""))])
    return hashlib.sha256(key.encode()).hexdigest()[:32]


def payload(data: dict[str, Any], notification_id: str | None = None) -> dict[str, Any]:
    """What a panel receives, validated, with an id and the time it was sent."""
    value = _PAYLOAD(dict(data))
    if "actions" in value:
        # A question has to stop the room, so it is always an important one.
        value["importance"] = "important"
    elif "countdown" in value:
        raise vol.Invalid("a countdown needs actions to count down to", path=["countdown"])
    value["id"] = notification_id or uuid.uuid4().hex
    value["sent_at"] = datetime.now(UTC).isoformat()
    return value


def _ids(value: Any) -> list[str]:
    if value is None:
        return []
    if isinstance(value, str):
        return [value]
    return [str(item) for item in value]


def resolve_panels(
    devices: Iterable[Any], entity_devices: dict[str, str | None], target: dict[str, Any],
) -> list[str]:
    """Which panels a target names, each once, in the order first named.

    `devices` are device-registry entries; only those identified by this
    integration are panels. `entity_devices` maps an entity to its device.
    """
    panel_for: dict[str, str] = {}
    area_of: dict[str, str | None] = {}
    for device in devices:
        # Indexed rather than unpacked: Home Assistant does not hold every
        # integration to two-part identifiers, and one of three parts in the
        # house would otherwise fail every notification.
        panel = next(
            (str(ident[1]) for ident in device.identifiers if len(ident) >= 2 and ident[0] == DOMAIN),
            None,
        )
        if panel is not None:
            panel_for[device.id] = panel
            area_of[device.id] = device.area_id
    named = _ids(target.get("device_id")) + _ids(target.get("entity_id")) + _ids(target.get("area_id"))
    wanted_devices = _ids(target.get("device_id"))
    wanted_devices += [
        device_id
        for entity in _ids(target.get("entity_id"))
        if (device_id := entity_devices.get(entity))
    ]
    areas = set(_ids(target.get("area_id")))
    wanted_devices += [device_id for device_id, area in area_of.items() if area in areas]
    panels: list[str] = []
    if not named:
        # No target at all is every panel, like a notification to the house.
        return list(dict.fromkeys(panel_for.values()))
    for device_id in wanted_devices:
        panel = panel_for.get(device_id)
        if panel is not None and panel not in panels:
            panels.append(panel)
    return panels


def panels_for_targets(hass: HomeAssistant, target: dict[str, Any]) -> list[str]:
    # Only this integration's devices can be panels. Reading the whole registry
    # through `.devices` is deprecated and stops working in Home Assistant 2027.9.
    registry = dr.async_get(hass)
    devices = [
        device
        for entry in hass.config_entries.async_entries(DOMAIN)
        for device in dr.async_entries_for_config_entry(registry, entry.entry_id)
    ]
    entities = er.async_get(hass)
    entity_devices = {
        entity_id: entry.device_id
        for entity_id in _ids(target.get("entity_id"))
        if (entry := entities.async_get(entity_id)) is not None
    }
    return resolve_panels(devices, entity_devices, target)


def action_log(hass: HomeAssistant) -> ActionLog:
    return hass.data.setdefault(DOMAIN, {}).setdefault(DATA_NOTIFICATION_ACTIONS, ActionLog())


async def send_to(hass: HomeAssistant, panels: list[str], message: dict[str, Any]) -> int:
    """Send one message to each listed panel that is connected; return how many were."""
    sockets = hass.data.get(DOMAIN, {}).get(DATA_PANEL_SOCKETS, {})
    delivered = 0
    for panel_id in panels:
        socket = sockets.get(panel_id)
        if socket is None or socket.closed:
            continue
        try:
            await socket.send_json(message)
        except Exception:  # noqa: BLE001 - a panel that went away mid-send
            continue
        delivered += 1
    return delivered


async def deliver(hass: HomeAssistant, panels: list[str], data: dict[str, Any]) -> int:
    """Send a notification to each panel that is listening; return how many were."""
    return await send_to(hass, panels, {"type": "notification", "data": data})


def _readable(err: vol.Invalid) -> str:
    first = err.errors[0] if isinstance(err, vol.MultipleInvalid) else err
    where = ".".join(str(part) for part in first.path)
    return f"{where}: {first.msg}" if where else first.msg


def async_register_services(hass: HomeAssistant) -> None:
    async def notify(call: ServiceCall) -> None:
        try:
            data = payload({key: value for key, value in call.data.items()
                            if key not in ("device_id", "area_id", "entity_id")})
        except vol.Invalid as err:
            raise ServiceValidationError(_readable(err)) from err
        target = {key: call.data.get(key) for key in ("device_id", "area_id", "entity_id")}
        action_log(hass).sent(data, time.time())
        await deliver(hass, panels_for_targets(hass, target), data)

    async def clear_notification(call: ServiceCall) -> None:
        tag, result = call.data["tag"], call.data.get("result")
        if not action_log(hass).clear(tag, result, time.time()):
            return
        # Every connected panel, whatever its notification-sync setting: this
        # closes a question, it is not read-state sync.
        sockets = hass.data.get(DOMAIN, {}).get(DATA_PANEL_SOCKETS, {})
        await send_to(hass, list(sockets), cleared_message(tag, result))

    hass.services.async_register(DOMAIN, SERVICE_NOTIFY, notify)
    hass.services.async_register(
        DOMAIN, SERVICE_CLEAR, clear_notification,
        schema=vol.Schema({
            vol.Required("tag"): vol.All(str, vol.Match(TAG_RE)),
            vol.Optional("result"): vol.All(str, vol.Length(max=120)),
        }))
