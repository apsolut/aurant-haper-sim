import { economics } from "./config.js";
import type { Appointment, GradeResult, Persona, Ticket } from "./types.js";

export type WeekCompare = {
  label: string;
  responseMinutes: number;
  missedLeads: number;
  overtimeHours: number;
  costEur: number;
};

export function weekCompare(opts: {
  tickets: Ticket[];
  appointments: Appointment[];
  personas: Persona[];
  grades?: { results: GradeResult[] } | null;
}): { withoutAi: WeekCompare; withAi: WeekCompare; notes: string } {
  const e = economics();
  const n = opts.tickets.length;
  const mustBook = opts.personas.filter((p) => p.expected.mustBook);
  const bookedIds = new Set(opts.appointments.map((a) => a.customerId));
  const missedWith = mustBook.filter((p) => !bookedIds.has(p.customerId)).length;
  const handleHours = (n * e.averageHandleMinutes) / 60;
  const overtimeWithout = Math.round(handleHours * 0.35 * 10) / 10;
  const laborWithout = n * e.eurosPerCorrectTicket;
  const missedWithout = mustBook.length;
  const costWithout = laborWithout + missedWithout * e.penaltyWrongBooking;
  const reviewHours = Math.round(((opts.grades?.results.filter((r) => !r.passed).length ?? 0) * 15) / 60 * 10) / 10;
  const costWith = Math.max(0, -(opts.grades?.results.reduce((s, r) => s + r.eurosSaved, 0) ?? 0) + reviewHours * e.innendienstHourlyEur);
  // Prefer a transparent pair: with-AI operating cost is review time; euros saved is reported separately.
  const eurosSaved = opts.grades?.results.reduce((s, r) => s + r.eurosSaved, 0) ?? 0;
  const costWithDisplay = Math.max(0, laborWithout - eurosSaved);

  return {
    withoutAi: {
      label: "Without AI",
      responseMinutes: 240,
      missedLeads: missedWithout,
      overtimeHours: overtimeWithout,
      costEur: costWithout,
    },
    withAi: {
      label: "With AI agents",
      responseMinutes: n ? 2 : 0,
      missedLeads: missedWith,
      overtimeHours: reviewHours,
      costEur: costWithDisplay,
    },
    notes:
      "Without AI assumes every ticket waits about four hours for the Innendienst, every bookable lead is missed that morning, and 35% of handle time spills into overtime. With AI, replies go out at the event time; leftover cost is handle time minus the visible euro-rule result. This is a model, not a real financial result.",
  };
}
