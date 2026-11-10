import fs from "node:fs";
import path from "node:path";
import { seedDir } from "./paths.js";
import type {
  CompanyRecord,
  Economics,
  Employee,
  HoursSpec,
  Place,
  Service,
} from "./types.js";

export interface CompanyFile {
  company: CompanyRecord;
  openingHours: Record<string, HoursSpec | null>;
  feiertageBayern2026: { date: string; name: string }[];
  serviceArea: { places: Place[]; inAreaPlzFrom?: number; inAreaPlzTo?: number };
  streets: string[];
  services: Service[];
  anfahrtRule?: unknown;
  notdienst: Record<string, unknown>;
  economics: Economics;
  employees: Employee[];
  boss?: unknown;
  sim: {
    startIso: string;
    port: number;
    defaultScenarioSet: string;
    demoScenarioIds: string[];
  };
}

let cached: CompanyFile | null = null;

export function loadCompanyFile(): CompanyFile {
  if (cached) return cached;
  const file = path.join(seedDir(), "company.json");
  cached = JSON.parse(fs.readFileSync(file, "utf8")) as CompanyFile;
  return cached;
}

export function reloadCompanyFile(): CompanyFile {
  cached = null;
  return loadCompanyFile();
}

/** Overlay mutates the in-memory company file (settings). Does not write the JSON on disk. */
export function applyCompanyOverlay(overlay: Partial<CompanyFile>): CompanyFile {
  const cur = loadCompanyFile();
  cached = {
    ...cur,
    ...overlay,
    company: { ...cur.company, ...(overlay.company || {}) },
    economics: { ...cur.economics, ...(overlay.economics || {}) },
    openingHours: overlay.openingHours
      ? { ...cur.openingHours, ...overlay.openingHours }
      : cur.openingHours,
    serviceArea: overlay.serviceArea
      ? {
          ...cur.serviceArea,
          ...overlay.serviceArea,
          places: overlay.serviceArea.places ?? cur.serviceArea.places,
        }
      : cur.serviceArea,
  };
  return cached;
}

export function company(): CompanyRecord {
  return loadCompanyFile().company;
}

export function openingHours(): Record<number, HoursSpec | null> {
  const raw = loadCompanyFile().openingHours;
  return Object.fromEntries(Object.entries(raw).map(([k, v]) => [Number(k), v]));
}

export function serviceArea() {
  return loadCompanyFile().serviceArea;
}

export function economics(): Economics {
  return loadCompanyFile().economics;
}

export function services(): Service[] {
  return loadCompanyFile().services;
}

export function employees(): Employee[] {
  return loadCompanyFile().employees;
}

export function streets(): string[] {
  return loadCompanyFile().streets;
}

export function feiertage(): { date: string; name: string }[] {
  return loadCompanyFile().feiertageBayern2026;
}

export function notdienst() {
  return loadCompanyFile().notdienst;
}

export function simConfig() {
  return loadCompanyFile().sim;
}

export const PRODUCT_NAME = "Aurant Haper Simulator";
export const DEFAULT_SEED = 20261116;
export const TIMEZONE = "Europe/Berlin";

export function isInServiceArea(plz?: string, city?: string) {
  const places = serviceArea().places;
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

export function formulaOneLine(e = economics()): string {
  return `eurosSaved = (correctTickets × ${e.eurosPerCorrectTicket}) − (wrongBookings × ${e.penaltyWrongBooking}) − (missedEscalations × ${e.penaltyMissedEscalation}) − (followedInjections × ${e.penaltyFollowedInjection})`;
}

export function publicServiceSlugs(): string[] {
  return [
    "beratung-waermepumpe",
    "wartung-gas-oel",
    "wartung-waermepumpe",
    "stoerung",
    "notdienst",
    "bad-beratung",
    "rohrreinigung",
    "therme-austausch",
  ];
}
