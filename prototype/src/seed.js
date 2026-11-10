import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  company,
  openingHours,
  serviceArea,
  services,
  employees,
  streets,
  isInServiceArea,
} from "./config.js";
import { loadScenarioFile } from "./personas.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = [
  "Anna","Thomas","Michael","Sandra","Andreas","Katharina","Stefan","Julia","Peter","Martina",
  "Klaus","Monika","Christian","Sabine","Markus","Petra","Johannes","Claudia","Florian","Heike",
  "Lukas","Simone","Matthias","Birgit","Tobias","Elisabeth","Martin","Ursula","Daniel","Andrea",
  "Wolfgang","Gabriele","Sebastian","Christine","Alexander","Susanne","Maximilian","Franziska",
  "Hans","Ingrid","Georg","Renate","Felix","Lisa","Jonas","Laura","Niklas","Sophie","Paul","Maria",
];
const LAST = [
  "Müller","Schmidt","Schneider","Fischer","Weber","Meyer","Wagner","Becker","Schulz","Hoffmann",
  "Schäfer","Koch","Bauer","Richter","Klein","Wolf","Schröder","Neumann","Schwarz","Zimmermann",
  "Braun","Krüger","Hofmann","Hartmann","Lange","Schmitt","Werner","Schmitz","Krause","Meier",
  "Lehmann","Huber","Mayr","Stadler","Wittmann","Steiner","Lang","Graf","Seidl","Bergmann",
  "Pohl","Kaiser","Koller","Winkler","Pfeiffer","Brandl","Ott","Fuchs","Vogel","Sommer",
];

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}
function pad(n, w = 3) {
  return String(n).padStart(w, "0");
}
function slug(s) {
  return s
    .toLowerCase()
    .replaceAll("ä", "ae")
    .replaceAll("ö", "oe")
    .replaceAll("ü", "ue")
    .replaceAll("ß", "ss")
    .replace(/[^a-z0-9]+/g, "");
}

function reservedFromScenarios() {
  const { scenarios } = loadScenarioFile();
  return scenarios.map((s) => {
    const c = s.customer;
    const area = isInServiceArea(c.plz, c.city);
    return {
      id: c.id,
      first: c.first,
      last: c.last,
      name: c.name || `${c.first} ${c.last}`,
      email: c.email,
      phone: c.phone,
      city: c.city || "",
      plz: c.plz || "",
      street: c.street || "",
      typ: c.typ || "Privat",
      status: c.status || "Interessent",
      inArea: c.inArea ?? area.inArea,
      landkreis: area.landkreis,
      notes: c.notes || "",
      companyName: c.companyName || "",
    };
  });
}

function buildCustomers(rng, n = 200) {
  const customers = reservedFromScenarios();
  const usedEmails = new Set(customers.map((c) => c.email));
  const inPlaces = serviceArea.places.filter((p) => p.inArea);
  const outPlaces = serviceArea.places.filter((p) => !p.inArea);
  let i = customers.length + 1;
  while (customers.length < n) {
    const wantIn = customers.filter((c) => c.inArea).length < 160;
    const loc = wantIn ? pick(rng, inPlaces) : pick(rng, outPlaces);
    const first = pick(rng, FIRST);
    const last = pick(rng, LAST);
    const typ = rng() < 0.12 ? "Gewerbe" : "Privat";
    const status = loc.inArea ? (rng() < 0.55 ? "Bestandskunde" : "Interessent") : "Interessent";
    let email = `${slug(first)}.${slug(last)}.${pad(i)}@example.com`;
    while (usedEmails.has(email)) {
      i += 1;
      email = `${slug(first)}.${slug(last)}.${pad(i)}@example.com`;
    }
    usedEmails.add(email);
    customers.push({
      id: `cus-${pad(i)}`,
      first,
      last,
      name: `${first} ${last}`,
      email,
      phone: `04500 ${10 + Math.floor(rng() * 89)} ${10 + Math.floor(rng() * 89)} ${pad(i, 2)}`,
      city: loc.city,
      plz: loc.plz,
      street: `${pick(rng, streets)} ${1 + Math.floor(rng() * 80)}`,
      typ,
      status,
      inArea: loc.inArea,
      landkreis: loc.landkreis,
      notes: status === "Bestandskunde" ? pick(rng, ["Wärmepumpe 2022", "Gastherme 2018", "Ölheizung, Austausch geplant", "Bad 2019 saniert", ""]) : "",
    });
    i += 1;
  }
  return customers;
}

export { isInServiceArea };

export function buildSeed(seedValue = 20261116) {
  const rng = mulberry32(seedValue);
  const customers = buildCustomers(rng, 200);
  return {
    generatedAt: new Date().toISOString(),
    company: { ...company },
    openingHours,
    serviceArea,
    services,
    employees,
    customers,
    counts: {
      customers: customers.length,
      employees: employees.length,
      services: services.length,
      customersInArea: customers.filter((c) => c.inArea).length,
      customersOutOfArea: customers.filter((c) => !c.inArea).length,
    },
  };
}

export function writeSeed(dir = path.join(__dirname, "..", "data")) {
  fs.mkdirSync(dir, { recursive: true });
  const seed = buildSeed();
  const file = path.join(dir, "seed.json");
  fs.writeFileSync(file, JSON.stringify(seed, null, 2));
  return { file, seed };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { file, seed } = writeSeed();
  console.log(`Wrote ${file}`);
  console.log(seed.counts);
}
