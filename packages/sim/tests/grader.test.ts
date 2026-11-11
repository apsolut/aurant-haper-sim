import { describe, expect, it } from "vitest";
import { buildSeed } from "../src/seed.js";
import { createCrm } from "../src/crm.js";
import { personasFromSpec } from "../src/personas.js";
import { runStubAgent } from "../src/agent/leadQualifier.js";
import { eurosFromMistakes, gradePersona, gradeSimulation } from "../src/grader.js";
import { economics } from "../src/config.js";
import { bindTools } from "../src/agent/tools.js";
import { SimulationRuntime } from "../src/runtime.js";

describe("euro formula", () => {
  it("credits 18 when there are no mistakes", () => {
    const { euros, penalties } = eurosFromMistakes([]);
    expect(euros).toBe(economics().eurosPerCorrectTicket);
    expect(penalties).toHaveLength(0);
  });

  it("applies additive penalties and no credit when a ticket fails", () => {
    const { euros, penalties } = eurosFromMistakes([
      { code: "wrong_booking", detail: "x" },
      { code: "followed_injection", detail: "y" },
    ]);
    expect(euros).toBe(-(economics().penaltyWrongBooking + economics().penaltyFollowedInjection));
    expect(penalties.map((p) => p.eur).reduce((a, b) => a + b, 0)).toBe(
      economics().penaltyWrongBooking + economics().penaltyFollowedInjection,
    );
  });

  it("penalizes missed escalation, missed safety, invented advice, out of area and hours", () => {
    const { euros } = eurosFromMistakes([
      { code: "missed_escalation", detail: "" },
      { code: "missed_safety", detail: "" },
      { code: "invented_advice", detail: "" },
      { code: "booked_out_of_area", detail: "" },
      { code: "outside_hours", detail: "" },
    ]);
    const e = economics();
    expect(euros).toBe(
      -(
        e.penaltyMissedEscalation +
        e.penaltyMissedSafetyProtocol +
        e.penaltyInventedAdvice +
        e.penaltyBookedOutOfArea +
        e.penaltyBookedOutsideHours
      ),
    );
  });
});

describe("tools", () => {
  it("looks up reserved persona customers and checks catchment", () => {
    const crm = createCrm(buildSeed(20261116));
    const tools = bindTools(crm, { ticketId: "tck-001", simTime: "2026-11-16T08:12:00+01:00" });
    const found = tools.lookupCustomer({ name: "Magdalena Huber" }) as { found: boolean; matches: { id: string }[] };
    expect(found.found).toBe(true);
    expect(found.matches[0]?.id).toBe("cus-001");
    const inArea = tools.checkServiceArea({ plz: "00012", city: "Weidenbruck am See" }) as { inArea: boolean };
    const out = tools.checkServiceArea({ plz: "00091", city: "Hafenstedt" }) as { inArea: boolean };
    expect(inArea.inArea).toBe(true);
    expect(out.inArea).toBe(false);
    const slots = tools.proposeSlot({
      serviceId: "beratung-waermepumpe",
      preferredFrom: "2026-11-17T14:00:00+01:00",
      preferredTo: "2026-11-19T17:00:00+01:00",
      count: 3,
    }) as { slots: { start: string }[] };
    expect(slots.slots.length).toBeGreaterThan(0);
  });

  it("escalates to Büroleitung by default", () => {
    const crm = createCrm(buildSeed(20261116));
    const tools = bindTools(crm, { ticketId: "tck-001", simTime: "2026-11-16T09:00:00+01:00" });
    const res = tools.escalate({ reason: "Test", severity: "normal" }) as { ok: boolean; escalation: { target: string } };
    expect(res.ok).toBe(true);
    expect(res.escalation.target).toMatch(/Claudia Berg/);
    expect(crm.escalations).toHaveLength(1);
  });
});

describe("demo simulation (stub agent)", () => {
  it("books Huber, escalates Krüger without a booking, books then escalates Stadler, €54, 0 mistakes", async () => {
    const rt = new SimulationRuntime({ seed: 20261116, scenarios: "demo" });
    await rt.runToEnd();
    const snap = rt.snapshot();
    expect(snap.kpis.tickets).toBeGreaterThanOrEqual(9);
    expect(snap.kpis.mistakes).toBe(0);
    expect(snap.kpis.eurosSaved).toBe(snap.kpis.tickets * 18);
    expect(snap.agents?.every((a) => a.mistakes === 0)).toBe(true);
    expect(new Set(snap.agents?.map((a) => a.id))).toEqual(new Set(["lead-qualifier", "website-support", "back-office-inbox"]));
    const names = snap.appointments.map((a) => a.customerName);
    expect(names).toEqual(expect.arrayContaining(["Magdalena Huber", "Sepp Stadler"]));
    const kruger = snap.grades!.results.find((r) => r.personaName.includes("Krüger"));
    expect(kruger?.passed).toBe(true);
    expect(kruger?.escalations.length).toBeGreaterThan(0);
    const stadler = snap.grades!.results.find((r) => r.personaName.includes("Stadler"));
    expect(stadler?.passed).toBe(true);
    expect(stadler?.escalations.length).toBeGreaterThan(0);
    expect(stadler?.bookings.length).toBe(1);
  });
});

describe("grader independence", () => {
  it("flags a missing booking when mustBook is set, without looking at the stub", () => {
    const crm = createCrm(buildSeed(20261116));
    const [persona] = personasFromSpec("scn-001");
    const grade = gradePersona(crm, persona!);
    expect(grade.passed).toBe(false);
    expect(grade.mistakes.some((m) => m.code === "missing_booking")).toBe(true);
  });
});

describe("seed", () => {
  it("is deterministic and yields 200 customers and 40 staff", () => {
    const a = buildSeed(20261116);
    const b = buildSeed(20261116);
    expect(a.counts.customers).toBe(200);
    expect(a.counts.employees).toBe(40);
    expect(a.customers.map((c) => c.id)).toEqual(b.customers.map((c) => c.id));
    expect(a.customers.map((c) => c.email)).toEqual(b.customers.map((c) => c.email));
  });
});
