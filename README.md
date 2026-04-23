# 🛡️ CyberAware

Eine gamifizierte Web-App, die Security-Awareness spielerisch vermittelt. Alles läuft lokal im Browser — keine Tracker, keine Server, keine Build-Tools.

## Features

- **🎣 Phishing-Detektiv** – Echte vs. gefälschte E-Mails unterscheiden, mit Erklärungen zu den Warnsignalen.
- **🔐 Passwort-Schmiede** – Passwort live analysieren: Entropie, Crack-Zeit, Schwachstellen, Passphrase-Generator.
- **🧠 Awareness-Quiz** – Multiple-Choice zu Phishing, 2FA, WLAN, Social Engineering, Credential Stuffing.
- **🎭 Szenario-Challenge** – Realistische Situationen (CEO-Fraud, Evil Twin, Scareware) mit Folgeentscheidungen.

### Gamification

- XP & Level-System
- 12 freischaltbare Achievements
- Tages-Streak
- Fortschritt (persistent via `localStorage`)
- Mobile-responsive UI

## Starten

Kein Build nötig — einfach `index.html` im Browser öffnen.

```bash
# optional: lokalen Server starten
python3 -m http.server 8000
# dann http://localhost:8000 öffnen
```

## Struktur

```
index.html   — Layout & Templates
styles.css   — Styling (Dark UI, Animationen)
data.js      — Inhalte (E-Mails, Quiz, Szenarien, Achievements)
app.js       — Router, State, Spiel-Logik
```

## Datenschutz

Alle Daten bleiben auf deinem Gerät. Kein Netzwerk-Call, keine Cookies, keine Analytics.
