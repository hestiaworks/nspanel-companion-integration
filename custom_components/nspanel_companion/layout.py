"""Validation for the Android dashboard layout contract."""

from __future__ import annotations

import re
from typing import Any

# Four rows of two on a 480 px sheet.
MAX_CLIMATE_MODES = 8

#: How long an auto-answered message may run before the panel ends it.
AUTO_ANSWER_MAX_SECONDS = (30, 60, 120, 300)

from .notifications import (
    DOORBELL_SOUNDS as RING_SOUNDS,
    RETIRED_SOUNDS,
    clock as _clock,
    normalize_notifications,
    sound,
)


def _bounded_int(value: Any, what: str, low: int, high: int) -> int:
    try:
        number = int(value)
    except (TypeError, ValueError):
        raise ValueError(f"{what} must be a whole number") from None
    if not low <= number <= high:
        raise ValueError(f"{what} must be between {low} and {high}")
    return number


def _auto_answer_max(value: Any) -> int:
    number = _bounded_int(value, "Longest message", 0, 3600)
    if number not in AUTO_ANSWER_MAX_SECONDS:
        raise ValueError("Longest message must be 30, 60, 120 or 300 seconds")
    return number


#: Minutes between reconnects on a weak signal, and between attempts to rejoin
#: a lost one. The panel offers exactly these.
WIFI_RECONNECT_EVERY_MINUTES = (10, 15, 30, 60)
WIFI_LOST_EVERY_MINUTES = (2, 5, 10, 15)


def _choice(value: Any, choices: tuple[int, ...], what: str) -> int:
    number = _bounded_int(value, what, min(choices), max(choices))
    if number not in choices:
        raise ValueError(f"{what} must be one of {', '.join(map(str, choices))} minutes")
    return number


def _percent(value: Any, what: str) -> int:
    """A brightness as a whole per cent.

    Zero is allowed: on this hardware it is the dimmest the backlight goes
    rather than off, which is a reasonable thing to ask for in a bedroom.
    """
    try:
        percent = int(value)
    except (TypeError, ValueError):
        raise ValueError(f"{what} must be a whole number of per cent") from None
    if not 0 <= percent <= 100:
        raise ValueError(f"{what} must be between 0 and 100 per cent")
    return percent


def _reading(value: Any, what: str) -> int:
    """A light-sensor reading, in whatever units the sensor reports.

    Not lux, and deliberately not treated as though it were: the panel sends
    what it sees and the thresholds are chosen against that.
    """
    try:
        reading = int(value)
    except (TypeError, ValueError):
        raise ValueError(f"The {what} must be a whole number") from None
    if not 0 <= reading <= 1_000_000:
        raise ValueError(f"The {what} is out of range")
    return reading


def _sound(value: str, field: str) -> str:
    return sound(value, RING_SOUNDS, field)


SUPPORTED_WIDGETS = {"thermostat", "weather", "controls", "entity_button", "sensor", "camera", "history", "intercom", "power"}
# The spans a history page offers. How many bars each becomes is history.py's
# business; this only decides what a layout may ask for.
HISTORY_RANGES = {"6h", "24h", "7d", "30d"}
#: The Media URL field's example, which shipped as the input's value rather
#: than its placeholder, so every save stored it as a real configuration. It
#: is a documentation address (RFC 5737) and can never answer, and while it
#: sits in the field the code that fills in the real Scrypted URL — which
#: only writes into an empty field — reads it as a deliberate choice and
#: stays out of the way. Recognised here so it is cleared wherever it turns
#: up rather than only in newly saved layouts.
EXAMPLE_STREAM_URL = "rtsp://192.0.2.76:46211/0123456789abcdef"


def doorbell_is_playable(doorbell: dict[str, Any]) -> bool:
    """Whether a ring on this doorbell can put a picture on the panel.

    Either the layout carries a stable media URL, or it carries the bridge
    credentials the panel uses to ask Scrypted for a current one when the
    ring arrives. Requiring the URL alone was right only while a URL was
    always stored — a Scrypted doorbell now keeps none, because the one
    Scrypted mints expires long before the next visitor.
    """
    return bool(str(doorbell.get("stream_base_url", "")).strip()) or bool(
        str(doorbell.get("talkback_url", "")).strip()
        and str(doorbell.get("talkback_key", "")).strip()
    )


def without_example_stream_url(value: str) -> str:
    """The stored URL, unless it is the example, in which case nothing."""
    return "" if value.strip().rstrip("/") == EXAMPLE_STREAM_URL else value


CONTROL_ICONS = {
    "auto", "scene", "script", "automation", "light", "ceiling-light", "floor-lamp", "wall-light", "led-strip", "spotlight",
    "fan", "ceiling-fan", "ventilation", "power", "switch", "plug", "socket", "curtains", "cover",
    "blinds", "shutter", "garage", "radiator", "air-conditioner", "fireplace", "lock",
    "gate", "pump", "vacuum", "speaker",
    "table-lamp", "chandelier", "pendant-light", "outdoor-light", "night-light", "desk-lamp",
    "desk-fan", "air-purifier", "humidifier", "dehumidifier", "extractor-fan", "power-strip",
    "battery", "solar", "energy", "meter", "ups", "awning", "window", "door", "skylight",
    "thermostat", "heater", "boiler", "temperature", "snowflake", "unlock", "alarm", "shield",
    "camera", "motion", "presence", "bell", "kitchen", "oven", "microwave", "fridge",
    "dishwasher", "washing-machine", "dryer", "coffee", "kettle", "robot-vacuum", "broom",
    "water", "faucet", "sprinkler", "pool", "shower", "television", "music", "radio",
    "gamepad", "projector", "bedroom", "bathroom", "office", "garden", "balcony", "stairs",
}
# How the panel treats Android's navigation bar. `listener` re-hides the bars
# whenever Android brings them back, which is what the app has always done and
# leaves them visible for a moment. `immersive` writes Android's own
# policy_control so they are never summoned, and needs WRITE_SECURE_SETTINGS.
# `visible` leaves them alone. A `kiosk` mode using lock task may join these.
NAV_BAR_MODES = {"listener", "immersive", "visible"}

PAGE_ID = re.compile(r"^[A-Za-z0-9_-]{1,32}$")
ENTITY_ID = re.compile(r"^[a-z0-9_]+\.[a-z0-9_]+$")
STREAM_NAME = re.compile(r"^[A-Za-z0-9_-]{1,64}$")
# Mirrors DashboardPage/DashboardWidget on the panel, which reject anything longer.
MAX_TITLE_LENGTH = 48


def validate_layout(value: Any) -> dict[str, Any]:
    """Return a normalized layout or raise ValueError."""
    if not isinstance(value, dict):
        raise ValueError("Layout must be an object")
    if value.get("schema_version") != 1:
        raise ValueError("Unsupported layout schema")
    revision = str(value.get("revision", "")).strip()
    if not revision or len(revision) > 64:
        raise ValueError("Invalid layout revision")
    pages = value.get("pages")
    if not isinstance(pages, list) or not 1 <= len(pages) <= 8:
        raise ValueError("Layout must contain 1–8 pages")
    ids: list[str] = []
    for page in pages:
        if not isinstance(page, dict) or not PAGE_ID.fullmatch(str(page.get("id", ""))):
            raise ValueError("Invalid page ID")
        page_id = str(page["id"])
        ids.append(page_id)
        # The panel refuses a title or label longer than this, so publishing one
        # would hand the panel a layout it cannot parse.
        if len(str(page.get("title", "")).strip()) > MAX_TITLE_LENGTH:
            raise ValueError("Page title is too long")
        widgets = page.get("widgets", [])
        if not isinstance(widgets, list) or len(widgets) > 12:
            raise ValueError("A page may contain at most 12 widgets")
        if any(isinstance(widget, dict) and widget.get("type") in {"controls", "entity_button"} for widget in widgets) and len(widgets) > 4:
            raise ValueError("A controls page supports at most four controls")
        for widget in widgets:
            if not isinstance(widget, dict) or widget.get("type") not in SUPPORTED_WIDGETS:
                raise ValueError("Unsupported widget")
            entity_id = widget.get("entity_id")
            if entity_id is not None and not ENTITY_ID.fullmatch(str(entity_id)):
                raise ValueError("Invalid entity ID")
            if len(str(widget.get("label", "")).strip()) > MAX_TITLE_LENGTH:
                raise ValueError("Widget label is too long")
            if widget.get("type") == "weather":
                forecast_days = int(widget.get("forecast_days", 5))
                if forecast_days not in {1, 3, 5}:
                    raise ValueError("Weather forecast must show 1, 3, or 5 days")
                if "show_hourly" in widget and not isinstance(widget["show_hourly"], bool):
                    raise ValueError("show_hourly must be a boolean")
            if widget.get("type") == "thermostat":
                # Which fan and swing modes the panel offers, in the order
                # given. Empty means the panel shows whatever the entity
                # reports — the absence of an opinion, not an instruction to
                # show none. Capped because the sheet listing them is two
                # per row on a 480 px screen.
                for field in ("fan_modes", "swing_modes"):
                    modes = widget.get(field, [])
                    if not isinstance(modes, list) or len(modes) > MAX_CLIMATE_MODES:
                        raise ValueError(f"{field} must be a list of at most {MAX_CLIMATE_MODES} modes")
                    if any(not isinstance(mode, str) or not mode.strip() for mode in modes):
                        raise ValueError(f"{field} must contain mode names")
                    widget[field] = [mode.strip() for mode in modes]
            if widget.get("type") == "entity_button":
                if str(widget.get("icon", "auto")) not in CONTROL_ICONS:
                    raise ValueError("Invalid control icon")
                for option in (
                    "show_timer", "show_schedule", "card_tap", "show_fan_speed",
                    # How the panel presents the entity, not what it is: a
                    # motor whose percentage reads backwards, and a light
                    # whose band should stay when Home Assistant drops its
                    # brightness on the way off.
                    "invert_position", "brightness_when_off",
                ):
                    if option in widget and not isinstance(widget[option], bool):
                        raise ValueError(f"{option} must be a boolean")
                timer_presets = widget.get("timer_presets", [5, 15, 30, 60])
                if (
                    not isinstance(timer_presets, list)
                    or not 1 <= len(timer_presets) <= 4
                    or any(not isinstance(value, int) or not 1 <= value <= 1440 for value in timer_presets)
                ):
                    raise ValueError("Timer presets must contain 1–4 minute values")
                for script_field in ("gradual_cover_script", "gradual_open_script", "gradual_close_script"):
                    gradual_script = widget.get(script_field)
                    if gradual_script is not None and (not ENTITY_ID.fullmatch(str(gradual_script)) or not str(gradual_script).startswith("script.")):
                        raise ValueError(f"{script_field} must be a script entity")
            if widget.get("type") == "history":
                history_range = str(widget.get("history_range", "24h"))
                if history_range not in HISTORY_RANGES:
                    raise ValueError("Invalid history range")
                widget["history_range"] = history_range
                if not ENTITY_ID.fullmatch(str(widget.get("entity_id", ""))):
                    raise ValueError("A history widget needs an entity")
            if widget.get("type") == "camera":
                # tap_action offered fullscreen, which a full-bleed camera
                # page already is. The only choice that meant anything was
                # the intercom, so it is a checkbox now — and a layout
                # written before it keeps whatever it had answered.
                if "show_intercom" in widget:
                    if not isinstance(widget["show_intercom"], bool):
                        raise ValueError("show_intercom must be a boolean")
                    widget["show_intercom"] = bool(widget["show_intercom"])
                else:
                    widget["show_intercom"] = widget.get("tap_action") == "intercom"
                widget.pop("tap_action", None)
                if "incoming_audio" in widget and not isinstance(widget["incoming_audio"], bool):
                    raise ValueError("incoming_audio must be a boolean")
                stream_url = without_example_stream_url(str(widget.get("stream_base_url", "")))
                widget["stream_base_url"] = stream_url
                if stream_url and not stream_url.startswith(("http://", "https://", "rtsp://", "rtsps://")):
                    raise ValueError("Camera stream URL must use HTTP, HTTPS, RTSP, or RTSPS")
    if len(set(ids)) != len(ids):
        raise ValueError("Page IDs must be unique")
    default_page = str(value.get("default_page_id") or ids[0])
    if default_page not in ids:
        raise ValueError("Default page does not exist")
    return_seconds = int(value.get("default_page_return_seconds", 60))
    cache_minutes = int(value.get("weather_cache_max_age_minutes", 360))
    if not 0 <= return_seconds <= 3600:
        raise ValueError("Invalid default-page return timeout")
    if not 0 <= cache_minutes <= 10080:
        raise ValueError("Invalid weather cache age")
    normalized = dict(value)
    doorbell = value.get("doorbell")
    if doorbell is not None:
        if not isinstance(doorbell, dict):
            raise ValueError("Doorbell configuration must be an object")
        trigger_entity_id = str(doorbell.get("trigger_entity_id", "")).strip()
        stream_base_url = without_example_stream_url(
            str(doorbell.get("stream_base_url", "")).strip().rstrip("/"),
        )
        stream_name = str(doorbell.get("stream_name", "")).strip()
        talkback_url = str(doorbell.get("talkback_url", "")).strip().rstrip("/")
        talkback_key = str(doorbell.get("talkback_key", "")).strip()
        # Where the microphone goes, when that is somewhere other than where
        # the video URL is resolved. The talkback endpoint serves both jobs
        # today; a talkback add-on takes over only the audio, and leaving
        # talkback_url alone is what keeps video working.
        talk_url = str(doorbell.get("talk_url", "")).strip().rstrip("/")
        talk_key = str(doorbell.get("talk_key", "")).strip()
        scrypted_bridge_id = str(doorbell.get("scrypted_bridge_id", "")).strip()
        scrypted_doorbell_id = str(doorbell.get("scrypted_doorbell_id", "")).strip()
        if trigger_entity_id and not ENTITY_ID.fullmatch(trigger_entity_id):
            raise ValueError("Invalid doorbell trigger entity")
        if stream_base_url and not stream_base_url.startswith(("http://", "https://", "rtsp://")):
            raise ValueError("Doorbell stream URL must use HTTP, HTTPS, or RTSP")
        if stream_name and not STREAM_NAME.fullmatch(stream_name):
            raise ValueError("Invalid doorbell stream name")
        if talkback_url and not talkback_url.startswith(("http://", "https://")):
            raise ValueError("Doorbell talkback URL must use HTTP or HTTPS")
        if talkback_key and len(talkback_key) < 16:
            raise ValueError("Doorbell talkback key must contain at least 16 characters")
        if talk_url and not talk_url.startswith(("http://", "https://")):
            raise ValueError("Doorbell talk URL must use HTTP or HTTPS")
        if talk_key and len(talk_key) < 16:
            raise ValueError("Doorbell talk key must contain at least 16 characters")
        auto_close_ms = int(doorbell.get("auto_close_ms", 60000))
        if not 10000 <= auto_close_ms <= 300000:
            raise ValueError("Doorbell timeout must be 10–300 seconds")
        chime = _sound(doorbell.get("chime", "off"), "doorbell chime")
        chime_volume = int(doorbell.get("chime_volume", 70))
        if not 0 <= chime_volume <= 100:
            raise ValueError("Doorbell chime volume must be 0–100")
        # A percentage applied to the captured samples, because Android has
        # no way to set the microphone's own gain. Capped where clipping
        # stops being occasional and becomes the sound.
        talkback_gain = int(doorbell.get("talkback_gain", 100))
        if not 50 <= talkback_gain <= 300:
            raise ValueError("Talkback gain must be 50–300 percent")
        talk_extend_enabled = bool(doorbell.get("talk_extend_enabled", True))
        talk_extend_ms = int(doorbell.get("talk_extend_ms", 15000))
        if not 5000 <= talk_extend_ms <= 60000:
            raise ValueError("Talk extension must be 5–60 seconds")
        normalized["doorbell"] = {
            "enabled": bool(doorbell.get("enabled", True)),
            "trigger_entity_id": trigger_entity_id,
            "stream_base_url": stream_base_url,
            "stream_name": stream_name,
            "talkback_url": talkback_url,
            "talkback_key": talkback_key,
            "talk_url": talk_url,
            "talk_key": talk_key,
            "scrypted_bridge_id": scrypted_bridge_id,
            "scrypted_doorbell_id": scrypted_doorbell_id,
            "quiet_mode": bool(doorbell.get("quiet_mode", False)),
            "chime": chime,
            "chime_volume": chime_volume,
            "talkback_gain": talkback_gain,
            "auto_close_ms": auto_close_ms,
            "talk_extend_enabled": talk_extend_enabled,
            "talk_extend_ms": talk_extend_ms,
        }
    normalized["default_page_id"] = default_page
    normalized["default_page_return_seconds"] = return_seconds
    normalized["weather_cache_max_age_minutes"] = cache_minutes
    normalized["keep_screen_on"] = bool(value.get("keep_screen_on", False))
    # The hours the screen is held on, when it is held on at all. A window
    # around keep_screen_on rather than a second setting: outside it the
    # panel stops holding the screen and its display timeout takes over,
    # which is also what makes waking on approach work again at night.
    normalized["screen_schedule_enabled"] = bool(value.get("screen_schedule_enabled", False))
    normalized["screen_on_from"] = _clock(value.get("screen_on_from", "07:00"), "screen-on start")
    normalized["screen_on_to"] = _clock(value.get("screen_on_to", "22:00"), "screen-on end")
    # The panel's own brightness, off by default: a window that sets one
    # replaces Android's automatic brightness while the dashboard is in
    # front, so a panel nobody has configured must be left alone. The night
    # value belongs to the same window as the screen schedule — one set of
    # hours rather than two to keep in step.
    normalized["brightness_enabled"] = bool(value.get("brightness_enabled", False))
    normalized["brightness"] = _percent(value.get("brightness", 60), "Bright-room brightness")
    # night_brightness is what this was called while the level followed the
    # clock rather than the room.
    normalized["dark_brightness"] = _percent(
        value.get("dark_brightness", value.get("night_brightness", 15)), "Dark-room brightness",
    )
    dark_below = _reading(value.get("dark_below", 3000), "dark threshold")
    bright_above = _reading(value.get("bright_above", 6000), "bright threshold")
    # Equal is allowed: it means no band, which is a legitimate choice for a
    # room whose light does not hover around the boundary.
    if dark_below > bright_above:
        raise ValueError("The dark threshold cannot be above the bright one")
    normalized["dark_below"] = dark_below
    normalized["bright_above"] = bright_above
    # How long the room must read past a line before the level changes: someone
    # leaning in to use the panel shades its sensor, and that must not dim it.
    settle = value.get("light_settle_seconds", 10)
    if isinstance(settle, bool) or not isinstance(settle, (int, float)) or settle != int(settle) or not 0 <= settle <= 120:
        raise ValueError("Change after must be 0–120 seconds")
    normalized["light_settle_seconds"] = int(settle)
    normalized["show_clock"] = bool(value.get("show_clock", True))
    normalized["show_mic_indicator"] = bool(value.get("show_mic_indicator", True))
    mic_linger_seconds = int(value.get("mic_indicator_linger_seconds", 15))
    if not 0 <= mic_linger_seconds <= 60:
        raise ValueError("Microphone indicator duration must be 0–60 seconds")
    normalized["mic_indicator_linger_seconds"] = mic_linger_seconds
    nav_bar_mode = str(value.get("nav_bar_mode", "listener"))
    if nav_bar_mode not in NAV_BAR_MODES:
        raise ValueError("Invalid navigation bar mode")
    # Intercom, alongside the doorbell and shaped the same way. Off unless a
    # panel is opted in: a panel nobody configured should not appear in
    # anyone's list and should not ring.
    intercom = value.get("intercom")
    if intercom is not None and not isinstance(intercom, dict):
        raise ValueError("Intercom configuration must be an object")
    intercom = intercom or {}
    ring = _sound(intercom.get("ring", "off"), "intercom ring")
    ring_volume = int(intercom.get("ring_volume", 70))
    if not 0 <= ring_volume <= 100:
        raise ValueError("Intercom ring volume must be 0–100")
    normalized["intercom"] = {
        "enabled": bool(intercom.get("enabled", False)),
        "ring": ring,
        "ring_volume": ring_volume,
        # Both default on, matching what libwebrtc does when asked for
        # nothing, so a layout written before these existed is unchanged by
        # them. The panel has no platform audio effects at all — these are
        # WebRTC's own software processing, and the only ones that do
        # anything here.
        "noise_suppression": bool(intercom.get("noise_suppression", True)),
        "auto_gain": bool(intercom.get("auto_gain", True)),
        # Answered by itself, microphone muted, so the caller is heard like a
        # voice message. Off by default: a panel on a wall for weeks must not
        # start opening calls because it was updated.
        "auto_answer": bool(intercom.get("auto_answer", False)),
        "auto_answer_linger_seconds": _bounded_int(
            intercom.get("auto_answer_linger_seconds", 10), "Message linger", 0, 60),
        "auto_answer_max_seconds": _auto_answer_max(intercom.get("auto_answer_max_seconds", 60)),
    }
    # Every sound the panel makes, in one block. The old per-feature fields
    # are the block's starting point for a layout that has none, and are
    # written back from it for one release so a panel still on the previous
    # app hears what the block says.
    notifications = normalize_notifications(
        value.get("notifications"),
        doorbell if isinstance(doorbell, dict) else {},
        intercom,
    )
    normalized["notifications"] = notifications
    if "doorbell" in normalized:
        normalized["doorbell"]["chime"] = notifications["doorbell"]["sound"]
        normalized["doorbell"]["chime_volume"] = notifications["doorbell"]["volume"]
    normalized["intercom"]["ring"] = notifications["intercom"]["sound"]
    normalized["intercom"]["ring_volume"] = notifications["intercom"]["volume"]
    normalized["nav_bar_mode"] = nav_bar_mode
    normalized["hide_accessibility_button"] = bool(
        value.get("hide_accessibility_button", False)
    )
    # The proximity sensor is a wake-up sensor on this hardware, so it can
    # light the screen from sleep. Off unless asked for: a listener costs
    # power, and a panel that wakes as you walk past is not what every wall
    # wants.
    if "wake_on_approach" in value and not isinstance(value["wake_on_approach"], bool):
        raise ValueError("wake_on_approach must be a boolean")
    normalized["wake_on_approach"] = bool(value.get("wake_on_approach", False))
    # The nearest outage, shown in the status strip. On by default: it only
    # appears while Backup power knows of an outage, and a panel that does not
    # want it can switch it off here.
    if "show_outage_pill" in value and not isinstance(value["show_outage_pill"], bool):
        raise ValueError("show_outage_pill must be a boolean")
    normalized["show_outage_pill"] = bool(value.get("show_outage_pill", True))
    wake_sensitivity = str(value.get("wake_sensitivity", "medium"))
    if wake_sensitivity not in {"low", "medium", "high"}:
        raise ValueError("Invalid wake sensitivity")
    normalized["wake_sensitivity"] = wake_sensitivity
    # How long the display stays lit once the panel stops holding it on.
    #
    # Android's own timeout would do this, except that on this hardware it is
    # not ours: it rests at 8,081,000 ms — two and a quarter hours — written by
    # the vendor's app as its own screens come and go. A panel that is not
    # actively holding its screen on therefore never really sleeps, whether
    # that is because a schedule closed or because the setting is simply off.
    normalized["screen_off_after_seconds"] = _bounded_int(
        value.get("screen_off_after_seconds", 30), "Screen off delay", 10, 600,
    )
    # Reconnecting WiFi to shake a panel off a distant access point.
    #
    # Off unless asked for. This is a workaround for a device that will not
    # roam: after a power cut a panel can come up on whichever router was
    # already awake and stay there, at -70 dBm, with a far better one in
    # range. Phones and laptops move by themselves; this hardware does not.
    if "wifi_reconnect_enabled" in value and not isinstance(value["wifi_reconnect_enabled"], bool):
        raise ValueError("wifi_reconnect_enabled must be a boolean")
    normalized["wifi_reconnect_enabled"] = bool(value.get("wifi_reconnect_enabled", False))
    # A threshold rather than a fixed number, because the panel cannot see
    # what else is in range without a location permission a wall panel has no
    # business asking for. Set it below whatever a healthy panel here reads
    # and it will never fire on one that is simply far from the router.
    normalized["wifi_reconnect_below_dbm"] = _bounded_int(
        value.get("wifi_reconnect_below_dbm", -70), "WiFi reconnect threshold", -90, -40,
    )
    # How long between those attempts. Fixed at 30 minutes until a panel
    # that was plainly on the wrong router sat there for an hour.
    normalized["wifi_reconnect_every_minutes"] = _choice(
        value.get("wifi_reconnect_every_minutes", 30), WIFI_RECONNECT_EVERY_MINUTES,
        "Time between WiFi reconnects")
    # A link that is gone, rather than weak. Android pauses a saved network
    # for five minutes after five failed handshakes, which is what a router
    # still booting after a power cut produces; the panel then sits dark
    # with the router in plain view. On unless turned off, and never gives
    # up: with no link there is nobody to report to.
    if "wifi_lost_reconnect" in value and not isinstance(value["wifi_lost_reconnect"], bool):
        raise ValueError("wifi_lost_reconnect must be a boolean")
    normalized["wifi_lost_reconnect"] = bool(value.get("wifi_lost_reconnect", True))
    normalized["wifi_lost_every_minutes"] = _choice(
        value.get("wifi_lost_every_minutes", 2), WIFI_LOST_EVERY_MINUTES,
        "Time between attempts to rejoin WiFi")
    theme_mode = str(value.get("theme_mode", "light"))
    if theme_mode not in {"light", "dark", "inherit"}:
        raise ValueError("Invalid panel theme")
    normalized["theme_mode"] = theme_mode
    normalized["theme_dark"] = bool(value.get("theme_dark", False))
    return normalized
