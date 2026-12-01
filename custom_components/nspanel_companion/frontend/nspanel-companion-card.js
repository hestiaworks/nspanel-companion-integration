// The panel's dashboard card: one panel's readings as 24-hour graphs, and its
// controls, drawing only the entities that are enabled.
//
// Loaded for every user (the admin panel is not), so it stays small and has
// no dependencies. The helpers below are exported so the integration's test
// suite can run them under Node against this very file.

/** The panel's entities, by translation key. Renaming an entity moves none of these. */
export const ROLES = [
  "wifi_signal", "ambient_light", "approach", "connected",
  "screen", "brightness", "page", "restart_app", "reload_layout",
];

const DOMAIN = "nspanel_companion";
export const HISTORY_HOURS = 24;
export const HISTORY_REFRESH_MS = 10 * 60 * 1000;

/** The admin list's bands, so the two never call one reading different things. */
export function wifiBand(dbm) {
  if (typeof dbm !== "number" || !Number.isFinite(dbm)) return null;
  if (dbm >= -55) return { word: "Strong", tone: "good" };
  if (dbm >= -67) return { word: "Good", tone: "good" };
  if (dbm >= -73) return { word: "Weak", tone: "warn" };
  return { word: "Poor", tone: "bad" };
}

/** This device's panel entities, by role. Disabled ones are not in `entities` at all. */
export function panelEntities(entities, deviceId) {
  const roles = {};
  for (const entry of Object.values(entities || {})) {
    if (entry.device_id !== deviceId || entry.platform !== DOMAIN) continue;
    if (ROLES.includes(entry.translation_key)) roles[entry.translation_key] = entry.entity_id;
  }
  return roles;
}

/**
 * History rows as points.
 *
 * Accepts the compressed form Home Assistant sends with minimal_response
 * (`s`, `lu` in seconds) and the long form. A state that is not a number —
 * unavailable while the panel was off, unknown after a restart, empty — is
 * a break (`v: null`): drawn as zero it would look like a collapse, and
 * dropped the line would run straight across the outage.
 */
export function historyPoints(rows) {
  const points = [];
  for (const row of rows || []) {
    const seconds = row.lu ?? row.lc;
    const time = seconds !== undefined ? seconds * 1000 : Date.parse(row.last_updated ?? row.last_changed ?? "");
    if (!Number.isFinite(time)) continue;
    const text = row.s ?? row.state;
    const value = text === "" || text === null || text === undefined ? Number.NaN : Number(text);
    points.push({ t: time, v: Number.isFinite(value) ? value : null });
  }
  return points;
}

const isReading = (point) => typeof point.v === "number" && Number.isFinite(point.v);

/** The lowest and highest reading, each with when it happened. Breaks are not readings. */
export function extremes(points) {
  const readings = points.filter(isReading);
  if (!readings.length) return null;
  let min = readings[0];
  let max = readings[0];
  for (const point of readings) {
    if (point.v < min.v) min = point;
    if (point.v > max.v) max = point;
  }
  return { min: { t: min.t, v: min.v }, max: { t: max.t, v: max.v } };
}

/**
 * The line's stretches between breaks, as [x, y] pairs inside a 2 px
 * vertical inset.
 *
 * A reading that never moved draws through the middle: a dark room reads the
 * same all day, and dividing by its zero range would draw nothing.
 */
function sparkSegments(points, width, height, start, end) {
  const readings = points.filter(isReading);
  if (readings.length < 2) return [];
  const inset = 2;
  // Against the window when one is given, so 24 h is always the full width.
  const t0 = start ?? points[0].t;
  const span = (end ?? points[points.length - 1].t) - t0 || 1;
  const values = readings.map((point) => point.v);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const y = (value) => high === low
    ? height / 2
    : inset + (height - 2 * inset) * (1 - (value - low) / (high - low));
  const x = (time) => ((time - t0) / span * width).toFixed(1);
  const segments = [];
  let current = null;
  let last = null;
  for (const point of points) {
    if (!isReading(point)) {
      // History records changes only, so the last reading held until the
      // outage began; without this a lone reading drew nothing at all.
      if (current && last) current.push([x(point.t), y(last.v).toFixed(1)]);
      current = null;
      continue;
    }
    if (!current) segments.push(current = []);
    current.push([x(point.t), y(point.v).toFixed(1)]);
    last = point;
  }
  return segments;
}

/** An SVG path through the points; each break starts a new stretch. */
export function sparkPath(points, width, height, start, end) {
  return sparkSegments(points, width, height, start, end)
    .map((segment) => segment.map(([x, y], index) => `${index ? "L" : "M"}${x} ${y}`).join(" "))
    .join(" ");
}

/** The shaded area under the line, each stretch closed down to the floor on its own. */
export function sparkArea(points, width, height, start, end) {
  return sparkSegments(points, width, height, start, end)
    .map((segment) => {
      const line = segment.map(([x, y], index) => `${index ? "L" : "M"}${x} ${y}`).join(" ");
      return `${line} L${segment[segment.length - 1][0]} ${height} L${segment[0][0]} ${height} Z`;
    })
    .join(" ");
}

/**
 * The recorded points, carried on to now.
 *
 * Home Assistant records changes only, so a reading that has not moved since
 * the window opened comes back as one row, and the line would stop at the
 * last change instead of reaching the present.
 */
export function anchored(points, live, now) {
  if (!Number.isFinite(live)) return points;
  return [...points, { t: now, v: live }];
}

/**
 * Whether the user's clock is a 12-hour one, decided as Home Assistant does:
 * their explicit choice, else what their language (or browser) uses.
 */
function twelveHour(locale) {
  if (locale.time_format === "12") return true;
  if (locale.time_format === "24") return false;
  const language = locale.time_format === "system" ? undefined : locale.language;
  return new Date(2023, 0, 1, 22).toLocaleTimeString(language, { hour: "numeric" }).includes("10");
}

/** A time of day in the user's Home Assistant locale; the browser's without one. */
export function timeText(ms, locale) {
  if (!locale?.language) return new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const h12 = twelveHour(locale);
  return new Date(ms).toLocaleTimeString(locale.language, {
    hour: h12 ? "numeric" : "2-digit", minute: "2-digit", hourCycle: h12 ? "h12" : "h23",
  });
}

// Home Assistant's number formats, as the locales that write them.
const NUMBER_LOCALES = { comma_decimal: "en-US", decimal_comma: "de", space_comma: "fr", system: undefined };

/** A number in the user's Home Assistant locale; the browser's without one. */
export function numberText(value, locale) {
  if (!locale?.language) return value.toLocaleString();
  const format = locale.number_format;
  if (format === "none") return new Intl.NumberFormat(locale.language, { useGrouping: false }).format(value);
  const language = format in NUMBER_LOCALES ? NUMBER_LOCALES[format] : locale.language;
  return value.toLocaleString(language);
}

/** Midnight at the start of the local day holding `ms`. */
const dayStart = (ms) => new Date(ms).setHours(0, 0, 0, 0);

/**
 * "Offline since 14:05", "… since yesterday 23:10", "… since 28 Nov, 23:10":
 * a panel off for days must not read as off since this afternoon.
 */
export function offlineText(at, now, locale) {
  const time = timeText(at, locale);
  const today = dayStart(now);
  if (at >= today) return `Offline since ${time}`;
  // A day back from midnight, not 24 h: a clock change makes one 23 or 25.
  const yesterday = dayStart(today - 1);
  if (at >= yesterday) return `Offline since yesterday ${time}`;
  const date = new Date(at).toLocaleDateString(locale?.language || [], { day: "numeric", month: "short" });
  return `Offline since ${date}, ${time}`;
}

/** "just now", "12 min ago", "3 h ago", "2 d ago". */
export function agoText(at, now) {
  const minutes = Math.floor((now - at) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h ago`;
  return `${Math.floor(minutes / (24 * 60))} d ago`;
}

/** How often the card redraws on its own, so "12 min ago" keeps counting. */
export const TICK_MS = 60 * 1000;

const STYLE = `
  :host { display:block; }
  ha-card { overflow:hidden; }
  .head { display:flex; align-items:flex-start; gap:12px; padding:16px 16px 12px; }
  .who { flex:1; min-width:0; }
  .name { font-size:20px; font-weight:500; color:var(--primary-text-color);
    white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .sub { font-size:14px; color:var(--secondary-text-color); margin-top:2px;
    white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .link { flex:none; display:flex; align-items:center; gap:6px; font-size:14px; color:var(--secondary-text-color); white-space:nowrap; }
  .dot { width:8px; height:8px; border-radius:50%; background:var(--success-color); }
  .offline .dot { background:var(--error-color); }
  /* Side by side on a dashboard column, stacked on a phone. The 1 px gap on
     a divider-coloured ground draws the rule between them either way. */
  .readings { display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:1px;
    background:var(--divider-color); border-top:1px solid var(--divider-color); }
  .reading { padding:12px 16px; min-width:0; background:var(--ha-card-background, var(--card-background-color)); }
  .label { font-size:14px; color:var(--secondary-text-color); }
  .value { font-size:28px; color:var(--primary-text-color); font-variant-numeric:tabular-nums; margin-top:2px; }
  .value small { font-size:14px; color:var(--secondary-text-color); margin-left:4px; }
  .word { font-size:13px; font-weight:500; }
  .word.good { color:var(--success-color); } .word.warn { color:var(--warning-color); } .word.bad { color:var(--error-color); }
  svg { display:block; width:100%; height:40px; margin:8px 0 6px; }
  svg path.line { fill:none; stroke:var(--primary-color); stroke-width:2; vector-effect:non-scaling-stroke; }
  svg path.area { fill:var(--primary-color); opacity:.12; stroke:none; }
  .extremes { display:flex; justify-content:space-between; font-size:12px; color:var(--secondary-text-color); font-variant-numeric:tabular-nums; }
  .extremes div:last-child { text-align:right; }
  .empty { font-size:12px; color:var(--secondary-text-color); margin:20px 0; }
  .row { display:flex; align-items:center; gap:12px; padding:10px 16px; border-top:1px solid var(--divider-color); min-height:40px; }
  .row .label { flex:none; width:80px; }
  .row .grow { flex:1; min-width:0; color:var(--primary-text-color); font-size:14px; }
  input[type=range] { flex:1; min-width:0; accent-color:var(--primary-color); }
  input[type=checkbox] { accent-color:var(--primary-color); width:18px; height:18px; }
  .pct { flex:none; width:44px; text-align:right; font-variant-numeric:tabular-nums; color:var(--primary-text-color); font-size:14px; }
  select { flex:1; min-width:0; height:36px; padding:0 8px; background:var(--card-background-color); color:var(--primary-text-color);
    border:1px solid var(--divider-color); border-radius:4px; font:inherit; }
  .actions { display:flex; gap:8px; padding:10px 16px 16px; border-top:1px solid var(--divider-color); }
  .actions button { flex:1; height:36px; border-radius:4px; border:1px solid var(--divider-color);
    background:transparent; color:var(--primary-color); font:inherit; font-weight:500; cursor:pointer; }
  .actions button.armed { background:var(--error-color); border-color:var(--error-color); color:var(--text-primary-color, white); }
  .offline .controls { opacity:.5; pointer-events:none; }
  .missing { padding:16px; color:var(--secondary-text-color); }
  button:focus-visible, select:focus-visible, input:focus-visible { outline:2px solid var(--primary-color); outline-offset:1px; }
`;

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const Base = globalThis.HTMLElement ?? class {};

export class NSPanelCompanionCard extends Base {
  setConfig(config) {
    if (!config || !config.device_id) throw new Error("Choose a panel");
    this._config = config;
    this._history = {};
    this._fetchedAt = 0;
    this._fetchedKey = "";
    this._signature = "";
    this._render();
  }

  /**
   * Someone is using a control: a slider mid-drag, an open page list, an
   * armed restart. Redrawing would rebuild it under their finger, so updates
   * wait and land when they let go.
   */
  _hold(reason) {
    (this._holds ??= new Set()).add(reason);
  }

  _release(reason) {
    this._holds?.delete(reason);
    if (this._holds?.size || !this._pending) return;
    this._pending = false;
    this._signature = this._signatureOf(this._hass);
    this._render();
  }

  _held() {
    return Boolean(this._holds?.size);
  }

  set hass(hass) {
    this._hass = hass;
    this._fetchHistory();
    if (this._held()) {
      this._pending = true;
      return;
    }
    const signature = this._signatureOf(hass);
    if (signature !== this._signature) {
      this._signature = signature;
      this._render();
    }
  }

  /**
   * Redraws happen when an entity changes, and "12 min ago" or "since
   * yesterday" would otherwise stand still between changes.
   */
  connectedCallback() {
    clearInterval(this._tick);
    this._tick = setInterval(() => this._moveTimes(), TICK_MS);
    this._redraw();
  }

  disconnectedCallback() {
    clearInterval(this._tick);
    this._tick = undefined;
  }

  /**
   * Move the drawn times on, in place. A full redraw would rebuild every
   * control and take keyboard focus off whichever one had it.
   */
  _moveTimes() {
    const root = this.shadowRoot;
    if (!root || !this._hass) return;
    const roles = this._roles();
    const now = Date.now();
    const age = root.getElementById("approach-age");
    const approach = this._state(roles.approach);
    if (age && approach) age.textContent = agoText(Date.parse(approach.last_changed), now);
    const since = root.getElementById("offline-since");
    const offline = this._offline(roles);
    if (since && offline) since.textContent = offlineText(Date.parse(offline.last_changed), now, this._hass.locale);
  }

  _redraw() {
    if (this._held()) this._pending = true;
    else this._render();
  }

  getCardSize() {
    return 6;
  }

  static getConfigElement() {
    return document.createElement("nspanel-companion-card-editor");
  }

  static getStubConfig(hass) {
    const device = Object.values(hass?.devices || {}).find((entry) =>
      (entry.identifiers || []).some(([domain]) => domain === DOMAIN));
    return { device_id: device?.id ?? "" };
  }

  _roles() {
    return panelEntities(this._hass?.entities, this._config?.device_id);
  }

  /** What the card draws from; a redraw happens only when this changes. */
  _signatureOf(hass) {
    const device = hass?.devices?.[this._config?.device_id];
    const states = Object.values(this._roles()).map((id) => {
      const state = hass?.states?.[id];
      return [id, state?.state, state?.last_changed, state?.attributes?.brightness, (state?.attributes?.options || []).join("|")];
    });
    return JSON.stringify([device?.name_by_user, device?.name, device?.area_id, device?.sw_version, states]);
  }

  async _fetchHistory() {
    const roles = this._roles();
    const ids = [roles.wifi_signal, roles.ambient_light].filter(Boolean);
    const key = ids.join("|");
    if (!ids.length || !this._hass?.callWS || this._fetching) return;
    // Refetch at once when the readings change — one enabled on the device
    // page, or another panel chosen — not only when the data is old.
    if (key === this._fetchedKey && Date.now() - this._fetchedAt < HISTORY_REFRESH_MS) return;
    this._fetching = true;
    try {
      const end = new Date();
      const start = new Date(end.getTime() - HISTORY_HOURS * 3600 * 1000);
      const result = await this._hass.callWS({
        type: "history/history_during_period",
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        entity_ids: ids,
        minimal_response: true,
        no_attributes: true,
      });
      const current = [this._roles().wifi_signal, this._roles().ambient_light].filter(Boolean).join("|");
      if (current !== key) return;  // a reply for readings no longer shown
      this._history = Object.fromEntries(ids.map((id) => [id, historyPoints(result?.[id])]));
      this._fetchedAt = Date.now();
      this._fetchedKey = key;
      if (this._held()) this._pending = true;
      else this._render();
    } catch (error) {
      // A card that cannot read history still shows the live values.
      this._fetchedAt = Date.now();
      this._fetchedKey = key;
    } finally {
      this._fetching = false;
      // The readings changed while that request was out: ask for the new ones.
      const now = [this._roles().wifi_signal, this._roles().ambient_light].filter(Boolean).join("|");
      if (now !== key) this._fetchHistory();
    }
  }

  _state(id) {
    return id ? this._hass?.states?.[id] : undefined;
  }

  /** Offline when the connected entity says so, or the readings have gone unavailable. */
  _offline(roles) {
    const connected = this._state(roles.connected);
    if (connected) return connected.state !== "on" ? connected : null;
    const reading = this._state(roles.wifi_signal) || this._state(roles.ambient_light);
    return reading && reading.state === "unavailable" ? reading : null;
  }

  _call(domain, service, data) {
    this._hass?.callService(domain, service, data);
  }

  _render() {
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    if (!this._config || !this._hass) return;
    const roles = this._roles();
    const device = this._hass.devices?.[this._config.device_id];
    if (!device || !Object.keys(roles).length) {
      this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card><div class="missing">This panel was not found. Choose another panel in the card's settings.</div></ha-card>`;
      return;
    }
    const offline = this._offline(roles);
    // Greyed out is not enough: a keyboard would still reach the controls.
    const off = offline ? " disabled" : "";
    const name = device.name_by_user || device.name || "Panel";
    const area = this._hass.areas?.[device.area_id]?.name;
    const sub = [area, device.sw_version].filter(Boolean).join(" · ");
    const link = offline
      ? `<div class="link"><span class="dot"></span><span id="offline-since">${escapeHtml(offlineText(Date.parse(offline.last_changed), Date.now(), this._hass.locale))}</span></div>`
      : roles.connected ? `<div class="link"><span class="dot"></span>Connected</div>` : "";

    this.shadowRoot.innerHTML = `<style>${STYLE}</style>
      <ha-card class="${offline ? "offline" : ""}">
        <div class="head"><div class="who"><div class="name">${escapeHtml(name)}</div>${sub ? `<div class="sub">${escapeHtml(sub)}</div>` : ""}</div>${link}</div>
        ${this._readings(roles)}
        ${this._approach(roles)}
        <div class="controls"${offline ? " inert" : ""}>${this._display(roles, off)}${this._page(roles, off)}${this._actions(roles, off)}</div>
      </ha-card>`;
    this._bind(roles);
  }

  _graph(id, unit, describe) {
    const state = this._state(id);
    const live = Number(state?.state);
    const now = Date.now();
    const points = anchored(this._history[id] || [], live, now);
    const start = now - HISTORY_HOURS * 3600 * 1000;
    const path = sparkPath(points, 100, 40, start, now);
    const range = extremes(points);
    const locale = this._hass.locale;
    const value = Number.isFinite(live) ? numberText(live, locale) : "—";
    const word = describe?.(live);
    return `<div class="reading">
      <div class="label">${unit === "dBm" ? "Wifi" : "Light"}</div>
      <div class="value">${escapeHtml(value)}${unit && Number.isFinite(live) ? `<small>${unit}</small>` : ""}</div>
      ${word ? `<div class="word ${word.tone}">${word.word}</div>` : `<div class="word" aria-hidden="true">&nbsp;</div>`}
      ${path ? `<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path class="area" d="${sparkArea(points, 100, 40, start, now)}"></path><path class="line" d="${path}"></path></svg>`
        : `<div class="empty">No history yet</div>`}
      ${range ? `<div class="extremes"><div>Min ${escapeHtml(numberText(range.min.v, locale))}<br>${escapeHtml(timeText(range.min.t, locale))}</div><div>Max ${escapeHtml(numberText(range.max.v, locale))}<br>${escapeHtml(timeText(range.max.t, locale))}</div></div>` : ""}
    </div>`;
  }

  _readings(roles) {
    const graphs = [];
    if (roles.wifi_signal) graphs.push(this._graph(roles.wifi_signal, "dBm", wifiBand));
    if (roles.ambient_light) graphs.push(this._graph(roles.ambient_light, "", null));
    return graphs.length ? `<div class="readings">${graphs.join("")}</div>` : "";
  }

  _approach(roles) {
    const state = this._state(roles.approach);
    if (!state) return "";
    const near = state.state === "on";
    return `<div class="row"><div class="label">Approach</div><div class="grow">${near ? "Someone nearby" : "Nobody nearby"} · <span id="approach-age">${agoText(Date.parse(state.last_changed), Date.now())}</span></div></div>`;
  }

  /** Screen on/off and brightness, each drawn only when its entity is enabled. */
  _display(roles, off = "") {
    const screen = this._state(roles.screen);
    const level = this._state(roles.brightness);
    if (!screen && !level) return "";
    const percent = Math.round(Number(level?.state));
    const known = Number.isFinite(percent);
    return `<div class="row"><div class="label">Display</div>
      ${screen ? `<input type="checkbox" id="display-on" aria-label="Screen on" ${screen.state === "on" ? "checked" : ""}${off}>` : ""}
      ${level ? `<input type="range" id="display-level" min="1" max="100" value="${known ? percent : 1}" aria-label="Brightness"${off}>
      <div class="pct" id="display-pct">${known ? `${percent}%` : "—"}</div>` : `<div class="grow"></div>`}</div>`;
  }

  _page(roles, off = "") {
    const state = this._state(roles.page);
    if (!state) return "";
    const options = state.attributes?.options || [];
    return `<div class="row"><div class="label">Page</div><select id="page" aria-label="Page"${off}>${options
      .map((option) => `<option value="${escapeHtml(option)}" ${option === state.state ? "selected" : ""}>${escapeHtml(option)}</option>`)
      .join("")}</select></div>`;
  }

  _actions(roles, off = "") {
    const buttons = [];
    if (roles.reload_layout) buttons.push(`<button type="button" id="reload"${off}>Reload layout</button>`);
    if (roles.restart_app) buttons.push(`<button type="button" id="restart"${off}>Restart app</button>`);
    return buttons.length ? `<div class="actions">${buttons.join("")}</div>` : "";
  }

  _bind(roles) {
    const root = this.shadowRoot;
    root.getElementById("display-on")?.addEventListener("change", (event) => {
      if (event.target.checked) this._call("switch", "turn_on", { entity_id: roles.screen });
      else this._call("switch", "turn_off", { entity_id: roles.screen });
    });
    const level = root.getElementById("display-level");
    if (level) {
      // While a finger is on the slider, state updates would redraw the card
      // and yank it back; the value is sent once, on release.
      level.addEventListener("input", () => {
        this._hold("drag");
        root.getElementById("display-pct").textContent = `${level.value}%`;
      });
      level.addEventListener("change", () => {
        this._call("number", "set_value", { entity_id: roles.brightness, value: Number(level.value) });
        this._release("drag");
      });
      // A drag that ends where it began fires no change event; without these
      // the card would wait for a release that never comes.
      level.addEventListener("pointerup", () => this._release("drag"));
      level.addEventListener("pointercancel", () => this._release("drag"));
      level.addEventListener("blur", () => this._release("drag"));
    }
    const page = root.getElementById("page");
    page?.addEventListener("focus", () => this._hold("select"));
    page?.addEventListener("blur", () => this._release("select"));
    page?.addEventListener("change", (event) => {
      this._call("select", "select_option", { entity_id: roles.page, option: event.target.value });
      this._release("select");
    });
    root.getElementById("reload")?.addEventListener("click", () =>
      this._call("button", "press", { entity_id: roles.reload_layout }));
    const restart = root.getElementById("restart");
    restart?.addEventListener("click", () => {
      // Two taps: a restart blanks the panel for a few seconds, and a
      // dashboard is easy to brush. No browser dialog: the card owns the question.
      if (!restart.classList.contains("armed")) {
        restart.classList.add("armed");
        restart.textContent = "Tap again to restart";
        this._hold("restart");
        setTimeout(() => {
          restart.classList.remove("armed");
          restart.textContent = "Restart app";
          this._release("restart");
        }, 4000);
        return;
      }
      this._call("button", "press", { entity_id: roles.restart_app });
      restart.classList.remove("armed");
      restart.textContent = "Restart app";
      this._release("restart");
    });
  }
}

if (globalThis.customElements && !customElements.get("nspanel-companion-card")) {
  customElements.define("nspanel-companion-card", NSPanelCompanionCard);
}

/**
 * The card's settings: one device picker, limited to panels.
 *
 * Built on ha-form, which Home Assistant has loaded by the time a card
 * editor opens, so the picker is the same one every other card uses.
 */
class NSPanelCompanionCardEditor extends Base {
  setConfig(config) {
    this._config = { ...config };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  _render() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = () => "Panel";
      this._form.addEventListener("value-changed", (event) => {
        this._config = { ...this._config, ...event.detail.value };
        this.dispatchEvent(new CustomEvent("config-changed", {
          detail: { config: this._config }, bubbles: true, composed: true,
        }));
      });
      this.appendChild(this._form);
    }
    this._form.hass = this._hass;
    this._form.data = this._config;
    this._form.schema = [{ name: "device_id", required: true, selector: { device: { integration: "nspanel_companion" } } }];
  }
}

if (globalThis.customElements && !customElements.get("nspanel-companion-card-editor")) {
  customElements.define("nspanel-companion-card-editor", NSPanelCompanionCardEditor);
}

if (globalThis.window) {
  window.customCards = window.customCards || [];
  if (!window.customCards.some((card) => card.type === "nspanel-companion-card")) {
    window.customCards.push({
      type: "nspanel-companion-card",
      name: "NSPanel Companion",
      description: "One panel's wifi and light over the last day, and its screen, page and restart.",
      preview: true,
    });
  }
}
