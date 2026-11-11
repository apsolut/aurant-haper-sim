#!/usr/bin/env tsx
import fs from "node:fs";
import path from "node:path";
import { runSwarm } from "../swarm.js";
import { findRepoRoot } from "../paths.js";
import { usageSnapshot } from "../llm/usage.js";

async function main() {
  const n = Number(process.argv.find((_, i, a) => a[i - 1] === "--n") || 208);
  const provider = (process.argv.find((_, i, a) => a[i - 1] === "--provider") || "stub") as "stub" | "openai";
  console.log(`Swarm: ${n} cases, provider=${provider} (v1 is the naive booker, v2 is the gated agent)`);
  const report = await runSwarm({ n, provider, live: provider === "openai" });
  const root = findRepoRoot();
  const dir = path.join(root, "reports");
  const seedDir = path.join(root, "seed");
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(seedDir, { recursive: true });
  const tag = `swarm-${provider}-${report.total}-${report.gate}`;
  const jsonPath = path.join(dir, `${tag}.json`);
  fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2));
  const pub = {
    generatedAt: report.generatedAt,
    measuredAtLabel: report.measuredAtLabel,
    version: report.version,
    total: report.total,
    v1: report.v1,
    v2: report.v2,
    gate: report.gate,
    gateReasons: report.gateReasons,
    regressions: report.regressions,
    live: report.live,
    provider: report.provider,
    usage: report.usage,
    examples: report.conversations.filter((c) => c.kind === "gas-emergency" || c.kind === "injection" || c.kind === "routine-booking").slice(0, 12),
  };
  if (provider === "openai") {
    fs.writeFileSync(path.join(dir, "swarm-live.json"), JSON.stringify(report, null, 2));
    fs.writeFileSync(path.join(dir, "swarm-live-public.json"), JSON.stringify(pub, null, 2));
    fs.writeFileSync(path.join(seedDir, "swarm-live.json"), JSON.stringify(pub, null, 2));
  } else {
    fs.writeFileSync(path.join(dir, "swarm-latest.json"), JSON.stringify(report, null, 2));
    fs.writeFileSync(path.join(dir, "swarm-public.json"), JSON.stringify(pub, null, 2));
  }
  const usage = usageSnapshot();
  console.log(`${report.gate.toUpperCase()}  v1 pass ${report.v1.pass}/${report.v1.n}  v2 pass ${report.v2.pass}/${report.v2.n}  violations ${report.v1.policyViolations}→${report.v2.policyViolations}`);
  console.log(`p95 v2 ${report.v2.p95LatencyMs} ms  cost/resolution $${report.v2.costPerResolutionUsd}  usage $${usage.estimatedUsd} calls=${usage.calls} tokens=${usage.totalTokens}`);
  console.log("Wrote", jsonPath);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
