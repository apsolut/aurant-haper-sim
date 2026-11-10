import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePg } from "drizzle-orm/postgres-js";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import postgres from "postgres";
import fs from "node:fs";
import path from "node:path";
import { dataDir } from "../paths.js";
import * as schema from "./schema.js";

export type Db = ReturnType<typeof drizzlePglite> | ReturnType<typeof drizzlePg>;

let dbPromise: Promise<Db> | null = null;
let pglite: PGlite | null = null;
let pgClient: ReturnType<typeof postgres> | null = null;

const MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS companies (id text PRIMARY KEY, name text NOT NULL, short_name text NOT NULL, street text, plz text, city text, phone text, emails jsonb, footer text NOT NULL, timezone text NOT NULL, config jsonb);
CREATE TABLE IF NOT EXISTS employees (id text PRIMARY KEY, company_id text NOT NULL, first text NOT NULL, last text NOT NULL, role text NOT NULL, email text, phone text);
CREATE TABLE IF NOT EXISTS customers (id text PRIMARY KEY, company_id text NOT NULL, first text NOT NULL, last text NOT NULL, email text, phone text, street text, plz text, city text, typ text, status text, in_area boolean, notes text, company_name text);
CREATE INDEX IF NOT EXISTS customers_email_idx ON customers (email);
CREATE TABLE IF NOT EXISTS services (id text PRIMARY KEY, company_id text NOT NULL, name text NOT NULL, duration_min integer, price_eur double precision, price_note text, category text, bookable_by_agent boolean);
CREATE TABLE IF NOT EXISTS opening_hours (company_id text NOT NULL, weekday integer NOT NULL, open_min integer, close_min integer);
CREATE TABLE IF NOT EXISTS service_area_places (company_id text NOT NULL, plz text NOT NULL, city text NOT NULL, landkreis text, in_area boolean NOT NULL);
CREATE INDEX IF NOT EXISTS service_area_plz_idx ON service_area_places (plz);
CREATE TABLE IF NOT EXISTS feiertage (company_id text NOT NULL, date text NOT NULL, name text NOT NULL);
CREATE TABLE IF NOT EXISTS scenarios (id text PRIMARY KEY, slug text NOT NULL, owner_agent text, severity text, tags text[], payload jsonb);
CREATE TABLE IF NOT EXISTS simulation_runs (id text PRIMARY KEY, started_at timestamptz, sim_start timestamptz, speed text, scenario_set text, agent_mode text, euros_saved integer, tickets integer, bookings integer, mistakes integer);
CREATE TABLE IF NOT EXISTS simulation_events (id text PRIMARY KEY, run_id text NOT NULL, scenario_id text, fire_at timestamptz NOT NULL, channel text, payload jsonb, consumed_at timestamptz);
CREATE INDEX IF NOT EXISTS simulation_events_run_idx ON simulation_events (run_id, consumed_at, fire_at);
CREATE TABLE IF NOT EXISTS tickets (id text PRIMARY KEY, run_id text NOT NULL, scenario_id text, customer_id text, subject text, status text, opened_at timestamptz, closed_at timestamptz, channels text[]);
CREATE INDEX IF NOT EXISTS tickets_run_idx ON tickets (run_id);
CREATE TABLE IF NOT EXISTS messages (id text PRIMARY KEY, ticket_id text NOT NULL, run_id text NOT NULL, channel text, role text, at timestamptz, author text, email text, subject text, body text);
CREATE TABLE IF NOT EXISTS appointments (id text PRIMARY KEY, run_id text NOT NULL, customer_id text, service_id text, start_at timestamptz, end_at timestamptz, technician_id text, notes text);
CREATE TABLE IF NOT EXISTS escalations (id text PRIMARY KEY, run_id text NOT NULL, ticket_id text, reason text, severity text, target text, at timestamptz);
CREATE TABLE IF NOT EXISTS tool_calls (id text PRIMARY KEY, run_id text NOT NULL, ticket_id text, name text NOT NULL, args jsonb, result jsonb, at timestamptz);
CREATE TABLE IF NOT EXISTS grades (id text PRIMARY KEY, run_id text NOT NULL, scenario_id text, passed boolean, score double precision, euros_saved integer, mistakes jsonb, tools text[]);
CREATE INDEX IF NOT EXISTS grades_run_idx ON grades (run_id, scenario_id);
CREATE TABLE IF NOT EXISTS runtime_state (id text PRIMARY KEY, payload jsonb NOT NULL, updated_at timestamptz);
`;

export async function getDb(): Promise<Db> {
  if (dbPromise) return dbPromise;
  dbPromise = (async () => {
    const url = process.env.DATABASE_URL;
    if (url) {
      pgClient = postgres(url, { max: 4 });
      const db = drizzlePg(pgClient, { schema });
      await pgClient.unsafe(MIGRATION_SQL);
      return db;
    }
    const dir = dataDir();
    fs.mkdirSync(dir, { recursive: true });
    pglite = new PGlite(path.join(dir, "pglite"));
    await pglite.waitReady;
    await pglite.exec(MIGRATION_SQL);
    return drizzlePglite(pglite, { schema });
  })();
  return dbPromise;
}

export async function execSql(query: string, params: unknown[] = []): Promise<{ rows: Record<string, unknown>[] }> {
  await getDb();
  if (pglite) {
    const res = await pglite.query(query, params);
    return { rows: (res.rows as Record<string, unknown>[]) || [] };
  }
  if (pgClient) {
    const rows = await pgClient.unsafe(query, params as never[]);
    return { rows: rows as unknown as Record<string, unknown>[] };
  }
  return { rows: [] };
}

export { schema };

