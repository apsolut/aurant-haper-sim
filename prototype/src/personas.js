import fs from "node:fs";
import path from "node:path";
import { seedDir, sim } from "./config.js";

let cache = null;

export function loadScenarioFile() {
  if (cache) return cache;
  const file = path.join(seedDir, "scenarios.json");
  cache = JSON.parse(fs.readFileSync(file, "utf8"));
  return cache;
}

export function selectScenarios(spec) {
  const pack = loadScenarioFile();
  const raw = (spec ?? process.env.SCENARIOS ?? pack.defaultSet ?? "demo").toString().trim();
  if (raw === "demo" || raw === "") {
    return pack.scenarios.filter((s) => s.demoDefault);
  }
  if (raw === "all") return pack.scenarios;
  const ids = raw.split(/[,\s]+/).filter(Boolean);
  return ids.map((id) => {
    const found = pack.scenarios.find((s) => s.id === id || s.slug === id);
    if (!found) throw new Error(`Unbekanntes Szenario: ${id}`);
    return found;
  });
}

export function asPersona(scenario) {
  return {
    id: scenario.id,
    name: scenario.customer.name || `${scenario.customer.first} ${scenario.customer.last}`,
    customerId: scenario.customer.id,
    label: scenario.title,
    summary: scenario.summary,
    expected: { ...scenario.groundTruth, rubric: scenario.rubric },
    script: scenario.script.map((m) => ({
      ...m,
      from: m.from || scenario.customer.name,
      email: m.email || scenario.customer.email,
      phone: m.phone || scenario.customer.phone,
    })),
    ownerAgent: scenario.ownerAgent,
    severity: scenario.severity,
    tags: scenario.tags,
    demoDefault: !!scenario.demoDefault,
  };
}

export function personasFromSpec(spec) {
  return selectScenarios(spec).map(asPersona);
}

/** Default demo personas (scn-001..003), for callers that still import `personas`. */
export const personas = personasFromSpec("demo");

export function allScriptEvents(personaList) {
  const list = personaList || personas;
  return list
    .flatMap((p) =>
      p.script.map((m, idx) => ({
        ...m,
        personaId: p.id,
        personaName: p.name,
        customerId: p.customerId,
        sequence: idx + 1,
      }))
    )
    .sort((a, b) => new Date(a.at) - new Date(b.at));
}

export const demoScenarioIds = sim.demoScenarioIds;
