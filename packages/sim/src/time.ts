import { openingHours } from "./config.js";

export const TZ = "Europe/Berlin";

export function berlinParts(
  iso: string | Date,
  opts: Intl.DateTimeFormatOptions = {},
): Record<string, string> {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    ...opts,
  });
  return Object.fromEntries(
    fmt.formatToParts(new Date(iso)).map((p) => [p.type, p.value]),
  );
}

export function berlinWeekdayNumber(iso: string | Date): number {
  const map: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const { weekday } = berlinParts(iso);
  return map[weekday] ?? 0;
}

export function berlinMinutesOfDay(iso: string | Date): number {
  const p = berlinParts(iso);
  return Number(p.hour) * 60 + Number(p.minute);
}

export function isWithinOpeningHours(date: string | Date): boolean {
  const day = berlinWeekdayNumber(date);
  const hours = openingHours()[day];
  if (!hours) return false;
  const m = berlinMinutesOfDay(date);
  return m >= hours.open && m < hours.close;
}

export function formatSimClock(iso: string | Date): { readout: string; zone: "CET" | "CEST" } {
  const p = berlinParts(iso, { month: "short", day: "2-digit", weekday: "short" });
  const readout = `${p.weekday} ${p.day} ${p.month} ${p.year}  ${p.hour}:${p.minute}`;
  const month = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: TZ, month: "numeric" }).format(new Date(iso)),
  );
  // CET last Sunday of Oct to last Sunday of March; Nov 2026 is CET.
  const zone: "CET" | "CEST" = month >= 4 && month <= 10 ? "CEST" : "CET";
  // Refine with offset
  const offset = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    timeZoneName: "shortOffset",
    hour: "2-digit",
  })
    .formatToParts(new Date(iso))
    .find((x) => x.type === "timeZoneName")?.value;
  const isCest = offset?.includes("+2") || offset?.includes("+02");
  return { readout, zone: isCest ? "CEST" : "CET" };
}

export function formatBerlinLong(iso: string | Date): string {
  const fmt = new Intl.DateTimeFormat("de-DE", {
    timeZone: TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return fmt.format(new Date(iso));
}

/** Baseline: 1 second wall = 15 minutes sim at demo 1× (ARCHITECTURE). */
export const DEMO_SIM_SECONDS_PER_WALL_SECOND = 15 * 60;
export const OPS_SIM_SECONDS_PER_WALL_SECOND = 60;

export function simAdvanceMs(
  wallMs: number,
  speed: number,
  mode: "demo" | "ops" = "demo",
): number {
  const per = mode === "ops" ? OPS_SIM_SECONDS_PER_WALL_SECOND : DEMO_SIM_SECONDS_PER_WALL_SECOND;
  return wallMs * per * speed;
}

/** Human label for a measurement, always in the user's zone. */
export function berlinStamp(now = Date.now()): string {
  return (
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Berlin",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
    }).format(new Date(now)) + " (Europe/Berlin)"
  );
}

export function percentile(values: number[], p: number): number {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const i = Math.min(s.length - 1, Math.max(0, Math.ceil((p / 100) * s.length) - 1));
  return s[i]!;
}
