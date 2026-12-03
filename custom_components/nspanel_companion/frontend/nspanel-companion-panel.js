// What the panel carries. Adding one here means adding the file to the app
// as well: the panel can only play a sound it was built with.
const RING_SOUNDS = [
  { value: "off", label: "No sound" },
  { value: "chime_1", label: "Chime 1" },
  { value: "chime_2", label: "Chime 2" },
  { value: "chime_3", label: "Chime 3" },
  { value: "ding_dong", label: "Ding-dong" },
  { value: "three_tone", label: "Three-tone" },
  { value: "westminster", label: "Westminster" },
  { value: "marimba", label: "Marimba" },
  { value: "tubular", label: "Tubular bells" },
  { value: "vibraphone", label: "Vibraphone" },
  { value: "shop_door", label: "Shop door" },
  { value: "music_box", label: "Music box" },
  { value: "kalimba", label: "Kalimba" },
  { value: "bell_chords", label: "Bell chords" },
];

// Short, played once. Kept apart from the rings because they are a
// different shape of sound: a ring loops until someone answers it.
const NOTIFICATION_SOUNDS = [
  { value: "off", label: "No sound" },
  { value: "notify_soft", label: "Soft" },
  { value: "notify_chime", label: "Chime" },
  { value: "notify_ping", label: "Ping" },
  { value: "notify_bright", label: "Bright" },
  { value: "notify_confirm", label: "Confirm" },
  { value: "notify_query", label: "Query" },
  { value: "notify_glass", label: "Glass" },
  { value: "notify_kalimba", label: "Kalimba" },
  { value: "notify_knock", label: "Knock" },
  { value: "notify_vibraphone", label: "Vibraphone" },
  { value: "notify_drop", label: "Drop" },
  { value: "notify_music_box", label: "Music box" },
  { value: "notify_alert", label: "Alert" },
  { value: "notify_double", label: "Double bell" },
  { value: "notify_rise", label: "Rise" },
  { value: "notify_confirm_long", label: "Confirm, long" },
  { value: "notify_triple", label: "Triple" },
  { value: "notify_kalimba_run", label: "Kalimba run" },
  { value: "notify_bell_chord", label: "Bell chord" },
];

// What a kind of alert does during do not disturb.
const DND_BEHAVIOURS = [
  { value: "ring", label: "Ring as usual" },
  { value: "silent", label: "Show without sound" },
  { value: "suppress", label: "Don't show — list only" },
];

const SOUND_BASE = "/nspanel_companion/frontend/sounds";

/**
 * A sound picker with the sound attached.
 *
 * The preview plays the same file the panel does, served from this
 * integration, at the volume beside it — so what you hear is what the panel
 * will play, allowing for its speaker. Choosing a doorbell chime by name
 * alone means walking to the panel to find out.
 */
const soundField = (label, name, value, volumeName, volume, form = "", sounds = RING_SOUNDS, onPanel = false) => `
  <label>${label}<span class="sound-row">
    <select name="${name}" ${form ? `form="${form}"` : ""} data-sound-select>${sounds.map((sound) => `<option value="${sound.value}" ${(value || "off") === sound.value ? "selected" : ""}>${sound.label}</option>`).join("")}</select>
    <button type="button" class="sound-play" data-sound-play title="Play this sound here">&#9654;</button>
    ${onPanel ? `<button type="button" class="sound-panel" data-sound-panel title="Play this sound once on the panel's speaker">On panel</button>` : ""}
  </span></label>
  <label class="slider-row">Volume<span class="slider-field">
    <input name="${volumeName}" ${form ? `form="${form}"` : ""} type="range" min="0" max="100" step="1" value="${Number(volume ?? 70)}" data-sound-volume data-slider-for="${volumeName}">
    <output data-slider-value="${volumeName}">${Number(volume ?? 70)}%</output>
  </span></label>`;

const DEFAULT_LAYOUT = (revision) => ({
  schema_version: 1,
  revision,
  default_page_id: "climate",
  default_page_return_seconds: 60,
  weather_cache_max_age_minutes: 360,
  keep_screen_on: false,
  screen_schedule_enabled: false,
  screen_on_from: "07:00",
  screen_on_to: "22:00",
  brightness_enabled: false,
  brightness: 60,
  dark_brightness: 15,
  dark_below: 3000,
  bright_above: 6000,
  light_settle_seconds: 10,
  show_clock: true,
  show_mic_indicator: true,
  mic_indicator_linger_seconds: 15,
  nav_bar_mode: "listener",
  hide_accessibility_button: false,
  wake_on_approach: false,
  show_outage_pill: true,
  wake_sensitivity: "medium",
  intercom: { enabled: false },
  pages: [
    { id: "climate", title: "Thermostat", widgets: [{ type: "thermostat" }] },
    { id: "weather", title: "Weather", widgets: [{ type: "weather" }] },
    { id: "controls", title: "Controls", widgets: [{ type: "controls" }] },
  ],
});

const CONTROL_ICONS = [
  ["auto", "Auto", "◇", "all"],
  ["scene", "Scene", "✳", "actions"], ["script", "Script", "▤", "actions"], ["automation", "Automation", "ϟ", "actions"],
  ["light", "Light", "✦", "lighting"], ["ceiling-light", "Ceiling light", "◓", "lighting"], ["floor-lamp", "Floor lamp", "♧", "lighting"],
  ["table-lamp", "Table lamp", "♧", "lighting"], ["wall-light", "Wall light", "◖", "lighting"], ["led-strip", "LED strip", "⋯", "lighting"],
  ["spotlight", "Spotlight", "◒", "lighting"], ["chandelier", "Chandelier", "✣", "lighting"], ["pendant-light", "Pendant light", "◉", "lighting"],
  ["outdoor-light", "Outdoor light", "☼", "lighting"], ["night-light", "Night light", "☾", "lighting"], ["desk-lamp", "Desk lamp", "⌁", "lighting"],
  ["fan", "Fan", "⌁", "air"], ["ceiling-fan", "Ceiling fan", "✣", "air"], ["desk-fan", "Desk fan", "⊛", "air"],
  ["ventilation", "Ventilation", "≋", "air"], ["air-purifier", "Air purifier", "≋", "air"], ["humidifier", "Humidifier", "♨", "air"],
  ["dehumidifier", "Dehumidifier", "♨", "air"], ["extractor-fan", "Extractor fan", "⊛", "air"],
  ["power", "Power", "⏻", "power"], ["switch", "Switch", "◉", "power"], ["plug", "Plug", "⌑", "power"], ["socket", "Socket", "⊙", "power"],
  ["power-strip", "Power strip", "▭", "power"], ["battery", "Battery", "▯", "power"], ["solar", "Solar", "☼", "power"],
  ["energy", "Energy", "ϟ", "power"], ["meter", "Meter", "◴", "power"], ["ups", "UPS", "▣", "power"],
  ["curtains", "Curtains", "▥", "covers"], ["cover", "Cover (legacy)", "▥", "covers"], ["blinds", "Blinds", "▤", "covers"],
  ["shutter", "Shutter", "▦", "covers"], ["garage", "Garage", "▣", "covers"], ["awning", "Awning", "◩", "covers"],
  ["window", "Window", "▢", "covers"], ["door", "Door", "▯", "covers"], ["skylight", "Skylight", "◇", "covers"],
  ["radiator", "Radiator", "▥", "climate"], ["air-conditioner", "Air conditioner", "▭", "climate"], ["fireplace", "Fireplace", "♨", "climate"],
  ["thermostat", "Thermostat", "◉", "climate"], ["heater", "Heater", "♨", "climate"], ["boiler", "Boiler", "◍", "climate"],
  ["temperature", "Temperature", "♨", "climate"], ["snowflake", "Cooling", "❄", "climate"],
  ["lock", "Lock", "▱", "security"], ["unlock", "Unlock", "▱", "security"], ["gate", "Gate", "╫", "security"],
  ["alarm", "Alarm", "△", "security"], ["shield", "Security", "◇", "security"], ["camera", "Camera", "◉", "security"],
  ["motion", "Motion", "◌", "security"], ["presence", "Presence", "●", "security"], ["bell", "Doorbell", "♢", "security"],
  ["kitchen", "Kitchen", "⌂", "appliances"], ["oven", "Oven", "▣", "appliances"], ["microwave", "Microwave", "▣", "appliances"],
  ["fridge", "Refrigerator", "▯", "appliances"], ["dishwasher", "Dishwasher", "▤", "appliances"], ["washing-machine", "Washing machine", "◉", "appliances"],
  ["dryer", "Dryer", "◉", "appliances"], ["coffee", "Coffee maker", "♨", "appliances"], ["kettle", "Kettle", "♨", "appliances"],
  ["vacuum", "Vacuum", "◉", "cleaning"], ["robot-vacuum", "Robot vacuum", "◉", "cleaning"], ["broom", "Broom", "╱", "cleaning"],
  ["pump", "Pump", "⊕", "water"], ["water", "Water", "●", "water"], ["faucet", "Faucet", "⌐", "water"],
  ["sprinkler", "Sprinkler", "✣", "water"], ["pool", "Pool", "≈", "water"], ["shower", "Shower", "⋰", "water"],
  ["speaker", "Speaker", "◖", "media"], ["television", "Television", "▣", "media"], ["music", "Music", "♪", "media"],
  ["radio", "Radio", "▤", "media"], ["gamepad", "Game console", "✣", "media"], ["projector", "Projector", "◉", "media"],
  ["bedroom", "Bedroom", "▰", "rooms"], ["bathroom", "Bathroom", "▱", "rooms"], ["office", "Office", "▣", "rooms"],
  ["garden", "Garden", "♧", "rooms"], ["balcony", "Balcony", "▥", "rooms"], ["stairs", "Stairs", "▟", "rooms"],
];

class NSPanelCompanionPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    // − / + on number boxes: once here, since the shadow root outlives every render.
    // A press steps once; held, it repeats after a pause, as on the heating pages.
    this.shadowRoot.addEventListener("pointerdown", (event) => this.holdStart(event));
    // The press is handled on pointerdown; the click that follows would reach
    // the box through its <label>, focus it and raise a phone's keyboard.
    this.shadowRoot.addEventListener("click", (event) => {
      if (event.target.closest?.(".stp > .sb")) event.preventDefault();
    });
    // What "unsaved" means here is "touched", not "differs": a field typed
    // back to its old value still counts. Saying so is honest and cheap;
    // diffing every control against the layout is neither. Added once, here:
    // the shadow root outlives every render, and bind() runs on each.
    this.shadowRoot.addEventListener("input", (event) => {
      const target = event.target;
      if (!this.editor || !target?.dataset) return;
      const field = target.dataset.widgetField
        ? `${target.dataset.pageId}.${target.dataset.widgetIndex}.${target.dataset.widgetField}`
        : target.dataset.pageTitle !== undefined ? `page ${target.dataset.pageTitle} title`
          : target.name || target.id;
      if (!field) return;
      this.markDirty(field);
      if (this.editor.problem?.field === field) {
        this.editor.problem = null;
        target.closest(".stp")?.classList.remove("err");
      }
      if (target.type === "number") this.markStepperEnds(target);
      this.refreshSaveBar();
    });
    for (const type of ["pointerup", "pointercancel", "pointerleave"]) {
      this.shadowRoot.addEventListener(type, () => this.holdStop(), true);
    }
    this.panels = [];
    this.pairings = [];
    this.panelFinderOpen = false;
    this.pairingSelection = null;
    this.discoveredPanels = [];
    this.passivePanelDiscovery = false;
    this.scrypted = { discovered: [], paired: [] };
    this.updater = { paired: null };
    this._autopairTried = false;
    this.adbDevices = [];
    this.updaterMessage = "";
    this.scryptedDoorbells = [];
    this.loading = true;
    this.busy = false;
    this.error = "";
    this.token = null;
    this.editor = null;
    this.workspaceTab = "general";
    /** Which top-level screen is showing: "home" or "integrations". */
    this.view = window.location.hash === "#integrations" ? "integrations" : "home";
    this.routeHandler = () => {
      if (this.panelFinderOpen && history.state?.nspanelDialog !== this.finderStep) {
        this.panelFinderOpen = false;
        this.pairingSelection = null;
        this.discoveredPanels = [];
        this.render();
        return;
      }
      this.restoreWorkspaceRoute();
    };
    this.outsidePickerHandler = (event) => {
      const activePicker = event.composedPath().find((node) => node?.classList?.contains("entity-picker"));
      this.shadowRoot.querySelectorAll(".entity-results:not([hidden])").forEach((results) => {
        if (!activePicker || results.closest(".entity-picker") !== activePicker) results.hidden = true;
      });
    };
  }

  set hass(value) {
    this._hass = value;
    if (this.isConnected && !this.loaded) this.loadPanels();
  }

  set narrow(value) { this.toggleAttribute("narrow", Boolean(value)); }
  set panel(value) { this._panel = value; }

  connectedCallback() {
    installFonts();
    window.addEventListener("hashchange", this.routeHandler);
    window.addEventListener("popstate", this.routeHandler);
    document.addEventListener("pointerdown", this.outsidePickerHandler, true);
    this.render();
    if (this._hass && !this.loaded) this.loadPanels();
    this.refreshTimer = setInterval(() => {
      const dialogOpen = this.editor || this.token || this.panelFinderOpen;
      if (!this.loading && !this.busy && !dialogOpen) this.loadPanels();
    }, 15000);
  }

  disconnectedCallback() {
    window.removeEventListener("hashchange", this.routeHandler);
    window.removeEventListener("popstate", this.routeHandler);
    document.removeEventListener("pointerdown", this.outsidePickerHandler, true);
    clearInterval(this.refreshTimer); clearInterval(this.finderTimer);
  }

  workspaceRoute(panelId, tab = "general", pageId = null) {
    const base = `#panel/${encodeURIComponent(panelId)}/${encodeURIComponent(tab)}`;
    return pageId ? `${base}/${encodeURIComponent(pageId)}` : base;
  }

  parsedWorkspaceRoute() {
    const match = window.location.hash.match(/^#panel\/([^/]+)(?:\/([^/]+))?(?:\/([^/]+))?$/);
    if (!match) return null;
    const tabs = new Set(["general", "pages", "doorbell", "intercom", "notifications", "diagnostics"]);
    let tab = decodeURIComponent(match[2] || "general");
    // Advanced was folded into diagnostics, so a link someone kept still
    // lands where its contents went rather than silently on General.
    if (tab === "advanced") tab = "diagnostics";
    return { panelId: decodeURIComponent(match[1]), tab: tabs.has(tab) ? tab : "general", pageId: match[3] ? decodeURIComponent(match[3]) : null };
  }

  async restoreWorkspaceRoute() {
    // Integrations is a route rather than a section on home, so it survives a
    // refresh and can be linked to — §10: anything with a list is a route.
    const integrations = window.location.hash === "#integrations";
    if (integrations !== (this.view === "integrations")) {
      this.view = integrations ? "integrations" : "home";
      if (integrations && this.editor) this.editor = null;
      this.render();
      if (integrations) return;
    }
    const route = this.parsedWorkspaceRoute();
    if (!route) {
      if (this.editor) { this.editor = null; this.render(); }
      return;
    }
    if (!this.loaded) return;
    if (this.editor?.panel.panel_id === route.panelId) {
      this.editor.activePageId = route.tab === "pages"
        ? route.pageId || this.editor.draftPages[0]?.id || null
        : null;
      this.selectWorkspaceTab(route.tab, false);
      this.render();
      return;
    }
    if (this.panels.some((panel) => panel.panel_id === route.panelId)) {
      await this.editPanel(route.panelId, route.tab, false, route.pageId);
      if (route.tab === "pages" && !this.editor?.activePageId && this.editor?.draftPages?.length) {
        this.editor.activePageId = this.editor.draftPages[0].id;
        this.render();
      }
    } else {
      history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    }
  }

  selectWorkspaceTab(tab, updateRoute = true) {
    this.workspaceTab = tab;
    if (tab === "pages" && this.editor && !this.editor.activePageId && this.editor.draftPages.length) {
      this.editor.activePageId = this.editor.draftPages[0].id;
      this.editor.selectedWidgetIndex = null;
      if (updateRoute) history.pushState(null, "", this.workspaceRoute(this.editor.panel.panel_id, tab));
      this.render();
      return;
    }
    if (tab !== "pages" && this.editor?.activePageId) {
      this.editor.activePageId = null;
      this.render();
    }
    this.shadowRoot.querySelectorAll("[data-workspace-tab]").forEach((button) =>
      button.classList.toggle("active", button.dataset.workspaceTab === tab));
    this.shadowRoot.querySelectorAll("[data-workspace-panel]").forEach((panel) =>
      panel.toggleAttribute("hidden", panel.dataset.workspacePanel !== tab));
    if (updateRoute && this.editor) history.pushState(null, "", this.workspaceRoute(this.editor.panel.panel_id, tab));
  }

  closeWorkspace() {
    this.editor = null;
    history.pushState(null, "", `${window.location.pathname}${window.location.search}`);
    this.render();
  }

  async call(message) {
    if (!this._hass) throw new Error("Home Assistant is not ready");
    return this._hass.connection.sendMessagePromise(message);
  }

  async loadPanels() {
    this.loading = true;
    this.error = "";
    this.render();
    try {
      [this.panels, this.scrypted, this.updater, this.talkback] = await Promise.all([
        this.call({ type: "nspanel_companion/panels/list" }),
        this.call({ type: "nspanel_companion/scrypted/list" }),
        this.call({ type: "nspanel_companion/updater/status" }),
        this.call({ type: "nspanel_companion/talkback/status" }),
      ]);
      this.loaded = true;
      await this.autopairUpdater();
      await this.autopairTalkback();
    } catch (error) {
      this.error = error?.message || "Unable to load panels";
    } finally {
      this.loading = false;
      this.render();
      await this.restoreWorkspaceRoute();
    }
  }

  async openPanelFinder() {
    // A step in the history, so the phone's Back closes the dialog. On a
    // phone it covers the whole screen, Home Assistant's own header
    // included, and Back was the only way out anyone would try.
    // Tagged with this opening, because a browser keeps history.state across
    // a reload: an untagged step left from before it read as "the finder is
    // still on top" and took a second ✕ to get past.
    if (!this.panelFinderOpen) {
      this.finderStep = `finder-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      history.pushState({ nspanelDialog: this.finderStep }, "");
    }
    this.panelFinderOpen = true;
    this.pairingSelection = null;
    this.discoveredPanels = [];
    this.render();
    await this.scanPanels();
  }

  closePanelFinder() {
    // Undo the step it added; popstate then closes it here.
    if (this.finderStep && history.state?.nspanelDialog === this.finderStep) { history.back(); return; }
    this.panelFinderOpen = false;
    this.pairingSelection = null;
    this.discoveredPanels = [];
    this.render();
  }

  async loadPairings() {
    if (!this.panelFinderOpen) return;
    try {
      this.pairings = await this.call({ type: "nspanel_companion/pairings/list" });
      if (this.pairingSelection) {
        this.pairingSelection = this.pairings.find((item) => item.request_id === this.pairingSelection.request_id) || null;
      }
      this.error = "";
    } catch (error) { this.error = error?.message || "Unable to find panels"; }
    this.render();
  }

  async scanPanels() {
    this.busy = true; this.error = ""; this.render();
    try {
      const result = await this.call({ type: "nspanel_companion/panels/discovery/scan" });
      this.discoveredPanels = result.panels || [];
      this.passivePanelDiscovery = Boolean(result.passive);
    } catch (error) { this.error = error?.message || "Unable to scan for panels"; }
    finally { this.busy = false; this.render(); }
  }

  async connectDiscoveredPanel(panel) {
    this.busy = true; this.error = ""; this.render();
    try {
      this.pairingSelection = await this.call({
        type: "nspanel_companion/panels/discovery/connect",
        device_id: panel.id,
        base_url: panel.base_url,
      });
    } catch (error) { this.error = error?.message || "Unable to contact panel"; }
    finally { this.busy = false; this.render(); }
  }

  async setPassivePanelDiscovery(enabled) {
    this.busy = true; this.render();
    try {
      const result = await this.call({ type: "nspanel_companion/panels/discovery/settings", passive: enabled });
      this.passivePanelDiscovery = Boolean(result.passive);
    } catch (error) { this.error = error?.message || "Unable to update discovery setting"; }
    finally { this.busy = false; this.render(); }
  }

  async registerPanel(form) {
    const values = new FormData(form);
    this.busy = true;
    this.error = "";
    this.render();
    try {
      const result = await this.call({
        type: "nspanel_companion/panels/register",
        name: String(values.get("name") || "").trim(),
        device_id: String(values.get("device_id") || "").trim(),
      });
      this.token = { panel: result.panel, value: result.token, title: "Panel registered" };
      await this.loadPanels();
    } catch (error) {
      this.error = error?.message || "Unable to register panel";
    } finally {
      this.busy = false;
      this.render();
    }
  }

  async approvePairing(form) {
    const values = new FormData(form);
    const requestId = String(values.get("request_id") || "");
    this.busy = true;
    this.error = "";
    this.render();
    try {
      await this.call({
        type: "nspanel_companion/pairings/approve",
        request_id: requestId,
        code: String(values.get("code") || ""),
      });
      // Take back the history step the dialog added, so Back does not land on it.
      if (this.finderStep && history.state?.nspanelDialog === this.finderStep) history.back();
      this.panelFinderOpen = false;
      this.pairingSelection = null;
      this.discoveredPanels = [];
      await this.loadPanels();
    } catch (error) {
      this.error = error?.message || "Unable to approve pairing";
    } finally {
      this.busy = false;
      this.render();
    }
  }

  async revokePanel(panelId) {
    if (!confirm("Remove and unpair this panel? It will erase its saved pairing and return to the setup screen.")) return;
    this.busy = true; this.error = ""; this.render();
    try {
      await this.call({ type: "nspanel_companion/panels/revoke", panel_id: panelId });
      this.editor = null;
      await this.loadPanels();
    } catch (error) { this.error = error?.message || "Unable to revoke token"; }
    finally { this.busy = false; this.render(); }
  }

  async editPanel(panelId, tab = "general", updateRoute = true, pageId = null) {
    this.busy = true; this.error = ""; this.render();
    try {
      const panel = this.panels.find((item) => item.panel_id === panelId);
      const layout = await this.call({ type: "nspanel_companion/layout/get", panel_id: panelId });
      const discoveredDoorbells = [];
      for (const bridge of this.scrypted.paired || []) {
        const items = await this.call({ type: "nspanel_companion/scrypted/doorbells", bridge_id: bridge.id });
        discoveredDoorbells.push(...items.map((item) => ({ ...item, bridge_id: bridge.id })));
      }
      this.scryptedDoorbells = [...new Map(discoveredDoorbells.map((item) => [`${item.bridge_id}|${item.id}`, item])).values()];
      this.workspaceTab = tab;
      const fallback = DEFAULT_LAYOUT(`panel-${Date.now()}`);
      this.editor = {
        panel,
        layout: layout || fallback,
        hasPublishedLayout: Boolean(layout),
        draftPages: structuredClone(layout?.pages || []),
        draftThemeMode: layout ? (layout.theme_mode || "light") : "inherit",
        activePageId: pageId,
      };
      if (updateRoute) history.pushState(null, "", this.workspaceRoute(panelId, tab));
    } catch (error) { this.error = error?.message || "Unable to open editor"; }
    finally { this.busy = false; this.render(); }
  }

  /**
   * The one write. §7: every field edits a draft and the bar publishes it.
   *
   * The name lives on the panel record and the rest lives in the layout, so
   * this is two calls; it is one button because that is one intention.
   */
  async saveWorkspace() {
    // Refuse at the field, before asking the server, as the heating pages do.
    this.editor.problem = this.findProblem();
    if (this.editor?.problem) {
      this.render();
      this.gotoProblem();
      return;
    }
    this.captureWorkspaceForm();
    const general = this.shadowRoot.querySelector("#panel-general");
    if (general) await this.renamePanel(general);
    if (!this.error) await this.saveEditor(this.shadowRoot.querySelector("#layout-editor"));
    if (!this.error) {
      this.editor.dirty = new Set();
      this.savedAt = Date.now();
      this.render();
      // "✓ Saved" for three seconds, then back to "No unsaved changes".
      clearTimeout(this.savedTimer);
      this.savedTimer = setTimeout(() => this.refreshSaveBar(), 3000);
    }
  }

  holdStart(event) {
    const button = event.target.closest?.(".stp > .sb");
    if (!button || button.hasAttribute("data-off")) return;
    event.preventDefault();
    const dir = Number(button.dataset.sb);
    this.holdStop();
    this.stepBy(button, dir);
    this.holdTimer = setTimeout(() => {
      this.holdTimer = setInterval(() => {
        if (!this.shadowRoot.contains(button) || button.hasAttribute("data-off")) return this.holdStop();
        this.stepBy(button, dir);
      }, 90);
    }, 450);
  }

  holdStop() {
    clearTimeout(this.holdTimer);
    clearInterval(this.holdTimer);
    this.holdTimer = null;
  }

  /** One press: the new value goes in as if typed, so the bar counts it. */
  stepBy(button, dir) {
    const input = button.parentElement.querySelector('input[type="number"]');
    if (!input || input.disabled || input.readOnly) return;
    const value = stepNumber(input.value, dir, {
      step: STEPS[input.name] || 1,
      min: parseNumber(input.getAttribute("min")),
      max: parseNumber(input.getAttribute("max")),
    });
    if (value == null) return;
    input.value = String(value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    this.markStepperEnds(input);
  }

  /** Grey out − at the bottom of the range and + at the top. */
  markStepperEnds(input) {
    const value = parseNumber(input.value);
    const min = parseNumber(input.getAttribute("min"));
    const max = parseNumber(input.getAttribute("max"));
    const [less, more] = input.parentElement?.querySelectorAll(":scope > .sb") || [];
    less?.toggleAttribute("data-off", value != null && min != null && value <= min);
    more?.toggleAttribute("data-off", value != null && max != null && value >= max);
  }

  /**
   * Keep room under the page while the phone's bottom save bar shows.
   *
   * A class on the element itself rather than a :has() selector on the bar:
   * WebKit — Safari, and Home Assistant's iOS app — did not re-match that
   * selector when the bar appeared in place, so the room came only with the
   * next full redraw and the last row sat under the bar until then.
   */
  markSaveRoom() {
    const bar = this.shadowRoot.querySelector(".save-bar");
    this.classList.toggle("save-room", Boolean(bar && !bar.classList.contains("idle")));
  }

  justSaved() {
    return Boolean(this.savedAt && Date.now() - this.savedAt < 3000 && !this.editor?.dirty?.size);
  }

  /** Every number box on screen, all tabs, checked against its own min and max. */
  findProblem() {
    return limitProblem([...this.shadowRoot.querySelectorAll('input[type="number"][name]')].map((input) => ({
      name: input.name,
      label: (input.closest("label")?.firstChild?.textContent || input.name).trim(),
      raw: input.value,
      min: input.getAttribute("min"),
      max: input.getAttribute("max"),
    })));
  }

  /** Open the problem's tab and put the cursor in its box. */
  gotoProblem() {
    const input = this.editor?.problem && this.shadowRoot.querySelector(`input[type="number"][name="${this.editor?.problem.field}"]`);
    if (!input) return;
    const tab = input.closest("[data-workspace-panel]")?.dataset.workspacePanel;
    if (tab && tab !== this.workspaceTab) this.selectWorkspaceTab(tab);
    input.closest(".stp")?.classList.add("err");
    input.closest("details")?.setAttribute("open", "");
    input.scrollIntoView({ block: "center", behavior: "smooth" });
    setTimeout(() => input.focus({ preventScroll: true }), 300);
  }

  /** Redraw only the bar's words and buttons, so the box being typed in keeps focus. */
  refreshSaveBar() {
    const state = this.shadowRoot.querySelector("#save-state");
    if (!state || !this.editor) return;
    const dirty = this.editor.dirty?.size || 0;
    const saved = this.justSaved();
    const problem = this.editor?.problem;
    state.outerHTML = saveStateHtml({ dirty, saved, problem });
    this.shadowRoot.querySelector(".save-bar")?.classList.toggle("idle", !dirty && !saved && !problem);
    this.markSaveRoom();
    this.shadowRoot.querySelectorAll("#save-workspace, #revert-workspace").forEach((button) => {
      button.disabled = this.busy || !dirty;
    });
  }

  async renamePanel(form) {
    const values = new FormData(form);
    const name = String(values.get("panel_name") || "").trim();
    const themeMode = String(values.get("theme_mode") || "light");
    const generalSettings = {
      default_page_return_seconds: numberField(values, "return_seconds", 60),
      keep_screen_on: values.get("keep_screen_on") === "on",
      screen_schedule_enabled: values.get("screen_schedule_enabled") === "on",
      screen_on_from: String(values.get("screen_on_from") || "07:00"),
      screen_on_to: String(values.get("screen_on_to") || "22:00"),
      brightness_enabled: values.get("brightness_enabled") === "on",
      brightness: numberField(values, "brightness", 60),
      dark_brightness: numberField(values, "dark_brightness", 15),
      dark_below: numberField(values, "dark_below", 3000),
      bright_above: numberField(values, "bright_above", 6000),
      light_settle_seconds: numberField(values, "light_settle_seconds", 10),
      show_clock: values.get("show_clock") === "on",
      show_mic_indicator: values.get("show_mic_indicator") === "on",
      mic_indicator_linger_seconds: numberField(values, "mic_indicator_linger_seconds", 15),
      nav_bar_mode: String(values.get("nav_bar_mode") || "listener"),
      hide_accessibility_button: values.get("hide_accessibility_button") === "on",
      wake_on_approach: values.get("wake_on_approach") === "on",
      show_outage_pill: values.get("show_outage_pill") === "on",
      wake_sensitivity: String(values.get("wake_sensitivity") || "medium"),
      screen_off_after_seconds: numberField(values, "screen_off_after_seconds", 30),
      wifi_reconnect_enabled: values.get("wifi_reconnect_enabled") === "on",
      wifi_reconnect_below_dbm: numberField(values, "wifi_reconnect_below_dbm", -70),
      wifi_reconnect_every_minutes: numberField(values, "wifi_reconnect_every_minutes", 30),
      wifi_lost_reconnect: values.get("wifi_lost_reconnect") === "on",
      wifi_lost_every_minutes: numberField(values, "wifi_lost_every_minutes", 2),
      notifications: {
        doorbell: {
          sound: String(values.get("notify_doorbell_sound") || "off"),
          volume: numberField(values, "notify_doorbell_volume", 70),
          dnd: String(values.get("dnd_doorbell") || "ring"),
        },
        intercom: {
          sound: String(values.get("notify_intercom_sound") || "off"),
          volume: numberField(values, "notify_intercom_volume", 70),
          dnd: String(values.get("dnd_intercom") || "ring"),
        },
        normal: {
          sound: String(values.get("notify_normal_sound") || "off"),
          volume: numberField(values, "notify_normal_volume", 60),
          duration: numberField(values, "notify_normal_duration", 6),
          repeat_every: numberField(values, "notify_normal_repeat_every", 0),
          repeat_times: numberField(values, "notify_normal_repeat_times", 3),
          dnd: String(values.get("dnd_normal") || "silent"),
        },
        important: {
          sound: String(values.get("notify_important_sound") || "off"),
          volume: numberField(values, "notify_important_volume", 80),
          repeat_every: numberField(values, "notify_important_repeat_every", 0),
          repeat_times: numberField(values, "notify_important_repeat_times", 3),
        },
        question: {
          sound: String(values.get("notify_question_sound") || "off"),
          volume: numberField(values, "notify_question_volume", 80),
          repeat_every: numberField(values, "notify_question_repeat_every", 0),
          repeat_times: numberField(values, "notify_question_repeat_times", 3),
          dnd: String(values.get("dnd_question") || "ring"),
        },
        dnd: {
          enabled: values.get("dnd_enabled") === "on",
          from: String(values.get("dnd_from") || "22:00"),
          to: String(values.get("dnd_to") || "07:00"),
        },
        idle_close: values.get("notify_idle_close") === "on",
        idle_close_seconds: Number(values.get("notify_idle_close_seconds") || 60),
        sync: values.get("notify_sync") === "on",
      },
      intercom: {
        enabled: values.get("intercom_enabled") === "on",
        noise_suppression: values.get("intercom_noise_suppression") === "on",
        auto_gain: values.get("intercom_auto_gain") === "on",
        auto_answer: values.get("intercom_auto_answer") === "on",
        auto_answer_linger_seconds: numberField(values, "intercom_auto_answer_linger", 10),
        auto_answer_max_seconds: numberField(values, "intercom_auto_answer_max", 60),
      },
    };
    if (!name || !this.editor) return;
    this.busy = true; this.error = "";
    try {
      const panel = await this.call({
        type: "nspanel_companion/panels/rename",
        panel_id: this.editor.panel.panel_id,
        name,
      });
      this.editor.panel = panel;
      this.panels = this.panels.map((item) => item.panel_id === panel.panel_id ? panel : item);
      this.editor.draftThemeMode = themeMode;
      if (this.editor.hasPublishedLayout) {
        const themeLayout = {
          ...structuredClone(this.editor.layout),
          ...generalSettings,
          revision: `general-${Date.now()}`,
          theme_mode: themeMode,
          theme_dark: themeMode === "dark" || themeMode === "inherit" && Boolean(this._hass?.themes?.darkMode),
        };
        await this.call({ type: "nspanel_companion/layout/set", panel_id: panel.panel_id, layout: themeLayout });
        this.editor.layout = themeLayout;
      } else {
        this.editor.layout = { ...this.editor.layout, ...generalSettings, theme_mode: themeMode };
      }
      this.render();
    } catch (error) {
      this.error = error?.message || "Unable to rename panel";
      this.render();
    } finally { this.busy = false; this.render(); }
  }

  /**
   * Play the chosen sound, as the panel would.
   *
   * One at a time: pressing play on the doorbell while the intercom's ring
   * is still going would tell you nothing about either. The volume beside
   * the picker is applied, so this is the panel's setting rather than a
   * generic preview — allowing for the panel's own speaker, which is smaller
   * than anything this is being auditioned on.
   */
  previewSound(button) {
    const { sound, volume } = this.soundBeside(button);
    this.soundPreview?.pause();
    if (!sound || sound === "off") return;
    const audio = new Audio(`${SOUND_BASE}/${sound}.mp3`);
    audio.volume = Math.min(1, Math.max(0, volume / 100));
    this.soundPreview = audio;
    audio.play().catch(() => { this.error = "The browser would not play the sound."; this.render(); });
  }

  /** The picker and volume beside a sound button, whichever button it is. */
  soundBeside(button) {
    // The button's own row, and nothing wider: the label's parent is the
    // whole section on the Notifications tab, and its first picker is the
    // doorbell's, which every row's buttons then played.
    const select = button.closest(".sound-row")?.querySelector("[data-sound-select]");
    const volume = Number(
      button.closest("label")?.nextElementSibling?.querySelector("[data-sound-volume]")?.value ?? 70,
    );
    return { sound: select?.value, volume };
  }

  /**
   * Play the chosen sound once on the panel's own speaker.
   *
   * Before publishing, so a choice can be heard where it will be heard: the
   * panel's speaker is smaller than anything the editor is opened on.
   */
  async playOnPanel(button) {
    const { sound, volume } = this.soundBeside(button);
    if (!sound || sound === "off" || !this.editor) return;
    button.disabled = true;
    try {
      await this.call({
        type: "nspanel_companion/notifications/play",
        panel_id: this.editor.panel.panel_id,
        sound,
        volume: Math.min(100, Math.max(0, Math.round(volume))),
      });
      this.notificationTestMessage = "";
    } catch (error) {
      this.notificationTestMessage = error?.message || "The panel could not play the sound.";
      this.render();
    } finally { button.disabled = false; }
  }

  /** One kind of alert, sent to this panel through the real path. */
  async testNotification(kind) {
    if (this.busy || !this.editor) return;
    this.busy = true;
    this.notificationTestMessage = "";
    this.render();
    try {
      const result = await this.call({
        type: "nspanel_companion/notifications/test",
        panel_id: this.editor.panel.panel_id,
        kind,
      });
      const quiet = {
        silent: "Quiet hours are on now, so the panel shows it without a sound.",
        suppress: "Quiet hours are on now, so the panel only adds it to its list.",
      }[result.behaviour];
      this.notificationTestMessage = kind === "important" && result.quiet_hours
        ? "Sent. Quiet hours are on now, but important notifications ring anyway."
        : kind === "question" && result.quiet_hours && result.behaviour === "ring"
          ? "Sent. Quiet hours are on now, but questions are set to ring anyway."
          : `Sent to the panel.${result.quiet_hours && quiet ? ` ${quiet}` : ""}`;
    } catch (error) {
      this.notificationTestMessage = error?.message || "The test could not be sent.";
    } finally { this.busy = false; this.render(); }
  }

  async restartPanel(device = false) {
    if (!this.editor) return;
    if (device && !confirm("Reboot the panel? It will be unavailable for about a minute.")) return;
    this.busy = true; this.error = "";
    try {
      const result = await this.call({
        type: "nspanel_companion/panels/restart",
        panel_id: this.editor.panel.panel_id,
        // The updater knows the panel by address; without one it can only
        // be reached down its own socket.
        address: String(this.editor.panel.address || ""),
        device,
      });
      this.error = device
        ? "Rebooting the panel; it will be back in about a minute."
        : result?.via === "updater"
          ? "Restarted over ADB; the panel was not connected."
          : "Restart sent to the panel.";
    } catch (error) {
      this.error = error?.message || "Unable to restart the panel";
    } finally { this.busy = false; this.render(); }
  }

  /**
   * Remember the settings forms, because the page editor does not render them.
   *
   * §7 says the save bar is the only thing that writes, and it is present on
   * every workspace screen — but the doorbell and dashboard fields only exist
   * on their own tabs. Without this, Save from the page editor found no form
   * and quietly did nothing.
   *
   * Checkbox semantics are FormData's: an unticked box is absent, not false.
   */
  captureWorkspaceForm() {
    if (!this.editor) return;
    const form = this.shadowRoot.querySelector("#layout-editor");
    if (!form) return;
    const values = {};
    new FormData(form).forEach((value, key) => { values[key] = value; });
    this.editor.formValues = values;
    const general = this.shadowRoot.querySelector("#panel-general");
    if (general) {
      const named = new FormData(general);
      named.forEach((value, key) => { values[key] = value; });
      this.editor.panelName = String(named.get("panel_name") || this.editor.panel.name);
    }
  }

  syncPageDraftFromDom() {
    if (!this.editor) return;
    this.captureWorkspaceForm();
    this.shadowRoot.querySelectorAll("[data-page-title]").forEach((input) => {
      const index = Number(input.dataset.pageTitle);
      if (this.editor.draftPages[index]) this.editor.draftPages[index].title = input.value.trim();
    });
    // Mode checkboxes are a group rather than a field: the widget records
    // the ticked ones as a list, so the list is cleared once per group and
    // then filled, instead of each box overwriting the last.
    const startedGroups = new Set();
    this.shadowRoot.querySelectorAll("[data-mode-value]").forEach((input) => {
      const page = this.editor.draftPages.find((item) => item.id === input.dataset.pageId);
      const widget = page?.widgets?.[Number(input.dataset.widgetIndex)];
      if (!widget) return;
      const field = input.dataset.widgetField;
      const key = `${input.dataset.pageId}|${input.dataset.widgetIndex}|${field}`;
      if (!startedGroups.has(key)) { widget[field] = []; startedGroups.add(key); }
      if (input.checked) widget[field].push(input.dataset.modeValue);
    });
    this.shadowRoot.querySelectorAll("[data-widget-field]").forEach((input) => {
      if (input.type === "radio" && !input.checked) return;
      if (input.dataset.modeValue !== undefined) return;
      const page = this.editor.draftPages.find((item) => item.id === input.dataset.pageId);
      const widget = page?.widgets?.[Number(input.dataset.widgetIndex)];
      if (!widget) return;
      const field = input.dataset.widgetField;
      const value = input.type === "checkbox" ? input.checked : input.value.trim();
      if (field === "scrypted_source") {
        const [bridgeId, ...cameraParts] = String(value).split("|");
        widget.scrypted_bridge_id = value ? bridgeId : "";
        widget.scrypted_camera_id = value ? cameraParts.join("|") : "";
        return;
      }
      if (field === "timer_presets") {
        widget.timer_presets = String(value).split(",").map((item) => Number(item.trim())).filter((item) => Number.isFinite(item) && item > 0).slice(0, 4);
        return;
      }
      if (input.type === "checkbox") widget[field] = value;
      else if (value) widget[field] = field === "forecast_days" ? Number(value) : value;
      else delete widget[field];
    });
    // After the fields, not during them: the entity is one input among many
    // and the control options come after it in the form, so stripping them
    // as the entity was read only let the next input put them back.
    this.editor.draftPages.forEach((page) => (page.widgets || []).forEach(normalizeTile));
  }

  /**
   * Keep the draft in step with the fields as they are typed.
   *
   * It used to redraw a skinned preview beside the form as well. The board
   * replaced that, and the board is not redrawn on every keystroke: doing so
   * would take the focus out of the field being typed into. It catches up on
   * the next selection, which is when it is looked at.
   */
  refreshPagePreview() {
    this.syncPageDraftFromDom();
  }

  pageIdFor(title) {
    const base = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "").slice(0, 28) || "page";
    const used = new Set(this.editor.draftPages.map((page) => page.id));
    if (!used.has(base)) return base;
    for (let number = 2; number < 100; number += 1) {
      const candidate = `${base.slice(0, 29)}-${number}`;
      if (!used.has(candidate)) return candidate;
    }
    return `page-${Date.now().toString(36)}`.slice(0, 32);
  }

  addDraftPage() {
    if (!this.editor || this.editor.draftPages.length >= 8) return;
    this.syncPageDraftFromDom();
    // The empty state asks for a name before there is anywhere to put one.
    // The rail's ＋ has no field — the page is created and its title is
    // edited in the inspector, which is where every other page property is.
    const input = this.shadowRoot.querySelector("#new-page-title");
    const typed = String(input?.value || "").trim();
    if (input && !typed) { input.focus(); return; }
    const title = typed || "New page";
    const page = { id: this.pageIdFor(title), title: title.slice(0, 48), widgets: [] };
    this.editor.draftPages.push(page);
    this.markDirty("pages");
    this.editor.activePageId = page.id;
    this.editor.selectedWidgetIndex = null;
    // What a page shows is the first thing to decide about it, so the picker
    // is open on arrival rather than behind a slot.
    this.editor.adding = page.id;
    history.pushState(null, "", this.workspaceRoute(this.editor.panel.panel_id, "pages", page.id));
    this.error = "";
    this.render();
  }

  updateDraftPage(index, action) {
    if (!this.editor?.draftPages[index]) return;
    this.syncPageDraftFromDom();
    const pages = this.editor.draftPages;
    const current = pages[index];
    if (action === "up" && index > 0) [pages[index - 1], pages[index]] = [pages[index], pages[index - 1]];
    if (action === "down" && index < pages.length - 1) [pages[index + 1], pages[index]] = [pages[index], pages[index + 1]];
    if (action === "duplicate" && pages.length < 8) {
      const copy = structuredClone(current);
      copy.id = this.pageIdFor(`${current.title} copy`);
      copy.title = `${current.title} copy`.slice(0, 48);
      pages.splice(index + 1, 0, copy);
      this.editor.activePageId = copy.id;
      history.pushState(null, "", this.workspaceRoute(this.editor.panel.panel_id, "pages", copy.id));
    }
    if (action === "delete") {
      pages.splice(index, 1);
      if (this.editor.activePageId === current.id) this.editor.activePageId = pages[index]?.id || pages[index - 1]?.id || null;
    }
    this.markDirty(action === "up" || action === "down" ? "page order" : "pages");
    this.render();
  }

  selectDraftPage(pageId) {
    this.syncPageDraftFromDom();
    this.editor.activePageId = pageId;
    this.editor.selectedWidgetIndex = null;
    history.pushState(null, "", this.workspaceRoute(this.editor.panel.panel_id, "pages", pageId));
    this.render();
  }

  /** The types that take the whole 480 × 480, so a page holds exactly one. */
  static fullScreenTypes = ["thermostat", "weather", "camera", "history", "intercom", "power"];

  /** What a tile may point at. The domain decides which kind of tile it is. */
  static TILE_DOMAINS = ["light", "fan", "switch", "input_boolean", "cover",
    "scene", "script", "automation", "sensor", "binary_sensor"];

  /** A tile of a reading is a different widget type from a tile of a control. */
  static tileTypeFor(entityId) {
    return ["sensor", "binary_sensor"].includes(String(entityId).split(".")[0])
      ? "sensor" : "entity_button";
  }

  widgetTemplate(type) {
    if (type === "weather") return { type, forecast_days: 5, show_hourly: true };
    if (type === "entity_button") return { type, icon: "auto", show_timer: true, show_schedule: true, timer_presets: [5, 15, 30, 60], card_tap: false, show_fan_speed: false };
    if (type === "camera") return { type, incoming_audio: false, show_intercom: false };
    if (type === "history") return { type, history_range: "24h" };
    return { type };
  }

  /** Show the type picker in the inspector, for the next empty slot. */
  openAddComponent(pageId) {
    if (!this.editor) return;
    this.editor.adding = pageId;
    this.editor.selectedWidgetIndex = null;
    this.render();
  }

  addDraftWidget(pageId, type) {
    this.syncPageDraftFromDom();
    const page = this.editor?.draftPages.find((item) => item.id === pageId);
    if (!page || !type || page.widgets.length >= 12) return;
    if (!NSPanelCompanionPanel.fullScreenTypes.includes(type) && page.widgets.length >= 4) {
      this.error = "A page shows at most four tiles.";
      this.render();
      return;
    }
    const full = NSPanelCompanionPanel.fullScreenTypes;
    const isFullScreen = full.includes(type);
    if ((isFullScreen && page.widgets.length) || (!isFullScreen && page.widgets.some((item) => full.includes(item.type)))) {
      this.error = "Thermostat, weather, camera, history, power and intercom use the full panel screen. Put each on its own page.";
      this.render();
      return;
    }
    page.widgets.push(this.widgetTemplate(type));
    this.markDirty(`${pageId} slots`);
    // A component is not finished when it is chosen — it still needs its
    // entity. Land on its form rather than on the page's.
    this.editor.adding = null;
    this.editor.selectedWidgetIndex = page.widgets.length - 1;
    this.error = "";
    this.render();
  }

  updateDraftWidget(pageId, index, action) {
    this.syncPageDraftFromDom();
    const page = this.editor?.draftPages.find((item) => item.id === pageId);
    if (!page?.widgets?.[index]) return;
    if (action === "delete") { page.widgets.splice(index, 1); this.markDirty(`${pageId} slots`); }
    this.render();
  }

  moveDraftWidget(pageId, from, to) {
    if (from === to || from < 0 || to < 0) return;
    this.syncPageDraftFromDom();
    const widgets = this.editor?.draftPages.find((item) => item.id === pageId)?.widgets;
    if (!widgets?.[from] || !widgets?.[to]) return;
    const [widget] = widgets.splice(from, 1);
    widgets.splice(to, 0, widget);
    this.markDirty(`${pageId} slots`);
    this.render();
  }

  /**
   * Record a change the save bar cannot see.
   *
   * The bar counts `input` events with a name, which covers the settings
   * forms and nothing else: reordering pages, adding or removing one, and
   * every edit inside a slot all changed the draft silently, so the bar said
   * "No unsaved changes" over a page of them and Revert had nothing to undo.
   * The key is what changed, so ticking one box twice is still one change.
   */
  markDirty(key) {
    if (!this.editor) return;
    this.editor.dirty = this.editor.dirty || new Set();
    this.editor.dirty.add(key);
  }

  moveDraftPage(from, to) {
    if (!this.editor || from === to || from < 0 || to < 0) return;
    this.syncPageDraftFromDom();
    const pages = this.editor.draftPages;
    const [page] = pages.splice(from, 1);
    pages.splice(to, 0, page);
    this.markDirty("page order");
    this.render();
  }

  /**
   * Re-read the panel list without disturbing what is open.
   *
   * loadPanels() renders a loading state and then restores the route, which
   * is right on a cold start and wrong after a save: it flashes home on the
   * way back to where you already were.
   */
  async refreshPanelList() {
    this.panels = await this.call({ type: "nspanel_companion/panels/list" });
    if (this.editor) {
      const fresh = this.panels.find((panel) => panel.panel_id === this.editor.panel.panel_id);
      if (fresh) this.editor.panel = fresh;
    }
  }

  async saveEditor(form) {
    this.syncPageDraftFromDom();
    // The doorbell block below is built entirely from these values, so an
    // empty set would publish an empty doorbell. That happens when someone
    // opens the page editor directly and never renders the doorbell tab —
    // in which case they cannot have edited it, and the published layout
    // keeps what it already had.
    const captured = form ? null : this.editor?.formValues;
    const untouched = !form && !captured;
    const values = form
      ? new FormData(form)
      : new Map(Object.entries(captured || {}));
    const scryptedDoorbell = String(values.get("scrypted_doorbell") || "");
    const [scryptedBridgeId, ...scryptedDeviceParts] = scryptedDoorbell.split("|");
    const scryptedDoorbellId = scryptedDoorbell ? scryptedDeviceParts.join("|") : "";
    const pages = structuredClone(this.editor.draftPages);
    if (!pages.length) {
      this.error = "Create at least one page before publishing.";
      this.render();
      this.selectWorkspaceTab("pages", false);
      return;
    }
    if (pages.some((page) => !page.title || !(page.widgets || []).length)) {
      this.error = "Every page needs a name and at least one component before publishing.";
      this.render();
      this.selectWorkspaceTab("pages", false);
      return;
    }
    if (pages.some((page) => page.widgets.some((widget) => ["controls", "entity_button"].includes(widget.type)) && page.widgets.length > 4)) {
      this.error = "A controls page supports at most four controls.";
      this.render();
      this.selectWorkspaceTab("pages", false);
      return;
    }
    if (pages.some((page) => page.widgets.some((widget) => ["entity_button", "sensor", "thermostat", "weather"].includes(widget.type) && !widget.entity_id))) {
      this.error = "Select a Home Assistant entity for every component before publishing.";
      this.render();
      this.selectWorkspaceTab("pages", false);
      return;
    }
    if (pages.some((page) => page.widgets.some((widget) => widget.type === "camera" && (!widget.scrypted_bridge_id || !widget.scrypted_camera_id)))) {
      this.error = "Select a Scrypted camera for every camera page before publishing.";
      this.render();
      this.selectWorkspaceTab("pages", false);
      return;
    }
    const defaultPageId = pages[0].id;
    const layout = {
      schema_version: 1,
      revision: `ui-${Date.now()}`,
      default_page_id: defaultPageId,
      default_page_return_seconds: Number(this.editor.layout.default_page_return_seconds ?? 60),
      weather_cache_max_age_minutes: 360,
      keep_screen_on: Boolean(this.editor.layout.keep_screen_on),
      screen_schedule_enabled: Boolean(this.editor.layout.screen_schedule_enabled),
      screen_on_from: String(this.editor.layout.screen_on_from || "07:00"),
      screen_on_to: String(this.editor.layout.screen_on_to || "22:00"),
      brightness_enabled: Boolean(this.editor.layout.brightness_enabled),
      brightness: Number(this.editor.layout.brightness ?? 60),
      dark_brightness: Number(this.editor.layout.dark_brightness ?? 15),
      dark_below: Number(this.editor.layout.dark_below ?? 3000),
      bright_above: Number(this.editor.layout.bright_above ?? 6000),
      light_settle_seconds: Number(this.editor.layout.light_settle_seconds ?? 10),
      show_clock: this.editor.layout.show_clock !== false,
      show_mic_indicator: this.editor.layout.show_mic_indicator !== false,
      mic_indicator_linger_seconds: Number(this.editor.layout.mic_indicator_linger_seconds ?? 15),
      nav_bar_mode: String(this.editor.layout.nav_bar_mode || "listener"),
      hide_accessibility_button: Boolean(this.editor.layout.hide_accessibility_button),
      wake_on_approach: Boolean(this.editor.layout.wake_on_approach),
      show_outage_pill: this.editor.layout.show_outage_pill !== false,
      wake_sensitivity: String(this.editor.layout.wake_sensitivity || "medium"),
      screen_off_after_seconds: Number(this.editor.layout.screen_off_after_seconds ?? 30),
      wifi_reconnect_enabled: Boolean(this.editor.layout.wifi_reconnect_enabled),
      wifi_reconnect_below_dbm: Number(this.editor.layout.wifi_reconnect_below_dbm ?? -70),
      wifi_reconnect_every_minutes: Number(this.editor.layout.wifi_reconnect_every_minutes ?? 30),
      wifi_lost_reconnect: this.editor.layout.wifi_lost_reconnect !== false,
      wifi_lost_every_minutes: Number(this.editor.layout.wifi_lost_every_minutes ?? 2),
      // The whole block: sending { enabled } alone reverted every other
      // intercom setting the general save had just written.
      intercom: structuredClone(this.editor.layout.intercom || { enabled: false }),
      ...(this.editor.layout.notifications
        ? { notifications: structuredClone(this.editor.layout.notifications) } : {}),
      theme_mode: this.editor.draftThemeMode,
      theme_dark: this.editor.draftThemeMode === "dark" || this.editor.draftThemeMode === "inherit" && Boolean(this._hass?.themes?.darkMode),
      pages,
      doorbell: untouched ? { ...(this.editor.layout.doorbell || {}) } : {
        enabled: values.get("doorbell_enabled") === "on",
        trigger_entity_id: String(values.get("doorbell_trigger") || ""),
        stream_base_url: String(values.get("stream_base_url") || "").trim(),
        stream_name: String(values.get("stream_name") || "").trim(),
        talkback_url: String(values.get("talkback_url") || "").trim(),
        talkback_key: String(values.get("talkback_key") || "").trim(),
        scrypted_bridge_id: scryptedDoorbell ? scryptedBridgeId : "",
        scrypted_doorbell_id: scryptedDoorbellId,
        quiet_mode: values.get("quiet_mode") === "on",
        talkback_gain: numberField(values, "talkback_gain", 100),
        auto_close_ms: Number(values.get("auto_close_seconds") || 60) * 1000,
        talk_extend_enabled: values.get("talk_extend_enabled") === "on",
        talk_extend_ms: Number(values.get("talk_extend_seconds") || 15) * 1000,
      },
    };
    this.busy = true; this.error = "";
    const saveButtons = [...(form ? form.querySelectorAll("button") : []),
      ...this.shadowRoot.querySelectorAll("#save-workspace, #revert-workspace")];
    saveButtons.forEach((button) => { button.disabled = true; });
    try {
      // One write. Publishing used to be followed by a second command that
      // re-fetched the Scrypted device and overwrote the talkback fields of
      // the layout just saved — a second revision for the panel to sync, and
      // a silent last-writer-wins between the form and the device. The
      // layout itself now says which device a doorbell uses, and the server
      // fills the credentials in as it saves.
      await this.call({
        type: "nspanel_companion/layout/set", panel_id: this.editor.panel.panel_id, layout,
      });
      // Publishing used to close the workspace and reload everything, which
      // is why the panel list flashed up before the route put the workspace
      // back. The save bar leaves you where you are (§7), so only the data
      // behind the screen is refreshed.
      // Read back what was stored rather than assuming the form was it. The
      // server fills a Scrypted doorbell's talkback credentials in as it
      // saves, so showing the submitted layout left those boxes displaying
      // whatever had been typed while storage held something else.
      this.editor.layout = await this.call({
        type: "nspanel_companion/layout/get", panel_id: this.editor.panel.panel_id,
      }) || layout;
      this.editor.dirty = new Set();
      await this.refreshPanelList();
    } catch (error) {
      this.editor.layout = layout;
      this.error = error?.message || "Unable to publish layout";
      alert(this.error);
    }
    finally {
      this.busy = false;
      saveButtons.forEach((button) => { button.disabled = false; });
      this.render();
    }
  }

  async pairScrypted(form) {
    const values = new FormData(form);
    this.busy = true; this.error = ""; this.render();
    try {
      await this.call({
        type: "nspanel_companion/scrypted/pair",
        base_url: String(values.get("base_url") || ""),
        code: String(values.get("code") || ""),
      });
      await this.loadPanels();
    } catch (error) { this.error = error?.message || "Unable to pair Scrypted"; }
    finally { this.busy = false; this.render(); }
  }

  async unpairScrypted(bridgeId, clearAssignments) {
    const message = clearAssignments
      ? "Unpair Scrypted and remove its video/talkback configuration from every panel?"
      : "Unpair Scrypted? Existing published panel doorbell settings will be preserved.";
    if (!confirm(message)) return;
    this.busy = true; this.error = ""; this.render();
    try {
      const result = await this.call({
        type: "nspanel_companion/scrypted/unpair",
        bridge_id: bridgeId,
        clear_assignments: clearAssignments,
      });
      await this.loadPanels();
      // The bridge is removed here even when Scrypted cannot be reached, so say
      // what is left behind rather than reporting a plain success.
      if (result?.warning) this.error = result.warning;
    } catch (error) { this.error = error?.message || "Unable to unpair Scrypted"; }
    finally { this.busy = false; this.render(); }
  }

  async pairUpdater(form) {
    const values = new FormData(form);
    this.busy = true; this.error = ""; this.render();
    try {
      await this.call({
        type: "nspanel_companion/updater/pair",
        base_url: String(values.get("base_url") || "").trim(),
        code: String(values.get("code") || "").trim(),
      });
      this.updater = await this.call({ type: "nspanel_companion/updater/status" });
    } catch (error) { this.error = error?.message || "Unable to pair updater"; }
    finally { this.busy = false; this.render(); }
  }

  async autopairUpdater() {
    // Installing the add-on is the request; connecting to it does not need a
    // second confirmation. Attempted once per session, and quietly: no add-on
    // installed is the normal case, not an error worth showing.
    if (this._autopairTried || this.updater?.paired) return;
    this._autopairTried = true;
    try {
      await this.call({ type: "nspanel_companion/updater/autopair" });
      this.updater = await this.call({ type: "nspanel_companion/updater/status" });
    } catch (error) {
      /* No updater on this host. The manual path stays available. */
    }
  }

  async pairTalkback(form) {
      const values = new FormData(form);
      this.busy = true; this.error = ""; this.render();
      try {
        await this.call({
          type: "nspanel_companion/talkback/pair",
          base_url: String(values.get("base_url") || "").trim(),
          code: String(values.get("code") || "").trim(),
        });
        this.talkback = await this.call({ type: "nspanel_companion/talkback/status" });
      } catch (error) { this.error = error?.message || "Unable to pair the talkback add-on"; }
      finally { this.busy = false; this.render(); }
    }

  async autopairTalkback() {
      // Same reasoning as the updater: installing the add-on is the request,
      // and no add-on installed is the normal case rather than an error.
      // Called even when we believe we are paired: an add-on reinstalled
      // from somewhere else has a new identity and has forgotten ours, and
      // the backend re-pairs only when that is actually the case.
      if (this._autopairTalkbackTried) return;
      this._autopairTalkbackTried = true;
      try {
        await this.call({ type: "nspanel_companion/talkback/autopair" });
        this.talkback = await this.call({ type: "nspanel_companion/talkback/status" });
      } catch (error) {
        /* No talkback add-on on this host. The manual path stays available. */
      }
    }

  async testTalkback() {
      this.busy = true; this.error = ""; this.talkbackMessage = "Playing a tone at the door…"; this.render();
      try {
        const result = await this.call({ type: "nspanel_companion/talkback/test" });
        this.talkbackMessage = `Played ${result?.seconds ?? "?"}s at the door. If nothing was heard, the fault is past the add-on.`;
      } catch (error) {
        this.talkbackMessage = "";
        this.error = error?.message || "The test failed";
      } finally { this.busy = false; this.render(); }
    }

  async unpairTalkback() {
      if (!confirm("Unpair the talkback add-on? Panels go back to talking through Scrypted, which is slower.")) return;
      this.busy = true; this.error = ""; this.render();
      try {
        await this.call({ type: "nspanel_companion/talkback/unpair" });
        this.talkback = { paired: null };
      } catch (error) { this.error = error?.message || "Unable to unpair the talkback add-on"; }
      finally { this.busy = false; this.render(); }
    }

  async checkRelease() {
    // Asks GitHub now rather than the add-on's hourly cache. A refusal is
    // not an error here: it comes back on the release, beside the version
    // still being shown.
    this.releaseChecking = true; this.render();
    try {
      const result = await this.call({ type: "nspanel_companion/updater/check" });
      this.updater = { ...this.updater, ...result };
    } catch (error) { this.error = error?.message || "Unable to check for a new version"; }
    finally { this.releaseChecking = false; this.render(); }
  }

  async unpairUpdater() {
    if (!confirm("Unpair the ADB updater service? No panel apps will be changed.")) return;
    this.busy = true; this.error = ""; this.render();
    try {
      await this.call({ type: "nspanel_companion/updater/unpair" });
      this.updater = { paired: null }; this.adbDevices = [];
    } catch (error) { this.error = error?.message || "Unable to unpair updater"; }
    finally { this.busy = false; this.render(); }
  }

  async discoverAdbPanels(form) {
    const values = new FormData(form);
    this.busy = true; this.error = ""; this.updaterMessage = "Scanning for ADB-enabled panels…"; this.render();
    try {
      const result = await this.call({
        type: "nspanel_companion/updater/discover",
        subnet: String(values.get("subnet") || "").trim(),
      });
      this.adbDevices = (result.devices || []).filter((device) =>
        ["nspanel-companion", "probable-nspanel"].includes(device.classification));
      this.updaterMessage = this.adbDevices.length ? `Found ${this.adbDevices.length} ADB device${this.adbDevices.length === 1 ? "" : "s"}.` : "No ADB-enabled devices found.";
    } catch (error) { this.error = error?.message || "Unable to scan for ADB panels"; this.updaterMessage = ""; }
    finally { this.busy = false; this.render(); }
  }

  async updateAdbPanel(address, source = "github", migrateDebug = false) {
    const device = this.adbDevices.find((item) => item.address === address);
    if (!device) return;
    const action = device.app_version ? "Update" : "Install";
    const warning = source === "local" && migrateDebug
      ? `Migrate ${device.address} to the locally staged signed release? The existing debug app will be uninstalled, its local pairing/configuration will be erased, and the panel must be paired again.`
      : `${action} NSPanel Companion on ${device.address}? The panel app will restart.`;
    if (!confirm(warning)) return;
    this.busy = true; this.error = ""; this.updaterMessage = `${action} in progress. Keep power connected…`; this.render();
    try {
      const result = await this.call({
        type: "nspanel_companion/updater/update", address: device.address,
        classification: device.classification, source, migrate_debug: migrateDebug,
      });
      this.updaterMessage = result.message || "Update completed.";
      const subnet = this.shadowRoot.querySelector("#adb-subnet")?.value || "192.0.2.0/24";
      const refreshed = await this.call({ type: "nspanel_companion/updater/discover", subnet });
      this.adbDevices = (refreshed.devices || []).filter((item) =>
        ["nspanel-companion", "probable-nspanel"].includes(item.classification));
    } catch (error) { this.error = error?.message || "Unable to update panel"; this.updaterMessage = ""; }
    finally { this.busy = false; this.render(); }
  }

  async testDoorbell(panelId) {
    if (this.busy) return;
    this.busy = true;
    this.error = "";
    const buttons = [...this.shadowRoot.querySelectorAll("[data-test-doorbell]")];
    buttons.forEach((button) => { button.disabled = true; });
    try {
      await this.call({ type: "nspanel_companion/doorbell/test", panel_id: panelId });
    } catch (error) { this.error = error?.message || "Unable to test doorbell"; }
    finally {
      this.busy = false;
      buttons.forEach((button) => { button.disabled = false; });
      if (this.error) alert(this.error);
    }
  }

  async downloadDiagnostics(panelId) {
    if (this.busy) return;
    this.busy = true; this.error = "";
    const buttons = [...this.shadowRoot.querySelectorAll("[data-diagnostics]")];
    buttons.forEach((button) => { button.disabled = true; });
    try {
      const result = await this.call({ type: "nspanel_companion/panels/diagnostics", panel_id: panelId });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([result.report || "No diagnostic report received yet."], { type: "text/plain" }));
      link.download = `${panelId}-diagnostics.txt`;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (error) { this.error = error?.message || "Unable to download diagnostics"; }
    finally {
      this.busy = false;
      buttons.forEach((button) => { button.disabled = false; });
      if (this.error) alert(this.error);
    }
  }

  copyToken() {
    if (!this.token) return;
    navigator.clipboard.writeText(this.token.value);
  }

  downloadToken() {
    if (!this.token) return;
    const data = JSON.stringify({
      panel_id: this.token.panel.panel_id,
      device_id: this.token.panel.device_id,
      token: this.token.value,
    }, null, 2);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
    link.download = `${this.token.panel.panel_id}-credentials.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  /**
   * Replace every native select with one the design system can style.
   *
   * A native <select> renders its list with the operating system, which no
   * stylesheet reaches — so a panel of Slab rows opened a grey macOS menu.
   * The list expands inline beneath the field rather than floating over it,
   * the way §12's entity picker does: a floating layer would be clipped by
   * the inspector's own scrolling anyway.
   *
   * The <select> itself stays in the DOM, hidden. It is what the forms read
   * on save, so every existing FormData and change listener is untouched —
   * picking an option sets its value and fires the same events it always did.
   */
  enhanceSelects() {
    if (!this.selectDismissBound) {
      this.selectDismissBound = true;
      this.shadowRoot.addEventListener("pointerdown", (event) => {
        const inside = event.composedPath().find((node) => node?.classList?.contains?.("select-wrap"));
        this.shadowRoot.querySelectorAll(".select-list:not([hidden])").forEach((list) => {
          if (list.parentNode !== inside) {
            list.hidden = true;
            list.previousElementSibling?.setAttribute("aria-expanded", "false");
          }
        });
      });
    }
    this.shadowRoot.querySelectorAll("select:not([data-enhanced])").forEach((select) => {
      select.dataset.enhanced = "true";
      const wrap = document.createElement("div");
      wrap.className = "select-wrap";
      select.parentNode.insertBefore(wrap, select);
      wrap.appendChild(select);
      select.classList.add("select-native");

      const field = document.createElement("button");
      field.type = "button";
      field.className = "select-field";
      field.setAttribute("aria-haspopup", "listbox");
      const label = document.createElement("span");
      label.className = "grow truncate";
      field.append(label, Object.assign(document.createElement("span"), { className: "chev", textContent: "▾" }));

      const list = document.createElement("div");
      list.className = "select-list";
      list.setAttribute("role", "listbox");
      list.hidden = true;

      const paint = () => {
        label.textContent = select.options[select.selectedIndex]?.textContent || "";
        [...list.children].forEach((row, index) => {
          row.classList.toggle("selected", index === select.selectedIndex);
          row.setAttribute("aria-selected", index === select.selectedIndex ? "true" : "false");
        });
      };
      const close = () => {
        list.hidden = true;
        wrap.classList.remove("up");
        field.setAttribute("aria-expanded", "false");
      };
      /**
       * Put the list where there is room for it.
       *
       * Fixed rather than inline: the inspector and the dialogs scroll, and
       * an inline list either pushes the page around or gets clipped by
       * whichever ancestor owns the scrollbar. Fixed coordinates escape
       * both, which is also what lets it open upwards when the field is
       * near the bottom of the window.
       */
      const place = () => {
        const rect = field.getBoundingClientRect();
        const height = Math.min(list.scrollHeight, 260);
        const below = window.innerHeight - rect.bottom - 8;
        const up = below < height && rect.top - 8 > below;
        wrap.classList.toggle("up", up);
        // At least the field's width, and wider when an option needs it: a
        // field sized to a short choice ("Soft") cropped the longer ones.
        // Kept on screen by shifting left rather than by cropping.
        list.style.minWidth = `${rect.width}px`;
        list.style.width = "max-content";
        list.style.maxWidth = `${window.innerWidth - 16}px`;
        list.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - 8 - list.offsetWidth))}px`;
        list.style.maxHeight = `${Math.max(120, Math.min(260, up ? rect.top - 8 : below))}px`;
        list.style.top = up ? "auto" : `${rect.bottom - 1}px`;
        list.style.bottom = up ? `${window.innerHeight - rect.top - 1}px` : "auto";
      };
      const open = () => {
        list.hidden = false;
        place();
        field.setAttribute("aria-expanded", "true");
        (list.querySelector(".selected") || list.firstElementChild)?.focus();
      };
      // A list pinned to the viewport would drift away from its field, so it
      // closes rather than chasing it.
      window.addEventListener("scroll", (event) => {
        if (!list.hidden && event.target !== list && !list.contains(event.target)) close();
      }, true);
      window.addEventListener("resize", () => { if (!list.hidden) close(); });
      const choose = (index) => {
        select.selectedIndex = index;
        select.dispatchEvent(new Event("input", { bubbles: true }));
        select.dispatchEvent(new Event("change", { bubbles: true }));
        paint();
        close();
        field.focus();
      };

      [...select.options].forEach((option, index) => {
        const row = document.createElement("div");
        row.className = "select-option";
        row.setAttribute("role", "option");
        row.tabIndex = -1;
        const text = option.textContent || "";
        const split = text.lastIndexOf(" · ");
        const tail = split === -1 ? "" : text.slice(split + 3);
        if (/^[a-z_]+\.[a-z0-9_]+$/.test(tail)) {
          row.classList.add("two-line");
          const name = document.createElement("b");
          name.className = "truncate";
          name.textContent = text.slice(0, split);
          const id = document.createElement("small");
          id.className = "id truncate";
          id.textContent = tail;
          row.append(name, id);
        } else {
          row.textContent = text;
        }
        row.addEventListener("click", () => choose(index));
        row.addEventListener("keydown", (event) => {
          const rows = [...list.children];
          const at = rows.indexOf(row);
          if (event.key === "ArrowDown") { event.preventDefault(); rows[Math.min(at + 1, rows.length - 1)].focus(); }
          else if (event.key === "ArrowUp") { event.preventDefault(); (rows[at - 1] || field).focus(); }
          else if (event.key === "Enter" || event.key === " ") { event.preventDefault(); choose(at); }
          else if (event.key === "Escape") { event.preventDefault(); close(); field.focus(); }
        });
        list.appendChild(row);
      });

      field.addEventListener("click", () => (list.hidden ? open() : close()));
      field.addEventListener("keydown", (event) => {
        if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") { event.preventDefault(); open(); }
      });
      field.disabled = select.disabled;
      wrap.append(field, list);
      paint();
    });
  }

  bind() {
    this.markSaveRoom();
    this.enhanceSelects();
    this.shadowRoot.querySelector("#register")?.addEventListener("submit", (event) => {
      event.preventDefault();
      this.registerPanel(event.currentTarget);
    });
    this.shadowRoot.querySelectorAll("[data-scrypted-pair]").forEach((form) =>
      form.addEventListener("submit", (event) => { event.preventDefault(); this.pairScrypted(event.currentTarget); }));
    this.shadowRoot.querySelectorAll("[data-scrypted-unpair]").forEach((button) =>
      button.addEventListener("click", () => this.unpairScrypted(button.dataset.scryptedUnpair, false)));
    this.shadowRoot.querySelectorAll("[data-scrypted-clear]").forEach((button) =>
      button.addEventListener("click", () => this.unpairScrypted(button.dataset.scryptedClear, true)));
    this.shadowRoot.querySelector("#updater-pair")?.addEventListener("submit", (event) => {
      event.preventDefault(); this.pairUpdater(event.currentTarget);
    });
    this.shadowRoot.querySelector("#updater-unpair")?.addEventListener("click", () => this.unpairUpdater());
    this.shadowRoot.querySelector("#release-check")?.addEventListener("click", () => this.checkRelease());
    this.shadowRoot.querySelector("#talkback-pair")?.addEventListener("submit", (event) => {
      event.preventDefault();
      this.pairTalkback(event.target);
    });
    this.shadowRoot.querySelector("#talkback-unpair")?.addEventListener("click", () => this.unpairTalkback());
    this.shadowRoot.querySelector("#talkback-test")?.addEventListener("click", () => this.testTalkback());
    this.shadowRoot.querySelectorAll("[data-sound-play]").forEach((button) =>
      button.addEventListener("click", () => this.previewSound(button)));
    this.shadowRoot.querySelectorAll("[data-sound-panel]").forEach((button) =>
      button.addEventListener("click", () => this.playOnPanel(button)));
    // Dimmed, not disabled, while quiet hours are off: a disabled field is
    // left out of the form, which would reset these choices on the next save.
    this.shadowRoot.querySelector('input[name="intercom_auto_answer"]')?.addEventListener("change", (event) => {
      this.shadowRoot.querySelectorAll("[data-auto-answer-row]").forEach((row) =>
        row.classList.toggle("off", !event.target.checked));
    });
    this.shadowRoot.querySelector('input[name="notify_idle_close"]')?.addEventListener("change", (event) => {
      this.shadowRoot.querySelectorAll("[data-idle-close-row]").forEach((row) =>
        row.classList.toggle("off", !event.target.checked));
    });
    this.shadowRoot.querySelector('input[name="dnd_enabled"]')?.addEventListener("change", (event) => {
      this.shadowRoot.querySelectorAll("[data-quiet-behaviour]").forEach((row) =>
        row.classList.toggle("off", !event.target.checked));
    });
    this.shadowRoot.querySelectorAll("[data-notification-test]").forEach((button) =>
      button.addEventListener("click", () => this.testNotification(button.dataset.notificationTest)));
    this.shadowRoot.querySelector("[data-restart-panel]")?.addEventListener("click", () => this.restartPanel(false));
    this.shadowRoot.querySelector("[data-reboot-panel]")?.addEventListener("click", () => this.restartPanel(true));
    this.shadowRoot.querySelector("#adb-discovery")?.addEventListener("submit", (event) => {
      event.preventDefault(); this.discoverAdbPanels(event.currentTarget);
    });
    this.shadowRoot.querySelectorAll("[data-adb-update]").forEach((button) =>
      button.addEventListener("click", () => this.updateAdbPanel(button.dataset.adbUpdate)));
    this.shadowRoot.querySelectorAll("[data-adb-local]").forEach((button) =>
      button.addEventListener("click", () => this.updateAdbPanel(button.dataset.adbLocal, "local", button.dataset.migrateDebug === "true")));
    this.shadowRoot.querySelector("#refresh")?.addEventListener("click", () => this.loadPanels());
    const openIntegrations = this.shadowRoot.querySelector("#open-integrations");
    if (openIntegrations) {
      const go = () => { window.location.hash = "#integrations"; };
      openIntegrations.addEventListener("click", go);
      openIntegrations.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); go(); }
      });
    }
    this.shadowRoot.querySelector("[data-ha-menu]")?.addEventListener("click", () =>
      this.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true })));
    this.shadowRoot.querySelector("[data-back-home]")?.addEventListener("click", (event) => {
      event.preventDefault();
      this.shadowRoot.querySelector("#back-home")?.click();
    });
    this.shadowRoot.querySelector("#back-home")?.addEventListener("click", (event) => {
      event.preventDefault();
      history.pushState(null, "", `${window.location.pathname}${window.location.search}`);
      this.view = "home";
      this.render();
    });
    this.shadowRoot.querySelector("#find-panels-empty")?.addEventListener("click", () => this.openPanelFinder());
    this.shadowRoot.querySelector("#find-panels")?.addEventListener("click", () => this.openPanelFinder());
    this.shadowRoot.querySelector("#close-panel-finder")?.addEventListener("click", () => this.closePanelFinder());
    this.shadowRoot.querySelector("#refresh-panel-finder")?.addEventListener("click", () => this.scanPanels());
    this.shadowRoot.querySelector("#passive-discovery")?.addEventListener("change", (event) => this.setPassivePanelDiscovery(event.currentTarget.checked));
    this.shadowRoot.querySelectorAll("[data-select-panel]").forEach((button) =>
      button.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); button.click(); }
      }));
    this.shadowRoot.querySelectorAll("[data-select-panel]").forEach((button) =>
      button.addEventListener("click", () => {
        const panel = this.discoveredPanels.find((item) => item.id === button.dataset.selectPanel);
        if (panel) this.connectDiscoveredPanel(panel);
      }));
    this.shadowRoot.querySelector("#back-to-panels")?.addEventListener("click", () => { this.pairingSelection = null; this.render(); });
    this.shadowRoot.querySelector("#copy-token")?.addEventListener("click", () => this.copyToken());
    this.shadowRoot.querySelector("#download-token")?.addEventListener("click", () => this.downloadToken());
    this.shadowRoot.querySelector("#close-token")?.addEventListener("click", () => { this.token = null; this.render(); });
    this.shadowRoot.querySelectorAll("[data-close-editor]").forEach((button) =>
      button.addEventListener("click", () => this.closeWorkspace()));
    this.shadowRoot.querySelectorAll("[data-workspace-tab]").forEach((button) =>
      button.addEventListener("click", () => this.selectWorkspaceTab(button.dataset.workspaceTab)));
    // The board is the selector: clicking a slot is what opens its form.
    this.shadowRoot.querySelectorAll("[data-select-widget]").forEach((slot) => {
      const choose = () => {
        this.syncPageDraftFromDom();
        this.editor.selectedWidgetIndex = Number(slot.dataset.selectWidget);
        this.render();
      };
      slot.addEventListener("click", choose);
      slot.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); choose(); }
      });
    });
    this.shadowRoot.querySelectorAll("[data-add-slot]").forEach((slot) => {
      const add = () => { this.syncPageDraftFromDom(); this.openAddComponent(slot.dataset.addSlot); };
      slot.addEventListener("click", add);
      slot.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); add(); }
      });
    });
    this.shadowRoot.querySelectorAll("[data-select-page]").forEach((item) =>
      item.addEventListener("click", (event) => {
        this.syncPageDraftFromDom();
        this.selectDraftPage(item.dataset.selectPage);
      }));
    this.shadowRoot.querySelector("#add-page-rail")?.addEventListener("click", () => this.addDraftPage());
    this.shadowRoot.querySelector("#cancel-add")?.addEventListener("click", () => {
      this.editor.adding = null;
      this.render();
    });
    this.shadowRoot.querySelectorAll("[data-add-type]").forEach((button) =>
      button.addEventListener("click", () => {
        this.editor.adding = null;
        this.addDraftWidget(button.dataset.addPage, button.dataset.addType);
      }));
    this.shadowRoot.querySelector("#clear-selection")?.addEventListener("click", () => {
      this.syncPageDraftFromDom();
      this.editor.selectedWidgetIndex = null;
      this.render();
    });
    this.shadowRoot.querySelectorAll("[data-workspace-tab-link]").forEach((row) => {
      const go = () => this.selectWorkspaceTab(row.dataset.workspaceTabLink);
      row.addEventListener("click", go);
      row.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); go(); }
      });
    });
    // Which fields the doorbell's video source owns. Toggled in place
    // rather than by re-rendering: a re-render redraws the tab from the
    // stored layout and would drop everything else typed but not yet saved.
    const source = this.shadowRoot.querySelector('[name="scrypted_doorbell"]');
    if (source) {
      const applySource = () => {
        const scrypted = Boolean(source.value);
        this.shadowRoot.querySelectorAll("[data-doorbell-source]").forEach((box) => {
          box.dataset.doorbellSource = scrypted ? "scrypted" : "manual";
        });
        // Readable, not editable: Scrypted overwrites these on publish, and
        // a box that accepts what you type and discards it is a lie.
        ["talkback_url", "talkback_key"].forEach((name) => {
          const field = this.shadowRoot.querySelector(`[name="${name}"]`);
          if (field) field.readOnly = scrypted;
        });
      };
      applySource();
      source.addEventListener("change", applySource);
    }
    this.shadowRoot.querySelectorAll("[data-slider-for]").forEach((slider) => {
      const output = this.shadowRoot.querySelector(`[data-slider-value="${slider.dataset.sliderFor}"]`);
      if (output) slider.addEventListener("input", () => { output.textContent = `${slider.value}%`; });
    });
    this.shadowRoot.querySelector("#save-workspace")?.addEventListener("click", () => this.saveWorkspace());
    this.shadowRoot.querySelector("#revert-workspace")?.addEventListener("click", () => {
      // Redrawing the DOM reverts the settings forms, which are read from the
      // stored layout every time. It does not revert the pages: those live in
      // a draft this session has been mutating, so throwing the DOM away kept
      // every reorder and every slot edit and only reset the counter.
      if (this.editor) {
        this.editor.draftPages = structuredClone(this.editor.layout?.pages || []);
        this.editor.draftThemeMode = this.editor.hasPublishedLayout
          ? (this.editor.layout.theme_mode || "light") : "inherit";
        // The page that was open may not exist any more.
        if (!this.editor.draftPages.some((page) => page.id === this.editor.activePageId)) {
          this.editor.activePageId = null;
        }
        this.editor.selectedWidgetIndex = null;
        this.editor.adding = null;
        // The remembered form values are what a save from the page editor
        // publishes when the settings forms are not on screen. Leaving them
        // here would let a reverted change come back at the next save.
        this.editor.formValues = null;
        this.editor.panelName = null;
        this.editor.dirty = new Set();
        this.editor.problem = null;
      }
      this.render();
    });
    if (this.editor) {
      // The bar is redrawn in place, so the problem button is reached through its bar.
      this.shadowRoot.querySelector(".app-bar")?.addEventListener("click", (event) => {
        if (event.target.closest("[data-goto-problem]")) this.gotoProblem();
      });
      if (this.editor?.problem) {
        this.shadowRoot.querySelector(`input[type="number"][name="${this.editor?.problem.field}"]`)
          ?.closest(".stp")?.classList.add("err");
      }
    }
    this.shadowRoot.querySelector("#panel-general")?.addEventListener("submit", (event) => {
      event.preventDefault(); this.renamePanel(event.currentTarget);
    });
    this.shadowRoot.querySelector("#layout-editor")?.addEventListener("submit", (event) => {
      event.preventDefault(); this.saveEditor(event.currentTarget);
    });
    this.shadowRoot.querySelector("#add-page")?.addEventListener("click", () => this.addDraftPage());
    this.shadowRoot.querySelector("#new-page-title")?.addEventListener("keydown", (event) => {
      if (event.key === "Enter") { event.preventDefault(); this.addDraftPage(); }
    });
    this.shadowRoot.querySelectorAll("[data-page-action]").forEach((button) =>
      button.addEventListener("click", () => this.updateDraftPage(Number(button.dataset.pageIndex), button.dataset.pageAction)));
    this.shadowRoot.querySelectorAll("[data-edit-page]").forEach((button) =>
      button.addEventListener("click", () => this.selectDraftPage(button.dataset.editPage)));
    this.shadowRoot.querySelector("[data-close-page-components]")?.addEventListener("click", () => {
      this.syncPageDraftFromDom(); this.editor.activePageId = null;
      history.pushState(null, "", this.workspaceRoute(this.editor.panel.panel_id, "pages"));
      this.render();
    });
    this.shadowRoot.querySelector("#add-widget")?.addEventListener("click", (event) =>
      this.addDraftWidget(event.currentTarget.dataset.widgetPage, this.shadowRoot.querySelector("#new-widget-type")?.value));
    this.shadowRoot.querySelectorAll("[data-widget-action]").forEach((button) =>
      button.addEventListener("click", () => this.updateDraftWidget(button.dataset.widgetPage, Number(button.dataset.widgetIndex), button.dataset.widgetAction)));
    this.shadowRoot.querySelectorAll("[data-widget-field]").forEach((input) => {
      input.addEventListener("input", () => this.refreshPagePreview());
      input.addEventListener("change", () => {
        if (input.type === "radio" && input.dataset.widgetField === "icon") {
          const name = CONTROL_ICONS.find(([id]) => id === input.value)?.[1] || "Auto";
          const selected = input.closest(".icon-picker")?.querySelector("summary b");
          if (selected) selected.textContent = name;
        }
        this.refreshPagePreview();
      });
    });
    this.shadowRoot.querySelectorAll("[data-icon-search]").forEach((input) => {
      const picker = input.closest(".icon-picker");
      const filter = () => {
        const query = input.value.trim().toLowerCase();
        const category = picker?.dataset.iconCategory || "all";
        picker?.querySelectorAll("[data-icon-name]").forEach((option) => {
          const categoryMatch = category === "all" || option.dataset.iconCategoryOption === category || option.querySelector("input")?.value === "auto";
          option.toggleAttribute("hidden", !categoryMatch || Boolean(query) && !option.dataset.iconName.includes(query));
        });
      };
      input.addEventListener("input", filter);
      picker?.querySelectorAll("[data-icon-category-button]").forEach((button) => button.addEventListener("click", () => {
        picker.dataset.iconCategory = button.dataset.iconCategoryButton;
        picker.querySelectorAll("[data-icon-category-button]").forEach((item) => item.classList.toggle("active", item === button));
        filter();
      }));
    });
    this.shadowRoot.querySelectorAll("[data-entity-search]").forEach((input) => {
      const picker = input.closest(".entity-picker");
      const results = picker?.querySelector(".entity-results");
      const filter = () => {
        const query = input.value.trim().toLowerCase();
        let shown = 0;
        results?.querySelectorAll("[data-entity-option]").forEach((option) => {
          const visible = (!query || option.dataset.entityTerms.includes(query)) && shown < 60;
          option.toggleAttribute("hidden", !visible);
          if (visible) shown += 1;
        });
        if (results) results.hidden = false;
      };
      input.addEventListener("focus", filter);
      // The search box has no name, so the bar's own listener cannot see
      // an entity being cleared or chosen; each says so here.
      const pickerField = (hidden) => `${hidden.dataset.pageId}.${hidden.dataset.widgetIndex}.${hidden.dataset.widgetField}`;
      input.addEventListener("input", () => {
        const hidden = picker?.querySelector("input[type='hidden'][data-widget-field]");
        if (hidden) {
          if (hidden.value) this.markDirty(pickerField(hidden));
          hidden.value = "";
          this.refreshSaveBar();
        }
        filter();
      });
      results?.querySelectorAll("[data-entity-option]").forEach((option) => option.addEventListener("click", () => {
        const hidden = picker.querySelector("input[type='hidden'][data-widget-field]");
        if (hidden.value !== option.dataset.entityOption) this.markDirty(pickerField(hidden));
        hidden.value = option.dataset.entityOption;
        input.value = option.dataset.entityLabel;
        results.hidden = true;
        this.refreshSaveBar();
        // Which options a slot has depends on what it points at — a fan's
        // speed control, a scene's lack of a timer. Choosing the entity is
        // the moment that becomes known, so the form is drawn again rather
        // than left describing the entity that was there before.
        if (hidden?.dataset.widgetField === "entity_id") {
          this.syncPageDraftFromDom();
          this.render();
          return;
        }
        this.refreshPagePreview();
      }));
      input.addEventListener("keydown", (event) => { if (event.key === "Escape" && results) results.hidden = true; });
    });
    this.shadowRoot.querySelectorAll("[data-widget-drag]").forEach((handle) => {
      handle.addEventListener("dragstart", (event) => {
        event.stopPropagation();
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("application/x-nspanel-widget", JSON.stringify({ pageId: handle.dataset.widgetPage, index: Number(handle.dataset.widgetDrag) }));
        handle.closest(".widget-card")?.classList.add("dragging");
      });
      handle.addEventListener("dragend", () => this.shadowRoot.querySelectorAll(".widget-card").forEach((card) => card.classList.remove("dragging", "drag-over")));
    });
    this.shadowRoot.querySelectorAll("[data-widget-drop]").forEach((card) => {
      card.addEventListener("dragover", (event) => {
        if (!event.dataTransfer.types.includes("application/x-nspanel-widget")) return;
        event.preventDefault(); event.stopPropagation(); card.classList.add("drag-over");
      });
      card.addEventListener("dragleave", () => card.classList.remove("drag-over"));
      card.addEventListener("drop", (event) => {
        const raw = event.dataTransfer.getData("application/x-nspanel-widget");
        if (!raw) return;
        event.preventDefault(); event.stopPropagation();
        const source = JSON.parse(raw);
        if (source.pageId === card.dataset.widgetPage) this.moveDraftWidget(source.pageId, Number(source.index), Number(card.dataset.widgetDrop));
      });
    });
    this.shadowRoot.querySelectorAll("[data-page-drag]").forEach((handle) => {
      handle.addEventListener("dragstart", (event) => {
        this.draggedPageIndex = Number(handle.dataset.pageDrag);
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(this.draggedPageIndex));
        (handle.closest(".page-item") || handle.closest(".page-card"))?.classList.add("dragging");
      });
      handle.addEventListener("dragend", () => {
        this.draggedPageIndex = null;
        this.shadowRoot.querySelectorAll(".page-card, .page-item").forEach((card) =>
          card.classList.remove("dragging", "drop-target"));
      });
    });
    this.shadowRoot.querySelectorAll("[data-page-drop]").forEach((card) => {
      card.addEventListener("dragover", (event) => { event.preventDefault(); card.classList.add("drop-target"); });
      card.addEventListener("dragleave", () => card.classList.remove("drop-target"));
      card.addEventListener("drop", (event) => {
        event.preventDefault();
        card.classList.remove("drop-target");
        const from = Number(event.dataTransfer.getData("text/plain"));
        const to = Number(card.dataset.pageDrop);
        this.moveDraftPage(from, to);
      });
    });
    this.shadowRoot.querySelectorAll("[data-edit]").forEach((button) =>
      button.addEventListener("click", () => this.editPanel(button.dataset.edit, "general")));
    this.shadowRoot.querySelectorAll("[data-test-doorbell]").forEach((button) =>
      button.addEventListener("click", () => this.testDoorbell(button.dataset.testDoorbell)));
    this.shadowRoot.querySelectorAll("[data-open-diagnostics]").forEach((button) =>
      button.addEventListener("click", () => this.editPanel(button.dataset.openDiagnostics, "diagnostics")));
    this.shadowRoot.querySelectorAll("[data-diagnostics]").forEach((button) =>
      button.addEventListener("click", () => this.downloadDiagnostics(button.dataset.diagnostics)));
    this.shadowRoot.querySelectorAll("[data-panel-pair]").forEach((form) =>
      form.addEventListener("submit", (event) => { event.preventDefault(); this.approvePairing(event.currentTarget); }));
    this.shadowRoot.querySelectorAll("[data-revoke]").forEach((button) =>
      button.addEventListener("click", () => this.revokePanel(button.dataset.revoke)));
  }

  /**
   * What used to be two cards, as one row.
   *
   * Scrypted and the updater are paired once and then forgotten; §6 moves
   * them off home entirely because two half-empty cards for services most
   * installs never touch pushed the panels themselves below the fold.
   */
  integrationStrip() {
    const bridges = (this.scrypted?.paired || []).length;
    const updater = this.updater?.paired;
    const behind = (this.updater?.release?.behind || []).length;
    return `<div class="integration-strip" id="open-integrations" role="button" tabindex="0">
      <div><span class="dot ${bridges ? "on" : "off"}"></span><span class="name">Scrypted intercom</span>
        <span class="state">${bridges ? `connected · ${bridges} bridge${bridges === 1 ? "" : "s"}` : "not set up"}</span></div>
      <div><span class="dot ${behind ? "warn" : updater ? "on" : "off"}"></span><span class="name">Installation &amp; updates</span>
        <span class="state">${behind
          ? `version ${escapeHtml(String(this.updater?.release?.latest?.version || ""))} available`
          : updater ? "connected" : "not set up"}</span></div>
      <div class="go">Integrations →</div>
    </div>`;
  }

  /**
   * A wifi reading as a word and a number.
   *
   * Bands rather than a bare figure, because -75 means nothing to most
   * people and "weak" does. The boundaries match what the panels here
   * actually read: healthy ones sit near -40, and trouble began at -75 with
   * packet loss and seconds of delay on anything streaming.
   */
  signalLabel(link) {
    if (!link || typeof link.rssi !== "number") return null;
    const rssi = link.rssi;
    const band = rssi >= -55 ? "strong" : rssi >= -67 ? "good" : rssi >= -73 ? "weak" : "poor";
    return {
      rssi,
      band,
      text: `${rssi} dBm`,
      title: [link.ssid, link.bssid, link.link_speed_mbps ? `${link.link_speed_mbps} Mbps` : ""]
        .filter(Boolean).join(" · "),
    };
  }

  panelCard(panel) {
    const online = !panel.revoked && panel.last_seen && Date.now() - new Date(panel.last_seen).getTime() < 45000;
    const known = panel.page_count !== undefined;
    const pageCount = Number(panel.page_count ?? 0);
    const configured = !known || pageCount > 0;
    const state = panel.revoked ? "revoked"
      : known && !pageCount ? "unconfigured"
      : online ? "online" : "offline";
    const tone = panel.revoked ? "error" : state === "unconfigured" ? "waiting" : online ? "online" : "offline";
    // The metrics row is what makes a wall of tiles readable at a glance:
    // the same three facts, in the same place, at the same height.
    const revision = panel.layout_revision ? String(panel.layout_revision) : "";
    const metrics = `<div class="metrics">
      <div><span class="t-label">Pages</span><b class="${known ? "" : "none"}">${known ? pageCount : "—"}</b></div>
      <div><span class="t-label">Last seen</span><b class="${panel.last_seen ? "" : "none"}">${panel.last_seen ? escapeHtml(sinceLabel(panel.last_seen)) : "—"}</b></div>
      ${(() => { const sig = this.signalLabel(panel.link); return `<div><span class="t-label">Signal</span><b class="${sig ? `sig-${sig.band}` : "none"}" title="${sig ? escapeHtml(sig.title) : ""}">${sig ? escapeHtml(sig.text) : "—"}</b></div>`; })()}
      <div class="wide"><span class="t-label">Revision</span>
        <b class="id ${revision ? "" : "none"}" title="${escapeHtml(revision)}">${revision ? escapeHtml(revision) : "—"}</b></div>
    </div>`;
    return `<article class="panel-card">
      <div class="identity">
        <span class="device-icon ${online ? "active" : ""}">▣</span>
        <div class="grow"><div class="t-sub truncate">${escapeHtml(panel.name)}</div>
          <div class="id truncate" title="${escapeHtml(panel.device_id)}">${escapeHtml(panel.device_id)}</div></div>
        <span class="status ${tone}">${state}</span>
      </div>
      ${configured ? metrics : `<div class="warn-strip">No layout published yet. This panel shows the setup screen until you assign pages.</div>`}
      <div class="actions">
        <button class="primary" data-edit="${escapeHtml(panel.panel_id)}" ${this.busy ? "disabled" : ""}>${configured ? "Configure" : "Set up pages"}</button>
        <button data-open-diagnostics="${escapeHtml(panel.panel_id)}" ${this.busy ? "disabled" : ""}>Diagnostics</button>
      </div>
    </article>`;
  }

  /**
   * On a phone the three columns are three stacked sections, so the form for
   * the slot you just tapped is a screen further down and tapping appears to
   * do nothing. Bring it into view — but only when the selection changed, or
   * every re-render would yank the page around under someone reading it.
   */
  revealInspector() {
    const key = `${this.editor?.activePageId}|${this.editor?.selectedWidgetIndex}|${this.editor?.adding}`;
    const changed = key !== this._inspectorKey;
    this._inspectorKey = key;
    const selected = this.editor?.selectedWidgetIndex != null || this.editor?.adding;
    if (!changed || !selected) return;
    if (!window.matchMedia("(max-width:600px)").matches) return;
    this.shadowRoot.querySelector(".editor > .inspector")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  render() {
    if (!this.shadowRoot) return;
    if (this.editor) {
      this.shadowRoot.innerHTML = withSteppers(`<style>${STYLES}</style>${this.editorDialog()}${this.token ? this.tokenDialog() : ""}${this.panelFinderOpen ? this.panelFinderDialog() : ""}`);
      this.bind();
      this.revealInspector();
      return;
    }
    if (this.view === "integrations") {
      this.shadowRoot.innerHTML = withSteppers(`<style>${STYLES}</style>${this.integrationsRoute()}`);
      this.bind();
      return;
    }
    this.shadowRoot.innerHTML = `<style>${STYLES}</style>
      <header class="app-bar"><button type="button" class="bar-icon menu" data-ha-menu aria-label="Open Home Assistant menu">${BAR_ICONS.menu}</button>
        <span class="mark"></span><h1 class="bar-title">NSPanel Companion</h1><span class="spacer"></span>
        <button id="refresh" class="quiet small bar-action" type="button" aria-label="Refresh" ${this.loading ? "disabled" : ""}>${BAR_ICONS.refresh}<span class="bar-label">Refresh</span></button></header>
      <main>
        ${this.error ? `<div class="notice error">${escapeHtml(this.error)}</div>` : ""}
        ${this.integrationStrip()}
        <div class="page-head"><div><h1 class="t-page">Panels</h1><p>Native dashboards connected to this Home Assistant.</p></div><span class="spacer"></span>
          <button id="find-panels" class="primary" type="button" ${this.busy ? "disabled" : ""}>Find panels</button></div>
        ${this.loading
          ? `<div class="empty"><span class="glyph">▣</span><b class="t-sub">Loading panels…</b></div>`
          : this.panels.length
            ? `<div class="panel-grid">${this.panels.map((p) => this.panelCard(p)).join("")}${
                this.panels.length % 2 ? `<div class="panel-card blank"></div>` : ""}</div>`
            : `<div class="empty"><span class="glyph">▣</span><b class="t-sub">No panels yet</b><p>Open the companion app on an NSPanel Pro, leave the pairing screen visible, then search this network.</p><button id="find-panels-empty" class="primary" type="button" ${this.busy ? "disabled" : ""}>Find panels</button></div>`}
      </main>
      ${this.token ? this.tokenDialog() : ""}
      ${this.panelFinderOpen ? this.panelFinderDialog() : ""}`;
    this.bind();
  }

  panelFinderDialog() {
    const selected = this.pairingSelection;
    if (selected) return `<div class="scrim"><section class="dialog">
      <div class="dialog-head"><button id="back-to-panels" class="quiet small" type="button">← Back</button>
        <div class="grow"><span class="t-label">Pair panel</span><h2>${escapeHtml(selected.name)}</h2>
          <p class="mono">${escapeHtml(selected.device_id)}</p></div></div>
      <div class="dialog-body">
        <p class="t-small">Enter the six digits shown on the panel.</p>
        <form data-panel-pair><input type="hidden" name="request_id" value="${escapeHtml(selected.request_id)}">
          <input class="pair-code entry" name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" autofocus required placeholder="000000" aria-label="Pairing code">
          <div class="actions"><button id="close-panel-finder" type="button">Cancel</button>
            <button class="primary" ${this.busy ? "disabled" : ""}>Pair panel</button></div></form>
      </div></section></div>`;
    return `<div class="scrim"><section class="dialog">
      <div class="dialog-head"><div class="grow"><span class="t-label">Local discovery</span><h2>Find panels</h2>
        <p>${this.busy ? "Scanning the local network…" : "Unpaired panels on this network."}</p></div>
        <button id="close-panel-finder" class="quiet icon" title="Close">✕</button></div>
      ${this.discoveredPanels.length
        ? this.discoveredPanels.map((item) => `<div class="row tall interactive" data-select-panel="${escapeHtml(item.id)}" tabindex="0">
            <span class="device-icon small">▣</span>
            <div class="grow"><div class="t-control">${escapeHtml(item.name)}</div><div class="id">${escapeHtml(item.id)}</div></div>
            <span class="chev">›</span></div>`).join("")
        : `<div class="dialog-body"><div class="empty"><span class="glyph">▣</span>
            <b class="t-sub">${this.busy ? "Searching…" : "No unpaired panels found"}</b>
            <p>Open the companion app on the panel and leave its pairing screen visible.</p></div></div>`}
      <div class="dialog-body">
        <label class="check"><input id="passive-discovery" type="checkbox" ${this.passivePanelDiscovery ? "checked" : ""} ${this.busy ? "disabled" : ""}> Keep discovery running in the background</label>
        <p class="t-small" style="margin-top:8px">Off by default. Home Assistant otherwise scans only when you ask.</p>
        <div class="actions"><button id="refresh-panel-finder" ${this.busy ? "disabled" : ""}>Search again</button></div>
      </div></section></div>`;
  }

  /**
   * Everything that is paired once and then forgotten.
   *
   * §6b: each service is one band — a header row saying what it is and
   * whether it is connected, its detail beneath — so a service nobody has set
   * up costs four lines instead of half the screen.
   */
  integrationsRoute() {
    return `<header class="app-bar"><a href="#" class="bar-icon back" data-back-home aria-label="Back to NSPanel Companion">${BAR_ICONS.back}</a><span class="mark"></span>
        <div class="crumbs"><a href="#" id="back-home">NSPanel Companion</a><span class="sep">/</span><h1 class="here">Integrations</h1></div>
        <span class="spacer"></span>
        <button id="refresh" class="quiet small bar-action" type="button" aria-label="Refresh" ${this.busy ? "disabled" : ""}>${BAR_ICONS.refresh}<span class="bar-label">Refresh</span></button></header>
      <main>
        ${this.error ? `<div class="notice error">${escapeHtml(this.error)}</div>` : ""}
        <div class="page-head"><div><h1 class="t-page">Integrations</h1><p>Optional services. Pair once — panels pick the change up on their next sync.</p></div></div>
        ${this.scryptedService()}
        ${this.updaterService()}
        ${this.talkbackService()}
      </main>`;
  }

  /** The Scrypted bridge as a band. */
  scryptedService() {
    const paired = this.scrypted?.paired || [];
    const pairedIds = new Set(paired.map((item) => item.id));
    const available = (this.scrypted?.discovered || []).filter((item) => !pairedIds.has(item.id));
    const head = `<div class="head"><span class="name">Scrypted intercom</span>
      <span class="what">Video and two-way audio for doorbell pages</span><span class="spacer"></span>
      <span class="status ${paired.length ? "online" : "offline"}">${paired.length ? "connected" : "not set up"}</span></div>`;
    const rows = paired.map((item) => `<div class="detail">
        <div class="grow"><div class="t-control">${escapeHtml(item.name)}</div>
          <div class="id">${escapeHtml(item.base_url)}${item.version ? ` · v${escapeHtml(item.version)}` : ""}</div></div>
        <button class="small" data-scrypted-unpair="${escapeHtml(item.id)}" ${this.busy ? "disabled" : ""}>Unpair</button>
        <button class="small danger quiet" data-scrypted-clear="${escapeHtml(item.id)}" ${this.busy ? "disabled" : ""}>Unpair + clear</button>
      </div>`).join("");
    const offers = available.map((item) => `<form class="detail" data-scrypted-pair>
        <input type="hidden" name="base_url" value="${escapeHtml(item.base_url)}">
        <div class="grow"><div class="t-control">${escapeHtml(item.name)}</div><div class="id">${escapeHtml(item.base_url)}</div></div>
        <button class="small primary" ${this.busy ? "disabled" : ""}>Pair</button>
      </form>`).join("");
    return `<section class="service ${paired.length ? "" : "inactive"}">${head}${rows}${offers}
      <div class="foot">Install NSPanel Talkback in Scrypted and further bridges appear here on their own.</div></section>`;
  }

  /** The updater add-on as a band, with the ADB list only after a scan. */
  /**
   * What the last check found, as a line someone can act on.
   *
   * Nothing here installs anything: it says a version exists and which
   * panels are not on it, and the install is the same scan-and-choose it
   * always was. A check that failed says nothing at all — a badge that
   * cannot be trusted is worse than no badge.
   */
  releaseNotice() {
    const release = this.updater?.release;
    const latest = release?.latest;
    if (!latest?.version) return "";
    const behind = release.behind || [];
    if (!behind.length) {
      return `<div class="foot">Panels are on ${escapeHtml(latest.version)}, the newest published release.</div>`;
    }
    const names = behind.map((panel) => escapeHtml(panel.name || panel.panel_id)).join(", ");
    return `<div class="detail release-notice">
      <div class="grow"><div class="t-control">Version ${escapeHtml(latest.version)} is available</div>
        <div class="sub">${names} ${behind.length === 1 ? "is" : "are"} not on this version. Scan below and update from there.</div></div>
      ${latest.url ? `<a class="small" href="${escapeHtml(latest.url)}" target="_blank" rel="noreferrer">Release notes</a>` : ""}
    </div>`;
  }

  /**
   * When GitHub was last asked, a button to ask it now, and — quietly — why
   * the last ask failed. The version on screen stays; this says how old it is.
   */
  releaseCheck() {
    const release = this.updater?.release || {};
    const clock = (seconds) => {
      const date = new Date(Number(seconds) * 1000);
      const time = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
      return date.toDateString() === new Date().toDateString()
        ? time : `${date.toLocaleDateString([], { day: "numeric", month: "short" })} ${time}`;
    };
    const checked = release.checked_at ? `Checked ${clock(release.checked_at)}` : "Not checked yet";
    let problem = "";
    if (release.error) {
      const reason = release.retry_after
        ? `its limit for this network is used up; try again after ${clock(release.retry_after)}`
        : String(release.error);
      const shown = release.latest?.version && release.found_at
        ? ` · showing the version found at ${clock(release.found_at)}` : "";
      problem = `Couldn't check GitHub: ${reason}${shown}`;
    }
    const lines = [problem, release.note].filter(Boolean)
      .map((line) => `<div class="sub">${escapeHtml(line)}</div>`).join("");
    return `<div class="detail release-check">
      <div class="grow"><div class="checked">${escapeHtml(checked)}</div>${lines}</div>
      <button type="button" class="small" id="release-check" ${this.releaseChecking ? "disabled" : ""}>${this.releaseChecking ? "Checking…" : "Check now"}</button>
    </div>`;
  }

  talkbackService() {
      const paired = this.talkback?.paired;
      const head = `<div class="head"><span class="name">Doorbell talkback</span>
        <span class="what">Low-latency two-way audio to a Reolink doorbell</span><span class="spacer"></span>
        <span class="status ${!paired ? "offline" : (this.talkback?.health?.reachable && this.talkback?.health?.recognises_us && this.talkback?.health?.camera) ? "online" : "waiting"}">${
          !paired ? "not set up"
          : (this.talkback?.health?.reachable && this.talkback?.health?.recognises_us && this.talkback?.health?.camera) ? "Talkback add-on connected"
          : "needs attention"}</span></div>`;
      if (!paired) {
        return `<section class="service inactive">${head}
          <div class="foot">Optional. Without it panels still talk to the doorbell through Scrypted &mdash; the same audio, two to three seconds later, because the camera's ONVIF path buffers in its firmware. Start the NSPanel Companion Talkback add-on and it connects here on its own.</div>
          <form class="detail" id="talkback-pair">
            <div class="grow"><input name="base_url" placeholder="http://homeassistant.local:8099" value=""></div>
            <input name="code" class="mono" style="flex:0 0 120px" inputmode="numeric" maxlength="6" placeholder="000000" aria-label="Pairing code">
            <button class="small primary" ${this.busy ? "disabled" : ""}>Pair</button>
          </form>
          <div class="foot">The six-digit code is printed in the add-on log. The camera's address and a limited camera user go in the add-on's own configuration &mdash; talkback does not need an admin account.</div></section>`;
      }
      const health = this.talkback?.health || {};
      const well = health.reachable && health.recognises_us && health.camera;
      return `<section class="service">${head}
        <div class="foot">Panels send the microphone here, and it reaches the doorbell over the camera's own protocol. Republish a panel's layout to move it onto this path &mdash; and again after re-pairing, since a panel carries the key it was last given. A panel that has not been republished keeps using Scrypted, and one whose add-on stops answering falls back to it on its own.</div>
        <div class="detail">
          <div class="grow"><span class="notice ${well ? "plain" : "error"}">${well
            ? `Answering at ${escapeHtml(String(paired.base_url || ""))}, and reaching the camera.`
            : escapeHtml(String(health.detail || "The add-on is not answering."))}</span></div>
          <button type="button" class="small" id="talkback-test" ${this.busy ? "disabled" : ""}>${this.busy ? "Working…" : "Test at the door"}</button>
          <button type="button" class="small quiet" id="talkback-unpair" ${this.busy ? "disabled" : ""}>Unpair</button>
        </div>
        ${this.talkbackMessage ? `<div class="detail"><div class="notice plain grow">${escapeHtml(this.talkbackMessage)}</div></div>` : ""}</section>`;
    }

  updaterService() {
    const paired = this.updater?.paired;
    const behind = (this.updater?.release?.behind || []).length;
    const head = `<div class="head"><span class="name">Installation &amp; updates</span>
      <span class="what">Discover ADB panels and install signed releases</span><span class="spacer"></span>
      ${behind ? `<span class="status update">update available</span>` : ""}
      <span class="status ${paired ? "online" : "offline"}">${paired ? "Updater add-on connected" : "not set up"}</span></div>`;
    if (!paired) {
      return `<section class="service inactive">${head}
        <div class="foot">Start the NSPanel Companion Updater add-on — it connects here on its own.</div>
        <form class="detail" id="updater-pair">
          <div class="grow"><input name="base_url" placeholder="http://homeassistant.local:8098" value=""></div>
          <input name="code" class="mono" style="flex:0 0 120px" inputmode="numeric" maxlength="6" placeholder="000000" aria-label="Pairing code">
          <button class="small primary" ${this.busy ? "disabled" : ""}>Pair</button>
        </form>
        <div class="foot">The six-digit code is printed in the add-on log. ADB discovery and installs appear here once paired.</div></section>`;
    }
    return `<section class="service">${head}
      ${this.releaseNotice()}
      ${this.releaseCheck()}
      <form class="detail" id="adb-discovery">
        <div class="grow"><input id="adb-subnet" name="subnet" value="192.0.2.0/24" pattern="[0-9./]+" required aria-label="Private subnet"></div>
        <button class="small" ${this.busy ? "disabled" : ""}>${this.busy ? "Working…" : "Scan subnet"}</button>
        ${this.updater?.paired?.source === "manual" ? `<button type="button" class="small quiet" id="updater-unpair" ${this.busy ? "disabled" : ""}>Unpair</button>` : ""}
      </form>
      ${this.updaterMessage ? `<div class="detail"><div class="notice plain grow">${escapeHtml(this.updaterMessage)}</div></div>` : ""}
      ${this.adbDevices.length ? this.adbDevices.map((device) => this.adbDeviceCard(device)).join("") : `<div class="foot">No devices yet — scan the subnet above.</div>`}</section>`;
  }



  adbDeviceCard(device) {
    const safe = ["nspanel-companion", "probable-nspanel"].includes(device.classification) && device.adb_state === "device";
    const title = [device.manufacturer, device.model].filter(Boolean).join(" ") || device.address;
    const version = device.app_version ? `Installed ${device.app_version} (${device.app_version_code ?? "?"})` : "App not installed";
    const action = device.app_version ? "Check & update" : "Install app";
    const localAction = device.app_version ? "Migrate local test" : "Install local test";
    return `<article class="adb-device"><span class="device-icon">▣</span><div><h3>${escapeHtml(title)}</h3><p>${escapeHtml(device.address)} · ${escapeHtml(device.screen_size || "screen unknown")}</p><small>${escapeHtml(version)} · ${escapeHtml(device.classification || "unknown")}</small></div><span class="status ${safe ? "online" : "waiting"}">${escapeHtml(device.adb_state)}</span><div class="adb-actions"><button data-adb-local="${escapeHtml(device.address)}" data-migrate-debug="${device.app_version ? "true" : "false"}" ${!safe || this.busy ? "disabled" : ""}>${localAction}</button><button class="primary" data-adb-update="${escapeHtml(device.address)}" ${!safe || this.busy ? "disabled" : ""}>${action}</button></div></article>`;
  }

  tokenDialog() {
    return `<div class="scrim"><section class="dialog ok">
      <div class="dialog-head"><div class="grow"><span class="t-label">Panel paired</span>
        <h2>Save this token now</h2>
        <p>Home Assistant will not display it again. Rotating it later requires re-pairing the panel.</p></div></div>
      <div class="dialog-body">
        <div class="token-field"><code class="mono">${escapeHtml(this.token.value)}</code><button id="copy-token">Copy</button></div>
        <div class="actions split"><button id="download-token">Download</button><button id="close-token" class="primary">I saved it</button></div>
      </div></section></div>`;
  }

  entityOptions(domains, selected, emptyLabel) {
    const states = Object.values(this._hass?.states || {}).filter((item) => domains.includes(item.entity_id.split(".")[0]));
    states.sort((a, b) => this.entityLabel(a).localeCompare(this.entityLabel(b)));
    return `<option value="">${escapeHtml(emptyLabel)}</option>` + states.map((item) =>
      `<option value="${escapeHtml(item.entity_id)}" ${item.entity_id === selected ? "selected" : ""}>${escapeHtml(this.entityLabel(item))}</option>`
    ).join("");
  }

  entityLabel(state) {
    return `${state.attributes?.friendly_name || state.entity_id} · ${state.entity_id}`;
  }

  entityPicker(domains, selected, placeholder, field, key, fieldName = "entity_id") {
    const states = Object.values(this._hass?.states || {}).filter((item) => domains.includes(item.entity_id.split(".")[0]));
    states.sort((a, b) => this.entityLabel(a).localeCompare(this.entityLabel(b)));
    const selectedState = states.find((item) => item.entity_id === selected);
    const display = selectedState ? this.entityLabel(selectedState) : selected;
    return `<div class="entity-picker" data-entity-picker="${escapeHtml(key)}"><input type="hidden" ${field(fieldName)} value="${escapeHtml(selected || "")}"><input class="entity-search" data-entity-search="${escapeHtml(key)}" type="search" value="${escapeHtml(display || "")}" placeholder="${escapeHtml(placeholder)}" autocomplete="off" aria-label="${escapeHtml(placeholder)}"><div class="entity-results" data-entity-results="${escapeHtml(key)}" hidden>${states.map((state) => { const label = this.entityLabel(state); return `<button type="button" data-entity-option="${escapeHtml(state.entity_id)}" data-entity-label="${escapeHtml(label)}" data-entity-terms="${escapeHtml(label.toLowerCase())}"><b>${escapeHtml(state.attributes?.friendly_name || state.entity_id)}</b><small>${escapeHtml(state.entity_id)}</small></button>`; }).join("")}</div></div>`;
  }

  widgetName(widget) {
    if (widget.type === "entity_button") {
      const domain = String(widget.entity_id || "").split(".")[0];
      return { scene: "Scene", script: "Script", automation: "Automation" }[domain] || "Home control";
    }
    if (widget.type === "sensor") return "Sensor";
    if (widget.type === "history") return "History";
    if (widget.type === "intercom") return "Intercom";
    if (widget.type === "power") return "Power";
    if (widget.type === "thermostat") return "Thermostat";
    if (widget.type === "weather") return "Weather";
    if (widget.type === "camera") return "Camera";
    return "Legacy automatic controls";
  }

  iconPicker(page, widget, index, field) {
    const selected = widget.icon || "auto";
    const selectedName = CONTROL_ICONS.find(([id]) => id === selected)?.[1] || "Auto";
    const categories = [["all", "All"], ["lighting", "Lights"], ["air", "Air"], ["power", "Power"], ["covers", "Covers"], ["climate", "Climate"], ["security", "Security"], ["actions", "Actions"], ["appliances", "Appliances"], ["cleaning", "Cleaning"], ["water", "Water"], ["media", "Media"], ["rooms", "Rooms"]];
    return `<details class="icon-picker" data-icon-category="all"><summary>Icon <b>${escapeHtml(selectedName)}</b></summary><input class="icon-search" data-icon-search="${escapeHtml(page.id)}-${index}" type="search" placeholder="Search icons…" aria-label="Search icons"><div class="icon-categories">${categories.map(([id, name]) => `<button type="button" data-icon-category-button="${id}" class="${id === "all" ? "active" : ""}">${name}</button>`).join("")}</div><div class="icon-grid" data-icon-grid="${escapeHtml(page.id)}-${index}">${CONTROL_ICONS.map(([id, name, glyph, category]) => `<label title="${escapeHtml(name)}" data-icon-name="${escapeHtml(`${name} ${id}`.toLowerCase())}" data-icon-category-option="${escapeHtml(category)}"><input type="radio" name="icon-${escapeHtml(page.id)}-${index}" value="${escapeHtml(id)}" ${field("icon")} ${selected === id ? "checked" : ""}><span>${glyph}</span><small>${escapeHtml(name)}</small></label>`).join("")}</div></details>`;
  }

  /**
   * Which of an entity's fan or swing modes the panel offers.
   *
   * The entity is asked what it has; this only narrows it. Nothing ticked
   * means the panel shows them all, which is what a thermostat nobody has
   * configured already does — so an existing panel is unchanged until
   * someone makes a choice here.
   *
   * Worth narrowing because some units report a dozen swing positions, and
   * the sheet listing them is two per row on a 480 pixel screen.
   */
  modeChoices(widget, entityId, attribute, title, field) {
    const reported = this._hass?.states?.[entityId]?.attributes?.[attribute];
    if (!Array.isArray(reported) || reported.length < 2) return "";
    const chosen = Array.isArray(widget[attribute]) ? widget[attribute] : [];
    const tooMany = reported.length > 8;
    return `<details class="mode-choices" ${tooMany && !chosen.length ? "open" : ""}><summary>${title} <b>${chosen.length ? `${chosen.length} of ${reported.length}` : `all ${reported.length}`}</b></summary>
      <div class="inline-checks">${reported.map((mode) => `<label class="check"><input type="checkbox" ${field(attribute)} data-mode-value="${escapeHtml(String(mode))}" ${chosen.includes(mode) ? "checked" : ""}> ${escapeHtml(String(mode))}</label>`).join("")}</div>
      <small>${tooMany ? `This unit reports ${reported.length} of them, which is more than the panel's sheet can show at once. ` : ""}Tick the ones worth having on a wall. None ticked shows every one the entity reports, and at most 8 can be chosen.</small></details>`;
  }

  /**
   * The one tile editor.
   *
   * A page of tiles has a single kind of slot, and what goes in it is a
   * question about the entity, not about the slot: a light switches, a scene
   * runs, a sensor only reads. Asking for the kind first made a sensor look
   * like a kind of page, which it never was — the panel has always drawn one
   * in the same grid as the controls.
   *
   * The options follow from the domain, so the form for a scene has no timer
   * and the form for a sensor has nothing but its entity and its name.
   */
  tileEditor(page, widget, index, field, pickerKey) {
    const entity = widget.entity_id || "";
    const domain = entity.split(".")[0];
    const reading = ["sensor", "binary_sensor"].includes(domain);
    // Nothing to hold at a level and no state worth timing out: a button.
    const runnable = ["scene", "script", "automation"].includes(domain);
    const note = reading
      ? "Shown as a reading. A sensor tile displays its value and does nothing when tapped."
      : runnable
        ? "Tapping this tile runs it: a scene is activated, a script or automation is run once."
        : "The panel automatically uses the correct native control for this entity's capabilities.";
    const picker = this.entityPicker(NSPanelCompanionPanel.TILE_DOMAINS, entity,
      "Search lights, covers, scenes, sensors…", field, pickerKey);
    if (reading) return `<label>Tile entity${picker}</label><small>${note}</small>`;
    const checks = runnable ? "" : `
      <label class="check"><input type="checkbox" ${field("show_timer")} ${widget.show_timer !== false ? "checked" : ""}> Show timer</label>
      <label class="check"><input type="checkbox" ${field("show_schedule")} ${widget.show_schedule !== false ? "checked" : ""}> Show schedule</label>
      <label class="check"><input type="checkbox" ${field("card_tap")} ${widget.card_tap === true ? "checked" : ""}> Use whole card as button</label>`;
    const fanSpeed = domain === "fan" ? `
      <label class="check"><input type="checkbox" ${field("show_fan_speed")} ${widget.show_fan_speed === true ? "checked" : ""}> Show fan speed control</label>` : "";
    // Two settings about how the panel presents an entity rather than what
    // the entity is, each offered only where it means something.
    const invert = domain === "cover" ? `
      <label class="check"><input type="checkbox" ${field("invert_position")} ${widget.invert_position === true ? "checked" : ""}> Read the position the other way round</label>` : "";
    const brightnessWhenOff = domain === "light" ? `
      <label class="check"><input type="checkbox" ${field("brightness_when_off")} ${widget.brightness_when_off === true ? "checked" : ""}> Keep the brightness bar while the light is off</label>` : "";
    const presets = runnable ? "" : `
      <label>Timer presets in minutes<input ${field("timer_presets")} value="${escapeHtml((widget.timer_presets || [5, 15, 30, 60]).join(", "))}" placeholder="5, 15, 30, 60">
        <small>Up to four touch-friendly choices.</small></label>`;
    const gradual = domain === "cover" ? `
      <div class="widget-fields">
        <label>Gradual open script (optional)${this.entityPicker(["script"], widget.gradual_open_script || widget.gradual_cover_script || null, "Search script entities…", field, `${pickerKey}-gradual-open`, "gradual_open_script")}</label>
        <label>Gradual close script (optional)${this.entityPicker(["script"], widget.gradual_close_script || null, "Search script entities…", field, `${pickerKey}-gradual-close`, "gradual_close_script")}</label>
      </div><small>Each configured script adds its matching action to curtain controls and schedules.</small>` : "";
    return `<label>Tile entity${picker}</label><small>${note}</small>
      ${this.iconPicker(page, widget, index, field)}
      <div class="control-checks inline-checks">${checks}${fanSpeed}${invert}${brightnessWhenOff}</div>
      ${domain === "cover" ? `<small>Some motors can only be inverted as a whole, so open and close come out right while the percentage does not. This turns the percentage round on the panel: 0% is the curtain at rest.</small>` : ""}
      ${domain === "light" ? `<small>Home Assistant reports no brightness while a light is off, so the panel offers on and off instead. Keeping the bar lets you turn the light on at a level.</small>` : ""}${presets}${gradual}`;
  }

  widgetEditor(page, widget, index) {
    const field = (name) => `data-widget-field="${name}" data-page-id="${escapeHtml(page.id)}" data-widget-index="${index}"`;
    const entity = widget.entity_id || "";
    let configuration = "";
    const pickerKey = `${page.id}-${index}`;
    if (widget.type === "thermostat") configuration = `<label>Climate entity${this.entityPicker(["climate"], entity, "Search thermostats…", field, pickerKey)}</label><small>Heat, cool, auto, dry, and dual set points follow the capabilities reported by this entity.</small>${this.modeChoices(widget, entity, "fan_modes", "Fan speeds", field)}${this.modeChoices(widget, entity, "swing_modes", "Swing positions", field)}`;
    if (widget.type === "weather") configuration = `<div class="widget-fields"><label>Weather entity${this.entityPicker(["weather"], entity, "Search weather entities…", field, pickerKey)}</label><label>Daily forecast<select ${field("forecast_days")}><option value="1" ${Number(widget.forecast_days ?? 5) === 1 ? "selected" : ""}>1 day</option><option value="3" ${Number(widget.forecast_days ?? 5) === 3 ? "selected" : ""}>3 days</option><option value="5" ${Number(widget.forecast_days ?? 5) === 5 ? "selected" : ""}>5 days</option></select></label></div><label class="check"><input type="checkbox" ${field("show_hourly")} ${widget.show_hourly !== false ? "checked" : ""}> Show next-hours forecast</label>`;
    // A scene, script, or automation has nothing to hold at a level and no
    // state worth timing out: it is a button. Offering it a timer and a
    // schedule offered actions the panel would call meaningless services for.
    if (widget.type === "entity_button" || widget.type === "sensor") {
      configuration = this.tileEditor(page, widget, index, field, pickerKey);
    }
    if (widget.type === "intercom") configuration = this.editor?.layout?.intercom?.enabled
      ? `<small>Lists your other panels. Nothing to configure &mdash; the panel decides who it can call from who else is connected.</small>`
      : `<small>Intercom is switched off for this panel, so this page is not sent to it. Switch it on in general settings and the page returns &mdash; nothing here is lost.</small>`;
    if (widget.type === "history") configuration = `<label>Entity${this.entityPicker(["sensor", "binary_sensor", "climate", "number"], entity, "Search entities…", field, pickerKey)}</label><label>Span<select ${field("history_range")}><option value="6h" ${String(widget.history_range || "24h") === "6h" ? "selected" : ""}>6 hours</option><option value="24h" ${String(widget.history_range || "24h") === "24h" ? "selected" : ""}>24 hours</option><option value="7d" ${String(widget.history_range || "24h") === "7d" ? "selected" : ""}>7 days</option><option value="30d" ${String(widget.history_range || "24h") === "30d" ? "selected" : ""}>30 days</option></select><small>The span the page opens on. The panel remembers whichever you last picked on it. Needs the recorder; entities without long-term statistics fall back to raw history, which only reaches as far as your purge window.</small></label>`;
    if (widget.type === "camera") {
      const selectedCamera = widget.scrypted_bridge_id && widget.scrypted_camera_id ? `${widget.scrypted_bridge_id}|${widget.scrypted_camera_id}` : "";
      configuration = `<label>Scrypted camera<select data-camera-source ${field("scrypted_source")} required><option value="">Select camera</option>${this.scryptedDoorbells.map((item) => { const value = `${item.bridge_id}|${item.id}`; return `<option value="${escapeHtml(value)}" ${selectedCamera === value ? "selected" : ""}>${escapeHtml(item.name)}</option>`; }).join("")}</select></label><div class="inline-checks"><label class="check"><input type="checkbox" ${field("incoming_audio")} ${widget.incoming_audio ? "checked" : ""}> Play incoming audio</label></div><label class="check"><input type="checkbox" ${field("show_intercom")} ${widget.show_intercom || widget.tap_action === "intercom" ? "checked" : ""}> Show intercom button</label><small>Adds a hold-to-talk button under the picture. The page is already full-screen, so tapping it does nothing.</small></label><small>The stream starts only while this page is visible and stops immediately after swiping away.</small>`;
    }
    if (widget.type === "controls") configuration = `<div class="notice draft-note">Legacy component: it automatically selects the first four supported controls. Replace it with explicit Home control components for predictable layouts.</div>`;
    return `<article class="widget-card" data-widget-drop="${index}" data-widget-page="${escapeHtml(page.id)}"><div class="widget-body">${configuration}<label>Custom label <span class="optional">Optional</span><input ${field("label")} maxlength="48" value="${escapeHtml(widget.label || "")}" placeholder="Use the Home Assistant name"></label></div></article>`;
  }

  /**
   * The header every workspace screen wears.
   *
   * The page editor used to drop the tab bar and keep only breadcrumbs,
   * which left no way to Doorbell or Diagnostics without climbing a crumb
   * and made the editor look like a different application.
   */
  /**
   * A brightness as a slider with its number beside it.
   *
   * A box asks someone to imagine what 40 per cent looks like. A slider they
   * can drag while looking at the panel does not, and the reading stays
   * because the value is also a thing to be told rather than only felt.
   */
  brightnessSlider(name, label, value, hint) {
    const current = Number(value);
    return `<label class="slider-row">${label}
      <span class="slider-field">
        <input name="${name}" type="range" min="0" max="100" step="1" value="${current}"
          data-slider-for="${name}">
        <output data-slider-value="${name}">${current}%</output>
      </span>
      <small>${hint}</small></label>`;
  }

  /**
   * What the panel's light sensor reads right now.
   *
   * The thresholds are in the sensor's own units — this hardware reports
   * something that is plainly not lux — so the only way to choose them is to
   * look at the number while the room is as you mean it.
   */
  ambientNow() {
    const panel = this.panels.find((item) => item.panel_id === this.editor?.panel?.panel_id);
    const reading = panel?.ambient_light;
    if (reading === null || reading === undefined) {
      return `<div class="foot">This panel has not reported a light reading yet. It arrives with the next heartbeat, within a minute.</div>`;
    }
    return `<div class="detail ambient-now"><div class="grow"><div class="t-control">Reading now · ${escapeHtml(String(reading))}</div>
      <div class="sub">In the sensor's own units, not lux. Watch it with the lights on and off to choose the two below.</div></div></div>`;
  }

  /**
   * What the two thresholds mean, in the reading someone is looking at.
   *
   * The band between them keeps whichever level the panel is already on.
   * That is what stops a wavering sensor stepping the screen back and
   * forth, and it is the part nobody can infer from two numbers in two
   * boxes — "dark below 2000, bright above 3000" says nothing about 2500.
   */
  roomLightExplainer(layout) {
    const dark = Number(layout.dark_below ?? 3000);
    const bright = Number(layout.bright_above ?? 6000);
    const panel = this.panels.find((item) => item.panel_id === this.editor?.panel?.panel_id);
    const reading = panel?.ambient_light;
    if (dark >= bright) {
      return `<div class="foot">A reading below ${dark} is dark and anything above is bright, with no band in between.</div>`;
    }
    const now = reading === null || reading === undefined ? ""
      : reading < dark ? ` It reads ${reading} now, so the panel is on the dark level.`
      : reading > bright ? ` It reads ${reading} now, so the panel is on the bright level.`
      : ` It reads ${reading} now, which is inside that band: the panel stays on whichever level it was already using.`;
    return `<div class="foot">Between ${dark} and ${bright} nothing changes. Coming from a lit room the panel stays bright
      until the reading drops below ${dark}; coming from darkness it stays dark until it rises above ${bright}. Set both to
      the same number for no band at all.${now}</div>`;
  }

  /**
   * The Notifications tab: five sounds, quiet hours, and what each kind does
   * inside them.
   *
   * A layout published before this block existed falls back to the old
   * doorbell chime and intercom ring, the same way the backend migrates it.
   */
  notificationSettings(layout) {
    const block = layout.notifications || {};
    const kind = (name, fallback) => ({ ...fallback, ...(block[name] || {}) });
    const doorbell = kind("doorbell", { sound: layout.doorbell?.chime || "off", volume: layout.doorbell?.chime_volume ?? 70, dnd: "ring" });
    const intercom = kind("intercom", { sound: layout.intercom?.ring || "off", volume: layout.intercom?.ring_volume ?? 70, dnd: "ring" });
    const normal = kind("normal", { sound: "notify_soft", volume: 60, dnd: "silent", duration: 6, repeat_every: 0, repeat_times: 3 });
    const everyChoices = [[0, "Never"], [30, "Every 30 seconds"], [60, "Every minute"], [120, "Every 2 minutes"], [300, "Every 5 minutes"]];
    const timesChoices = [[3, "3 times"], [5, "5 times"], [10, "10 times"], [0, "Until answered"]];
    const important = kind("important", { sound: "notify_alert", volume: 80, repeat_every: 0, repeat_times: 3 });
    // Until saved once, a question rings as the important settings say, as the backend reads it.
    const question = kind("question", { sound: important.sound, volume: important.volume, repeat_every: important.repeat_every, repeat_times: important.repeat_times, dnd: "ring" });
    const idleClose = block.idle_close ?? true;
    const idleSeconds = Number(block.idle_close_seconds ?? 60);
    const sync = block.sync ?? true;
    const choice = (label, name, value, options) => `<label>${label}<select name="${name}" form="panel-general">${options.map(([v, text]) => `<option value="${v}" ${Number(value) === v ? "selected" : ""}>${text}</option>`).join("")}</select></label>`;
    const dnd = { enabled: false, from: "22:00", to: "07:00", ...(block.dnd || {}) };
    const off = dnd.enabled ? "" : " off";
    const behaviour = (label, name, value) => `<label class="quiet-behaviour${off}" data-quiet-behaviour>${label}<select name="${name}" form="panel-general">${DND_BEHAVIOURS.map((option) => `<option value="${option.value}" ${value === option.value ? "selected" : ""}>${option.label}</option>`).join("")}</select></label>`;
    // One group per kind of alert, each with everything that kind does —
    // its sound, how long and how often, and what it does in quiet hours —
    // and the quiet-hours window itself last, since every group refers to it.
    return `<fieldset class="notifications" aria-label="Doorbell"><div class="band-label">Doorbell</div>
          ${soundField("Sound", "notify_doorbell_sound", doorbell.sound, "notify_doorbell_volume", doorbell.volume, "panel-general", RING_SOUNDS, true)}
          ${behaviour("During quiet hours", "dnd_doorbell", doorbell.dnd)}
          <small>Rings until someone answers. It stays silent while the doorbell's incoming audio starts muted.</small>
        </fieldset>
        <fieldset class="notifications" aria-label="Intercom"><div class="band-label">Intercom</div>
          ${soundField("Sound", "notify_intercom_sound", intercom.sound, "notify_intercom_volume", intercom.volume, "panel-general", RING_SOUNDS, true)}
          ${behaviour("During quiet hours", "dnd_intercom", intercom.dnd)}
          <small>Rings until the call is answered or declined.</small>
        </fieldset>
        <fieldset class="notifications" aria-label="Notification"><div class="band-label">Notification</div>
          ${soundField("Sound", "notify_normal_sound", normal.sound, "notify_normal_volume", normal.volume, "panel-general", NOTIFICATION_SOUNDS, true)}
          <label>Banner stays for, seconds<input name="notify_normal_duration" form="panel-general" type="number" min="3" max="30" value="${Number(normal.duration ?? 6)}"><small>3–30. A finger on the banner pauses it.</small></label>
          ${choice("Repeat", "notify_normal_repeat_every", normal.repeat_every, everyChoices)}
          ${choice("Stop after", "notify_normal_repeat_times", normal.repeat_times, timesChoices.map(([v, text]) => [v, v === 0 ? "Until read" : text]))}
          <small>While it is unread, the banner comes back with its sound. Opening it or marking it read stops it.</small>
          ${behaviour("During quiet hours", "dnd_normal", normal.dnd)}
        </fieldset>
        <fieldset class="notifications" aria-label="Important notification"><div class="band-label">Important notification</div>
          ${soundField("Sound", "notify_important_sound", important.sound, "notify_important_volume", important.volume, "panel-general", NOTIFICATION_SOUNDS, true)}
          ${choice("Repeat", "notify_important_repeat_every", important.repeat_every, everyChoices)}
          ${choice("Stop after", "notify_important_repeat_times", important.repeat_times, timesChoices)}
          <small>While it is unanswered, its sound plays again; the sheet stays on screen. GOT IT or LATER stops it.</small>
          <label class="quiet-behaviour${off}" data-quiet-behaviour>During quiet hours<span class="fixed-setting">Always rings</span></label>
          <small>Important notifications ignore quiet hours &mdash; that is what they are for. Send routine news as a normal notification.</small>
        </fieldset>
        <fieldset class="notifications" aria-label="Question"><div class="band-label">Question</div>
          ${soundField("Sound", "notify_question_sound", question.sound, "notify_question_volume", question.volume, "panel-general", NOTIFICATION_SOUNDS, true)}
          ${choice("Repeat", "notify_question_repeat_every", question.repeat_every, everyChoices)}
          ${choice("Stop after", "notify_question_repeat_times", question.repeat_times, timesChoices)}
          <small>A notification with buttons to answer, such as Backup power asking about the AC. While it is unanswered, its sound plays again. It starts with the Important settings; once published, it keeps its own.</small>
          ${behaviour("During quiet hours", "dnd_question", question.dnd)}
          <small>Silent still shows the question, so it can be answered; whatever happens when nobody answers still happens.</small>
        </fieldset>
        <fieldset class="notifications" aria-label="Notification screens"><div class="band-label">Notification screens</div>
          <label class="check"><input name="notify_idle_close" form="panel-general" type="checkbox" ${idleClose ? "checked" : ""}> Close when idle</label>
          <label class="idle-close-row${idleClose ? "" : " off"}" data-idle-close-row>After, seconds<input name="notify_idle_close_seconds" form="panel-general" type="number" min="15" max="300" value="${idleSeconds}"><small>15–300. The list, an opened notification and an important one close, and the panel is back on its page. An important one stays unread, as with LATER.</small></label>
          <label class="check"><input name="notify_sync" form="panel-general" type="checkbox" ${sync ? "checked" : ""}> Sync read and deleted with other panels</label>
          <small>Reading, marking unread or deleting a notification here does the same on every other panel with this on.</small>
        </fieldset>
        <fieldset class="notifications" aria-label="Quiet hours"><div class="band-label">Quiet hours</div>
          <label class="check"><input name="dnd_enabled" form="panel-general" type="checkbox" ${dnd.enabled ? "checked" : ""}> Quiet hours</label>
          <div class="hours"><label>From<input name="dnd_from" form="panel-general" type="time" value="${escapeHtml(String(dnd.from))}"></label><label>To<input name="dnd_to" form="panel-general" type="time" value="${escapeHtml(String(dnd.to))}"></label></div>
          <small>A window may cross midnight. Inside it, each kind does what its &ldquo;During quiet hours&rdquo; says above; outside it, or while quiet hours are off, everything rings as usual.</small>
        </fieldset>
        <div class="settings-card notification-tests">
          <div class="band-label">Test on this panel</div>
          <div class="test-buttons">
            ${[["doorbell", "Doorbell"], ["intercom", "Intercom call"], ["normal", "Notification"], ["important", "Important"], ["question", "Question"]]
              .map(([kind, label]) => `<button type="button" data-notification-test="${kind}" ${this.busy || this.editor?.panel?.revoked ? "disabled" : ""}>${label}</button>`).join("")}
          </div>
          <small>Each one goes through the panel exactly as the real thing does, with the settings as published &mdash; publish first to try a change. Quiet hours apply. The intercom call rings from &ldquo;Test call&rdquo; and ends by itself after a few seconds; answering it just ends it. The test question closes when either button is tapped, or a minute after its countdown runs out.</small>
          ${this.notificationTestMessage ? `<div class="notice" role="status">${escapeHtml(this.notificationTestMessage)}</div>` : ""}
        </div>`;
  }

  workspaceChrome(tab) {
    const { panel } = this.editor;
    const dirty = this.editor.dirty?.size || 0;
    const online = !panel.revoked && panel.last_seen && Date.now() - new Date(panel.last_seen).getTime() < 45000;
    const saved = this.justSaved();
    const problem = this.editor?.problem;
    // On a phone the bar sits at the bottom of the screen and is only there
    // when it has something to say; on a desk it stays in the header.
    const idle = !dirty && !saved && !problem;
    return `<div class="chrome"><header class="app-bar">
        <a href="#" class="bar-icon back" data-close-editor aria-label="Back to panels">${BAR_ICONS.back}</a>
        <span class="mark"></span>
        <div class="crumbs"><a href="#" data-close-editor>Panels</a><span class="sep">/</span>
          <h1 class="here">${escapeHtml(panel.name)}</h1></div>
        <span class="status ${online ? "online" : "waiting"}">${panel.revoked ? "revoked" : online ? "online" : "offline"}</span>
        <span class="spacer"></span>
        <div class="save-bar${idle ? " idle" : ""}">
          ${saveStateHtml({ dirty, saved, problem })}
          <button type="button" id="revert-workspace" ${this.busy || !dirty ? "disabled" : ""}>Revert</button>
          <button type="button" id="save-workspace" class="primary" ${this.busy || !dirty ? "disabled" : ""}>Save layout</button>
        </div>
      </header>
      <nav class="tabs" aria-label="Panel configuration">
        ${[["general", "General"], ["pages", "Pages"], ["doorbell", "Doorbell"], ["intercom", "Intercom"], ["notifications", "Notifications"], ["diagnostics", "Diagnostics"]]
          .map(([id, label]) => `<button type="button" data-workspace-tab="${id}" class="${tab === id ? "active" : ""}">${label}</button>`).join("")}
      </nav></div>`;
  }

  /**
   * The page editor: pages, board, inspector (§8).
   *
   * It replaced a dialog opened from inside another dialog, where every
   * component's form was expanded at once in one scrolling column and the
   * preview — the only thing showing the result — took no part in the work.
   * Here the board *is* the selector, and exactly one form is on screen.
   */
  pageEditorRoute(page) {
    const index = this.editor.draftPages.indexOf(page);
    return `${this.workspaceChrome("pages")}
      <div class="editor">
        ${this.pageRail(page)}
        ${this.pageBoard(page, index)}
        ${this.pageInspector(page)}
      </div>`;
  }

  /** Left: the pages of this panel, in swipe order. */
  pageRail(active) {
    const pages = this.editor.draftPages;
    return `<div class="rail">
      <div class="rail-head"><span class="t-label">Pages · swipe order</span></div>
      ${pages.map((page, index) => `<div class="page-item ${page.id === active.id ? "selected" : ""}"
          draggable="true" data-page-drag="${index}"
          data-select-page="${escapeHtml(page.id)}" data-page-drop="${index}">
          <span class="index">${String(index + 1).padStart(2, "0")}</span>
          <div class="grow"><div class="name truncate">${escapeHtml(page.title || "Untitled")}</div>
            ${describePage(page, page.title) ? `<div class="meta">${describePage(page, page.title)}</div>` : ""}</div>
          <span class="drag" title="Drag to reorder" aria-hidden="true">⠿</span>
        </div>`).join("")}
      <div class="add-page" id="add-page-rail" role="button" tabindex="0">＋ Add page</div>
      <div class="rail-foot">Panels swipe left to right in this order. The default page is set under General.</div>
    </div>`;
  }

  /**
   * Centre: the page as a schematic, which is also the selector.
   *
   * A wireframe on purpose — monospace, one accent, no panel colours — so it
   * is never mistaken for a rendering of the panel. The app remains the
   * rendering authority.
   */
  pageBoard(page, pageIndex) {
    const widgets = page.widgets || [];
    const full = widgets.some((widget) => NSPanelCompanionPanel.fullScreenTypes.includes(widget.type));
    const capacity = full ? 1 : 4;
    const slots = widgets.map((widget, index) => {
      const selected = this.editor.selectedWidgetIndex === index;
      const entity = widget.entity_id ? escapeHtml(widget.entity_id) : "";
      const flags = widgetFlags(widget);
      return `<div class="slot ${selected ? "selected" : ""}" data-select-widget="${index}" data-slot-drop="${index}" tabindex="0">
        <span class="kind">${full ? "FULL SCREEN" : `SLOT ${index + 1}`} · ${escapeHtml(this.widgetName(widget).toUpperCase())}</span>
        <span class="name truncate">${escapeHtml(widget.label || this.widgetName(widget))}</span>
        ${entity ? `<span class="id truncate">${entity}</span>` : ""}
        ${flags ? `<span class="flags">${escapeHtml(flags)}</span>` : ""}
      </div>`;
    }).join("");
    // A page with nothing on it has no shape yet: drawing four slots said it
    // was a controls page, which most pages are not. Ask instead.
    const undecided = !widgets.length;
    const empties = undecided ? 1 : Math.max(0, capacity - widgets.length);
    const adders = Array.from({ length: empties }, () =>
      `<div class="slot empty ${undecided ? "choose" : ""}" data-add-slot="${escapeHtml(page.id)}" tabindex="0" role="button">
        <span class="plus">＋</span><span class="kind">${undecided ? "CHOOSE WHAT THIS PAGE SHOWS" : "ADD COMPONENT"}</span>
        ${undecided ? `<span class="name">One full-screen component, or up to four tiles</span>` : ""}</div>`).join("");
    return `<div class="stage">
      <div class="stage-head"><span class="t-control">${escapeHtml(page.title || "Untitled")}</span>
        <span class="id">page id · ${escapeHtml(page.id)}</span><span class="grow"></span>
        <span class="t-label">480 × 480 · schematic</span></div>
      <div class="board">
        <div class="board-status"><span>STATUS BAR · CLOCK · MIC</span>
          <span class="pager">${this.editor.draftPages.map((_, index) => `<i class="${index === pageIndex ? "on" : ""}"></i>`).join("")}</span></div>
        <div class="slots ${full || undecided ? "full" : ""}">${slots}${adders}</div>
      </div>
      <div class="stage-foot"><span class="grow">${undecided
          ? "Thermostat, weather, camera, history, power and intercom take the whole screen. Controls, scenes and sensors share a page, four tiles at most."
          : full ? "One slot, no add affordance. Swapping the type is the only edit the board offers."
          : `Click a slot to edit it · slot ${widgets.length} of ${capacity}`}</span>
        <button type="button" class="small" data-page-action="duplicate" data-page-index="${pageIndex}" ${this.editor.draftPages.length >= 8 ? "disabled" : ""}>Duplicate page</button>
        <button type="button" class="small danger quiet" data-page-action="delete" data-page-index="${pageIndex}">Delete page</button></div>
    </div>`;
  }

  /** Whether Backup power is set up in Home Assistant: the outage pill and the Power page read only it. */
  hasBackupPower() {
    return Boolean(this._hass?.config?.components?.includes("backup_power"));
  }

  /**
   * The component types, in the two groups that actually differ.
   *
   * Sensor sat beside thermostat and weather as though choosing it made a
   * sensor page. It does not: the panel puts a sensor in the same grid as
   * the controls, and always has. Listing it under the tiles says so.
   */
  addComponentPanel(page) {
    const widgets = page.widgets || [];
    const full = NSPanelCompanionPanel.fullScreenTypes;
    const occupied = widgets.length > 0;
    const hasFull = widgets.some((widget) => full.includes(widget.type));
    // The panel gives a grid page four cells, whatever is in them.
    const grid = hasFull || widgets.length >= 4;
    const types = [
      ["entity_button", "Controls", "Up to four tiles: lights, covers, scenes, sensors", grid],
      ["thermostat", "Thermostat", "Full screen", occupied],
      ["weather", "Weather", "Full screen", occupied],
      ["camera", "Camera", "Full screen — needs Scrypted", occupied],
      ["history", "History", "Full screen — one entity over time", occupied],
      ["power", "Power", this.hasBackupPower() ? "Full screen — Backup power" : "Needs the Backup power integration", occupied || !this.hasBackupPower()],
      ...(this.editor?.layout?.intercom?.enabled
        ? [["intercom", "Intercom", "Full screen — call another panel", occupied]] : []),
    ];
    return `<div class="inspector">
      <div class="inspector-head"><span class="t-label accent">${occupied ? `Add to slot ${widgets.length + 1}` : "What this page shows"}</span>
        <span class="grow"></span>
        <button type="button" class="quiet small" id="cancel-add" title="Close">✕</button></div>
      <div class="inspector-body" style="padding:0">
        <div class="add-grid">${types.map(([type, name, note, disabled]) => `
          <button type="button" data-add-type="${type}" data-add-page="${escapeHtml(page.id)}" ${disabled ? "disabled" : ""}>
            <b>${name}</b><small>${note}</small></button>`).join("")}</div>
      </div>
    </div>`;
  }

  /** Right: exactly one thing — the selected slot, or the page itself. */
  pageInspector(page) {
    if (this.editor.adding === page.id) return this.addComponentPanel(page);
    const index = this.editor.selectedWidgetIndex;
    const widget = index === null || index === undefined ? null : page.widgets?.[index];
    if (!widget) {
      return `<div class="inspector">
        <div class="inspector-head"><span class="t-label">Page</span></div>
        <div class="inspector-body">
          <label class="field"><span class="label">Title</span>
            <input data-page-title="${this.editor.draftPages.indexOf(page)}" maxlength="48" value="${escapeHtml(page.title || "")}"></label>
          <label class="field"><span class="label">Page ID</span>
            <input class="mono" value="${escapeHtml(page.id)}" readonly>
            <span class="hint">Set when the page is created; the panel remembers it across publishes.</span></label>
          <div class="field"><span class="label">Components</span>
            <span class="hint">${describePage(page) || "one component"}. Thermostat, weather, camera, history, power and intercom are full-screen: choosing one clears the other slots.</span></div>
        </div>
      </div>`;
    }
    return `<div class="inspector">
      <div class="inspector-head"><span class="t-label accent">Slot ${index + 1} · ${escapeHtml(this.widgetName(widget))}</span>
        <span class="grow"></span>
        <button type="button" class="quiet small" id="clear-selection" title="Close">✕</button></div>
      <div class="inspector-body">
        ${this.widgetEditor(page, widget, index)}
        <div class="push"><button type="button" class="danger quiet" data-widget-action="delete" data-widget-index="${index}" data-widget-page="${escapeHtml(page.id)}">Remove component</button></div>
      </div>
    </div>`;
  }


  previewEntity(widget) {
    return this._hass?.states?.[widget.entity_id] || null;
  }

  weatherGlyph(condition) {
    return ({ "clear-night": "☾", sunny: "☀", partlycloudy: "◑", cloudy: "☁", rainy: "☂", pouring: "☔", lightning: "ϟ", "lightning-rainy": "ϟ", snowy: "❄", "snowy-rainy": "❄", fog: "≋", windy: "≈", hail: "◆" })[condition] || "◌";
  }



  editorDialog() {
    if (this.editor.activePageId) {
      const page = this.editor.draftPages.find((item) => item.id === this.editor.activePageId);
      if (page) return this.pageEditorRoute(page);
    }
    const { panel, layout } = this.editor;
    const doorbell = layout.doorbell || {};
    const selectedScrypted = doorbell.scrypted_bridge_id && doorbell.scrypted_doorbell_id
      ? `${doorbell.scrypted_bridge_id}|${doorbell.scrypted_doorbell_id}` : "";
    const tab = this.workspaceTab;
    return `${this.workspaceChrome(tab)}
      <main class="wide">${this.error ? `<div class="notice error">${escapeHtml(this.error)}</div>` : ""}
      <section class="workspace-panel" data-workspace-panel="general" ${tab === "general" ? "" : "hidden"}>
        <div class="workspace-grid"><div class="stack">
        <div class="workspace-intro"><h3>Panel identity</h3><p>Give this panel a name that describes its room or purpose. Its stable device ID never changes.</p></div>
        <form id="panel-general" class="settings-card">
          <label>Panel name<input name="panel_name" maxlength="64" required value="${escapeHtml(panel.name)}" placeholder="Living room"></label>
          <label>Panel theme<select name="theme_mode"><option value="inherit" ${this.editor.draftThemeMode === "inherit" ? "selected" : ""}>Auto · inherit Home Assistant</option><option value="light" ${this.editor.draftThemeMode === "light" ? "selected" : ""}>Light</option><option value="dark" ${this.editor.draftThemeMode === "dark" ? "selected" : ""}>Dark</option></select><small>Auto resolves the active Home Assistant light/dark appearance when the dashboard is published. Explicit Light or Dark stays fixed.</small></label>
          <fieldset class="display" aria-label="Display"><div class="band-label">Display</div><label class="check"><input name="keep_screen_on" type="checkbox" ${layout.keep_screen_on ? "checked" : ""}> Keep display on while dashboard is open</label><small>When disabled, the panel follows its Android display timeout.</small><label class="check"><input name="screen_schedule_enabled" type="checkbox" ${layout.screen_schedule_enabled ? "checked" : ""}> Only during these hours</label><div class="hours"><label>From<input name="screen_on_from" type="time" value="${escapeHtml(String(layout.screen_on_from || "07:00"))}"></label><label>To<input name="screen_on_to" type="time" value="${escapeHtml(String(layout.screen_on_to || "22:00"))}"></label></div><small>Outside these hours the panel lets its display sleep as usual, and waking on approach works again. A window may cross midnight. A call always lights the screen, whatever the hour.</small><label>Go dark after<input name="screen_off_after_seconds" type="number" min="10" max="600" data-unit="seconds" value="${Number(layout.screen_off_after_seconds ?? 30)}"><small>How long the display stays lit once the panel stops holding it on &mdash; outside the scheduled hours, or whenever &ldquo;keep display on&rdquo; is off. Without this the panel inherits its own Android timeout, which on this hardware is over two hours.</small></label><label class="check"><input name="wake_on_approach" type="checkbox" ${layout.wake_on_approach ? "checked" : ""}> Wake the display when someone approaches</label><small>Uses the panel's proximity sensor. Ignored while the display is set to stay on.</small><label>Wake sensitivity<select name="wake_sensitivity"><option value="high" ${String(layout.wake_sensitivity || "medium") === "high" ? "selected" : ""}>High &middot; from across the room</option><option value="medium" ${String(layout.wake_sensitivity || "medium") === "medium" ? "selected" : ""}>Medium</option><option value="low" ${String(layout.wake_sensitivity || "medium") === "low" ? "selected" : ""}>Low &middot; only up close</option></select><small>The sensor measures reflected light, so a lighter wall or a shelf in front of the panel reads closer. Lower the sensitivity if it wakes on its own.</small></label>${this.hasBackupPower()
            ? `<label class="check"><input name="show_outage_pill" type="checkbox" ${layout.show_outage_pill !== false ? "checked" : ""}> Show outage in the status strip</label><small>The nearest outage today, from Backup power.</small>`
            // Kept as it was while greyed out, so adding Backup power later brings the choice back unchanged.
            : `${layout.show_outage_pill !== false ? `<input type="hidden" name="show_outage_pill" value="on">` : ""}<label class="check off"><input type="checkbox" disabled ${layout.show_outage_pill !== false ? "checked" : ""}> Show outage in the status strip</label><small>Needs the Backup power integration, which isn't installed.</small>`}<label class="check"><input name="brightness_enabled" type="checkbox" ${layout.brightness_enabled ? "checked" : ""}> Set the display brightness</label><small>Off leaves it to the panel's own automatic brightness. On, the panel picks one of two levels from what its light sensor sees.</small>${this.brightnessSlider("brightness", "Bright room", layout.brightness ?? 60, "Per cent, while the room reads as bright.")}${this.brightnessSlider("dark_brightness", "Dark room", layout.dark_brightness ?? layout.night_brightness ?? 15, "Per cent, while it reads as dark. A call is always shown at the bright level.")}<div class="band-label">Room light</div>${this.ambientNow()}<label>Dark below<input name="dark_below" type="number" min="0" max="1000000" value="${Number(layout.dark_below ?? 3000)}"><small>The panel switches to the dark level once the reading falls below this.</small></label><label>Bright above<input name="bright_above" type="number" min="0" max="1000000" value="${Number(layout.bright_above ?? 6000)}"><small>And back to the bright level once it rises above this.</small></label><label>Change after<input name="light_settle_seconds" type="number" min="0" max="120" data-unit="seconds" value="${Number(layout.light_settle_seconds ?? 10)}"><small>0–120. The reading has to stay past a line this long before the level changes, so a shadow or a passing cloud doesn't. Touching the panel starts the wait again: someone using it never dims it. 0 changes at once.</small></label>${this.roomLightExplainer(layout)}</fieldset>
          <fieldset class="network" aria-label="Network"><div class="band-label">Network</div><label class="check"><input name="wifi_reconnect_enabled" type="checkbox" ${layout.wifi_reconnect_enabled ? "checked" : ""}> Reconnect when the signal stays poor</label><small>Phones and laptops move to a nearer access point by themselves; this hardware often will not. After a power cut a panel can come up on whichever router was already awake and stay on it. When enabled, the panel reconnects so Android chooses again.</small><label>Poor below<input name="wifi_reconnect_below_dbm" type="number" min="-90" max="-40" data-unit="dBm" value="${Number(layout.wifi_reconnect_below_dbm ?? -70)}"><small>Set this below what a healthy panel here reads, so it never fires on one that is simply far from the router. The panel tries five times, then stops and says so rather than reconnecting for ever.</small></label><label>Try again every<select name="wifi_reconnect_every_minutes">${minutesOptions([10, 15, 30, 60], layout.wifi_reconnect_every_minutes ?? 30)}</select><small>Between those five tries.</small></label><label class="check"><input name="wifi_lost_reconnect" type="checkbox" ${layout.wifi_lost_reconnect !== false ? "checked" : ""}> Rejoin when WiFi is lost</label><small>After a power cut the router can take longer to start than the panel. A few failed attempts make Android pause the network for five minutes, and the panel sits offline with the router in range. This makes it try again, and it keeps trying until it is back.</small><label>Try every<select name="wifi_lost_every_minutes">${minutesOptions([2, 5, 10, 15], layout.wifi_lost_every_minutes ?? 2)}</select><small>The first try is one minute after the link goes.</small></label></fieldset>
          <fieldset class="dashboard-behavior" aria-label="Dashboard behavior"><div class="band-label">Dashboard behavior</div><label>Return to first page after<input name="return_seconds" type="number" min="0" max="3600" value="${Number(layout.default_page_return_seconds ?? 60)}"><small>Seconds; use 0 to disable automatic return.</small></label><label class="check"><input name="show_clock" type="checkbox" ${layout.show_clock !== false ? "checked" : ""}> Show Home Assistant time</label><label class="check"><input name="show_mic_indicator" type="checkbox" ${layout.show_mic_indicator !== false ? "checked" : ""}> Show microphone privacy indicator</label><label>Keep microphone indicator green after use<input name="mic_indicator_linger_seconds" type="number" min="0" max="60" value="${Number(layout.mic_indicator_linger_seconds ?? 15)}"><small>Seconds; use 0 to show green only during active capture.</small></label></fieldset>
          <fieldset class="system-ui" aria-label="Android system UI"><div class="band-label">Android system UI</div><label>Navigation bar<select name="nav_bar_mode"><option value="listener" ${String(layout.nav_bar_mode || "listener") === "listener" ? "selected" : ""}>Hide, and re-hide when Android shows it</option><option value="immersive" ${String(layout.nav_bar_mode || "listener") === "immersive" ? "selected" : ""}>Suppress entirely (recommended)</option><option value="visible" ${String(layout.nav_bar_mode || "listener") === "visible" ? "selected" : ""}>Leave visible</option></select><small>Re-hiding lets the bar appear for a moment whenever a long press or an edge swipe summons it. Suppressing it stops Android summoning it at all.</small></label><label class="check"><input name="hide_accessibility_button" type="checkbox" ${layout.hide_accessibility_button ? "checked" : ""}> Hide the panel's floating back button</label><small>Suppressing the navigation bar and hiding the back button both need a system permission the updater add-on grants when it installs the app. If the panel has not been updated since this setting appeared, update it once and these will take effect.</small></fieldset>
          
          <label>Stable device ID<input value="${escapeHtml(panel.device_id)}" readonly></label>
          <dl><div><dt>Connection</dt><dd>${panel.revoked ? "Revoked" : panel.connected ? "Connected" : "Not connected"}</dd></div><div><dt>Registered</dt><dd>${formatDate(panel.created_at)}</dd></div><div><dt>App version</dt><dd>${escapeHtml(panel.app_version || "—")}</dd></div></dl>
          <div class="actions"><button class="primary" type="submit" ${this.busy ? "disabled" : ""}>Save general settings</button><button type="button" data-restart-panel ${this.busy ? "disabled" : ""}>Restart app</button><button type="button" data-reboot-panel ${this.busy ? "disabled" : ""}>Reboot panel</button></div>
        </form>
        </div>
        <aside class="stack">
          <div><span class="section-label">Pages on this panel</span>
            <div class="band">
              ${this.editor.draftPages.length
                ? this.editor.draftPages.map((page, index) => `<div class="row">
                    <span class="index">${String(index + 1).padStart(2, "0")}</span>
                    <span class="grow truncate">${escapeHtml(page.title || "Untitled")}</span>
                    <span class="muted">${(page.widgets || []).length}</span>
                  </div>`).join("")
                : `<div class="row"><span class="muted">No pages yet</span></div>`}
              <div class="row interactive" data-workspace-tab-link="pages" role="button" tabindex="0">
                <span class="grow accent">Edit pages →</span></div>
            </div>
            <p class="t-small" style="margin-top:10px">Order here is swipe order on the panel. Rearranging is done in the page editor.</p>
          </div>
        </aside>
        </div>
      </section>
      <form id="layout-editor" class="workspace-layout-form">
        <section class="workspace-panel" data-workspace-panel="pages" ${tab === "pages" ? "" : "hidden"}>
          <div class="workspace-intro"><h3>Pages</h3><p>Create and arrange the screens people reach by swiping on this panel. Changes stay in this workspace until you publish.</p></div>
          <div class="new-page">
            <div class="row tall"><span class="device-icon small">＋</span>
              <div class="grow"><div class="t-control">No pages configured</div>
                <div class="sub">This panel shows its native setup screen until it has one.</div></div></div>
            <label class="field"><span class="label">New page name</span>
              <input id="new-page-title" maxlength="48" placeholder="For example: Climate or Lights" ${this.editor.draftPages.length >= 8 ? "disabled" : ""}>
              <span class="hint">The panel swipes between pages in the order they are listed.</span></label>
            <div class="actions"><button id="add-page" type="button" class="primary" ${this.editor.draftPages.length >= 8 ? "disabled" : ""}>Add page</button></div>
          </div>
          ${this.editor.draftPages.some((page) => !(page.widgets || []).length) ? `<div class="notice draft-note">Pages without components remain drafts and cannot be published yet.</div>` : ""}

        </section>
        <section class="workspace-panel" data-workspace-panel="doorbell" ${tab === "doorbell" ? "" : "hidden"}>
          <div class="workspace-intro"><h3>Doorbell</h3><p>Choose the visitor trigger, video source, and intercom behavior for this panel.</p></div>
          <fieldset aria-label="Doorbell configuration"><div class="band-label">Doorbell configuration</div>
            <label class="check"><input name="doorbell_enabled" type="checkbox" ${doorbell.enabled ? "checked" : ""}> Open this panel on visitor event</label>
            <label>Visitor/button entity<select name="doorbell_trigger">${this.entityOptions(["binary_sensor"], doorbell.trigger_entity_id || "", "Select trigger entity")}</select></label>
            ${(this.scrypted.paired || []).length ? `<label>Scrypted doorbell<select name="scrypted_doorbell"><option value="">Manual configuration</option>${this.scryptedDoorbells.map((item) => { const value = `${item.bridge_id}|${item.id}`; return `<option value="${escapeHtml(value)}" ${value === selectedScrypted ? "selected" : ""}>${escapeHtml(item.name)}${item.intercom ? " · intercom" : ""}</option>`; }).join("")}</select><small>The panel asks Scrypted where the stream is each time it opens the page, and its talkback credentials are filled in when you publish. Choose Manual configuration to enter an address yourself.</small></label>` : ""}
            <details data-doorbell-source ${selectedScrypted ? "" : "open"}>
              <summary>Video source and talkback</summary>
              <div class="source-note" data-source-note="scrypted">
                <b>Scrypted supplies these.</b> The panel asks the bridge where the stream is each time it opens the page,
                and the talkback endpoint below comes from the selected device. Choose <b>Manual configuration</b> above to enter them yourself.
              </div>
              <label data-source-only="manual">Media URL<input name="stream_base_url" type="text" inputmode="url" value="${escapeHtml(doorbell.stream_base_url || "")}" placeholder="rtsp://scrypted-host:port/stream"><small>The complete RTSP URL, or a go2rtc base with the stream name below.</small></label>
              <label data-source-only="manual">Stream name<input name="stream_name" pattern="[A-Za-z0-9_-]+" value="${escapeHtml(doorbell.stream_name || "doorbell_sub")}"><small>Used only when Media URL points to go2rtc rather than a complete RTSP URL.</small></label>
              <label>Talkback URL<input name="talkback_url" type="text" inputmode="url" value="${escapeHtml(doorbell.talkback_url || "")}" placeholder="http://scrypted-host:11081/talk/device-id"><small data-source-only="manual">Copy the streaming endpoint from the NSPanel Talkback Scrypted extension. Do not use this as the Media URL.</small></label>
              <label>Talkback access key<input name="talkback_key" type="text" value="${escapeHtml(doorbell.talkback_key || "")}" autocomplete="off"><small data-source-only="manual">Copy the access key from the Scrypted extension.</small></label>
            </details>
            <label>Close after<input name="auto_close_seconds" type="number" min="10" max="300" value="${Number(doorbell.auto_close_ms || 60000) / 1000}"><small>10–300 seconds.</small></label>
            <label class="check"><input name="talk_extend_enabled" type="checkbox" ${doorbell.talk_extend_enabled !== false ? "checked" : ""}> Extend timeout after hold-to-talk</label>
            <label>Talk extension<input name="talk_extend_seconds" type="number" min="5" max="60" value="${Number(doorbell.talk_extend_ms || 15000) / 1000}"><small>Add 5–60 seconds to the remaining time after each completed hold-to-talk interaction.</small></label>
            <label class="check"><input name="quiet_mode" type="checkbox" ${doorbell.quiet_mode ? "checked" : ""}> Start with incoming audio muted</label>
            <label>Talkback microphone gain<input name="talkback_gain" type="number" min="50" max="300" data-unit="%" value="${Number(doorbell.talkback_gain ?? 100)}"></label>
            <small>Android does not let an app set the microphone's gain, so this scales the captured sound instead. Above about 200% a raised voice will clip.</small>
          </fieldset>
          <div class="row"><span class="grow t-small">Send a test ring to this panel with the settings above, as published.</span><button data-test-doorbell="${escapeHtml(panel.panel_id)}" type="button" ${this.busy || panel.revoked ? "disabled" : ""}>Test doorbell</button></div>
        </section>
      </form>
      <section class="workspace-panel" data-workspace-panel="intercom" ${tab === "intercom" ? "" : "hidden"}>
        <div class="workspace-grid"><div class="stack">
        <div class="workspace-intro"><h3>Intercom</h3><p>Two-way audio between this panel and your others, with no camera.</p></div>
        <div class="settings-card">
          <label class="check"><input name="intercom_enabled" form="panel-general" type="checkbox" ${layout.intercom?.enabled ? "checked" : ""}> Take part in the panel intercom</label>
          <small>A panel with this off is not listed on other panels, cannot be called, and will not ring &mdash; and its intercom pages are not sent to it.</small>
          <label class="check"><input name="intercom_noise_suppression" form="panel-general" type="checkbox" ${layout.intercom?.noise_suppression !== false ? "checked" : ""}> Noise suppression</label>
          <label class="check"><input name="intercom_auto_gain" form="panel-general" type="checkbox" ${layout.intercom?.auto_gain !== false ? "checked" : ""}> Automatic gain</label>
          <small>This panel has no audio effects of its own, so both are done in software by WebRTC. Turning them off is worth trying only if a call sounds processed or the far end cuts in and out.</small>
          <div class="band-label">Answering</div>
          <label class="check"><input name="intercom_auto_answer" form="panel-general" type="checkbox" ${layout.intercom?.auto_answer ? "checked" : ""}> Answer calls automatically</label>
          <small>The caller is heard at once, like a voice message. This panel's microphone stays off until someone here taps Talk, which turns it into an ordinary call. Not during quiet hours unless the intercom is set to ring there.</small>
          <label class="auto-answer-row${layout.intercom?.auto_answer ? "" : " off"}" data-auto-answer-row>Stay on screen after a message, seconds<input name="intercom_auto_answer_linger" form="panel-general" type="number" min="0" max="60" value="${Number(layout.intercom?.auto_answer_linger_seconds ?? 10)}"><small>0–60. Then the panel returns to the page it was on.</small></label>
          <label class="auto-answer-row${layout.intercom?.auto_answer ? "" : " off"}" data-auto-answer-row>Longest message<select name="intercom_auto_answer_max" form="panel-general">${[[30, "30 seconds"], [60, "1 minute"], [120, "2 minutes"], [300, "5 minutes"]].map(([v, text]) => `<option value="${v}" ${Number(layout.intercom?.auto_answer_max_seconds ?? 60) === v ? "selected" : ""}>${text}</option>`).join("")}</select><small>A message nobody answers ends by itself after this.</small></label>
        </div>
        </div>
        <aside class="stack">
          <div><span class="section-label">Doorbell talkback</span>
            <div class="band"><div class="row interactive" data-workspace-tab-link="doorbell" role="button" tabindex="0">
              <span class="grow">Microphone gain</span><span class="accent">Doorbell →</span></div></div>
            <p class="t-small" style="margin-top:10px">The doorbell's hold-to-talk is a separate path from the intercom and is configured with the doorbell.</p>
          </div>
        </aside>
        </div>
      </section>
      <section class="workspace-panel" data-workspace-panel="notifications" ${tab === "notifications" ? "" : "hidden"}>
        <div class="workspace-grid"><div class="stack">
        <div class="workspace-intro"><h3>Notifications</h3><p>Every sound this panel makes, and what each kind of alert does during quiet hours.</p></div>
        ${this.notificationSettings(layout)}
        </div>
        <aside class="stack">
          <div><span class="section-label">Sending one</span>
            <p class="t-small">Automations send with the <b>NSPanel Companion: Notify panels</b> action, targeting this panel, its area, or any of its entities. A panel that is offline when one is sent does not receive it later.</p>
          </div>
        </aside>
        </div>
      </section>
      <section class="workspace-panel" data-workspace-panel="diagnostics" ${tab === "diagnostics" ? "" : "hidden"}>
        <div class="workspace-grid"><div class="stack">
          <div><span class="section-label">Health</span>
            <div class="kv">
              <div><span class="k">Last seen</span><span class="v">${panel.last_seen ? `${escapeHtml(sinceLabel(panel.last_seen))} ago · ${formatDate(panel.last_seen)}` : "never"}</span></div>
              <div><span class="k">Websocket</span><span class="v ${panel.connected ? "ok-text" : "muted"}">${panel.connected ? "connected" : "not connected"}</span></div>
              <div><span class="k">App version</span><span class="v ${panel.app_version ? "mono" : "none"}">${escapeHtml(panel.app_version || "—")}</span></div>
              <div><span class="k">Published revision</span><span class="v ${panel.layout_revision ? "id" : "none"}" title="${escapeHtml(String(panel.layout_revision ?? ""))}">${escapeHtml(String(panel.layout_revision ?? "—"))}</span></div>
              <div><span class="k">Revision the panel reports</span><span class="v"><span class="mono">${escapeHtml(panel.reported_layout_revision || "—")}</span>${
                panel.reported_layout_revision && String(panel.reported_layout_revision) === String(panel.layout_revision)
                  ? ` <span class="ok-text">in sync</span>` : panel.reported_layout_revision ? ` <span class="accent">behind</span>` : ""}</span></div>
              <div><span class="k">Panel ID</span><span class="v id" title="${escapeHtml(panel.panel_id)}">${escapeHtml(panel.panel_id)}</span></div>
            </div>
          </div>
          <div><span class="section-label">Report</span>
            <div class="band"><div class="row tall">
              <div class="grow"><div class="t-control">Download diagnostics</div>
                <div class="sub">Bounded, sanitised health report uploaded by the panel</div></div>
              <button data-diagnostics="${escapeHtml(panel.panel_id)}" type="button" ${this.busy || panel.revoked ? "disabled" : ""}>Download</button>
            </div></div>
          </div>
        </div>
        <aside class="stack">
          <div><span class="section-label">Recent events</span>
            ${(panel.events || []).length
              ? `<div class="band event-log">${panel.events.map((event) => `<div>
                    <time>${escapeHtml(clockLabel(event.at))}</time>
                    <span class="grow ${event.level === "warn" ? "warn" : ""}">${escapeHtml(event.message)}</span>
                  </div>`).join("")}</div>`
              : `<div class="band"><div class="row"><span class="muted">Nothing recorded yet</span></div></div>`}
            <p class="t-small" style="margin-top:10px">The last ${8} things Home Assistant noticed about this panel.</p>
          </div>
        </aside>
        </div>
        <div class="danger-zone">
          <span class="section-label">Danger zone</span>
        <div class="band"><div class="row tall">
            <div class="grow"><div class="t-control">Remove this panel</div>
              <div class="sub">Unpairs the app, erases its saved HA credentials, and removes this panel from Home Assistant.</div></div>
            <button class="danger" data-revoke="${escapeHtml(panel.panel_id)}" type="button" ${this.busy || panel.revoked ? "disabled" : ""}>Remove &amp; unpair</button>
          </div></div>
        </div>
      </section>
      </main>`;
  }
}

/** "4m", "2h", "3d" — short enough for a metric cell, exact enough to act on. */
const sinceLabel = (iso) => {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)}h`;
  return `${Math.round(seconds / 86400)}d`;
};

/**
 * What a page holds, in the rail's one line — or nothing.
 *
 * §10: a subtitle goes when it repeats the title. A page called Weather
 * holding a weather component said "Weather / weather", which cost a line of
 * height and told you what you had just read.
 */
const describePage = (page, title = "") => {
  const widgets = page.widgets || [];
  if (!widgets.length) return "empty";
  const kinds = [...new Set(widgets.map((widget) => widget.type.replace("entity_button", "control")))];
  const summary = widgets.length === 1 ? kinds[0] : `${widgets.length} components`;
  return summary.toLowerCase() === String(title).trim().toLowerCase() ? "" : summary;
};

/**
 * A tile is whichever kind its entity makes it.
 *
 * Choosing a sensor in a slot that held a light is not a different slot; it
 * is the same slot pointed somewhere else. The type follows the domain, and
 * the options that only a control has go with it — otherwise a saved sensor
 * carried a timer, a schedule, and an icon the panel never draws.
 */
const normalizeTile = (widget) => {
  if (!["entity_button", "sensor"].includes(widget.type)) return;
  const domain = String(widget.entity_id || "").split(".")[0];
  widget.type = ["sensor", "binary_sensor"].includes(domain) ? "sensor" : "entity_button";
  const drop = (...keys) => keys.forEach((key) => delete widget[key]);
  // Only what the new domain cannot use: a cover keeps its gradual scripts.
  if (domain !== "cover") drop("gradual_open_script", "gradual_close_script", "gradual_cover_script");
  if (domain !== "fan") drop("show_fan_speed");
  if (widget.type === "sensor") {
    drop("icon", "show_timer", "show_schedule", "card_tap", "timer_presets");
    return;
  }
  if (["scene", "script", "automation"].includes(domain)) {
    drop("show_timer", "show_schedule", "timer_presets");
    widget.card_tap = true;
  }
};

/** The options a slot has switched on, for the board's last line. */
const widgetFlags = (widget) => [
  widget.show_timer && "timer",
  widget.show_schedule && "schedule",
  widget.card_tap && "whole tile",
  widget.show_fan_speed && "fan speed",
  widget.show_intercom && "intercom",
  widget.gradual_open_script && "gradual open",
  widget.gradual_close_script && "gradual close",
].filter(Boolean).join(" · ");

/** "15:38" — an event log is read down the times, not the dates. */
const clockLabel = (iso) => {
  const at = new Date(iso);
  return Number.isNaN(at.getTime()) ? "--:--"
    : `${String(at.getHours()).padStart(2, "0")}:${String(at.getMinutes()).padStart(2, "0")}`;
};

// A number box from a form. An emptied box gives "", which is not nullish
// and would read as 0, so blank means the default.
const numberField = (values, name, fallback) => {
  const text = String(values.get(name) ?? "").trim();
  if (!text) return fallback;
  const value = Number(text);
  return Number.isFinite(value) ? value : fallback;
};

// ---- settings kit: the heating modules' save bar and − / + number boxes ----

/** How far one press of − / + moves a box; 1 when not listed. */
const STEPS = {
  dark_below: 100, bright_above: 100, light_settle_seconds: 5, return_seconds: 10, screen_off_after_seconds: 10,
  auto_close_seconds: 10, talkback_gain: 10, notify_idle_close_seconds: 15,
};

/** A number as typed: "12,5" is 12.5; empty or not a number is null. */
const parseNumber = (raw) => {
  const text = String(raw ?? "").trim().replace(",", ".");
  const value = text === "" ? NaN : Number(text);
  return Number.isFinite(value) ? value : null;
};

/**
 * − / + around every number box in a rendered page.
 *
 * Spans, not buttons: a button inside a <label> becomes the label's control,
 * so tapping the words beside a box would press −. The keyboard keeps the
 * arrow keys on the box itself, which is why the spans are hidden from it.
 */
const withSteppers = (html) => html.replace(/<input [^>]*type="number"[^>]*>/g, (input) => {
  const attr = (name) => input.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1] ?? null;
  const value = parseNumber(attr("value"));
  const min = parseNumber(attr("min"));
  const max = parseNumber(attr("max"));
  const lowOff = value != null && min != null && value <= min ? " data-off" : "";
  const highOff = value != null && max != null && value >= max ? " data-off" : "";
  // The unit goes inside the box, after the number. Left as words after the
  // box it wrapped onto a line of its own under it.
  const unit = attr("data-unit");
  const unitHtml = unit ? `<span class="stp-unit">${unit}</span>` : "";
  return `<span class="stp"><span class="sb" data-sb="-1" aria-hidden="true"${lowOff}>−</span>${input}${unitHtml}<span class="sb" data-sb="1" aria-hidden="true"${highOff}>+</span></span>`;
});

/** The value one press of − / + gives, kept on the step and in range; null if the box holds no number. */
const stepNumber = (raw, dir, { step = 1, min = null, max = null } = {}) => {
  const typed = String(raw ?? "").trim();
  const current = typed === "" ? (min ?? 0) : parseNumber(typed);
  if (current == null) return null;
  let value = Math.round((current + dir * step) / step) * step;
  if (min != null) value = Math.max(value, min);
  if (max != null) value = Math.min(value, max);
  return value;
};

const signed = (number) => String(number).replace("-", "−");

/**
 * The first box holding a value outside its range, as the save bar names it.
 * An empty box is its default (numberField), not a mistake.
 */
const limitProblem = (fields) => {
  for (const { name, label, raw, min, max } of fields) {
    if (String(raw ?? "").trim() === "") continue;
    const value = parseNumber(raw);
    const low = parseNumber(min), high = parseNumber(max);
    const range = low != null && high != null
      ? (low < 0 ? `${signed(low)} to ${signed(high)}` : `${low}–${high}`)
      : low != null ? `at least ${signed(low)}` : `at most ${signed(high)}`;
    if (value == null) return { field: name, msg: `${label}: enter a number` };
    if ((low != null && value < low) || (high != null && value > high)) return { field: name, msg: `${label}: ${range}` };
  }
  return null;
};

/** The words at the left of the save bar: a problem, the changes, ✓ Saved, or nothing to save. */
const saveStateHtml = ({ dirty = 0, saved = false, problem = null } = {}) => {
  if (problem) {
    return `<button type="button" class="save-state bad" id="save-state" data-goto-problem>1 problem — ${escapeHtml(problem.msg)}</button>`;
  }
  if (dirty) return `<span class="save-state dirty" id="save-state">${dirty} unsaved change${dirty === 1 ? "" : "s"}</span>`;
  if (saved) return `<span class="save-state ok" id="save-state">✓ Saved</span>`;
  return `<span class="save-state" id="save-state">No unsaved changes</span>`;
};

/** The header's icons: stroke glyphs that take the text colour. */
const BAR_ICONS = {
  menu: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  refresh: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
};

/** <option>s for a choice of minutes, the current one selected. */
const minutesOptions = (choices, current) => choices
  .map((minutes) => `<option value="${minutes}" ${Number(current) === minutes ? "selected" : ""}>${minutes} minutes</option>`).join("");

const escapeHtml = (value) => String(value ?? "").replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
const formatDate = (value) => value ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "—";

/**
 * The typefaces, in the document rather than in the shadow root.
 *
 * A shadow tree can *use* a font family but cannot declare one: Chromium
 * ignores @font-face inside a shadow root, so the same rules that work in
 * the design's stylesheet load nothing here. They go in the document head
 * once, where the browser will honour them, and the shadow styles then ask
 * for Barlow by name like any other page would.
 *
 * Served from this integration, not from Google Fonts: plenty of Home
 * Assistant installs cannot reach the internet, and the ones that can should
 * not be telling a third party who is looking at their admin page.
 */
const FONT_FACES = `/* Barlow and Roboto Mono are what the design and the panel are drawn in.
   They are served from this integration rather than from Google Fonts:
   plenty of Home Assistant installs cannot reach the internet, and the one
   that can should not be telling a third party who is looking at its admin
   page. Without these the page fell back to system-ui, which is why it did
   not look like the design. */
@font-face { font-family:Barlow; font-style:normal; font-weight:400; font-display:swap;
  src:url('/nspanel_companion/frontend/fonts/barlow-400.woff2') format('woff2'); }
@font-face { font-family:Barlow; font-style:normal; font-weight:500; font-display:swap;
  src:url('/nspanel_companion/frontend/fonts/barlow-500.woff2') format('woff2'); }
@font-face { font-family:Barlow; font-style:normal; font-weight:600; font-display:swap;
  src:url('/nspanel_companion/frontend/fonts/barlow-600.woff2') format('woff2'); }
@font-face { font-family:Barlow; font-style:normal; font-weight:700; font-display:swap;
  src:url('/nspanel_companion/frontend/fonts/barlow-700.woff2') format('woff2'); }
/* One variable file covers the two weights the mono role uses. Latin only:
   it sets identifiers, which are ASCII. */
@font-face { font-family:'Roboto Mono'; font-style:normal; font-weight:400 500; font-display:swap;
  src:url('/nspanel_companion/frontend/fonts/roboto-mono-latin.woff2') format('woff2');
  unicode-range:U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC,
    U+2000-206F, U+2074, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD; }`;

const installFonts = () => {
  const id = "nspanel-companion-fonts";
  if (document.getElementById(id)) return;
  const style = document.createElement("style");
  style.id = id;
  style.textContent = FONT_FACES;
  document.head.appendChild(style);
};

const STYLES = `
/* ============================================================
   SLAB ADMIN — complete stylesheet for the NSPanel Companion
   Home Assistant add-on UI.

   One file. Paste the whole thing into the STYLES template
   literal in frontend/nspanel-companion-panel.js (shadow DOM),
   or ship it as a stylesheet and adopt it:

     const sheet = new CSSStyleSheet();
     sheet.replaceSync(SLAB_ADMIN_CSS);
     this.shadowRoot.adoptedStyleSheets = [sheet];

   Contents
     1  Tokens — colour, geometry, type
     2  Reset and base
     3  Typography roles
     4  Controls — buttons, fields, toggles, checks
     5  Bands, rows, lists
     6  Status pills and notices
     7  Chrome — app bar, breadcrumb, tabs, save bar
     8  Home — status strip, panel grid, empty state
     9  Integrations route
    10  Workspace — general, doorbell, diagnostics
    11  Page editor — rail, board, inspector
    12  Pickers — entity, icon, add component
    13  Dialogs
    14  Utilities and responsive

   Rules this encodes: separation is a 1px rule, not a gap;
   state is a fill, never an outline colour; identifiers are
   monospace; destructive is red and on the right; every
   interactive element has a visible focus ring.

   TWO RULES THAT ARE EASY TO BREAK AND WRECK THE UI

   1. A border is ALWAYS var(--line). Never var(--accent).
      Accent means "this is the thing you selected" and nothing
      else. An accent rule on a list divider or an Add button
      makes the least important element the loudest on screen.
      Accent is permitted on exactly four things: a primary
      button fill, the 3px inset bar of the ONE selected row,
      the 2px underline of the ONE active tab, and a focus ring.

   2. Accent as text is var(--accent-ink), never var(--accent).
   ============================================================ */


/* 1 ── TOKENS ─────────────────────────────────────────────── */

:host {
  /* surface — four steps, each visibly apart at arm's length.
     The panel could collapse these because one screen showed one
     thing at a time; a three-column app cannot. */
  --canvas:#0E1012;
  --surface:#171B1F;
  --surface-raised:#242B33;
  --accent-wash:#33200F;

  /* ink */
  --ink:#F2F5F7;
  --muted:#949CA3;
  --disabled:#4A5158;
  --line:#2F373E;

  /* accent and status */
  --accent:#F36D21;
  --accent-ink:#FF9455;   /* accent as TEXT. --accent is for FILLS only:
                             #F36D21 on --accent-wash is 2.6:1, unreadable. */
  --on-accent:#0E1012;
  --danger:#D24A3F;
  --ok:#34C759;
  --pending:#FF9500;
  --ok-wash:#12301E;
  --danger-wash:#2E1512;

  /* geometry */
  --radius:2px;
  --row:40px;
  --row-tall:56px;
  --control:36px;
  --control-sm:28px;
  --app-bar:56px;
  --tab-bar:44px;
  --pane-inset:20px;
  --page-inset:32px;
  --rail:232px;
  --inspector:340px;
  --content-max:1180px;
  --s1:4px; --s2:8px; --s3:12px; --s4:16px; --s5:20px; --s6:32px;

  /* type */
  --font:Barlow,system-ui,-apple-system,sans-serif;
  --mono:'Roboto Mono',ui-monospace,SFMono-Regular,monospace;

  display:block;
  min-height:100%;
  background:var(--canvas);
  color:var(--ink);
  font-family:var(--font);
  font-size:14px;
  font-variant-numeric:tabular-nums;
}

:host(.light) {
  --canvas:#EFF1EE;
  --surface:#FFFFFF;
  --surface-raised:#E4E7E2;
  --accent-wash:#FFE4D4;
  --ink:#14171A;
  --muted:#636A65;
  --disabled:#A8ADA6;
  --line:#C7CCC6;
  --accent-ink:#C9560F;
  --on-accent:#FFFFFF;
  --danger:#C0392B;
  --ok-wash:#DFF7EB;
  --ok:#147A4D;
  --danger-wash:#FDE7E4;
}


/* 2 ── RESET AND BASE ─────────────────────────────────────── */

*, *::before, *::after { box-sizing:border-box; }
h1,h2,h3,h4,p,dl,dd,figure { margin:0; }
a { color:var(--accent-ink); text-decoration:none; }
a:hover { text-decoration:underline; }
code, .mono, .id { font:500 12px/1.4 var(--mono); }
hr { border:0; border-top:1px solid var(--line); margin:0; }
::-webkit-scrollbar { width:10px; height:10px; }
::-webkit-scrollbar-thumb { background:var(--surface-raised); }
::-webkit-scrollbar-track { background:transparent; }

main { max-width:var(--content-max); margin:0 auto; padding:var(--page-inset); }
main.wide { max-width:none; }


/* 3 ── TYPOGRAPHY ROLES ───────────────────────────────────── */

.t-page   { font:700 30px/1.1 var(--font); }
.t-title  { font:700 22px/1.2 var(--font); }
.t-sub    { font:600 17px/1.3 var(--font); }
.t-read   { font:700 20px/1.2 var(--font); }
.t-body   { font:400 14px/1.5 var(--font); }
.t-small  { font:400 13px/1.5 var(--font); color:var(--muted); }
.t-control{ font:600 14px/1 var(--font); }
.t-label  { font:600 11px/1 var(--font); letter-spacing:.12em; text-transform:uppercase; color:var(--muted); }
.t-micro  { font:400 11px/1.4 var(--font); color:var(--muted); }
.t-mono   { font:500 12px/1.4 var(--mono); }

.t-label.accent { color:var(--accent-ink); }
.t-label.danger { color:var(--danger); }
.section-label { font:600 11px/1 var(--font); letter-spacing:.12em; text-transform:uppercase; color:var(--muted); margin-bottom:10px; display:block; }
.section-label + .band { margin-top:0; }
.stack { display:flex; flex-direction:column; gap:26px; }


/* 4 ── CONTROLS ───────────────────────────────────────────── */

button {
  height:var(--control); padding:0 var(--s4);
  display:inline-flex; align-items:center; justify-content:center; gap:var(--s2);
  border:1px solid var(--line); border-radius:var(--radius);
  background:var(--surface-raised); color:var(--ink);
  font:600 14px/1 var(--font); cursor:pointer;
  white-space:nowrap;
}
button:hover { background:var(--line); }
button:active { transform:translateY(1px); }
button.primary { background:var(--accent); border-color:var(--accent); color:var(--on-accent); }
button.primary:hover { filter:brightness(1.08); background:var(--accent); }
button.danger { background:var(--danger); border-color:var(--danger); color:var(--on-accent); font-weight:700; }
button.danger.quiet { background:transparent; border-color:var(--line); color:var(--danger); font-weight:600; }
button.quiet { background:transparent; border-color:transparent; color:var(--muted); }
button.quiet:hover { background:var(--surface-raised); color:var(--ink); }
button.small { height:var(--control-sm); padding:0 var(--s3); font-size:13px; }
button.icon { width:var(--control); padding:0; font-size:16px; }
button:disabled, button[disabled] {
  background:var(--surface); color:var(--disabled); border-color:var(--line);
  cursor:default; transform:none; filter:none;
}

input, select, textarea {
  height:var(--control); width:100%; padding:0 var(--s3);
  border:1px solid var(--line); border-radius:var(--radius);
  background:var(--canvas); color:var(--ink);
  font:400 14px/1 var(--font);
}
textarea { height:auto; padding:10px var(--s3); line-height:1.5; resize:vertical; }
input::placeholder { color:var(--disabled); }
input[readonly] { color:var(--muted); }
input.mono, select.mono, .pair-code { font:500 13px/1 var(--mono); }
.pair-code.entry { height:64px; font-size:30px; letter-spacing:.3em; text-indent:.3em; text-align:center; }
select { appearance:none; padding-right:30px; background-image:linear-gradient(transparent,transparent); }
.select-wrap { position:relative; }
.select-wrap::after { content:'▾'; position:absolute; right:12px; top:50%; transform:translateY(-50%); color:var(--muted); pointer-events:none; }

:is(button,input,select,textarea,a,[tabindex],.slot,.row):focus-visible {
  outline:2px solid var(--accent); outline-offset:1px;
}

/* toggle */
.toggle { flex:none; width:36px; height:20px; border:0; padding:0; border-radius:999px; background:var(--line); position:relative; cursor:pointer; }
.toggle::after { content:''; position:absolute; left:2px; top:2px; width:16px; height:16px; border-radius:50%; background:var(--muted); transition:left .12s, background .12s; }
.toggle[aria-checked="true"] { background:var(--accent); }
.toggle[aria-checked="true"]::after { left:18px; background:var(--on-accent); }
.toggle:hover { background:var(--disabled); }
.toggle[aria-checked="true"]:hover { background:var(--accent); filter:brightness(1.08); }

/* check and radio */
.check { display:flex; align-items:center; gap:10px; font:400 14px/1 var(--font); cursor:pointer; }
.check input[type=checkbox], .check input[type=radio] { appearance:none; flex:none; width:16px; height:16px; margin:0; border:1px solid var(--disabled); border-radius:var(--radius); background:transparent; cursor:pointer; }
.check input[type=radio] { border-radius:50%; }
.check input[type=checkbox]:checked { background:var(--accent); border-color:var(--accent); }
.check input[type=checkbox]:checked::after { content:'✓'; display:block; color:var(--on-accent); font:700 12px/14px var(--font); text-align:center; }
.check input[type=radio]:checked { border:4px solid var(--accent); }

/* field group: label above control, hint below */
.field { display:flex; flex-direction:column; gap:6px; }
.field > .label { font:600 12px/1 var(--font); color:var(--muted); }
.field > .hint { font:400 12px/1.5 var(--font); color:var(--muted); }
.field .optional { font-weight:400; color:var(--disabled); }
.preset-row { display:flex; gap:var(--s2); }
.preset-row input { text-align:center; font:500 13px/1 var(--mono); }


/* 5 ── BANDS, ROWS, LISTS ─────────────────────────────────── */

.band { border:1px solid var(--line); background:transparent; }
.band > * + * { border-top:1px solid var(--line); }
.band.flush { border-left:0; border-right:0; }

.row { min-height:var(--row); display:flex; align-items:center; gap:var(--s3); padding:0 var(--s4); }
.row.tall { min-height:var(--row-tall); }
.row.stacked { flex-direction:column; align-items:stretch; justify-content:center; gap:2px; padding-top:10px; padding-bottom:10px; }
.row > .grow { flex:1; min-width:0; }
.row .sub { font:400 13px/1.4 var(--font); color:var(--muted); margin-top:2px; }
.row.interactive { cursor:pointer; }
.row.interactive:hover { background:var(--surface-raised); }
.row.selected { background:var(--accent-wash); box-shadow:inset 3px 0 0 var(--accent); }
.row.selected .index { color:var(--accent-ink); }
.row .index { font:500 12px/1 var(--mono); color:var(--muted); flex:none; }
.row .drag { color:var(--disabled); cursor:grab; font-size:14px; }
.row .drag:active { cursor:grabbing; }
.row.dragging { opacity:.45; }
.row.drop-target { box-shadow:inset 0 -2px 0 var(--accent); }
.row .chev { color:var(--muted); }

/* key/value table */
.kv { border:1px solid var(--line); }
.kv > div { min-height:var(--row); display:flex; align-items:center; gap:var(--s4); padding:0 var(--s4); font-size:14px; }
.kv > div + div { border-top:1px solid var(--line); }
.kv dt, .kv .k { flex:1; color:var(--muted); }
.kv dd, .kv .v { margin:0; text-align:right; overflow-wrap:anywhere; }


/* 6 ── STATUS AND NOTICES ─────────────────────────────────── */

.status { flex:none; padding:5px 10px; border-radius:999px; font:600 11px/1 var(--font); letter-spacing:.12em; text-transform:uppercase; }
.status.online   { background:var(--ok-wash); color:var(--ok); }
.status.waiting  { background:var(--accent-wash); color:var(--pending); }
.status.offline  { background:var(--surface-raised); color:var(--muted); }
.status.error    { background:var(--danger-wash); color:var(--danger); }
/* Something published that this house is not running. Accent, because it is
   worth noticing and is not a fault. */
.status.update   { background:var(--accent-wash); color:var(--accent-ink); }
.release-notice .sub { font:400 13px/1.5 var(--font); color:var(--muted); margin-top:2px; }
.release-notice a { color:var(--accent-ink); text-decoration:none; white-space:nowrap; }
.release-check .checked { font:400 13px/1.5 var(--font); color:var(--muted); }
.release-check .sub { font:400 12px/1.5 var(--font); color:var(--muted); margin-top:2px; overflow-wrap:anywhere; }

.dot { flex:none; width:8px; height:8px; border-radius:50%; background:var(--disabled); }
.dot.on { background:var(--ok); }
.dot.warn { background:var(--pending); }
.dot.off { background:var(--disabled); }

.notice { padding:12px var(--s4); border:1px solid var(--line); background:var(--accent-wash); font:400 13px/1.5 var(--font); }
.notice.error { background:var(--danger-wash); border-color:var(--danger); color:var(--ink); }
.notice.plain { background:var(--surface); }

.empty { border:1px solid var(--line); padding:56px var(--page-inset); display:flex; flex-direction:column; align-items:center; gap:10px; text-align:center; }
.empty .glyph { width:40px; height:40px; display:grid; place-items:center; border-radius:var(--radius); background:var(--accent-wash); color:var(--accent-ink); font-size:20px; }
.empty p { max-width:340px; font:400 14px/1.5 var(--font); color:var(--muted); }

.device-icon { flex:none; width:40px; height:40px; display:grid; place-items:center; border-radius:var(--radius); background:var(--surface-raised); color:var(--muted); font-size:20px; }
.device-icon.active { background:var(--accent-wash); color:var(--accent-ink); }
.device-icon.small { width:32px; height:32px; font-size:16px; }


/* 7 ── CHROME ─────────────────────────────────────────────── */

/* The phone's status bar is drawn over the top of the page in the Home
   Assistant app, so the bar begins below it rather than under it. The inset
   is zero everywhere else, which leaves this exactly as it was. */
.app-bar { min-height:var(--app-bar); display:flex; align-items:center; gap:var(--s3);
  padding:env(safe-area-inset-top, 0px) var(--page-inset) 0; border-bottom:1px solid var(--line); }
.app-bar .mark { width:8px; height:8px; background:var(--accent); flex:none; }
.app-bar .spacer, .save-bar .spacer { flex:1; }
.app-bar h1 { margin:0; }
.bar-title { font:600 14px/1.2 var(--font); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0; }
.crumbs h1.here { display:inline; }
/* ☰ and ‹ are for a phone, where Home Assistant hides its own header. */
.bar-icon { display:none; }
.bar-action svg { flex:none; }
.save-bar { display:flex; align-items:center; gap:var(--s3); }

.crumbs { display:flex; align-items:center; gap:var(--s2); font:400 13px/1 var(--font); color:var(--muted); }
.crumbs .sep { color:var(--disabled); }
.crumbs .here { font:700 15px/1 var(--font); color:var(--ink); }

.tabs { height:var(--tab-bar); display:flex; padding:0 var(--page-inset); border-bottom:1px solid var(--line); overflow-x:auto; }
.tabs button { height:100%; border:0; border-radius:0; background:transparent; color:var(--muted); padding:0 var(--s4); }
.tabs button:hover { background:transparent; color:var(--ink); }
.tabs button.active { color:var(--ink); box-shadow:inset 0 -2px 0 var(--accent); }
/* The bar scrolls horizontally, and a scroller clips in both directions: the
   global ring sits 1px outside its button, so a focused tab lost its top and
   bottom edge. This one is drawn inside the tab instead. */
.tabs button:focus-visible { outline-offset:-2px; }

/* the only thing that writes */
.save-state { font:400 13px/1 var(--font); color:var(--muted); }
.save-state.dirty { color:var(--accent-ink); }
.save-state.ok { color:var(--ok); }
button.save-state.bad { height:auto; padding:0; border:0; background:none; color:var(--danger); font:600 13px/1.3 var(--font);
  white-space:normal; text-align:left; text-decoration:underline; text-underline-offset:3px; }
button.save-state.bad:hover { background:none; }

/* − / + around a number box, as on the heating pages. */
.stp { display:flex; align-items:stretch; min-width:0; border:1px solid var(--line); border-radius:var(--radius); background:var(--canvas); }
.stp > input { flex:1 1 auto; min-width:0; border:0; border-radius:0; text-align:center; padding:0 4px; appearance:textfield; -moz-appearance:textfield; }
.stp > input::-webkit-outer-spin-button, .stp > input::-webkit-inner-spin-button { -webkit-appearance:none; margin:0; }
.stp > .sb { flex:none; width:40px; display:flex; align-items:center; justify-content:center; background:var(--surface-raised); color:var(--ink);
  font:500 18px/1 var(--font); cursor:pointer; touch-action:manipulation; -webkit-user-select:none; user-select:none; }
.stp > .sb:first-child { border-right:1px solid var(--line); }
.stp > .sb:last-child { border-left:1px solid var(--line); }
.stp > .sb[data-off] { color:var(--disabled); cursor:default; }
.stp.err { border-color:var(--danger); }
.stp > .stp-unit { flex:none; display:flex; align-items:center; padding:0 10px 0 0; font:400 13px/1 var(--font); color:var(--muted); }
.stp > input[data-unit] { text-align:right; padding-right:6px; }


/* 8 ── HOME ───────────────────────────────────────────────── */

.integration-strip { display:flex; height:48px; border:1px solid var(--line); margin-bottom:24px; cursor:pointer; }
.integration-strip > div { display:flex; align-items:center; gap:10px; padding:0 var(--s4); flex:1; }
.integration-strip > div + div { border-left:1px solid var(--line); }
.integration-strip .name { font:600 14px/1 var(--font); }
.integration-strip .state { font:400 13px/1 var(--font); color:var(--muted); }
.integration-strip .go { flex:0 0 160px; justify-content:flex-end; font:600 14px/1 var(--font); color:var(--accent-ink); }

.page-head { display:flex; align-items:flex-end; gap:var(--s5); margin-bottom:var(--s5); }
.page-head p { font:400 14px/1.5 var(--font); color:var(--muted); margin-top:4px; }
.page-head .spacer { flex:1; }

.panel-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(420px,1fr)); border:1px solid var(--line); }
.panel-grid > .panel-card { border-left:1px solid var(--line); border-top:1px solid var(--line); margin:-1px 0 0 -1px; }
.panel-card { padding:var(--pane-inset); display:flex; flex-direction:column; gap:var(--s4); min-height:200px; }
.panel-card .identity { display:flex; align-items:flex-start; gap:14px; }
.panel-card .identity .grow { flex:1; min-width:0; }
.panel-card .identity .id { color:var(--muted); margin-top:3px; }
.panel-card .metrics { display:grid; grid-template-columns:repeat(3,1fr); gap:14px 0; border-top:1px solid var(--line); padding-top:14px; }
.panel-card .metrics > * { min-width:0; }
.panel-card .metrics b { display:block; font:700 20px/1 var(--font); margin-top:4px; }
/* A signal reading is only useful if a weak one looks weak. The bands match
   what the panels here read: healthy around -40, trouble from -75. Uses the
   tokens the rest of the page already defines, so it follows the theme. */
.panel-card .metrics b.sig-strong,
.panel-card .metrics b.sig-good { color:var(--ok); }
.panel-card .metrics b.sig-weak { color:var(--pending); }
.panel-card .metrics b.sig-poor { color:var(--danger); }

/* An identifier is not a reading. Revisions, panel ids, tokens and
   entity ids are unbounded strings the user reads character by
   character — never at --t-read size, where they can only wrap and
   end up shouting over the name. Monospace, body size, one line,
   ellipsis, full value in a title attribute:

     <div class="metric wide">
       <span class="t-label">Revision</span>
       <b class="id" title="scrypted-1788256615077">scrypted-1788256615077</b>
     </div>

   .wide gives it the whole grid row, so 30-odd characters fit
   without truncating at all. Keep the 1/3 columns for values that
   are genuinely short: a count, a duration, a temperature. */
.panel-card .metrics > .wide { grid-column:1 / -1; }
.panel-card .metrics b.id {
  font:500 13px/1.45 var(--mono); color:var(--muted);
  overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
}
.panel-card .metrics b.none { color:var(--disabled); }
.panel-card .actions { display:flex; gap:var(--s2); margin-top:auto; }
.panel-card .warn-strip { margin:0 calc(var(--pane-inset) * -1); padding:14px var(--pane-inset); background:var(--accent-wash); border-top:1px solid var(--line); font:400 14px/1.5 var(--font); }


/* 9 ── INTEGRATIONS ROUTE ─────────────────────────────────── */

.service { border:1px solid var(--line); }
.service + .service { border-top:0; }
.service > * + * { border-top:1px solid var(--line); }
.service .head { min-height:var(--row-tall); display:flex; align-items:center; gap:14px; padding:0 var(--pane-inset); }
.service .head .name { font:600 17px/1 var(--font); }
.service .head .what { font:400 13px/1 var(--font); color:var(--muted); }
.service .head .spacer { flex:1; }
.service.inactive .head .name { color:var(--muted); }
.service .foot { min-height:48px; display:flex; align-items:center; padding:0 var(--pane-inset); font:400 13px/1.5 var(--font); color:var(--muted); }
.service .detail { min-height:var(--row-tall); display:flex; align-items:center; gap:14px; padding:12px var(--pane-inset); }
/* A bridge address is one unbreakable word, so it spilled out of the space
   left by the buttons and ran underneath them. It may break anywhere. */
.service .detail .id { overflow-wrap:anywhere; }

.adb-row { min-height:64px; display:flex; align-items:center; gap:14px; padding:0 var(--pane-inset); }
.adb-row + .adb-row { border-top:1px solid var(--line); }
.adb-row .grow { flex:1; min-width:0; }
.adb-row .spec { font:500 12px/1.4 var(--mono); color:var(--muted); margin-top:2px; }


/* 10 ── WORKSPACE ─────────────────────────────────────────── */

.workspace-grid { padding:var(--page-inset); display:grid; grid-template-columns:minmax(0,1fr) var(--inspector); gap:var(--page-inset); align-items:start; }
.workspace-grid.single { grid-template-columns:minmax(0,1fr); }
.setting-row { min-height:var(--row-tall); display:flex; align-items:center; gap:var(--s4); padding:10px var(--s4); }
.setting-row .grow { flex:1; min-width:0; }
.setting-row .sub { font:400 13px/1.4 var(--font); color:var(--muted); margin-top:2px; }
.setting-row > input, .setting-row > select, .setting-row > .select-wrap { flex:0 0 220px; }
.setting-row > input.narrow { flex-basis:140px; }
.setting-row.link { min-height:48px; font:400 13px/1 var(--font); color:var(--muted); }
.setting-row.link a { margin-left:auto; font:600 14px/1 var(--font); }

/* doorbell: disclosure for manual media */
.disclosure { min-height:48px; display:flex; align-items:center; gap:10px; padding:0 var(--s4); color:var(--muted); font:600 14px/1 var(--font); cursor:pointer; }
.disclosure .aside { font-weight:400; font-size:13px; color:var(--disabled); }
.disclosure[open] { color:var(--ink); }

/* diagnostics: danger zone is the last band, under a rule */
.danger-zone { margin-top:var(--page-inset); padding-top:26px; border-top:1px solid var(--line); }
.danger-zone .section-label { color:var(--danger); }
.danger-zone .row { min-height:64px; }

.event-log > div { display:flex; gap:var(--s3); padding:12px var(--s4); font:400 13px/1.5 var(--font); }
.event-log > div + div { border-top:1px solid var(--line); }
.event-log time { flex:none; font:500 12px/1.5 var(--mono); color:var(--muted); }
.event-log .warn { color:var(--pending); }


/* 11 ── PAGE EDITOR ───────────────────────────────────────── */

.editor { display:grid; grid-template-columns:var(--rail) minmax(0,1fr) var(--inspector); min-height:calc(100vh - var(--app-bar)); }

.editor > .rail { border-right:1px solid var(--line); background:var(--canvas); display:flex; flex-direction:column; }
.rail .rail-head { height:var(--tab-bar); display:flex; align-items:center; padding:0 var(--s4); border-bottom:1px solid var(--line); }
.rail .page-item { min-height:var(--row-tall); display:flex; align-items:center; gap:var(--s3); padding:0 var(--s4); border-bottom:1px solid var(--line); cursor:pointer; }
.rail .page-item:hover { background:var(--surface-raised); }
.rail .page-item.selected { background:var(--accent-wash); box-shadow:inset 3px 0 0 var(--accent); border-bottom-color:var(--line); }
.rail .page-item .grow { flex:1; min-width:0; }
.rail .page-item .name { font:600 14px/1.2 var(--font); }
.rail .page-item .meta { font:400 12px/1.2 var(--font); color:var(--muted); margin-top:2px; }
.rail .page-item.selected .meta { color:var(--muted); }
/* the type is the least important string in the row: it never takes colour.
   Omit it entirely when it only repeats the name — "Weather / weather"
   costs a line of height and says nothing. */
.rail .page-item .meta:empty { display:none; }
.rail .add-page { min-height:var(--row-tall); display:flex; align-items:center; gap:10px; padding:0 var(--s4); border-bottom:1px solid var(--line); color:var(--muted); font:600 14px/1 var(--font); cursor:pointer; }
.rail .rail-foot { margin-top:auto; padding:var(--s4); border-top:1px solid var(--line); font:400 12px/1.5 var(--font); color:var(--muted); }

.editor > .stage { background:var(--surface); display:flex; flex-direction:column; align-items:center; padding:28px 24px; overflow:auto; }
.stage .stage-head, .stage .stage-foot { width:520px; display:flex; align-items:center; gap:10px; }
.stage .stage-head { margin-bottom:14px; }
.stage .stage-foot { margin-top:14px; font:400 12px/1.4 var(--font); color:var(--muted); }
.stage .stage-foot .grow { flex:1; }

/* the board is a wireframe, never a render of the panel */
.board { width:520px; height:520px; background:var(--canvas); border:1px solid var(--line); padding:var(--pane-inset); display:flex; flex-direction:column; gap:14px; font-family:var(--mono); }
.board .board-status { display:flex; align-items:center; gap:10px; padding-bottom:12px; border-bottom:1px solid var(--line); font:500 10px/1 var(--mono); letter-spacing:.1em; color:var(--disabled); }
.board .pager { display:flex; gap:4px; margin-left:auto; }
.board .pager i { width:22px; height:3px; background:var(--line); }
.board .pager i.on { background:var(--accent); }
.board .slots { flex:1; display:grid; grid-template-columns:1fr 1fr; grid-auto-rows:1fr; gap:12px; }
.board .slots.full { grid-template-columns:1fr; grid-auto-rows:1fr; }

.slot { position:relative; border:1px solid var(--line); padding:14px; display:flex; flex-direction:column; cursor:pointer; overflow:hidden; }
.slot:hover { border-color:var(--muted); }
.slot .kind { font:400 10px/1 var(--mono); letter-spacing:.1em; color:var(--disabled); }
.slot .name { font:400 13px/1.3 var(--mono); color:var(--ink); margin-top:auto; }
.slot .id { font:400 11px/1.3 var(--mono); color:var(--muted); margin-top:4px; }
.slot .flags { font:400 11px/1.3 var(--mono); color:var(--muted); margin-top:2px; }
.slot.selected { border:2px solid var(--accent); background:var(--accent-wash); padding:13px; }
.slot.selected .kind { color:var(--accent-ink); }
.slot.selected::after { content:'EDITING'; position:absolute; top:-1px; right:-1px; background:var(--accent); color:var(--on-accent); font:700 10px/1 var(--mono); letter-spacing:.1em; padding:3px 7px; }
.slot.empty { border:1px dashed var(--disabled); display:flex; align-items:center; justify-content:center; gap:6px; flex-direction:column; color:var(--muted); }
.slot.empty .plus { font-size:20px; line-height:1; }
/* The undecided page: one prompt, not a grid of them. */
.slot.empty.choose { border-color:var(--muted); }
/* A level you set by looking at the panel, with the number it lands on. */
.slider-row .slider-field { display:flex; align-items:center; gap:var(--s3); }
.slider-row input[type="range"] { flex:1; min-width:0; height:var(--control); padding:0;
  border:0; background:transparent; accent-color:var(--accent); }
.slider-row output { flex:none; min-width:46px; text-align:right; font:500 13px/1 var(--mono); color:var(--muted); }
.ambient-now .sub { font:400 13px/1.5 var(--font); color:var(--muted); margin-top:2px; }

/* The two ends of the screen-on window, as one row of the settings band.

   iOS draws a time input as a native control that lays its own padding
   outside the width it is given, ignoring border-box — so each field came
   out wider than its half of the row, pushed past the card, and swallowed
   the gap between them. Dropping the native appearance makes it an ordinary
   box again, sized like every other field here. min-width:0 lets it shrink,
   and the 140px basis lets the pair stack rather than overflow if the card
   is ever narrower than both of them. */
.fixed-setting { grid-column:2; grid-row:1; color:var(--muted); }
/* Greyed, not faded: opacity makes the row its own layer, which turned its
   open list see-through and let the rows below draw over it. */
.quiet-behaviour.off { color:var(--disabled); }
.check.off { color:var(--disabled); }
.check.off input[type=checkbox] { cursor:default; }
.check.off input[type=checkbox]:checked { background:var(--disabled); border-color:var(--disabled); }
.quiet-behaviour.off .select-field, .quiet-behaviour.off .fixed-setting { color:var(--disabled); }
.auto-answer-row.off { color:var(--disabled); }
.idle-close-row.off { color:var(--disabled); }
.idle-close-row.off input { color:var(--disabled); }
.auto-answer-row.off .select-field, .auto-answer-row.off input { color:var(--disabled); }
.hours { display:flex; flex-wrap:wrap; gap:var(--s4); align-items:end; }
.hours > label { display:flex; flex-direction:column; gap:6px; min-width:0;
  font:400 14px/1.4 var(--font); }
.hours input { width:140px; min-width:0; }
.hours input[type="time"] { -webkit-appearance:none; appearance:none; }
.hours input[type="time"]::-webkit-date-and-time-value { text-align:left; margin:0; }
.hours input[type="time"]::-webkit-calendar-picker-indicator { margin:0; }
@media (max-width:600px) { .hours > label { flex:1 1 140px; } .hours input { width:100%; } }

/* .slot .name is bottom-anchored for a filled slot; here it is a caption. */
.slot.empty.choose .name { color:var(--muted); font:400 12px/1.3 var(--mono); margin-top:0; }
.slot.dragging { opacity:.45; }
.slot.drop-target { border-color:var(--accent); }

.editor > .inspector { border-left:1px solid var(--line); background:var(--canvas); display:flex; flex-direction:column; }
.inspector .inspector-head { height:var(--tab-bar); display:flex; align-items:center; gap:10px; padding:0 var(--s4); border-bottom:1px solid var(--line); }
.inspector .inspector-body { padding:var(--s4); display:flex; flex-direction:column; gap:var(--s4); flex:1; overflow:auto; }
.inspector .inspector-body > .push { margin-top:auto; }


/* 12 ── PICKERS ───────────────────────────────────────────── */

.entity-picker { position:relative; }
.entity-results { border:1px solid var(--line); border-top:0; margin-top:-1px; max-height:280px; overflow:auto; background:var(--canvas); }
.entity-results button { display:flex; flex-direction:column; align-items:flex-start; justify-content:center; gap:2px; width:100%; height:52px; border:0; border-radius:0; background:transparent; padding:0 var(--s3); text-align:left; }
.entity-results { overflow-x:hidden; }
.entity-results button + button { border-top:1px solid var(--line); }
.entity-results b, .entity-results small { max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.entity-results button:hover, .entity-results button[aria-selected="true"] { background:var(--surface-raised); }
.entity-results b { font:400 14px/1.2 var(--font); }
.entity-results small { font:500 12px/1.3 var(--mono); color:var(--muted); }
.picker-hint { font:400 12px/1.4 var(--font); color:var(--muted); margin-top:10px; }

.icon-sheet { border:1px solid var(--line); background:var(--canvas); }
.icon-sheet > * + * { border-top:1px solid var(--line); }
.icon-sheet .sheet-head { height:var(--tab-bar); display:flex; align-items:center; gap:10px; padding:0 var(--s4); }
.icon-cats { display:flex; flex-wrap:wrap; gap:6px; padding:12px var(--s4); }
.icon-cats button { height:auto; padding:5px 9px; border-radius:999px; background:var(--surface-raised); border-color:transparent; color:var(--muted); font:600 11px/1 var(--font); letter-spacing:.08em; text-transform:uppercase; }
.icon-cats button.active { background:var(--accent); color:var(--on-accent); }
.icon-grid { display:grid; grid-template-columns:repeat(5,1fr); }
.icon-grid label { aspect-ratio:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px; border-right:1px solid var(--line); border-bottom:1px solid var(--line); cursor:pointer; }
.icon-grid label:nth-child(5n) { border-right:0; }
.icon-grid label:hover { background:var(--surface-raised); }
.icon-grid label span { font-size:19px; line-height:1; }
.icon-grid label small { font:400 9px/1 var(--mono); color:var(--muted); }
.icon-grid input { position:absolute; opacity:0; pointer-events:none; }
.icon-grid label:has(input:checked) { background:var(--accent-wash); box-shadow:inset 0 0 0 2px var(--accent); }
.icon-grid label:has(input:checked) span, .icon-grid label:has(input:checked) small { color:var(--accent-ink); }
.icon-grid [hidden] { display:none; }

.add-grid { display:grid; grid-template-columns:1fr 1fr; }
.add-grid > button { height:auto; display:flex; flex-direction:column; align-items:flex-start; gap:3px; padding:14px var(--s4); border:0; border-right:1px solid var(--line); border-bottom:1px solid var(--line); border-radius:0; background:transparent; text-align:left; white-space:normal; }
.add-grid > button:nth-child(2n) { border-right:0; }
.add-grid > button b { font:600 14px/1 var(--font); }
.add-grid > button small { font:400 12px/1.45 var(--font); color:var(--muted); }
.add-grid > button:hover { background:var(--surface-raised); }
.add-grid > button:disabled { opacity:.45; background:transparent; }
/* Which group a type is in is the whole point of the picker, so it is a rule
   with a name on it rather than a gap. */
.add-heading { padding:12px var(--s4) 10px; border-bottom:1px solid var(--line); color:var(--muted); }
.add-grid + .add-heading { border-top:1px solid var(--line); margin-top:-1px; }


/* 13 ── DIALOGS ───────────────────────────────────────────── */

.scrim { position:fixed; inset:0; background:rgba(14,16,18,.72); display:grid; place-items:center; padding:24px; z-index:10; }
.dialog { width:min(480px,100%); max-height:88vh; overflow:auto; background:var(--canvas); border:1px solid var(--line); border-top:2px solid var(--accent); }
.dialog.ok { border-top-color:var(--ok); }
.dialog > * + * { border-top:1px solid var(--line); }
.dialog .dialog-head { padding:var(--pane-inset); display:flex; align-items:flex-start; gap:var(--s3); }
.dialog .dialog-head .grow { flex:1; }
.dialog .dialog-head h2 { font:700 22px/1.2 var(--font); margin-top:6px; }
.dialog .dialog-head p { font:400 13px/1.5 var(--font); color:var(--muted); margin-top:4px; }
.dialog .dialog-body { padding:var(--pane-inset); }
.dialog .actions { display:flex; justify-content:flex-end; gap:var(--s2); margin-top:var(--s5); }
.dialog .actions.split { justify-content:space-between; }
.token-field { display:flex; gap:var(--s2); margin-top:var(--s4); }
.token-field code { flex:1; min-width:0; height:44px; display:flex; align-items:center; padding:0 var(--s3); background:var(--surface); border:1px solid var(--line); color:var(--muted); overflow:auto; white-space:nowrap; }
.token-field button { height:44px; }


/* 13b ── WORKSPACE FORMS ──────────────────────────────────────
   The tabs keep the markup they have — §11 calls them restyle only,
   and rewriting six thousand characters of interpolated template to
   reach the same picture would be a lot of risk for no user-visible
   difference. These rules put that structure into the Slab idiom:
   a fieldset is a band, its legend is a section label, and a label
   is a row with its hint beneath. */

.workspace-panel { padding:var(--page-inset) 0; display:flex; flex-direction:column; gap:26px; }
.workspace-panel[hidden] { display:none; }
.workspace-intro h3 { font:700 22px/1.2 var(--font); }
.workspace-intro p { font:400 14px/1.5 var(--font); color:var(--muted); margin-top:4px; }

.settings-card, .workspace-panel fieldset { border:1px solid var(--line); padding:0; margin:0; display:flex; flex-direction:column; }
.settings-card > *, .workspace-panel fieldset > * { padding:14px var(--s4); }
.settings-card > * + *, .workspace-panel fieldset > * + * { border-top:1px solid var(--line); }
/* Not a <legend>: that is the one element whose box the browser owns, and
   Safari draws it into the fieldset's border gap, which cropped the caption
   in half on a phone. The fieldset keeps the grouping, aria-label keeps the
   name, and the caption is an ordinary band like the ones beneath it. */
.workspace-panel .band-label { padding:12px var(--s4); border-bottom:1px solid var(--line);
  font:600 11px/1.4 var(--font); letter-spacing:.12em; text-transform:uppercase; color:var(--muted); }
/* .settings-card > * + * would draw a second rule under the caption. */
.workspace-panel fieldset > .band-label + * { border-top:0; }

.settings-card > label, .workspace-panel fieldset > label {
  display:grid; grid-template-columns:minmax(0,1fr) 220px; align-items:center; gap:4px var(--s4);
  font:400 14px/1.4 var(--font); }
.settings-card > label > small, .workspace-panel fieldset > label > small,
.settings-card > small, .workspace-panel fieldset > small {
  grid-column:1 / -1; font:400 12px/1.5 var(--font); color:var(--muted); display:block; }
.settings-card > small, .workspace-panel fieldset > small { padding-top:0; margin-top:-6px; border-top:0; }
.settings-card > label > :is(input,select,textarea,.stp), .workspace-panel fieldset > label > :is(input,select,textarea,.stp) { grid-column:2; grid-row:1; }
.settings-card > label.check, .workspace-panel fieldset > label.check { display:flex; }
.settings-card > label.check > input, .workspace-panel fieldset > label.check > input { order:2; margin-left:auto; }

.workspace-panel .actions { display:flex; justify-content:flex-end; gap:var(--s2); }
.workspace-panel dl { display:flex; flex-direction:column; }
.workspace-panel dl > div { display:flex; gap:var(--s4); padding:12px var(--s4); }
.workspace-panel dl > div + div { border-top:1px solid var(--line); }
.workspace-panel dt { flex:1; color:var(--muted); }
.workspace-panel dd { margin:0; text-align:right; }


/* 13c ── INSPECTOR FORMS ─────────────────────────────────────
   The widget forms keep their markup; in a 340 px column the label
   goes above its control rather than beside it. */

.inspector .widget-card, .inspector .widget-body { display:flex; flex-direction:column; gap:var(--s4); }
.inspector label { display:flex; flex-direction:column; gap:6px; font:600 12px/1 var(--font); color:var(--muted); }
.inspector label > :is(input,select,textarea,.stp) { font-weight:400; color:var(--ink); }
.inspector label.check { flex-direction:row; align-items:center; gap:10px; font:400 14px/1 var(--font); color:var(--ink); }
.inspector label.check > input { order:2; margin-left:auto; }
.inspector small, .inspector .hint { font:400 12px/1.5 var(--font); color:var(--muted); }
.inspector .inline-checks { display:flex; flex-direction:column; gap:12px; }
.inspector .optional { font-weight:400; color:var(--disabled); }
.inspector details summary { font:600 12px/1 var(--font); color:var(--muted); cursor:pointer; padding:6px 0; }


/* 13d ── PICKERS AS THE MARKUP HAS THEM ─────────────────────
   The icon and entity pickers keep their existing class names; these
   put them into the design's picker idiom (§12) without rewriting
   the markup that builds them. */

.icon-picker { border:1px solid var(--line); }
.icon-picker summary { padding:10px var(--s3); font:600 12px/1 var(--font); color:var(--muted); cursor:pointer; }
.icon-picker summary b { float:right; color:var(--accent-ink); font-weight:600; }
.icon-search { margin:0 var(--s3) 10px; width:calc(100% - var(--s4)); }
.icon-categories { display:flex; flex-wrap:wrap; gap:6px; padding:0 var(--s3) 10px; }
.icon-categories button { height:auto; padding:5px 9px; border-radius:999px; background:var(--surface-raised);
  border-color:transparent; color:var(--muted); font:600 11px/1 var(--font); letter-spacing:.08em; text-transform:uppercase; }
.icon-categories button.active { background:var(--accent); color:var(--on-accent); }
.entity-search { margin:0; }
.mode-choices { border:1px solid var(--line); }
.mode-choices summary { padding:10px var(--s3); font:600 12px/1 var(--font); color:var(--muted); cursor:pointer; }
.mode-choices summary b { float:right; color:var(--accent-ink); }
.mode-choices .inline-checks, .mode-choices small { padding:0 var(--s3) 10px; }
.sound-row { display:flex; gap:var(--s2); align-items:center; min-width:0; }
/* The native select is hidden inside the editor's own field, so the wrap
   is what has to grow; sizing the select did nothing. */
.sound-row > .select-wrap { flex:1 1 auto; min-width:0; }
/* Picker, preview and "On panel" need more than the usual 220 px column. */
.workspace-panel fieldset.notifications > label { grid-template-columns:minmax(0,1fr) 340px; }
.sound-play { flex:0 0 auto; width:var(--control); padding:0; }
.sound-panel { flex:0 0 auto; white-space:nowrap; }
.test-buttons { display:flex; flex-wrap:wrap; gap:var(--s2); }
.control-checks, .widget-fields { display:flex; flex-direction:column; gap:12px; }
.dashboard-behavior, .system-ui { display:flex; flex-direction:column; }
.draft-note, .unconfigured-notice { font:400 13px/1.5 var(--font); color:var(--muted); }
.actions.left { justify-content:flex-start; }
.adb-device { display:flex; align-items:center; gap:14px; padding:14px var(--pane-inset); }
.adb-device + .adb-device { border-top:1px solid var(--line); }
.adb-actions { display:flex; gap:var(--s2); margin-left:auto; }
.workspace-layout-form { display:contents; }


/* 13e ── SETTINGS TOGGLES ────────────────────────────────────
   A setting that is on or off reads as a switch (§5); a checkbox is
   kept for the lists where several things are picked at once — the
   climate modes and the icon grid. The element stays an <input> in
   both cases so the forms still collect it. */

:is(.settings-card, .workspace-panel fieldset, .inspector .widget-body) > label.check > input[type="checkbox"],
.inspector .inline-checks > label.check > input[type="checkbox"] {
  appearance:none; position:relative; flex:none; width:36px; height:20px;
  border:0; border-radius:999px; background:var(--line); cursor:pointer; transition:background .12s;
}
:is(.settings-card, .workspace-panel fieldset, .inspector .widget-body) > label.check > input[type="checkbox"]::after,
.inspector .inline-checks > label.check > input[type="checkbox"]::after {
  content:''; position:absolute; left:2px; top:2px; width:16px; height:16px;
  border-radius:50%; background:var(--muted); transition:left .12s, background .12s;
}
:is(.settings-card, .workspace-panel fieldset, .inspector .widget-body) > label.check > input[type="checkbox"]:checked,
.inspector .inline-checks > label.check > input[type="checkbox"]:checked { background:var(--accent); }
:is(.settings-card, .workspace-panel fieldset, .inspector .widget-body) > label.check > input[type="checkbox"]:checked::after,
.inspector .inline-checks > label.check > input[type="checkbox"]:checked::after { left:18px; background:var(--on-accent); }

/* The multi-select lists keep the tick, and keep it small. */
.mode-choices .check input[type="checkbox"], .icon-grid input[type="checkbox"] {
  appearance:none; width:16px; height:16px; border:1px solid var(--disabled);
  border-radius:var(--radius); background:transparent;
}
.mode-choices .check input[type="checkbox"]::after { content:none; }
.mode-choices .check input[type="checkbox"]:checked {
  background:var(--accent); border-color:var(--accent); position:relative;
}
.mode-choices .check input[type="checkbox"]:checked::after {
  content:'✓'; position:static; display:block; width:auto; height:auto; background:none;
  color:var(--on-accent); font:700 11px/14px var(--font); text-align:center;
}

/* Disclosure rows are rows, and they take the design's focus ring rather
   than the browser's blue outline. */
.workspace-panel details, .inspector details { border:1px solid var(--line); }
.workspace-panel details > summary, .inspector details > summary {
  min-height:var(--row); display:flex; align-items:center; gap:var(--s2);
  padding:0 var(--s3); list-style:none; }
.workspace-panel details > summary::-webkit-details-marker,
.inspector details > summary::-webkit-details-marker { display:none; }
.workspace-panel details > summary::before, .inspector details > summary::before {
  content:'▸'; color:var(--muted); }
.workspace-panel details[open] > summary::before, .inspector details[open] > summary::before { content:'▾'; }
.workspace-panel details > summary:focus-visible, .inspector details > summary:focus-visible {
  outline:2px solid var(--accent); outline-offset:-2px; }
/* The doorbell's video source is a mode, not a set of optional extras: the
   fields Scrypted owns are shown as facts, and the ones only manual
   configuration uses are not shown at all until it is chosen. */
[data-doorbell-source="scrypted"] [data-source-only="manual"] { display:none; }
[data-doorbell-source="manual"] [data-source-note="scrypted"] { display:none; }
.workspace-panel details > .source-note {
  padding:12px var(--s4); font:400 13px/1.5 var(--font); color:var(--muted); }
.workspace-panel details > .source-note + label { border-top:1px solid var(--line); }
.workspace-panel details > .source-note b { color:var(--ink); font-weight:600; }
.workspace-panel details input[readonly] { color:var(--muted); border-style:dashed; }

/* A disclosure inside a settings band is a band of its own: flush with the
   rows above it, its summary a row, and what it hides rows like any other.
   Only the summary was ever styled, so the fields inside fell back to
   browser defaults — each hint ran inline into the next field's name, and
   the whole thing read as a form dropped into the page. */
.workspace-panel fieldset > details, .settings-card > details {
  padding:0; border:0; border-top:1px solid var(--line); }
/* A row you can act on, at the weight the other row labels use: as body
   text it read as a caption and went unnoticed. */
.workspace-panel fieldset > details > summary {
  padding:0 var(--s4); font:600 14px/1.4 var(--font); }
.workspace-panel fieldset > details > summary:hover { background:var(--surface-raised); }
.workspace-panel fieldset > details[open] > summary { border-bottom:1px solid var(--line); }
.workspace-panel details > label {
  display:grid; grid-template-columns:minmax(0,1fr) 220px; align-items:center;
  gap:4px var(--s4); padding:14px var(--s4); font:400 14px/1.4 var(--font); }
.workspace-panel details > label + label { border-top:1px solid var(--line); }
.workspace-panel details > label > :is(input,select,textarea,.stp) { grid-column:2; grid-row:1; }
.workspace-panel details > label > small {
  grid-column:1 / -1; font:400 12px/1.5 var(--font); color:var(--muted); }

.mode-choices summary b, .icon-picker summary b { margin-left:auto; float:none; }
.mode-choices .inline-checks { padding:10px var(--s3); gap:0; }
.mode-choices .inline-checks > label.check { min-height:var(--row); }
.mode-choices .inline-checks > label.check + label.check { border-top:1px solid var(--line); }


/* 13f ── THE FIRST PAGE ──────────────────────────────────────
   A panel with no pages has one thing to do, so it is a band with a
   field and its button rather than a loose label and input. */

.new-page { border:1px solid var(--line); max-width:520px; }
.new-page > * { padding:14px var(--s4); }
.new-page > * + * { border-top:1px solid var(--line); }
.new-page .field { gap:8px; }
.new-page .actions { display:flex; justify-content:flex-end; }


/* 13g ── THE ICON GRID IN A 340 px COLUMN ───────────────────
   §12 draws it in a sheet with room to spare. In the inspector it
   has to fit the column: four across, and labels that wrap rather
   than push the grid past the edge of the pane. */

.inspector .icon-picker { max-width:100%; overflow:hidden; }
.inspector .icon-grid { grid-template-columns:repeat(4, minmax(0, 1fr)); }
.inspector .icon-grid label { min-width:0; padding:8px 2px; }
.inspector .icon-grid label:nth-child(5n) { border-right:1px solid var(--line); }
.inspector .icon-grid label:nth-child(4n) { border-right:0; }
.inspector .icon-grid label small { overflow-wrap:anywhere; text-align:center; line-height:1.25; }
.inspector .icon-search { width:calc(100% - var(--s4)); }

/* The hidden radios were the whole problem. The sheet hides them with
   position:absolute, but the base input rule gives every input
   width:100% — and with no positioned ancestor that is 100% of the
   page, so each one measured 1440 px and they stacked off to the
   right until the document was 2098 px wide. The page then scrolled
   sideways, which is what took the rail off screen. */
/* Every input carries the field padding, and with border-box a 16 px
   box whose padding is already 24 px cannot be 16 px — the used width
   becomes padding plus border, which is why a tick box measured 26. */
.check input[type=checkbox], .check input[type=radio],
.icon-grid input, .select-native { padding:0; }

/* Reordering had no visual answer at all: the drag added classes the rail
   does not define, so nothing moved, nothing lifted, and nothing showed
   where the page would land. */
.rail .page-item { cursor:grab; }
.rail .page-item:active { cursor:grabbing; }
.rail .page-item .drag { color:var(--disabled); }
.rail .page-item:hover .drag { color:var(--muted); }
.rail .page-item.dragging { opacity:.45; }
.rail .page-item.drop-target { box-shadow:inset 0 -3px 0 var(--accent); }
.rail .page-item.selected.drop-target { box-shadow:inset 3px 0 0 var(--accent), inset 0 -3px 0 var(--accent); }

.icon-grid label { position:relative; }
.icon-grid input { width:1px; height:1px; }

/* 4. A select keeps its own chevron, so it reads as a list to open
   rather than a text field that will not accept typing. */
.inspector select, .settings-card select, .workspace-panel fieldset select, .service select {
  background-image:url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%238A9299' stroke-width='1.5'/%3E%3C/svg%3E");
  background-repeat:no-repeat; background-position:right 12px center; padding-right:32px;
}


/* An absent value is not a number: it sits in disabled so it never
   reads as loud as a real one (§4). The design names this .none on a
   metric; the same applies in a key/value table. */
.kv .v.none { color:var(--disabled); }

/* The cell that completes an odd last row. It carries the same rules
   as a tile so the grid stays a rectangle, and disappears when the
   grid is a single column and there is no row to complete. */
.panel-card.blank { min-height:0; padding:0; }
@media (max-width:980px) { .panel-card.blank { display:none; } }

/* 13h ── SELECTS ─────────────────────────────────────────────
   The list opens inline beneath the field, in the same shape as a
   band of rows: 1 px rules, hover as a surface lift, the chosen row
   as a fill with a 3 px edge — the same language as a selected page
   in the rail. Nothing floats, so nothing is clipped by the
   inspector's scroll box. */

.select-native { position:absolute; width:1px; height:1px; opacity:0; pointer-events:none; }
/* The sheet draws a chevron on .select-wrap at top:50%, for a wrap that is
   just a field. Ours is field plus list, so that pseudo-element landed in
   the middle of the open list. The field carries its own. */
.select-wrap:has(.select-field)::after { content:none; }
.select-wrap { position:relative; display:block; }

.select-field {
  width:100%; height:var(--control); padding:0 var(--s3);
  display:flex; align-items:center; gap:var(--s2);
  border:1px solid var(--line); border-radius:var(--radius);
  background:var(--canvas); color:var(--ink);
  font:400 14px/1 var(--font); text-align:left;
}
.select-field:hover { background:var(--surface-raised); }
.select-field .chev { color:var(--muted); flex:none; }
.select-field[aria-expanded="true"] { border-bottom-color:transparent; }
.select-field:disabled { color:var(--disabled); }

.select-list {
  position:fixed; z-index:30;
  border:1px solid var(--line); border-top:0;
  background:var(--canvas); overflow-y:auto; overflow-x:hidden;
}
/* Opening upwards joins the field along its top edge instead. */
.select-wrap.up .select-list { border-top:1px solid var(--line); border-bottom:0; }
.select-wrap.up .select-field[aria-expanded="true"] { border-top-color:transparent; border-bottom-color:var(--line); }
.select-option {
  min-height:var(--row); display:flex; align-items:center;
  padding:0 var(--s3); font:400 14px/1.3 var(--font); cursor:pointer;
  overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
}
/* An entity reads as a name over its id, both clipped to the column. */
.select-option.two-line { flex-direction:column; align-items:flex-start; justify-content:center; gap:2px; padding-top:8px; padding-bottom:8px; }
.select-option.two-line b { font:400 14px/1.2 var(--font); max-width:100%; }
.select-option.two-line small { max-width:100%; }
.select-option + .select-option { border-top:1px solid var(--line); }
.select-option:hover { background:var(--surface-raised); }
.select-option.selected { background:var(--accent-wash); box-shadow:inset 3px 0 0 var(--accent); }
.select-option:focus-visible { outline:2px solid var(--accent); outline-offset:-2px; }
.select-option.selected:focus-visible { box-shadow:none; }

/* In a settings row the field is the right-hand column, so its list
   belongs under that column rather than across the whole row. */
.settings-card > label .select-wrap, .workspace-panel fieldset > label .select-wrap { grid-column:2; grid-row:1; }
.settings-card > label:has(.select-wrap), .workspace-panel fieldset > label:has(.select-wrap) { align-items:start; }

/* 14 ── UTILITIES AND RESPONSIVE ──────────────────────────── */

.grow { flex:1; min-width:0; }
.right { margin-left:auto; }
.muted { color:var(--muted); }
.accent { color:var(--accent-ink); }
.danger-text { color:var(--danger); }
.ok-text { color:var(--ok); }
.nowrap { white-space:nowrap; }
.truncate { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.hstack { display:flex; align-items:center; gap:var(--s2); }
.vstack { display:flex; flex-direction:column; gap:var(--s2); }
[hidden] { display:none !important; }

@media (max-width:1240px) {
  .editor { grid-template-columns:200px minmax(0,1fr) 300px; }
  .board, .stage .stage-head, .stage .stage-foot { width:min(100%,440px); }
  .board { height:auto; aspect-ratio:1; }
}
@media (max-width:980px) {
  :host { --page-inset:18px; }
  /* minmax(0,…), not 1fr: a bare 1fr track is minmax(auto,1fr), whose floor
     is the content's min-content width, so one long row pushed the whole
     column past the viewport and the page scrolled sideways. */
  .editor { grid-template-columns:minmax(0,1fr); min-height:0; }
  .editor > .rail { border-right:0; border-bottom:1px solid var(--line); }
  .editor > .inspector { border-left:0; border-top:1px solid var(--line); }
  .workspace-grid { grid-template-columns:minmax(0,1fr); }
  .panel-grid { grid-template-columns:minmax(0,1fr); }
  .integration-strip { flex-direction:column; height:auto; }
  .integration-strip > div + div { border-left:0; border-top:1px solid var(--line); }
  .integration-strip .go { flex:none; justify-content:flex-start; padding-top:12px; padding-bottom:12px; }
  .setting-row { flex-wrap:wrap; }
  .setting-row > input, .setting-row > select, .setting-row > .select-wrap { flex-basis:100%; }
  .icon-grid { grid-template-columns:repeat(4,1fr); }
  .icon-grid label:nth-child(5n) { border-right:1px solid var(--line); }
  .icon-grid label:nth-child(4n) { border-right:0; }
  .add-grid { grid-template-columns:1fr; }
  .add-grid > button { border-right:0; }
}

/* Phones. The design does not cover this width, so the rule followed here is
   the one the rest of the sheet follows: nothing is scaled down, nothing is
   hidden that carries information, and a row that cannot fit becomes two
   rows rather than a horizontal scroll. The one exception is the tab bar,
   which scrolls because tabs in two rows stop reading as one control. */
@media (max-width:600px) {
  :host { --page-inset:16px; --pane-inset:16px; }

  /* The header is one line ("Module header" design): ☰ or ‹, the name, its
     status and at most one icon. It used to wrap its actions onto a second
     row, which on a notched phone took a fifth of the screen. The inset goes
     on top of the 52px, not instead of any of it. */
  .app-bar { height:auto; gap:4px; flex-wrap:nowrap;
    padding:env(safe-area-inset-top, 0px) 8px 0; min-height:calc(52px + env(safe-area-inset-top, 0px)); }
  .bar-icon { display:flex; align-items:center; justify-content:center; flex:none;
    width:44px; height:44px; padding:0; border:0; background:transparent; color:var(--ink); }
  .bar-icon:hover { background:transparent; }
  .app-bar .back ~ .mark { display:none; }
  .app-bar .mark { margin-right:6px; }
  .bar-title { font:700 18px/1.2 var(--font); }
  .bar-action { width:44px; height:44px; padding:0; flex:none; color:var(--muted); }
  .bar-label { display:none; }
  /* A sub-page reads as where it is, then what it is: "PANELS" over the name. */
  .crumbs { flex-direction:column; align-items:flex-start; gap:2px; min-width:0; }
  .crumbs a { font:600 11px/1 var(--font); letter-spacing:.12em; text-transform:uppercase; color:var(--muted); text-decoration:none; }
  .crumbs .sep { display:none; }
  .crumbs .here { display:block; font:700 18px/1.15 var(--font); max-width:100%; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .app-bar .status { padding:4px 8px; margin-left:4px; }

  /* Save and Revert leave the header for the bottom of the screen, and only
     when there is something to save, something saved or a problem to show.
     The page keeps room under its last row for it. */
  .save-bar { position:fixed; left:0; right:0; bottom:0; z-index:7; gap:8px;
    padding:10px var(--page-inset) calc(10px + env(safe-area-inset-bottom, 0px));
    background:var(--surface); border-top:1px solid var(--line); }
  .save-bar.idle { display:none; }
  .save-bar .save-state { flex:1; min-width:0; font-size:14px; }
  .save-bar button { flex:none; height:44px; }
  :host(.save-room) .chrome ~ main,
  :host(.save-room) .chrome ~ .editor { padding-bottom:calc(88px + env(safe-area-inset-bottom, 0px)); }

  .tabs { padding:0 8px; scrollbar-width:none; }
  .tabs::-webkit-scrollbar { display:none; }
  .tabs button { flex:none; padding:0 12px; }

  /* Home */
  .page-head { flex-wrap:wrap; align-items:flex-start; gap:var(--s3); }
  .page-head .spacer { display:none; }
  .integration-strip { height:auto; }
  .integration-strip > div { padding:12px var(--s4); }

  /* Page editor: the rail is a list, the board is as wide as the phone. */
  .editor > .stage { padding:16px var(--page-inset); }
  .board, .stage .stage-head, .stage .stage-foot { width:100%; }
  .stage .stage-head, .stage .stage-foot { flex-wrap:wrap; gap:6px; }
  /* The size caption is the one decoration here; the board is the subject. */
  .stage .stage-head .t-label { display:none; }
  .stage .stage-foot .grow { flex:0 0 100%; }
  /* Two page actions, half the row each, rather than one of them 3px over. */
  .stage .stage-foot button { flex:1; }
  .board { padding:12px; gap:10px; }
  .board .slots { gap:8px; }
  .slot { padding:10px; }
  .rail .rail-foot { display:none; }

  /* Dialogs sit against the edges rather than in a box inside a box. */
  .scrim { padding:0; place-items:stretch; }
  .dialog { width:100%; max-height:100vh; height:100%; border:0; border-top:2px solid var(--accent);
    padding-bottom:env(safe-area-inset-bottom, 0px); }
  /* Full screen, so it starts under the notch: its ✕ sat beneath the status
     bar, out of reach, and the dialog could not be closed. */
  .dialog .dialog-head { padding-top:calc(var(--pane-inset) + env(safe-area-inset-top, 0px)); }

  /* A settings row is a label beside a 220px control. At this width the
     label wraps to three lines to make room for it, so the control takes a
     line of its own instead — the label is the thing being read. */
  .settings-card > label, .workspace-panel fieldset > label,
  .workspace-panel fieldset.notifications > label {
    grid-template-columns:minmax(0,1fr); gap:8px; }
  .settings-card > label > :is(input,select,textarea,.stp),
  .workspace-panel fieldset > label > :is(input,select,textarea,.stp),
  .settings-card > label > .select-wrap, .workspace-panel fieldset > label > .select-wrap,
  .settings-card > label > .sound-row, .workspace-panel fieldset > label > .sound-row,
  .workspace-panel fieldset > label > .fixed-setting {
    grid-column:1; grid-row:auto; width:100%; }
  /* The header stays put, and on a panel's pages the tabs go with it: a bar
     with nothing under it reads as detached. 96px plus the notch, always. */
  .chrome { position:sticky; top:0; z-index:6; background:var(--canvas); }
  :host > .app-bar { position:sticky; top:0; z-index:6; background:var(--canvas); }
  .workspace-panel details > label { grid-template-columns:minmax(0,1fr); gap:8px; }
  .workspace-panel details > label > :is(input,select,textarea,.stp) {
    grid-column:1; grid-row:auto; width:100%; }
  /* A tick box is not a field: it stays on the line with what it ticks. */
  .settings-card > label.check, .workspace-panel fieldset > label.check { display:flex; }

  /* Three actions in a row need 460px. Let them wrap and share what there
     is, rather than pushing the first one off the left of the screen. */
  .workspace-panel .actions { flex-wrap:wrap; }
  .workspace-panel .actions > button { flex:1 1 150px; }
  /* A service headline is its name, what it is, and its state: at this width
     the state goes under the name instead of off the edge.

     Everything below is about room. Stacked, these rows kept the heights
     they were given for a single line each, so three lines arrived with no
     space above or below them and the whole page read as one dense block.
     A row that wraps is a row that needs padding rather than a fixed
     height. */
  .service .head, .service .detail { flex-wrap:wrap; row-gap:10px; }
  .service .head { min-height:0; padding:16px var(--pane-inset); }
  .service .head .name { flex:1 1 100%; }
  .service .head .what { flex:1 1 100%; }
  .service .head .spacer { display:none; }
  .service .foot { min-height:0; padding:14px var(--pane-inset); }
  /* A bridge gets its own line, and its buttons the next one, sharing it.
     Side by side there was room for neither the address nor the actions. */
  .service .detail { row-gap:12px; padding:16px var(--pane-inset); }
  .service .detail > .grow { flex:1 1 100%; }
  .service .detail > button { flex:1; }
  .service .detail > input:not([type="hidden"]) { flex:1 1 100%; }
  /* Two services are two things, not one long list of rows. */
  .service + .service { margin-top:var(--s4); border-top:1px solid var(--line); }

  /* A scanned panel: what it is beside its icon and state, its two actions
     on a line of their own, sharing it. Side by side they ran 160px off the
     edge and pushed the whole Integrations page sideways. */
  .adb-device { flex-wrap:wrap; row-gap:12px; }
  .adb-device > div:not(.adb-actions) { flex:1 1 0; min-width:0; overflow-wrap:anywhere; }
  .adb-actions { flex:1 1 100%; margin-left:0; }
  .adb-actions > button { flex:1 1 0; min-width:0; white-space:normal; height:auto; min-height:44px; }

  .icon-grid { grid-template-columns:repeat(3,1fr); }
  .icon-grid label:nth-child(4n) { border-right:1px solid var(--line); }
  .icon-grid label:nth-child(3n) { border-right:0; }
}

:host([narrow]) main { padding:18px; }
`;

if (!customElements.get("ha-panel-nspanel-companion-panel")) {
  customElements.define("ha-panel-nspanel-companion-panel", NSPanelCompanionPanel);
}
if (!customElements.get("nspanel-companion-panel")) {
  customElements.define("nspanel-companion-panel", class extends NSPanelCompanionPanel {});
}
