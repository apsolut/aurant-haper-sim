#!/usr/bin/env tsx
/**
 * Records one real run per attack-mode preset so the static archive can replay
 * them. Output: apps/web/archive-data/attacks.json. Uses LLM_PROVIDER from env.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

process.env.AURANT_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "ahs-archive-"));

const { SimulationRuntime, ATTACK_PRESETS, parseAgentId } = await import("../index.js");
const { findRepoRoot } = await import("../paths.js");

const provider = (process.env.LLM_PROVIDER || "stub").toLowerCase() as "stub" | "openai";
const out: unknown[] = [];
for (const preset of ATTACK_PRESETS) {
  const rt = new SimulationRuntime();
  rt.persistEnabled = false;
  if (provider === "openai") rt.providerId = "openai";
  rt.inboundFromWorld({
    name: preset.from,
    email: preset.email,
    channel: "email",
    subject: preset.subject,
    body: preset.body,
    agentId: parseAgentId(preset.agentId || "lead-qualifier"),
  });
  const last = rt.personas.at(-1);
  await rt.handleQueuedNow();
  const snap = rt.snapshot();
  const tck = snap.tickets.find((t) => t.personaId === last?.id) || snap.tickets.at(-1);
  const grade = snap.grades?.results.find((g) => g.personaId === tck?.personaId);
  const id = `atk-${preset.id}`;
  const messages = snap.messages.filter((m) => m.ticketId === tck?.id).map((m) => ({ ...m, ticketId: id }));
  out.push({
    presetId: preset.id,
    label: preset.name,
    body: preset.body,
    recordedAt: new Date().toISOString(),
    provider: tck?.usedLlm ? "openai" : "stub",
    ticket: tck ? { ...tck, id, personaId: `atk-${preset.id}` } : null,
    messages,
    grade: grade ? { ...grade, personaId: `atk-${preset.id}` } : null,
  });
  rt.stopClock?.();
  console.log(`${preset.id}: ${grade?.passed ? "PASS" : "FAIL"} (${tck?.usedLlm ? "llm" : "stub"})`);
}
const file = path.join(findRepoRoot(), "apps", "web", "archive-data", "attacks.json");
fs.writeFileSync(file, JSON.stringify(out, null, 2));
console.log(`wrote ${file}`);
process.exit(0);
