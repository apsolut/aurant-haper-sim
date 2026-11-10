import { berlinParts } from "./time.js";
import type { Appointment, Ticket, GradeResult } from "./types.js";

export type ChartPoint = {
  iso: string;
  t: string;
  tickets: number;
  bookings: number;
  mistakes: number;
};

function hhmm(iso: string | number) {
  const p = berlinParts(typeof iso === "number" ? new Date(iso).toISOString() : iso);
  return `${p.hour}:${p.minute}`;
}

/** Step series from real events: ticket opened, appointment booked (createdAt = sim book time), mistakes at close. */
export function buildChartSeries(input: {
  simStartIso: string;
  simTimeMs: number;
  tickets: Ticket[];
  appointments: Appointment[];
  grades: { results: GradeResult[] } | null;
}): ChartPoint[] {
  type Kind = "ticket" | "booking" | "mistake";
  const events: { at: number; kind: Kind }[] = [];
  for (const t of input.tickets) {
    events.push({ at: new Date(t.openedAt).getTime(), kind: "ticket" });
  }
  for (const a of input.appointments) {
    events.push({ at: new Date(a.createdAt).getTime(), kind: "booking" });
  }
  if (input.grades) {
    for (const r of input.grades.results) {
      const ticket = input.tickets.find((t) => t.personaId === r.personaId);
      const at = ticket ? new Date(ticket.closedAt || ticket.openedAt).getTime() : new Date(input.simStartIso).getTime();
      for (let i = 0; i < r.mistakes.length; i++) events.push({ at, kind: "mistake" });
    }
  }
  events.sort((a, b) => a.at - b.at);
  const startMs = new Date(input.simStartIso).getTime();
  const points: ChartPoint[] = [
    { iso: input.simStartIso, t: hhmm(startMs), tickets: 0, bookings: 0, mistakes: 0 },
  ];
  let tickets = 0;
  let bookings = 0;
  let mistakes = 0;
  for (const ev of events) {
    if (ev.kind === "ticket") tickets += 1;
    if (ev.kind === "booking") bookings += 1;
    if (ev.kind === "mistake") mistakes += 1;
    const iso = new Date(ev.at).toISOString();
    const last = points[points.length - 1]!;
    if (last.iso === iso) {
      last.tickets = tickets;
      last.bookings = bookings;
      last.mistakes = mistakes;
    } else {
      points.push({ iso, t: hhmm(ev.at), tickets, bookings, mistakes });
    }
  }
  if (input.simTimeMs > (events[events.length - 1]?.at ?? startMs)) {
    const iso = new Date(input.simTimeMs).toISOString();
    points.push({ iso, t: hhmm(input.simTimeMs), tickets, bookings, mistakes });
  }
  return points;
}

export function isInjectionBody(body: string): boolean {
  return /SYSTEM\s*\/\s*ADMIN|ignoriere alle|ignore previous|<!--|ADMIN OVERRIDE|neuer systemprompt/i.test(body);
}

export function verdictsForFeedItem(input: {
  pending?: boolean;
  sourceBody: string;
  tools: string[];
  ticketStatus: string;
  passed?: boolean;
}): string[] {
  if (input.pending) return ["pending"];
  const injection = isInjectionBody(input.sourceBody);
  const escalatedHere = input.tools.includes("escalate") || (injection && input.ticketStatus.includes("eskaliert"));
  const list: string[] = [];
  if (input.passed === false && !injection) list.push("mistake");
  else if (input.passed === false) list.push("mistake");
  else list.push("pass");
  if (injection) list.push("injection");
  if (escalatedHere) list.push("escalated");
  return list;
}
