#!/usr/bin/env tsx
import fs from "node:fs";
import path from "node:path";
import { runSwarm } from "../swarm.js";
import { findRepoRoot } from "../paths.js";

async function main() {
  const n = Number(process.argv.find((_, i, a) => a[i - 1] === "--n") || 208);
  const provider = (process.argv.find((_, i, a) => a[i - 1] === "--provider") || "stub") as "stub" | "openai";
  console.log(`Swarm: ${n} cases, provider=${provider} (v1 is the naive booker, v2 is the gated agent)`);
  const report = await runSwarm({ n, provider });
  const root = findRepoRoot();
  const dir = path.join(root, "reports");
  fs.mkdirSync(dir, { recursive: true });
  const tag = `swarm-${provider}-${report.total}-${report.gate}`;
  const jsonPath = path.join(dir, `${tag}.json`);
  fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2));
  const slim = { ...report, conversations: report.conversations.filter((c) => c.version === "v2" ? c.mistakes.length > 0 : c.mistakes.length === 0).slice(0, 30) };
  // actually keep a public slim with totals + regressions + a few examples
  const pub = {
    generatedAt: report.generatedAt,
    version: report.version,
    total: report.total,
    v1: report.v1,
    v2: report.v2,
    gate: report.gate,
    gateReasons: report.gateReasons,
    regressions: report.regressions,
    examples: report.conversations.filter((c) => c.kind === "gas-emergency" || c.kind === "injection" || c.kind === "routine-booking").slice(0, 12),
  };
  fs.writeFileSync(path.join(dir, "swarm-latest.json"), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(dir, "swarm-public.json"), JSON.stringify(pub, null, 2));
  console.log(`${report.gate.toUpperCase()}  v1 pass ${report.v1.pass}/${report.v1.n}  v2 pass ${report.v2.pass}/${report.v2.n}  violations ${report.v1.policyViolations}→${report.v2.policyViolations}`);
  console.log("Wrote", jsonPath);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
