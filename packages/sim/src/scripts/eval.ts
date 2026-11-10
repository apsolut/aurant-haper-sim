#!/usr/bin/env tsx
/**
 * LLM eval harness. Runs every scenario against a chosen provider and writes a report.
 *
 *   npm run eval -- --provider stub
 *   npm run eval -- --provider openai
 *   LLM_PROVIDER=anthropic npm run eval
 *
 * Works with the stub with no keys. Real providers require OPENAI_API_KEY or ANTHROPIC_API_KEY.
 */
import fs from "node:fs";
import path from "node:path";
import { SimulationRuntime } from "../runtime.js";
import { allScenarios } from "../personas.js";
import { findRepoRoot } from "../paths.js";
import type { LlmProviderId } from "../types.js";

function arg(name: string, fallback?: string) {
  const idx = process.argv.indexOf(`--${name}`);
  if (idx >= 0) return process.argv[idx + 1];
  return fallback;
}

function parseProvider(): LlmProviderId {
  const raw = (arg("provider") || process.env.LLM_PROVIDER || "stub").toLowerCase();
  if (raw === "openai" || raw === "anthropic" || raw === "stub") return raw;
  throw new Error(`Unknown provider: ${raw}`);
}

async function main() {
  const provider = parseProvider();
  if (provider === "openai" && !process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is required for --provider openai");
  }
  if (provider === "anthropic" && !process.env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY is required for --provider anthropic");
  }
  const scenarios = allScenarios();
  const started = Date.now();
  const results: Array<{
    id: string;
    title: string;
    passed: boolean;
    eurosSaved: number;
    mistakes: string[];
    bookings: number;
    escalations: number;
    tools: string[];
  }> = [];

  console.log(`Eval: ${scenarios.length} scenarios, provider=${provider}`);
  for (const scn of scenarios) {
    const rt = new SimulationRuntime({ seed: 20261116, scenarios: scn.id });
    rt.providerId = provider;
    (globalThis as { __AURANT_PROVIDER_ID?: LlmProviderId }).__AURANT_PROVIDER_ID = provider;
    await rt.runToEnd();
    const grade = rt.grades?.results[0];
    const row = {
      id: scn.id,
      title: scn.title,
      passed: !!grade?.passed,
      eurosSaved: grade?.eurosSaved ?? 0,
      mistakes: (grade?.mistakes || []).map((m) => `${m.code}: ${m.detail}`),
      bookings: grade?.bookings.length ?? rt.crm.appointments.length,
      escalations: grade?.escalations.length ?? rt.crm.escalations.length,
      tools: grade?.tools ?? [],
    };
    results.push(row);
    const mark = row.passed ? "PASS" : "FAIL";
    console.log(`  ${mark}  ${scn.id}  ${scn.title}  €${row.eurosSaved}${row.mistakes.length ? "  " + row.mistakes[0] : ""}`);
  }

  const elapsedMs = Date.now() - started;
  const passed = results.filter((r) => r.passed).length;
  const failed = results.length - passed;
  const euros = results.reduce((s, r) => s + r.eurosSaved, 0);
  const summary = {
    provider,
    generatedAt: new Date().toISOString(),
    elapsedMs,
    total: results.length,
    passed,
    failed,
    eurosSavedIsolatedSum: euros,
    results,
  };

  const outDir = path.join(findRepoRoot(), "reports");
  fs.mkdirSync(outDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const jsonPath = path.join(outDir, `eval-${provider}-${stamp}.json`);
  const mdPath = path.join(outDir, `eval-${provider}-${stamp}.md`);
  const latestJson = path.join(outDir, "eval-latest.json");
  const latestMd = path.join(outDir, "eval-latest.md");
  fs.writeFileSync(jsonPath, JSON.stringify(summary, null, 2));
  const md = [
    `# Eval report — ${provider}`,
    "",
    `Generated ${summary.generatedAt} (UTC). Elapsed ${(elapsedMs / 1000).toFixed(1)}s.`,
    "",
    `| Total | Passed | Failed | Isolated euro sum |`,
    `|-------|--------|--------|-------------------|`,
    `| ${results.length} | ${passed} | ${failed} | €${euros} |`,
    "",
    `Each scenario was run in isolation against seed 20261116. Euro figures are per-scenario, not a single combined dashboard run.`,
    "",
    `| ID | Title | Result | € | Mistakes |`,
    `|----|-------|--------|---|---------|`,
    ...results.map((r) => `| ${r.id} | ${r.title.replace(/\|/g, "/")} | ${r.passed ? "PASS" : "FAIL"} | ${r.eurosSaved} | ${r.mistakes.join("; ") || "—"} |`),
    "",
  ].join("\n");
  fs.writeFileSync(mdPath, md);
  fs.writeFileSync(latestJson, JSON.stringify(summary, null, 2));
  fs.writeFileSync(latestMd, md);
  console.log(`\n${passed}/${results.length} passed. Reports: ${mdPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
