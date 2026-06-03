// tools.js
//
// Definiert die "Skills" (Tools), die Claude aufrufen darf, und fuehrt sie aus.
// Zwei Backends:
//   1. Home Assistant REST-API (wenn HA_URL + HA_TOKEN gesetzt sind)
//   2. Ein In-Memory-Mock (Default), damit der Prototyp ohne Hardware laeuft.
//
// Die Tool-Schemata sind bewusst Home-Assistant-naeher gehalten (Domains wie
// light/climate/media_player), bleiben aber so generisch, dass sie auch fuer
// andere Hubs (Matter, Hersteller-APIs) als Vorlage taugen.

const HA_URL = (process.env.HA_URL || "").replace(/\/+$/, "");
const HA_TOKEN = process.env.HA_TOKEN || "";
export const HA_ENABLED = Boolean(HA_URL && HA_TOKEN);

// --------------------------------------------------------------------------
// Mock-Geraeteregister (nur aktiv, wenn kein Home Assistant konfiguriert ist)
// --------------------------------------------------------------------------
const mockDevices = {
  "light.wohnzimmer": { name: "Wohnzimmerlicht", area: "Wohnzimmer", domain: "light", state: "off", brightness: 100 },
  "light.kueche": { name: "Kuechenlicht", area: "Kueche", domain: "light", state: "off", brightness: 100 },
  "light.schlafzimmer": { name: "Schlafzimmerlicht", area: "Schlafzimmer", domain: "light", state: "off", brightness: 60 },
  "climate.wohnzimmer": { name: "Heizung Wohnzimmer", area: "Wohnzimmer", domain: "climate", state: "heat", temperature: 21 },
  "media_player.wohnzimmer": { name: "Lautsprecher Wohnzimmer", area: "Wohnzimmer", domain: "media_player", state: "idle", volume: 30 },
};

const normalize = (s) => (s || "").toString().trim().toLowerCase();

function findMockDevices({ area, domain } = {}) {
  return Object.entries(mockDevices).filter(([, d]) => {
    if (domain && d.domain !== domain) return false;
    if (area && normalize(d.area) !== normalize(area)) return false;
    return true;
  });
}

// --------------------------------------------------------------------------
// Home-Assistant-Aufrufe
// --------------------------------------------------------------------------
async function ha(path, { method = "GET", body } = {}) {
  const res = await fetch(`${HA_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${HA_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    throw new Error(`Home Assistant ${res.status}: ${await res.text()}`);
  }
  return res.status === 200 ? res.json() : null;
}

async function haCallService(domain, service, data) {
  return ha(`/api/services/${domain}/${service}`, { method: "POST", body: data });
}

// --------------------------------------------------------------------------
// Tool-Schemata (das ist die "API", die Claude sieht)
// --------------------------------------------------------------------------
export const tools = [
  {
    name: "light_control",
    description:
      "Schaltet Lichter in einem Raum ein/aus oder setzt die Helligkeit. " +
      "Nutze dies, wenn der Nutzer Beleuchtung steuern moechte.",
    input_schema: {
      type: "object",
      properties: {
        area: { type: "string", description: "Raum, z. B. 'Wohnzimmer', 'Kueche'. Leer = alle Raeume." },
        action: { type: "string", enum: ["on", "off", "toggle", "set_brightness"], description: "Gewuenschte Aktion." },
        brightness: { type: "integer", minimum: 0, maximum: 100, description: "Helligkeit in Prozent (nur bei set_brightness)." },
      },
      required: ["action"],
    },
  },
  {
    name: "climate_control",
    description: "Stellt die Zieltemperatur einer Heizung/Klimaanlage in einem Raum ein.",
    input_schema: {
      type: "object",
      properties: {
        area: { type: "string", description: "Raum, z. B. 'Wohnzimmer'." },
        temperature: { type: "number", minimum: 5, maximum: 30, description: "Zieltemperatur in Grad Celsius." },
      },
      required: ["area", "temperature"],
    },
  },
  {
    name: "media_control",
    description: "Steuert Medienwiedergabe (Lautsprecher) in einem Raum.",
    input_schema: {
      type: "object",
      properties: {
        area: { type: "string", description: "Raum, z. B. 'Wohnzimmer'." },
        action: { type: "string", enum: ["play", "pause", "next", "previous", "set_volume"], description: "Gewuenschte Aktion." },
        volume: { type: "integer", minimum: 0, maximum: 100, description: "Lautstaerke in Prozent (nur bei set_volume)." },
      },
      required: ["action"],
    },
  },
  {
    name: "query_state",
    description:
      "Fragt den aktuellen Zustand von Geraeten ab (an/aus, Temperatur, Lautstaerke). " +
      "Nutze dies, wenn der Nutzer wissen will, wie etwas gerade eingestellt ist.",
    input_schema: {
      type: "object",
      properties: {
        area: { type: "string", description: "Raum filtern (optional)." },
        domain: { type: "string", enum: ["light", "climate", "media_player"], description: "Geraetetyp filtern (optional)." },
      },
    },
  },
];

// --------------------------------------------------------------------------
// Ausfuehrung eines Tool-Aufrufs -> liefert ein Ergebnisobjekt zurueck
// --------------------------------------------------------------------------
export async function executeTool(name, input) {
  const actions = []; // fuer die UI: was wurde tatsaechlich getan

  if (name === "light_control") {
    const { area, action, brightness } = input;
    if (HA_ENABLED) {
      const service = action === "set_brightness" ? "turn_on" : { on: "turn_on", off: "turn_off", toggle: "toggle" }[action];
      const data = {};
      if (area) data.area_id = normalize(area).replace(/\s+/g, "_");
      if (action === "set_brightness") data.brightness_pct = brightness ?? 100;
      await haCallService("light", service, data);
      actions.push({ device: area || "alle Lichter", change: action, brightness });
      return { ok: true, actions, summary: `Licht (${area || "alle"}) -> ${action}` };
    }
    // Mock
    const targets = findMockDevices({ area, domain: "light" });
    if (targets.length === 0) return { ok: false, actions, summary: `Kein Licht in '${area}' gefunden.` };
    for (const [, d] of targets) {
      if (action === "on") d.state = "on";
      else if (action === "off") d.state = "off";
      else if (action === "toggle") d.state = d.state === "on" ? "off" : "on";
      else if (action === "set_brightness") { d.state = "on"; d.brightness = brightness ?? d.brightness; }
      actions.push({ device: d.name, change: action, brightness: d.brightness });
    }
    return { ok: true, actions, summary: targets.map(([, d]) => `${d.name}: ${d.state}${d.state === "on" ? ` (${d.brightness}%)` : ""}`).join(", ") };
  }

  if (name === "climate_control") {
    const { area, temperature } = input;
    if (HA_ENABLED) {
      await haCallService("climate", "set_temperature", { area_id: normalize(area).replace(/\s+/g, "_"), temperature });
      actions.push({ device: area, change: "temperature", temperature });
      return { ok: true, actions, summary: `Heizung ${area} -> ${temperature}°C` };
    }
    const targets = findMockDevices({ area, domain: "climate" });
    if (targets.length === 0) return { ok: false, actions, summary: `Keine Heizung in '${area}' gefunden.` };
    for (const [, d] of targets) { d.temperature = temperature; actions.push({ device: d.name, change: "temperature", temperature }); }
    return { ok: true, actions, summary: targets.map(([, d]) => `${d.name}: ${d.temperature}°C`).join(", ") };
  }

  if (name === "media_control") {
    const { area, action, volume } = input;
    if (HA_ENABLED) {
      const service = { play: "media_play", pause: "media_pause", next: "media_next_track", previous: "media_previous_track", set_volume: "volume_set" }[action];
      const data = {};
      if (area) data.area_id = normalize(area).replace(/\s+/g, "_");
      if (action === "set_volume") data.volume_level = (volume ?? 30) / 100;
      await haCallService("media_player", service, data);
      actions.push({ device: area || "Lautsprecher", change: action, volume });
      return { ok: true, actions, summary: `Medien (${area || "alle"}) -> ${action}` };
    }
    const targets = findMockDevices({ area, domain: "media_player" });
    if (targets.length === 0) return { ok: false, actions, summary: `Kein Lautsprecher in '${area}' gefunden.` };
    for (const [, d] of targets) {
      if (action === "play") d.state = "playing";
      else if (action === "pause") d.state = "paused";
      else if (action === "set_volume") d.volume = volume ?? d.volume;
      actions.push({ device: d.name, change: action, volume: d.volume });
    }
    return { ok: true, actions, summary: targets.map(([, d]) => `${d.name}: ${d.state} (Vol ${d.volume}%)`).join(", ") };
  }

  if (name === "query_state") {
    const { area, domain } = input;
    if (HA_ENABLED) {
      const states = await ha("/api/states");
      const filtered = states
        .filter((s) => (domain ? s.entity_id.startsWith(`${domain}.`) : ["light.", "climate.", "media_player."].some((p) => s.entity_id.startsWith(p))))
        .map((s) => ({ entity: s.entity_id, state: s.state, attrs: s.attributes }));
      return { ok: true, actions, states: filtered };
    }
    const targets = findMockDevices({ area, domain });
    const states = targets.map(([id, d]) => ({ entity: id, name: d.name, area: d.area, state: d.state, brightness: d.brightness, temperature: d.temperature, volume: d.volume }));
    return { ok: true, actions, states };
  }

  return { ok: false, actions, summary: `Unbekanntes Tool: ${name}` };
}
