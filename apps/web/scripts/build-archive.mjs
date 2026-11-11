#!/usr/bin/env node
/**
 * Static archive build (no server, no DB, no SSE, no OpenAI, no Fly calls).
 *
 *   NEXT_PUBLIC_ARCHIVE=1 node apps/web/scripts/build-archive.mjs   ->  apps/web/out/
 *
 * 1. Freezes archive-data/ (captured live GET responses + recorded attack runs)
 *    into public/archive/ as static JSON.
 * 2. Moves src/app/api and src/instrumentation.ts aside (route handlers cannot
 *    be exported, and nothing should boot the simulation runtime).
 * 3. Runs `next build` with output: "export", then restores the moved files.
 * 4. Fails if the output contains anything that looks like a secret.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const web = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const data = path.join(web, "archive-data");
const pubArchive = path.join(web, "public", "archive");
const stash = path.join(web, ".archive-stash");
const moved = [
  ["src/app/api", "api"],
  ["src/instrumentation.ts", "instrumentation.ts"],
];

const readJson = (f) => JSON.parse(fs.readFileSync(f, "utf8"));

function freeze() {
  fs.rmSync(pubArchive, { recursive: true, force: true });
  fs.mkdirSync(path.join(pubArchive, "api"), { recursive: true });
  for (const f of fs.readdirSync(path.join(data, "api"))) {
    fs.copyFileSync(path.join(data, "api", f), path.join(pubArchive, "api", f));
  }
  // Merge the recorded attack runs into the frozen state so their traces are shareable pages.
  const state = readJson(path.join(data, "api", "state.json"));
  const attacks = fs.existsSync(path.join(data, "attacks.json")) ? readJson(path.join(data, "attacks.json")) : [];
  for (const run of attacks) {
    if (!run.ticket) continue;
    state.tickets = [...(state.tickets || []).filter((t) => t.id !== run.ticket.id), run.ticket];
    state.messages = [...(state.messages || []), ...(run.messages || [])];
    if (run.grade && state.grades) state.grades.results = [...state.grades.results, run.grade];
  }
  state.playing = false;
  delete state.voice;
  // Live voice calls left "waiting for the agent" feed rows that can never resolve in a frozen archive.
  const settled = (f) => !(String(f.id || "").startsWith("voice-") && f.pending);
  state.feed = (state.feed || []).filter(settled);
  const preview = readJson(path.join(data, "api", "preview.json"));
  preview.playing = false;
  preview.feed = state.feed.slice(0, 4);
  fs.writeFileSync(path.join(pubArchive, "api", "preview.json"), JSON.stringify(preview));
  fs.writeFileSync(path.join(pubArchive, "api", "state.json"), JSON.stringify(state));
  fs.writeFileSync(path.join(pubArchive, "attacks.json"), JSON.stringify(attacks));
  if (fs.existsSync(path.join(data, "captured.json"))) fs.copyFileSync(path.join(data, "captured.json"), path.join(pubArchive, "captured.json"));
  console.log(`[archive] froze ${state.tickets.length} tickets, ${attacks.length} recorded attacks`);
}

function stashMove() {
  fs.mkdirSync(stash, { recursive: true });
  for (const [from, to] of moved) {
    const src = path.join(web, from);
    if (fs.existsSync(src)) fs.renameSync(src, path.join(stash, to));
  }
}
function restore() {
  for (const [from, to] of moved) {
    const s = path.join(stash, to);
    if (fs.existsSync(s)) fs.renameSync(s, path.join(web, from));
  }
  fs.rmSync(stash, { recursive: true, force: true });
}

function scanSecrets(dir) {
  const patterns = [/sk-[A-Za-z0-9_-]{16,}/, /FlyV1\s/, /fm2_[A-Za-z0-9_-]{20,}/];
  const hits = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (!/\.(mp4|mp3|png|jpg|webp|woff2?|ico)$/.test(e.name)) {
        const t = fs.readFileSync(p, "utf8");
        patterns.forEach((re) => { if (re.test(t)) hits.push(`${path.relative(dir, p)} matches ${re.source.slice(0, 8)}…`); });
      }
    }
  };
  walk(dir);
  return hits;
}

// Restore anything a previous interrupted run left behind.
if (fs.existsSync(stash)) restore();
freeze();
stashMove();
let status = 1;
try {
  const env = { ...process.env, NEXT_PUBLIC_ARCHIVE: "1", NEXT_TELEMETRY_DISABLED: "1" };
  delete env.OPENAI_API_KEY;
  delete env.ANTHROPIC_API_KEY;
  delete env.FLY_API_TOKEN;
  const r = spawnSync("npx", ["next", "build"], { cwd: web, stdio: "inherit", env });
  status = r.status ?? 1;
} finally {
  restore();
}
if (status !== 0) process.exit(status);
const out = path.join(web, "out");
const hits = scanSecrets(out);
if (hits.length) {
  console.error(`[archive] secret-like strings in output:\n${hits.join("\n")}`);
  process.exit(1);
}
console.log(`[archive] static export ready in ${path.relative(process.cwd(), out) || "out"} (secret scan clean)`);
