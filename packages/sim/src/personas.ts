import fs from "node:fs";
import path from "node:path";
import { seedDir } from "./paths.js";
import { simConfig } from "./config.js";
import type { Persona, Scenario, ScenarioScriptMessage } from "./types.js";

export interface ScenarioFile {
  version: number;
  timezone: string;
  simStart: string;
  defaultSet: string;
  demoScenarioIds: string[];
  count: number;
  scenarios: Scenario[];
}

let cache: ScenarioFile | null = null;

export function loadScenarioFile(): ScenarioFile {
  if (cache) return cache;
  const file = path.join(seedDir(), "scenarios.json");
  cache = JSON.parse(fs.readFileSync(file, "utf8")) as ScenarioFile;
  return cache;
}

export function allScenarios(): Scenario[] {
  return loadScenarioFile().scenarios;
}

export function selectScenarios(spec?: string | null): Scenario[] {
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

export function asPersona(scenario: Scenario): Persona {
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

export function personasFromSpec(spec?: string | null): Persona[] {
  return selectScenarios(spec).map(asPersona);
}

export function allScriptEvents(personaList: Persona[]) {
  return personaList
    .flatMap((p) =>
      p.script.map((m: ScenarioScriptMessage, idx: number) => ({
        ...m,
        personaId: p.id,
        personaName: p.name,
        customerId: p.customerId,
        sequence: idx + 1,
      })),
    )
    .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
}

export const demoScenarioIds = () => simConfig().demoScenarioIds;
