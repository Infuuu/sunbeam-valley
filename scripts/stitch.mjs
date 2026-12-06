#!/usr/bin/env node
/**
 * Minimal Stitch MCP client.
 *
 * The in-app agent uses this to talk to https://stitch.googleapis.com/mcp
 * when the MCP server is not registered in the running OpenCode session.
 *
 * Usage:
 *   node scripts/stitch.mjs tools
 *   node scripts/stitch.mjs call list_projects '{}'
 *   node scripts/stitch.mjs call list_screens '{"projectId":"123"}'
 *   node scripts/stitch.mjs call get_screen '{"name":"projects/123/screens/456"}'
 *   node scripts/stitch.mjs download <downloadUrl> <outFile>
 *
 * Key lookup order:
 *   STITCH_API_KEY env var, ~/.config/opencode/stitch.key, .stitch/api-key
 */

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

const ENDPOINTS = [
  process.env.STITCH_MCP_URL,
  "https://stitch.googleapis.com/mcp",
  "https://stitch.googleapis.com/mcp/v2",
  "https://stitch.googleapis.com/mcp/v1",
].filter(Boolean);

function fail(msg) {
  console.error(`\n${msg}\n`);
  process.exit(1);
}

function apiKey() {
  if (process.env.STITCH_API_KEY?.trim()) return process.env.STITCH_API_KEY.trim();
  const files = [join(homedir(), ".config", "opencode", "stitch.key"), join(".stitch", "api-key")];
  for (const file of files) {
    try {
      const raw = readFileSync(file, "utf8").trim().replace(/^["']|["']$/g, "");
      if (!raw) continue;
      if (!/^(AIza|AQ\.)[0-9A-Za-z_.-]{20,}$/.test(raw)) {
        fail(
          `The file ${file} does not contain a Stitch API key.\n\n` +
            `It starts with "${raw.slice(0, 12)}..." — that looks like text or a command, not a key.\n\n` +
            "Copy the key from Stitch (Settings -> API keys), then write ONLY the key to that file.",
        );
      }
      return raw;
    } catch {
      /* not there */
    }
  }
  fail(
    "No Stitch API key found.\n\n" +
      "1. Open https://stitch.withgoogle.com in Safari or Chrome and sign in.\n" +
      "2. Avatar -> Stitch settings -> API keys -> Create key. Copy it.\n" +
      "3. With the key on your clipboard, run this in Terminal:\n\n" +
      "   pbpaste > ~/.config/opencode/stitch.key\n\n" +
      "Then run this command again. The file should be ~39 characters and start with \"AIza\".",
  );
}

const key = apiKey();
let sessionId = null;
let endpoint = ENDPOINTS[0];
let rpcId = 0;

function parsePayload(text) {
  if (text.trim().startsWith("{")) return JSON.parse(text);
  // SSE: one or more "data: {...}" lines
  const events = text
    .split(/\n\n+/)
    .map((chunk) =>
      chunk
        .split("\n")
        .filter((l) => l.startsWith("data:"))
        .map((l) => l.slice(5).trim())
        .join("\n"),
    )
    .filter(Boolean);
  for (const evt of events) {
    try {
      const parsed = JSON.parse(evt);
      if (parsed.result !== undefined || parsed.error !== undefined) return parsed;
    } catch {
      /* keep looking */
    }
  }
  const last = events[events.length - 1];
  if (!last) throw new Error(`Unparseable MCP response: ${text.slice(0, 300)}`);
  return JSON.parse(last);
}

async function rpc(method, params = {}, notification = false) {
  const body = notification
    ? { jsonrpc: "2.0", method, params }
    : { jsonrpc: "2.0", id: ++rpcId, method, params };

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "X-Goog-Api-Key": key,
      "MCP-Protocol-Version": "2025-06-18",
      ...(sessionId ? { "Mcp-Session-Id": sessionId } : {}),
    },
    body: JSON.stringify(body),
  });

  const sid = res.headers.get("mcp-session-id");
  if (sid) sessionId = sid;
  if (res.status === 202) return null;

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from ${endpoint}\n${text.slice(0, 600)}`);
  }
  return parsePayload(text);
}

async function connect() {
  let lastErr;
  for (const candidate of ENDPOINTS) {
    endpoint = candidate;
    sessionId = null;
    try {
      await rpc("initialize", {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "cozy-farm", version: "0.1.0" },
      });
      await rpc("notifications/initialized", {}, true);
      return;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

async function listTools() {
  const out = await rpc("tools/list", {});
  const tools = out?.result?.tools ?? [];
  for (const t of tools) {
    console.log(`${t.name}\n  ${(t.description ?? "").split("\n")[0]}\n`);
  }
  console.log(`${tools.length} tools · ${endpoint}`);
}

async function main() {
  const [cmd, a, b] = process.argv.slice(2);
  if (!cmd) fail("Usage: node scripts/stitch.mjs <tools|call|download> ...");

  await connect();

  if (cmd === "tools") return listTools();

  if (cmd === "call") {
    if (!a) fail("Usage: node scripts/stitch.mjs call <toolName> ['<jsonArgs>']");
    const args = b ? JSON.parse(b) : {};
    const out = await rpc("tools/call", { name: a, arguments: args });
    if (out?.error) fail(JSON.stringify(out.error, null, 2));
    console.log(JSON.stringify(out?.result ?? out, null, 2));
    return;
  }

  if (cmd === "download") {
    if (!a || !b) fail("Usage: node scripts/stitch.mjs download <downloadUrl> <outFile>");
    const res = await fetch(a, { headers: { "X-Goog-Api-Key": key } });
    if (!res.ok) fail(`Download failed: HTTP ${res.status}`);
    const text = await res.text();
    let payload;
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
    mkdirSync(dirname(b), { recursive: true });
    if (payload?.html) writeFileSync(b, payload.html);
    else if (payload?.image) writeFileSync(b, Buffer.from(payload.image, "base64"));
    else if (payload?.data) writeFileSync(b, Buffer.from(payload.data, "base64"));
    else writeFileSync(b, text);
    console.log(`wrote ${b}`);
    return;
  }

  fail(`Unknown command: ${cmd}`);
}

main().catch((err) => fail(err?.message ?? String(err)));
