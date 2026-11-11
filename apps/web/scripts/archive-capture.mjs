#!/usr/bin/env node
// Freezes the public GET endpoints of a running Aurant Haper instance into
// apps/web/archive-data/*.json for the static archive build.
// Usage: ARCHIVE_SOURCE=https://aurant-haper-sim.fly.dev node scripts/archive-capture.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, "..", "archive-data", "api");
const source = (process.env.ARCHIVE_SOURCE || "https://aurant-haper-sim.fly.dev").replace(/\/$/, "");
const endpoints = ["state", "preview", "attack", "swarm", "control", "voice/session", "voice/metrics", "export/eval", "export/swarm"];
const SECRET = /sk-[A-Za-z0-9_-]{16,}|FlyV1 |client_secret"\s*:\s*"[^"]/;

fs.mkdirSync(outDir, { recursive: true });
for (const ep of endpoints) {
  const res = await fetch(`${source}/api/${ep}`);
  if (!res.ok) throw new Error(`${ep}: ${res.status}`);
  const text = await res.text();
  if (SECRET.test(text)) throw new Error(`${ep}: response matched a secret pattern; refusing to write it`);
  const file = path.join(outDir, `${ep.replace(/\//g, "_")}.json`);
  fs.writeFileSync(file, JSON.stringify(JSON.parse(text), null, 1));
  console.log(`${ep} -> ${path.relative(process.cwd(), file)} (${text.length} bytes)`);
}
fs.writeFileSync(path.join(outDir, "..", "captured.json"), JSON.stringify({ source, capturedAt: new Date().toISOString() }, null, 2));
