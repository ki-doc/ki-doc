# 🎙️ Voice Home — Smarthome per Sprache

Ein lauffähiger Prototyp für einen **sprachgesteuerten Smarthome-Assistenten**:

```
🎙️ Sprache (iPhone/Safari, Web Speech API)
        ↓
🌐 PWA  ──fetch──▶  🖥️ Node-Backend (hält den API-Key)
                          ↓
                    🧠 Claude (Tool-Calling)
                          ↓  wählt Tool + Parameter
                    ⚙️ Executor
                       ├─ Home Assistant REST-API   (echte Geräte)
                       └─ Mock-Register             (Demo ohne Hardware)
                          ↓
🔊 Antwort wird vorgelesen (Text-to-Speech)
```

Der Clou ist **Tool-Calling**: Claude steuert nichts direkt, sondern wählt aus
definierten „Werkzeugen" (`light_control`, `climate_control`, `media_control`,
`query_state`) und füllt deren Parameter. Das ist sicher, nachvollziehbar und
leicht um weitere Geräte/Dienste erweiterbar.

## Warum dieser Aufbau (gerade für iOS)?

- **Apple verbietet**, dass eine App andere Apps fernsteuert. Eine native
  „Steuere-jede-App"-Lösung ist auf dem iPhone nicht möglich.
- Der realistische Weg ist ein **Hub**: der Assistent spricht mit *einer*
  standardisierten Schnittstelle (Home Assistant / Matter), statt mit zig
  Einzel-Apps. Das deckt den Großteil von „Smarthome per Sprache" ab.
- Als „App" auf dem iPhone dient eine **PWA**: in Safari öffnen →
  *Teilen → Zum Home-Bildschirm*. Fühlt sich wie eine App an, ohne App Store.
- Der **API-Key bleibt serverseitig** im Node-Backend — er wird nie an den
  Browser ausgeliefert.

## Schnellstart (Demo-Modus, ohne Hardware)

Voraussetzung: **Node ≥ 18** (für globales `fetch`).

```bash
cd smarthome-voice
cp .env.example .env
# .env öffnen und ANTHROPIC_API_KEY eintragen. HA_TOKEN leer lassen -> Demo-Modus.
npm start
```

Dann **http://localhost:8787** öffnen. Ohne Home Assistant arbeitet der
Assistent auf simulierten Geräten (Wohnzimmer-/Küchen-/Schlafzimmerlicht,
Heizung, Lautsprecher) — ideal zum Ausprobieren.

Beispiel-Befehle:

- „Mach das Wohnzimmerlicht an."
- „Dimm das Schlafzimmer auf 30 Prozent."
- „Stell die Heizung im Wohnzimmer auf 22 Grad."
- „Wie ist das Licht in der Küche?"
- „Mach überall das Licht aus."

## Auf dem iPhone testen

1. PC/Mac und iPhone im **selben WLAN**.
2. Server starten, lokale IP herausfinden (z. B. `192.168.x.y`).
3. Auf dem iPhone in **Safari** `http://192.168.x.y:8787` öffnen.
4. *Teilen → Zum Home-Bildschirm* — fertig, App-Icon erscheint.

> **Mikrofon-Hinweis (iOS):** Spracherkennung (`webkitSpeechRecognition`) läuft
> in Safari erst zuverlässig über **HTTPS** (oder `localhost`). Über eine reine
> `http://`-LAN-Adresse kann iOS den Mikrofonzugriff blockieren — dann
> funktioniert die **Texteingabe** weiterhin. Für vollen Sprach-Support den
> Server hinter HTTPS stellen (z. B. via `ngrok`, Caddy oder einem Reverse-Proxy
> mit Zertifikat). Text-to-Speech (Vorlesen) funktioniert auch über HTTP.

## Echtes Home Assistant anbinden

In `.env`:

```bash
HA_URL=http://homeassistant.local:8123
HA_TOKEN=<Long-Lived Access Token>
```

Token erstellen: Home Assistant → Profil → *Sicherheit* → *Long-Lived Access
Tokens*. Mit gesetztem Token ruft der Executor echte HA-Dienste auf
(`light.turn_on`, `climate.set_temperature`, …) statt des Mocks. Der Status oben
rechts wechselt auf „Home Assistant".

> Die Tools adressieren Räume über HA **`area_id`** (Kleinschreibung, Leerzeichen
> → `_`, z. B. „Wohnzimmer" → `wohnzimmer`). Passe ggf. `tools.js` an deine
> Area-Benennung an.

## Projektstruktur

```
smarthome-voice/
├── server.js          Node-Proxy: statische Auslieferung + /api/command (Claude-Loop)
├── tools.js           Tool-Schemata + Executor (Home Assistant / Mock)
├── package.json
├── .env.example
└── public/            Die PWA
    ├── index.html
    ├── app.js         Web Speech API (STT), fetch, Text-to-Speech
    ├── styles.css
    ├── manifest.json
    └── icon.svg
```

## Erweitern

- **Neues Gerät/Dienst:** ein Tool-Schema in `tools.js` ergänzen und im
  `executeTool`-Switch behandeln. Claude erkennt es automatisch.
- **Anderer LLM-Anbieter (z. B. OpenAI):** nur `callClaude()` in `server.js`
  gegen den jeweiligen Tool-Calling-Endpunkt tauschen — Frontend & Executor
  bleiben gleich.
- **Mehr als Smarthome:** Kalender, Nachrichten, Musik etc. lassen sich als
  weitere Tools mit ihren offiziellen APIs anflanschen.

## Grenzen (ehrlich)

- Kein „jede beliebige App steuern" — das erlauben weder iOS noch Android einer
  normalen App. Dieser Prototyp setzt bewusst auf den robusten **Hub-Ansatz**.
- Spracherkennung im Browser ist auf iOS an HTTPS/`localhost` gebunden (s. o.).
- Prototyp-Qualität: keine Authentifizierung am Backend, keine Mehrbenutzer-
  Trennung. Vor öffentlichem Betrieb absichern.
