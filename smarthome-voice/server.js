// server.js
//
// Minimaler Node-Server (keine Dependencies):
//   - liefert die PWA (statische Dateien) aus
//   - stellt POST /api/command bereit: Text -> Claude (Tool-Calling) ->
//     Home Assistant / Mock -> Antworttext + ausgefuehrte Aktionen
//
// Der Anthropic-API-Key bleibt ausschliesslich hier serverseitig.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { extname, join, normalize as pathNormalize } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
import { tools, executeTool, HA_ENABLED } from "./tools.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

// --- Mini-.env-Loader (ohne dotenv-Dependency) ----------------------------
const envPath = join(__dirname, ".env");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const PORT = Number(process.env.PORT || 8787);
const API_KEY = process.env.ANTHROPIC_API_KEY || "";
const MODEL = process.env.MODEL || "claude-opus-4-8";

const SYSTEM_PROMPT = `Du bist ein deutschsprachiger Smarthome-Sprachassistent.
Der Nutzer spricht oder tippt Befehle; du steuerst Geraete ueber die bereitgestellten Tools.

Regeln:
- Rufe fuer jede Geraeteaktion das passende Tool auf. Erfinde keine Geraete.
- Fasse dich extrem kurz: ein bestaetigender Satz, kein Vorgeplaenkel, keine Aufzaehlung deiner Schritte.
- Wenn ein Raum unklar ist und es mehrere Moeglichkeiten gibt, frage knapp nach.
- Antworte ausschliesslich mit der finalen, gesprochenen Antwort - keine Zwischenueberlegungen im Text.
- Beispiele: "Wohnzimmerlicht ist an." / "Heizung im Schlafzimmer steht jetzt auf 21 Grad." / "Alles erledigt."`;

// --- Anthropic Messages API ------------------------------------------------
async function callClaude(messages) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1024,
      // Tool-Routing ist einfach -> kein Thinking noetig, niedriger Effort = schnell.
      thinking: { type: "disabled" },
      output_config: { effort: "low" },
      // Stabiler Prefix (System + Tools) wird gecacht -> guenstiger/schneller.
      system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
      tools,
      messages,
    }),
  });
  if (!res.ok) throw new Error(`Anthropic ${res.status}: ${await res.text()}`);
  return res.json();
}

// Agentischer Loop: Tool-Aufrufe ausfuehren, bis Claude fertig ist.
async function handleCommand(userText) {
  const messages = [{ role: "user", content: userText }];
  const executedActions = [];
  let finalText = "";

  for (let i = 0; i < 5; i++) {
    const response = await callClaude(messages);

    if (response.stop_reason === "tool_use") {
      messages.push({ role: "assistant", content: response.content });
      const toolResults = [];
      for (const block of response.content) {
        if (block.type !== "tool_use") continue;
        let result;
        try {
          result = await executeTool(block.name, block.input);
        } catch (err) {
          result = { ok: false, summary: `Fehler: ${err.message}`, actions: [] };
        }
        if (result.actions) executedActions.push(...result.actions);
        toolResults.push({
          type: "tool_result",
          tool_use_id: block.id,
          content: JSON.stringify(result),
          is_error: result.ok === false,
        });
      }
      messages.push({ role: "user", content: toolResults });
      continue;
    }

    // end_turn / sonstiges -> finalen Text einsammeln
    finalText = response.content.filter((b) => b.type === "text").map((b) => b.text).join(" ").trim();
    break;
  }

  return { reply: finalText || "Erledigt.", actions: executedActions };
}

// --- Statische Dateien -----------------------------------------------------
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml" };

async function serveStatic(req, res) {
  let urlPath = decodeURIComponent(req.url.split("?")[0]);
  if (urlPath === "/") urlPath = "/index.html";
  // Pfad-Traversal verhindern
  const safe = pathNormalize(urlPath).replace(/^(\.\.[/\\])+/, "");
  const filePath = join(__dirname, "public", safe);
  if (!filePath.startsWith(join(__dirname, "public"))) {
    res.writeHead(403).end("Forbidden");
    return;
  }
  try {
    const data = await readFile(filePath);
    res.writeHead(200, { "Content-Type": MIME[extname(filePath)] || "application/octet-stream" }).end(data);
  } catch {
    res.writeHead(404).end("Not found");
  }
}

// --- HTTP-Server -----------------------------------------------------------
const server = createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/api/config") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ haEnabled: HA_ENABLED, model: MODEL, llmReady: Boolean(API_KEY) }));
    return;
  }

  if (req.method === "POST" && req.url === "/api/command") {
    if (!API_KEY) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "ANTHROPIC_API_KEY nicht gesetzt. Siehe .env.example." }));
      return;
    }
    let body = "";
    req.on("data", (c) => { body += c; if (body.length > 1e5) req.destroy(); });
    req.on("end", async () => {
      try {
        const { text } = JSON.parse(body || "{}");
        if (!text || !text.trim()) throw new Error("Leerer Befehl.");
        const result = await handleCommand(text.trim());
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(result));
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  await serveStatic(req, res);
});

server.listen(PORT, () => {
  console.log(`\n  Smarthome-Voice laeuft auf http://localhost:${PORT}`);
  console.log(`  LLM:           ${API_KEY ? `bereit (${MODEL})` : "FEHLT - ANTHROPIC_API_KEY in .env setzen"}`);
  console.log(`  Home Assistant: ${HA_ENABLED ? "verbunden" : "Mock-Modus (simulierte Geraete)"}\n`);
});
