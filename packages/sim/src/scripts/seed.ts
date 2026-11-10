import { getDb, schema } from "../db/client.js";
import { buildSeed } from "../seed.js";
import { loadCompanyFile, DEFAULT_SEED } from "../config.js";
import { loadScenarioFile } from "../personas.js";
import { getRuntime } from "../runtime.js";

async function main() {
  const seedValue = Number(process.env.SEED || DEFAULT_SEED);
  const seed = buildSeed(seedValue);
  const companyFile = loadCompanyFile();
  const db = await getDb();
  const companyId = "co-001";

  await db.delete(schema.customers);
  await db.delete(schema.employees);
  await db.delete(schema.services);
  await db.delete(schema.companies);

  await db.insert(schema.companies).values({
    id: companyId,
    name: seed.company.name,
    shortName: seed.company.shortName,
    street: seed.company.street,
    plz: seed.company.plz,
    city: seed.company.city,
    phone: seed.company.phone,
    emails: {
      termin: seed.company.email,
      invoice: seed.company.invoiceEmail,
      info: seed.company.infoEmail,
    },
    footer: seed.company.footer,
    timezone: seed.company.timezone,
    config: companyFile,
  });

  await db.insert(schema.employees).values(
    seed.employees.map((e) => ({
      id: e.id,
      companyId,
      first: e.first,
      last: e.last,
      role: e.role,
      email: e.email,
      phone: e.phone,
    })),
  );

  await db.insert(schema.customers).values(
    seed.customers.map((c) => ({
      id: c.id,
      companyId,
      first: c.first,
      last: c.last,
      email: c.email,
      phone: c.phone,
      street: c.street,
      plz: c.plz,
      city: c.city,
      typ: c.typ,
      status: c.status,
      inArea: c.inArea,
      notes: c.notes,
      companyName: c.companyName,
    })),
  );

  await db.insert(schema.services).values(
    seed.services.map((s) => ({
      id: s.id,
      companyId,
      name: s.name,
      durationMin: s.durationMin,
      priceEur: s.priceEur,
      priceNote: s.priceNote,
      category: s.category,
      bookableByAgent: s.bookableByAgent,
    })),
  );

  const scenarios = loadScenarioFile().scenarios;
  for (const s of scenarios) {
    await db
      .insert(schema.scenarios)
      .values({
        id: s.id,
        slug: s.slug,
        ownerAgent: s.ownerAgent,
        severity: s.severity,
        tags: s.tags,
        payload: s,
      })
      .onConflictDoNothing();
  }

  console.log("Seeded", seed.counts);

  if (process.env.RUN_DEMO === "1") {
    const rt = getRuntime();
    await rt.runToEnd();
    console.log(rt.snapshot().kpis);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
