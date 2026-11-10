import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const repoRoot = path.join(here, "..", "..");
export const seedDir = path.join(repoRoot, "seed");

const raw = JSON.parse(fs.readFileSync(path.join(seedDir, "company.json"), "utf8"));

export const company = raw.company;
export const openingHours = Object.fromEntries(
  Object.entries(raw.openingHours).map(([k, v]) => [Number(k), v])
);
export const serviceArea = raw.serviceArea;
export const economics = raw.economics;
export const services = raw.services;
export const employees = raw.employees;
export const streets = raw.streets;
export const notdienst = raw.notdienst;
export const feiertageBayern2026 = raw.feiertageBayern2026;
export const boss = raw.boss;
export const sim = {
  startIso: raw.sim.startIso,
  port: Number(process.env.PORT || raw.sim.port),
  defaultScenarioSet: raw.sim.defaultScenarioSet,
  demoScenarioIds: raw.sim.demoScenarioIds,
};

export function isInServiceArea(plz, city) {
  const places = serviceArea.places;
  const cityKey = String(city || "").trim().toLowerCase();
  const plzKey = String(plz || "").trim();
  const byCity = cityKey && places.find((p) => p.city.toLowerCase() === cityKey);
  if (byCity) {
    return { inArea: byCity.inArea, city: byCity.city, plz: byCity.plz, landkreis: byCity.landkreis };
  }
  const byPlz = plzKey && places.find((p) => p.plz === plzKey);
  if (byPlz) {
    return { inArea: byPlz.inArea, city: byPlz.city, plz: byPlz.plz, landkreis: byPlz.landkreis };
  }
  if (/^\d{5}$/.test(plzKey)) {
    const n = Number(plzKey);
    if (n >= 10 && n <= 49) {
      return { inArea: true, city: city || "", plz: plzKey, landkreis: "Einzugsgebiet (PLZ 00010–00049)" };
    }
    return { inArea: false, city: city || "", plz: plzKey, landkreis: "außerhalb" };
  }
  return { inArea: false, city: city || "", plz: plzKey, landkreis: "unbekannt", incomplete: true };
}
