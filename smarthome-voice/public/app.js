// app.js — PWA-Logik: Spracheingabe (Web Speech API), Backend-Aufruf, TTS.

const log = document.getElementById("log");
const actionsEl = document.getElementById("actions");
const statusEl = document.getElementById("status");
const form = document.getElementById("form");
const input = document.getElementById("input");
const micBtn = document.getElementById("mic");
const micLabel = document.getElementById("mic-label");

// --- UI-Helfer -------------------------------------------------------------
function addBubble(text, cls) {
  const div = document.createElement("div");
  div.className = `bubble ${cls}`;
  div.textContent = text;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
  return div;
}

function showActions(actions) {
  actionsEl.innerHTML = "";
  if (!actions || actions.length === 0) { actionsEl.hidden = true; return; }
  for (const a of actions) {
    const chip = document.createElement("span");
    chip.className = "chip";
    const detail = a.brightness != null ? ` ${a.brightness}%` : a.temperature != null ? ` ${a.temperature}°C` : a.volume != null ? ` Vol ${a.volume}%` : "";
    chip.textContent = `✓ ${a.device}: ${a.change}${detail}`;
    actionsEl.appendChild(chip);
  }
  actionsEl.hidden = false;
}

// --- Text-to-Speech (Antwort vorlesen) -------------------------------------
function speak(text) {
  if (!("speechSynthesis" in window) || !text) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "de-DE";
  u.rate = 1.05;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

// --- Befehl ans Backend senden ---------------------------------------------
let busy = false;
async function sendCommand(text) {
  if (busy || !text.trim()) return;
  busy = true;
  addBubble(text, "user");
  const thinking = addBubble("…", "thinking");

  try {
    const res = await fetch("/api/command", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const data = await res.json();
    thinking.remove();
    if (!res.ok) {
      addBubble(data.error || "Fehler beim Verarbeiten.", "error");
    } else {
      addBubble(data.reply, "assistant");
      showActions(data.actions);
      speak(data.reply);
    }
  } catch (err) {
    thinking.remove();
    addBubble(`Netzwerkfehler: ${err.message}`, "error");
  } finally {
    busy = false;
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value;
  input.value = "";
  sendCommand(text);
});

// --- Spracherkennung (Web Speech API) --------------------------------------
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let listening = false;

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = "de-DE";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = (e) => {
    const transcript = e.results[0][0].transcript;
    sendCommand(transcript);
  };
  recognition.onerror = (e) => {
    if (e.error === "not-allowed") addBubble("Mikrofon-Zugriff verweigert. Bitte in den Einstellungen erlauben.", "error");
    else if (e.error !== "no-speech" && e.error !== "aborted") addBubble(`Spracherkennung: ${e.error}`, "error");
  };
  recognition.onend = () => { listening = false; micBtn.classList.remove("listening"); micLabel.textContent = "Sprechen"; };

  micBtn.addEventListener("click", () => {
    if (listening) { recognition.stop(); return; }
    try {
      recognition.start();
      listening = true;
      micBtn.classList.add("listening");
      micLabel.textContent = "Höre zu…";
    } catch { /* bereits gestartet */ }
  });
} else {
  // iOS-Safari aelterer Versionen / nicht unterstuetzt: Mikro deaktivieren, Texteingabe bleibt.
  micBtn.disabled = true;
  micLabel.textContent = "Sprache n. verfügbar";
}

// --- Status (Mock vs. Live) ------------------------------------------------
fetch("/api/config")
  .then((r) => r.json())
  .then((c) => {
    if (!c.llmReady) { statusEl.textContent = "kein API-Key"; statusEl.className = "status"; return; }
    if (c.haEnabled) { statusEl.textContent = "Home Assistant"; statusEl.className = "status live"; }
    else { statusEl.textContent = "Demo-Modus"; statusEl.className = "status mock"; }
  })
  .catch(() => { statusEl.textContent = "offline"; });
