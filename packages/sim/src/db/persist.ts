import fs from "node:fs";
import path from "node:path";
import { dataDir } from "../paths.js";
import type { CompanyFile } from "../config.js";

export const SNAPSHOT_VERSION = 1 as const;

export type SettingsOverlay = Partial<CompanyFile>;

export type SerializedRuntime = {
  version: typeof SNAPSHOT_VERSION;
  seedValue: number;
  scenarioSpec: string;
  playing: boolean;
  speed: 1 | 5 | 20 | 60;
  clockMode: "demo" | "ops";
  simStart: string;
  simTimeMs: number;
  agentEnabled: boolean;
  agentEnabledById?: Record<string, boolean>;
  packVersion?: number;
  providerId: "stub" | "openai" | "anthropic";
  theme: "dark" | "light" | "system";
  reduceMotion: boolean;
  runId: string;
  startedAt: string;
  feed: unknown[];
  queue: unknown[];
  personas: unknown[];
  tickets: unknown[];
  messages: unknown[];
  appointments: unknown[];
  escalations: unknown[];
  toolLog: unknown[];
  customers: unknown[];
  overlay?: SettingsOverlay;
};

function snapshotPath() {
  return path.join(dataDir(), "runtime-snapshot.json");
}

function settingsPath() {
  return path.join(dataDir(), "settings.json");
}

function ensureDir() {
  fs.mkdirSync(dataDir(), { recursive: true });
}

export function loadSnapshotFile(): SerializedRuntime | null {
  try {
    const raw = fs.readFileSync(snapshotPath(), "utf8");
    const parsed = JSON.parse(raw) as SerializedRuntime;
    if (parsed?.version !== SNAPSHOT_VERSION) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeSnapshotFile(data: SerializedRuntime) {
  ensureDir();
  const tmp = snapshotPath() + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, snapshotPath());
}

export function clearSnapshotFile() {
  try {
    fs.unlinkSync(snapshotPath());
  } catch {
    /* missing is fine */
  }
}

export function loadSettingsOverlay(): SettingsOverlay | null {
  try {
    return JSON.parse(fs.readFileSync(settingsPath(), "utf8")) as SettingsOverlay;
  } catch {
    return null;
  }
}

export function writeSettingsOverlay(overlay: SettingsOverlay) {
  ensureDir();
  const existing = loadSettingsOverlay() || {};
  const merged: SettingsOverlay = {
    ...existing,
    ...overlay,
    company: { ...(existing.company || {}), ...(overlay.company || {}) } as SettingsOverlay["company"],
    economics: { ...(existing.economics || {}), ...(overlay.economics || {}) } as SettingsOverlay["economics"],
    openingHours: overlay.openingHours
      ? { ...(existing.openingHours || {}), ...overlay.openingHours }
      : existing.openingHours,
    serviceArea: overlay.serviceArea ?? existing.serviceArea,
  };
  fs.writeFileSync(settingsPath(), JSON.stringify(merged, null, 2));
  return merged;
}

export async function persistRuntimeToDb(data: SerializedRuntime): Promise<void> {
  try {
    const { execSql } = await import("./client.js");
    const payload = JSON.stringify(data);
    await execSql(
      "INSERT INTO runtime_state (id, payload, updated_at) VALUES ('current', $1::jsonb, NOW()) ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()",
      [payload],
    );
    await execSql(
      "INSERT INTO simulation_runs (id, started_at, sim_start, speed, scenario_set, agent_mode, euros_saved, tickets, bookings, mistakes) VALUES ($1, $2::timestamptz, $3::timestamptz, $4, $5, $6, 0, $7, $8, 0) ON CONFLICT (id) DO UPDATE SET speed = EXCLUDED.speed, agent_mode = EXCLUDED.agent_mode, tickets = EXCLUDED.tickets, bookings = EXCLUDED.bookings",
      [
        data.runId,
        data.startedAt,
        data.simStart,
        String(data.speed),
        data.scenarioSpec,
        data.providerId,
        (data.tickets as unknown[]).length,
        (data.appointments as unknown[]).length,
      ],
    );
  } catch (err) {
    console.warn("[persist] database write failed:", (err as Error).message);
  }
}

export async function loadRuntimeFromDb(): Promise<SerializedRuntime | null> {
  try {
    const { execSql } = await import("./client.js");
    const { rows } = await execSql("SELECT payload FROM runtime_state WHERE id = 'current'");
    const payload = rows[0]?.payload as SerializedRuntime | undefined;
    if (payload?.version === SNAPSHOT_VERSION) return payload;
    return null;
  } catch {
    return null;
  }
}
