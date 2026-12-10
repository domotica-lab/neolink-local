/*
 * Neolink Camera Card
 *
 * A viewer for the cameras of the Neolink Local integration: one large player
 * on top, a strip of thumbnails below. Tap a thumbnail and that camera plays;
 * the previous one is closed first, so only one camera stream is ever open
 * (battery cameras share the Wi-Fi: several live streams at once cause packet
 * loss). Thumbnails are the add-on's last image and never wake a camera.
 *
 *   type: custom:neolink-camera-card
 *
 * Optional:
 *   cameras:            # default: every Neolink Local camera
 *     - camera.portone
 *     - entity: camera.giardino
 *       name: Giardino
 *       battery: sensor.giardino_batteria      # found on the device if omitted
 *       connected: binary_sensor.giardino_collegata
 *   autoplay: camera.portone   # start this camera when the card is shown
 *   muted: true                # start muted (default)
 *   player: auto               # auto | webrtc | native
 *   mode: webrtc,mse           # WebRTC Camera modes, tried in order (default)
 *   columns: 2                 # thumbnails per row (1-4, default 2)
 */

const VERSION = "1.3.0";
const PLATFORM = "neolink_local";

const STRINGS = {
  it: {
    pick: "Scegli una telecamera",
    awake: "Collegata",
    asleep: "In standby",
    unavailable: "Non disponibile",
    live: "Live",
    noImage: "Nessuna immagine",
    stop: "Chiudi",
    mute: "Audio",
    fullscreen: "Schermo intero",
    none: "Nessuna telecamera Neolink Local trovata",
    loading: "Collegamento…",
  },
  en: {
    pick: "Pick a camera",
    awake: "Connected",
    asleep: "Standby",
    unavailable: "Unavailable",
    live: "Live",
    noImage: "No image yet",
    stop: "Close",
    mute: "Audio",
    fullscreen: "Full screen",
    none: "No Neolink Local camera found",
    loading: "Connecting…",
  },
};

const STYLE = `
  :host { display: block; }
  [hidden] { display: none !important; }
  ha-card { overflow: hidden; }

  /* ---- viewer: edge to edge at the top of the card, like a picture card ---- */
  .viewer {
    position: relative;
    aspect-ratio: 16 / 9;
    background: var(--secondary-background-color);
    isolation: isolate;
  }
  .viewer.active { background: #000; }
  .player, .player > * {
    position: absolute; inset: 0; width: 100%; height: 100%;
  }
  .player video { object-fit: cover; }
  .empty {
    position: absolute; inset: 0; z-index: 1;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 8px; color: var(--secondary-text-color);
    font-size: var(--ha-font-size-m, 14px);
  }
  .empty > ha-icon { --mdc-icon-size: 40px; color: var(--disabled-text-color, #8a8a8a); }
  .empty .poster {
    position: absolute; inset: 0; width: 100%; height: 100%;
    object-fit: cover; filter: blur(8px) brightness(0.6); transform: scale(1.05);
  }
  .empty .loading { position: relative; color: #fff; }
  .spinner {
    position: relative; width: 28px; height: 28px; border-radius: 50%;
    border: 3px solid rgba(255,255,255,0.3); border-top-color: #fff;
    animation: spin 0.9s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }

  /* ---- toolbar under the video (the only controls) ---- */
  .toolbar {
    display: flex; align-items: center; gap: 12px;
    padding: 8px 4px 8px 16px;
    border-bottom: 1px solid var(--divider-color);
  }
  .toolbar .icon-wrap {
    width: 36px; height: 36px; border-radius: 50%; flex: none;
    display: flex; align-items: center; justify-content: center;
    background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.2);
    color: var(--primary-color);
  }
  .toolbar .icon-wrap ha-icon { --mdc-icon-size: 20px; }
  .toolbar .icon-wrap.off {
    background: rgba(var(--rgb-disabled-color, 189, 189, 189), 0.2);
    color: var(--disabled-text-color, #8a8a8a);
  }
  .toolbar .info { flex: 1; min-width: 0; }
  .toolbar .name {
    font-size: var(--ha-font-size-m, 14px); font-weight: var(--ha-font-weight-medium, 500);
    color: var(--primary-text-color);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .toolbar .state {
    display: flex; align-items: center; gap: 6px;
    font-size: var(--ha-font-size-s, 12px); color: var(--secondary-text-color);
    white-space: nowrap;
  }
  .toolbar .actions { display: flex; flex: none; }
  .toolbar ha-icon-button { color: var(--secondary-text-color); }
  .live-tag {
    display: inline-flex; align-items: center; gap: 4px;
    color: var(--error-color, #db4437); font-weight: var(--ha-font-weight-medium, 500);
  }
  .live-tag::before {
    content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor;
    animation: blink 2s ease-in-out infinite;
  }
  @keyframes blink { 50% { opacity: 0.35; } }

  .bat { display: inline-flex; align-items: center; gap: 2px; }
  .bat ha-icon { --mdc-icon-size: 14px; }
  .bat.low { color: var(--warning-color, #ffa600); }
  .bat.critical { color: var(--error-color, #db4437); }
  .dot { width: 8px; height: 8px; border-radius: 50%; flex: none;
    background: var(--disabled-text-color, #8a8a8a); }
  .dot.on { background: var(--success-color, #43a047); }
  .dot.na { background: var(--error-color, #db4437); }

  /* ---- camera strip ---- */
  .strip {
    display: grid; grid-template-columns: repeat(var(--neolink-columns, 2), minmax(0, 1fr));
    gap: 12px 8px; padding: 12px 16px 16px;
  }
  .tile {
    all: unset; cursor: pointer; min-width: 0;
    display: flex; flex-direction: column; gap: 6px;
  }
  .thumb {
    position: relative; aspect-ratio: 16 / 9; overflow: hidden;
    border-radius: calc(var(--ha-card-border-radius, 12px) * 0.66);
    background: var(--secondary-background-color);
  }
  .thumb::after {
    content: ""; position: absolute; inset: 0; border-radius: inherit;
    border: 2px solid transparent; pointer-events: none; transition: border-color 0.2s;
  }
  .tile.active .thumb::after, .tile:focus-visible .thumb::after { border-color: var(--primary-color); }
  .tile.unavailable .thumb { opacity: 0.4; }
  .thumb img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .thumb .placeholder {
    position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
    color: var(--disabled-text-color, #8a8a8a);
  }
  .thumb .placeholder ha-icon { --mdc-icon-size: 22px; }
  .caption { display: flex; flex-direction: column; gap: 1px; padding: 0 2px; }
  .caption .line {
    display: flex; align-items: center; gap: 6px;
    font-size: var(--ha-font-size-m, 14px); color: var(--primary-text-color);
  }
  .tile.active .caption .line { font-weight: var(--ha-font-weight-medium, 500); color: var(--primary-color); }
  .caption .name { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .caption .sub {
    min-height: 16px; padding-left: 14px;
    font-size: var(--ha-font-size-s, 12px); color: var(--secondary-text-color);
  }
  .message { padding: 16px; color: var(--secondary-text-color); }
`;

class NeolinkCameraCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._hass = null;
    this._active = null; // entity id playing
    this._player = null;
    this._muted = true;
    this._built = false;
    this._visible = false;
    this._autoplayed = false;
    this._onVisibility = () => {
      if (document.visibilityState === "hidden") this._stop();
    };
  }

  static getStubConfig() {
    return {};
  }

  static getConfigElement() {
    return document.createElement("neolink-camera-card-editor");
  }

  setConfig(config) {
    this._config = { muted: true, player: "auto", mode: "webrtc,mse", columns: 2, ...(config || {}) };
    const cols = Math.min(4, Math.max(1, parseInt(this._config.columns, 10) || 2));
    this.style.setProperty("--neolink-columns", String(cols));
    this._muted = this._config.muted !== false;
    this._built = false;
    if (this._hass) this._render();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first || !this._built) this._render();
    else this._update();
    if (this._player) this._player.hass = hass;
  }

  getCardSize() {
    return 6;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  connectedCallback() {
    document.addEventListener("visibilitychange", this._onVisibility);
    // A closed pop-up hides the card without removing it: stop when hidden.
    this._io = new IntersectionObserver((entries) => {
      const visible = entries.some((e) => e.isIntersecting);
      this._visible = visible;
      if (!visible) {
        this._stop();
        this._autoplayed = false;
      } else if (!this._active && !this._autoplayed && this._config.autoplay) {
        this._autoplayed = true;
        const cam = this._cameras().find(
          (c) => c.entity === this._config.autoplay || c.name === this._config.autoplay
        );
        if (cam) this._play(cam.entity);
      }
    });
    this._io.observe(this);
  }

  disconnectedCallback() {
    document.removeEventListener("visibilitychange", this._onVisibility);
    if (this._io) this._io.disconnect();
    this._stop();
  }

  // ---------- data ----------

  _t(key) {
    const lang = (this._hass && this._hass.language) || "en";
    return (STRINGS[lang.slice(0, 2)] || STRINGS.en)[key];
  }

  /** Cameras to show, with their battery / connected sensors. */
  _cameras() {
    const hass = this._hass;
    if (!hass) return [];
    const reg = hass.entities || {};
    let list = this._config.cameras;
    if (!list || !list.length) {
      list = Object.keys(hass.states)
        .filter((id) => id.startsWith("camera.") && reg[id] && reg[id].platform === PLATFORM)
        .sort((a, b) => this._friendly(a).localeCompare(this._friendly(b)));
    }
    return list
      .map((item) => (typeof item === "string" ? { entity: item } : { ...item }))
      .filter((c) => c.entity)
      .map((c) => {
        const found = this._siblings(c.entity);
        return {
          entity: c.entity,
          name: c.name || this._friendly(c.entity),
          battery: c.battery || found.battery,
          connected: c.connected || found.connected,
          charging: c.charging || found.charging,
          lastImage: found.lastImage,
        };
      });
  }

  /** Find the other entities on the camera's device. */
  _siblings(entityId) {
    const out = {};
    const hass = this._hass;
    const reg = hass.entities || {};
    const device = reg[entityId] && reg[entityId].device_id;
    if (!device) return out;
    for (const [id, e] of Object.entries(reg)) {
      if (e.device_id !== device || !hass.states[id]) continue;
      const dc = hass.states[id].attributes.device_class;
      if (id.startsWith("sensor.") && dc === "battery") out.battery = id;
      else if (id.startsWith("binary_sensor.") && dc === "battery_charging") out.charging = id;
      else if (id.startsWith("binary_sensor.") && e.translation_key === "connected") out.connected = id;
      else if (id.startsWith("binary_sensor.") && !out.connected && dc === "connectivity") out.connected = id;
      else if (id.startsWith("sensor.") && e.translation_key === "last_image") out.lastImage = id;
    }
    return out;
  }

  _friendly(entityId) {
    const s = this._hass.states[entityId];
    return (s && s.attributes.friendly_name) || entityId.split(".")[1];
  }

  _state(entityId) {
    return entityId ? this._hass.states[entityId] : undefined;
  }

  _status(cam) {
    const camState = this._state(cam.entity);
    if (!camState || camState.state === "unavailable") return "na";
    const conn = this._state(cam.connected);
    if (!conn) return "off";
    return conn.state === "on" ? "on" : "off";
  }

  _batteryHtml(cam) {
    const s = this._state(cam.battery);
    if (!s || isNaN(parseFloat(s.state))) return "";
    const v = Math.round(parseFloat(s.state));
    const charging = this._state(cam.charging);
    const isCharging = charging && charging.state === "on";
    const step = Math.min(90, Math.max(10, Math.round(v / 10) * 10));
    let icon = v >= 95 ? "mdi:battery" : `mdi:battery-${step}`;
    if (isCharging) icon = v >= 95 ? "mdi:battery-charging-100" : `mdi:battery-charging-${step}`;
    else if (v < 10) icon = "mdi:battery-alert-variant-outline";
    const cls = v < 15 ? "critical" : v < 30 ? "low" : "";
    return `<span class="bat ${cls}"><ha-icon icon="${icon}"></ha-icon>${v}%</span>`;
  }

  _thumbUrl(cam) {
    const s = this._state(cam.entity);
    const pic = s && s.attributes.entity_picture;
    if (!pic) return null;
    const li = this._state(cam.lastImage);
    const bust = li ? encodeURIComponent(li.state) : "";
    return `${pic}${pic.includes("?") ? "&" : "?"}v=${bust}`;
  }

  // ---------- rendering ----------

  _render() {
    if (!this._hass) return;
    const cams = this._cameras();
    const root = this.shadowRoot;
    if (!cams.length) {
      root.innerHTML = `<style>${STYLE}</style><ha-card><div class="message">${this._t("none")}</div></ha-card>`;
      this._built = false;
      return;
    }
    const keep = this._player;
    root.innerHTML = `
      <style>${STYLE}</style>
      <ha-card>
        <div class="viewer">
          <div class="player"></div>
          <div class="empty"></div>
        </div>
        <div class="toolbar" hidden>
          <div class="icon-wrap"><ha-icon icon="mdi:cctv"></ha-icon></div>
          <div class="info">
            <div class="name"></div>
            <div class="state"></div>
          </div>
          <div class="actions">
            <ha-icon-button class="mute" label="${this._t("mute")}"><ha-icon></ha-icon></ha-icon-button>
            <ha-icon-button class="full" label="${this._t("fullscreen")}"><ha-icon icon="mdi:fullscreen"></ha-icon></ha-icon-button>
            <ha-icon-button class="close" label="${this._t("stop")}"><ha-icon icon="mdi:close"></ha-icon></ha-icon-button>
          </div>
        </div>
        <div class="strip"></div>
      </ha-card>`;
    const $ = (sel) => root.querySelector(sel);
    $(".mute").addEventListener("click", () => this._toggleMute());
    $(".full").addEventListener("click", () => this._fullscreen());
    $(".close").addEventListener("click", () => this._stop());
    const strip = $(".strip");
    for (const cam of cams) {
      const tile = document.createElement("button");
      tile.className = "tile";
      tile.dataset.entity = cam.entity;
      tile.innerHTML = `
        <div class="thumb">
          <div class="placeholder" title="${this._t("noImage")}"><ha-icon icon="mdi:cctv"></ha-icon></div>
          <img alt="" hidden>
        </div>
        <div class="caption">
          <div class="line"><span class="dot"></span><span class="name"></span></div>
          <div class="sub tbat"></div>
        </div>`;
      const img = tile.querySelector("img");
      img.addEventListener("load", () => {
        img.hidden = false;
        tile.querySelector(".placeholder").hidden = true;
      });
      img.addEventListener("error", () => {
        img.hidden = true;
        tile.querySelector(".placeholder").hidden = false;
      });
      tile.addEventListener("click", () => this._play(cam.entity));
      strip.appendChild(tile);
    }
    this._built = true;
    this._camKey = cams.map((c) => c.entity).join(",");
    if (keep && this._active) {
      $(".player").appendChild(keep);
    }
    this._update();
  }

  _update() {
    const root = this.shadowRoot;
    const cams = this._cameras();
    if (cams.map((c) => c.entity).join(",") !== this._camKey) {
      this._render();
      return;
    }
    for (const cam of cams) {
      const tile = root.querySelector(`.tile[data-entity="${cam.entity}"]`);
      if (!tile) continue;
      const status = this._status(cam);
      tile.classList.toggle("active", cam.entity === this._active);
      tile.classList.toggle("unavailable", status === "na");
      tile.querySelector(".name").textContent = cam.name;
      const dot = tile.querySelector(".dot");
      dot.className = `dot ${status}`;
      dot.title = this._t(status === "on" ? "awake" : status === "off" ? "asleep" : "unavailable");
      tile.querySelector(".tbat").innerHTML = this._batteryHtml(cam);
      const url = this._thumbUrl(cam);
      const img = tile.querySelector("img");
      if (url && img.dataset.src !== url) {
        img.dataset.src = url;
        img.src = url;
      }
    }
    this._updateViewer(cams);
  }

  _updateViewer(cams) {
    const root = this.shadowRoot;
    const cam = cams.find((c) => c.entity === this._active);
    const viewer = root.querySelector(".viewer");
    const toolbar = root.querySelector(".toolbar");
    const empty = root.querySelector(".empty");
    viewer.classList.toggle("active", !!cam);
    if (!cam) {
      toolbar.hidden = true;
      empty.hidden = false;
      empty.innerHTML = `<ha-icon icon="mdi:cctv"></ha-icon><span>${this._t("pick")}</span>`;
      return;
    }
    toolbar.hidden = false;
    const status = this._status(cam);
    toolbar.querySelector(".icon-wrap").classList.toggle("off", status === "na");
    toolbar.querySelector(".name").textContent = cam.name;
    const label = this._playing
      ? `<span class="live-tag">${this._t("live")}</span>`
      : `<span>${this._t("loading")}</span>`;
    const bat = this._batteryHtml(cam);
    toolbar.querySelector(".state").innerHTML = `${label}${bat ? `<span>·</span>${bat}` : ""}`;
    toolbar.querySelector(".mute ha-icon").setAttribute(
      "icon",
      this._muted ? "mdi:volume-off" : "mdi:volume-high"
    );
    // Poster + spinner until the video is actually playing.
    if (this._playing) {
      empty.hidden = true;
      empty.innerHTML = "";
    } else {
      empty.hidden = false;
      if (!empty.querySelector(".spinner")) {
        const url = this._thumbUrl(cam);
        empty.innerHTML = `${url ? `<img class="poster" src="${url}" alt="">` : ""}
          <div class="spinner"></div>`;
      }
    }
  }

  // ---------- player ----------

  _usesWebrtc() {
    const p = this._config.player;
    if (p === "native") return false;
    if (p === "webrtc") return true;
    return !!customElements.get("webrtc-camera");
  }

  async _play(entity) {
    if (this._active === entity) return;
    this._stop();
    this._active = entity;
    this._playing = false;
    const token = (this._token = (this._token || 0) + 1);
    let el;
    try {
      el = await this._createPlayer(entity);
    } catch (err) {
      console.error("neolink-camera-card: player failed", err);
      if (token === this._token) this._stop();
      return;
    }
    // The user picked another camera (or closed) while this one was loading.
    if (token !== this._token || this._active !== entity) {
      this._dispose(el);
      return;
    }
    this._player = el;
    this.shadowRoot.querySelector(".player").appendChild(el);
    this._watchPlaying(el, token);
    this._update();
  }

  async _createPlayer(entity) {
    if (this._usesWebrtc()) {
      const el = document.createElement("webrtc-camera");
      el.setConfig({
        entity,
        // WebRTC Camera tries the modes in order: WebRTC where the browser
        // supports it (e.g. iPhone), else MSE (e.g. some Android browsers).
        mode: this._config.mode || "webrtc,mse",
        media: "video,audio",
        muted: this._muted,
        ui: false,
        background: false,
        // Hide WebRTC Camera's own UI: the card's toolbar is the only one.
        style:
          "video {object-fit: cover;} video::-webkit-media-controls {display: none !important;}" +
          " .mode, .status, .controls, .header {display: none !important;}",
      });
      el.hass = this._hass;
      return el;
    }
    const helpers = await window.loadCardHelpers();
    const el = await helpers.createCardElement({
      type: "picture-entity",
      entity,
      camera_view: "live",
      show_name: false,
      show_state: false,
      tap_action: { action: "none" },
      hold_action: { action: "none" },
    });
    el.hass = this._hass;
    return el;
  }

  /** Find the <video> inside the player (it may sit in nested shadow roots). */
  _video(el) {
    const seen = new Set();
    const walk = (node, depth) => {
      if (!node || depth > 8 || seen.has(node)) return null;
      seen.add(node);
      if (node.tagName === "VIDEO") return node;
      const kids = [...(node.children || []), ...(node.shadowRoot ? node.shadowRoot.children : [])];
      for (const k of kids) {
        const v = walk(k, depth + 1);
        if (v) return v;
      }
      return null;
    };
    return el ? walk(el, 0) : null;
  }

  _watchPlaying(el, token) {
    const check = () => {
      if (token !== this._token) return;
      const v = this._video(el);
      let playing = false;
      if (v) {
        // The player may turn its native controls back on (e.g. on reconnect).
        if (v.controls) v.controls = false;
        if (v.muted !== this._muted) v.muted = this._muted;
        playing = v.readyState >= 2 && !v.paused;
      }
      if (playing !== this._playing) {
        this._playing = playing;
        this._update();
      }
      setTimeout(check, playing ? 1500 : 300);
    };
    check();
  }

  _toggleMute() {
    this._muted = !this._muted;
    const v = this._video(this._player);
    if (v) v.muted = this._muted;
    this._update();
  }

  _fullscreen() {
    const viewer = this.shadowRoot.querySelector(".viewer");
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else if (viewer.requestFullscreen) {
      viewer.requestFullscreen().catch(() => this._videoFullscreen());
    } else {
      this._videoFullscreen();
    }
  }

  _videoFullscreen() {
    const v = this._video(this._player);
    if (v && v.webkitEnterFullscreen) v.webkitEnterFullscreen();
  }

  _dispose(el) {
    if (!el) return;
    // webrtc-camera waits 5 s before closing a detached stream: close now.
    try {
      if ("DISCONNECT_TIMEOUT" in el) el.DISCONNECT_TIMEOUT = 0;
    } catch (e) {
      /* ignore */
    }
    el.remove();
  }

  _stop() {
    this._token = (this._token || 0) + 1;
    if (document.fullscreenElement && this.shadowRoot.contains(document.fullscreenElement)) {
      document.exitFullscreen().catch(() => {});
    }
    this._dispose(this._player);
    this._player = null;
    this._playing = false;
    if (this._active !== null) {
      this._active = null;
      if (this._built) this._update();
    }
  }
}

const EDITOR_LABELS = {
  it: {
    cameras: "Telecamere (vuoto = tutte, nell'ordine scelto)",
    autoplay: "Avvia da sola all'apertura",
    muted: "Audio spento all'avvio",
    player: "Player",
    player_auto: "Automatico (WebRTC Camera se installata)",
    player_webrtc: "WebRTC Camera (MSE)",
    player_native: "Player di Home Assistant",
    mode: "Modalità video (WebRTC Camera)",
    columns: "Miniature per riga",
    "mode_webrtc,mse": "WebRTC, se non va MSE (consigliato)",
    "mode_mse": "solo MSE",
    "mode_webrtc": "solo WebRTC",
    "mode_mse,webrtc": "MSE, se non va WebRTC",
  },
  en: {
    cameras: "Cameras (empty = all, in the chosen order)",
    autoplay: "Start automatically when shown",
    muted: "Start muted",
    player: "Player",
    player_auto: "Automatic (WebRTC Camera if installed)",
    player_webrtc: "WebRTC Camera (MSE)",
    player_native: "Home Assistant player",
    mode: "Video mode (WebRTC Camera)",
    columns: "Thumbnails per row",
    "mode_webrtc,mse": "WebRTC, fall back to MSE (recommended)",
    "mode_mse": "MSE only",
    "mode_webrtc": "WebRTC only",
    "mode_mse,webrtc": "MSE, fall back to WebRTC",
  },
};

/** Visual editor: an ha-form over the card's options. */
class NeolinkCameraCardEditor extends HTMLElement {
  constructor() {
    super();
    this._config = {};
    this._hass = null;
  }

  setConfig(config) {
    this._config = { ...(config || {}) };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._form) this._form.hass = hass;
    else this._render();
  }

  connectedCallback() {
    this._render();
  }

  _l(key) {
    const lang = (this._hass && this._hass.language) || "en";
    return (EDITOR_LABELS[lang.slice(0, 2)] || EDITOR_LABELS.en)[key];
  }

  _schema() {
    const filter = { domain: "camera", integration: PLATFORM };
    return [
      { name: "cameras", selector: { entity: { multiple: true, filter } } },
      { name: "autoplay", selector: { entity: { filter } } },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "muted", selector: { boolean: {} } },
          {
            name: "columns",
            selector: { number: { min: 1, max: 4, step: 1, mode: "slider" } },
          },
          {
            name: "player",
            selector: {
              select: {
                mode: "dropdown",
                options: ["auto", "webrtc", "native"].map((v) => ({
                  value: v,
                  label: this._l(`player_${v}`),
                })),
              },
            },
          },
          {
            name: "mode",
            selector: {
              select: {
                mode: "dropdown",
                options: ["webrtc,mse", "mse", "webrtc", "mse,webrtc"].map((v) => ({
                  value: v,
                  label: this._l(`mode_${v}`),
                })),
              },
            },
          },
        ],
      },
    ];
  }

  /** The form only edits entity ids; keep any per-camera overrides. */
  _formData() {
    const c = this._config;
    return {
      cameras: (c.cameras || []).map((x) => (typeof x === "string" ? x : x.entity)).filter(Boolean),
      autoplay: c.autoplay || "",
      muted: c.muted !== false,
      player: c.player || "auto",
      mode: c.mode || "webrtc,mse",
      columns: parseInt(c.columns, 10) || 2,
    };
  }

  async _render() {
    if (!this._hass || !this.isConnected) return;
    if (!customElements.get("ha-form")) {
      // ha-form is lazy-loaded: creating a built-in card's editor loads it.
      try {
        const helpers = await window.loadCardHelpers();
        const card = await helpers.createCardElement({ type: "entities", entities: [] });
        if (card.constructor.getConfigElement) await card.constructor.getConfigElement();
      } catch (e) {
        /* ignore: the form shows once ha-form is defined */
      }
      await customElements.whenDefined("ha-form");
    }
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (field) => this._l(field.name) || field.name;
      this._form.addEventListener("value-changed", (ev) => this._changed(ev.detail.value));
      this.appendChild(this._form);
    }
    this._form.hass = this._hass;
    this._form.schema = this._schema();
    this._form.data = this._formData();
  }

  _changed(value) {
    const old = this._config;
    const byEntity = {};
    for (const x of old.cameras || []) {
      if (x && typeof x === "object" && x.entity) byEntity[x.entity] = x;
    }
    const config = { ...old, type: old.type || "custom:neolink-camera-card" };
    const cams = (value.cameras || []).map((id) => byEntity[id] || id);
    if (cams.length) config.cameras = cams;
    else delete config.cameras;
    if (value.autoplay) config.autoplay = value.autoplay;
    else delete config.autoplay;
    if (value.muted === false) config.muted = false;
    else delete config.muted;
    if (value.player && value.player !== "auto") config.player = value.player;
    else delete config.player;
    if (value.mode && value.mode !== "webrtc,mse") config.mode = value.mode;
    else delete config.mode;
    if (value.columns && Number(value.columns) !== 2) config.columns = Number(value.columns);
    else delete config.columns;
    this._config = config;
    this.dispatchEvent(
      new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true })
    );
  }
}

if (!customElements.get("neolink-camera-card-editor")) {
  customElements.define("neolink-camera-card-editor", NeolinkCameraCardEditor);
}

if (!customElements.get("neolink-camera-card")) {
  customElements.define("neolink-camera-card", NeolinkCameraCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "neolink-camera-card",
    name: "Neolink Camera Card",
    description: "Reolink cameras from Neolink Local: one live player, thumbnails that never wake a camera.",
    preview: true,
  });
  console.info(`%c NEOLINK-CAMERA-CARD %c ${VERSION} `, "color:white;background:#0a84ff", "");
}
