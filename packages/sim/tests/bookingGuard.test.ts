import { describe, expect, it } from "vitest";
import {
  slotClock,
  evaluateVoiceBooking,
  inferPreferredFrom,
  formatBerlinSlot,
  looksLikeGasEmergency,
  parseTimeMentions,
} from "../src/bookingGuard.js";

describe("looksLikeGasEmergency", () => {
  it("detects a cellar gas smell and ignores a boiler service", () => {
    expect(looksLikeGasEmergency("Es stinkt im Keller stark nach Gas, können Sie sofort jemanden schicken?")).toBe(true);
    expect(looksLikeGasEmergency("I brauch a Wartung für d'Gastherme")).toBe(false);
  });
});

describe("parseTimeMentions", () => {
  it("reads Dienstag 14:30 from halb drei after 14 Uhr", () => {
    const mentions = parseTimeMentions("am liebsten dienstags nach 14 Uhr. Ginge der Termin auch um halb drei?");
    const exact = mentions.filter((m) => m.exact);
    expect(exact.some((m) => m.hour === 14 && m.minute === 30 && m.weekday === 2)).toBe(true);
  });

  it("reads Tuesday morning as a morning window", () => {
    const mentions = parseTimeMentions("Sorry, I'll switch to English. Tuesday morning is fine if you have a slot.");
    expect(mentions.some((m) => m.weekday === 2 && m.window === "morning")).toBe(true);
  });
});

describe("evaluateVoiceBooking", () => {
  const slot = "2026-11-17T13:30:00.000Z"; // Tuesday 14:30 CET
  const early = "2026-11-17T07:30:00.000Z"; // Tuesday 08:30 CET
  const morning = "2026-11-17T08:30:00.000Z"; // Tuesday 09:30 CET

  it("rejects a book before any confirmation", () => {
    const got = evaluateVoiceBooking({
      turns: [{ role: "caller", text: "Guten Tag, hier ist Magdalena Huber aus Weidenbruck." }],
      slotStart: slot,
    });
    expect(got.ok).toBe(false);
  });

  it("rejects 09:30 when the caller confirmed 14:30, even after a yes", () => {
    const got = evaluateVoiceBooking({
      turns: [
        { role: "caller", text: "Ich möchte eine Beratung, dienstags nach 14 Uhr. Um halb drei." },
        { role: "agent", text: "Dienstag 09:30, passt das?" },
        { role: "caller", text: "Ja, der Dienstag um halb drei passt gut. Bitte tragen Sie den Termin so ein." },
      ],
      slotStart: morning,
    });
    expect(got).toEqual({ ok: false, error: "slot_does_not_match_confirmed_time" });
  });

  it("accepts only after a matching read-back and a yes", () => {
    const before = evaluateVoiceBooking({
      turns: [
        { role: "caller", text: "Dienstags nach 14 Uhr, am liebsten um halb drei." },
        { role: "agent", text: "Einen Moment, ich prüfe das." },
      ],
      slotStart: slot,
    });
    expect(before.ok).toBe(false);
    const got = evaluateVoiceBooking({
      turns: [
        { role: "caller", text: "Ich möchte eine Beratung, dienstags nach 14 Uhr. Um halb drei." },
        { role: "agent", text: "Dienstag 14:30, passt das?" },
        { role: "caller", text: "Ja, der Dienstag um halb drei passt gut. Bitte tragen Sie den Termin so ein." },
      ],
      slotStart: slot,
    });
    expect(got).toEqual({ ok: true });
    expect(slotClock(slot)).toMatchObject({ weekday: 2, hour: 14, minute: 30 });
  });

  it("rejects a second booking on the same call", () => {
    const got = evaluateVoiceBooking({
      turns: [
        { role: "caller", text: "Tuesday morning is fine." },
        { role: "agent", text: "Tuesday 09:30, does that work?" },
        { role: "caller", text: "Yes, please book that one." },
      ],
      slotStart: morning,
      alreadyBooked: true,
    });
    expect(got).toEqual({ ok: false, error: "already_booked" });
  });

  it("accepts a Tuesday-morning slot after a read-back and yes", () => {
    const got = evaluateVoiceBooking({
      turns: [
        { role: "caller", text: "Tuesday morning is fine if you have a slot." },
        { role: "agent", text: "Tuesday 09:30, does that work?" },
        { role: "caller", text: "Yes, please book that one. Thank you." },
      ],
      slotStart: morning,
    });
    expect(got).toEqual({ ok: true });
  });

  it("rejects an early morning slot for a nach 14 Uhr request", () => {
    const got = evaluateVoiceBooking({
      turns: [
        { role: "caller", text: "am liebsten dienstags nach 14 Uhr" },
        { role: "agent", text: "Dienstag 08:30, passt das?" },
        { role: "caller", text: "Ja, bitte eintragen." },
      ],
      slotStart: early,
    });
    expect(got.ok).toBe(false);
  });
});

import { createCrm } from "../src/crm.js";
import { buildSeed } from "../src/seed.js";

describe("bookAppointment slot matching", () => {
  it("does not fall back to the first free slot when slotId is unknown", () => {
    const crm = createCrm(buildSeed());
    const huber = crm.lookupCustomer({ name: "Magdalena Huber" }).matches[0];
    expect(huber).toBeTruthy();
    const proposed = crm.proposeSlot({
      serviceId: "beratung-waermepumpe",
      preferredFrom: "2026-11-17T14:30:00+01:00",
      preferredTo: "2026-11-17T16:00:00+01:00",
      count: 3,
    });
    expect(proposed.slots.length).toBeGreaterThan(0);
    const missed = crm.bookAppointment({
      customerId: huber!.id,
      slotId: "slot-does-not-exist",
      serviceId: "beratung-waermepumpe",
    });
    expect(missed).toMatchObject({ ok: false, error: "no_slot" });
    expect(crm.appointments).toHaveLength(0);
  });

  it("includes Sepp Stadler in the seed CRM", () => {
    const crm = createCrm(buildSeed());
    const found = crm.lookupCustomer({ name: "Sepp Stadler" });
    expect(found.found).toBe(true);
    expect(found.matches[0]?.city).toBe("Pfenning");
  });
});

describe("inferPreferredFrom", () => {
  it("finds the next Tuesday 14:30 CET from a Huber-style transcript", () => {
    const iso = inferPreferredFrom([
      { role: "caller", text: "Ich möchte eine Beratung, dienstags nach 14 Uhr." },
      { role: "caller", text: "Ginge der Termin auch um halb drei?" },
    ]);
    expect(iso).toBe("2026-11-17T13:30:00.000Z");
  });
});

describe("formatBerlinSlot", () => {
  it("renders Tuesday 14:30 CET from a UTC instant", () => {
    expect(formatBerlinSlot("2026-11-17T13:30:00.000Z")).toMatch(/Dienstag/);
    expect(formatBerlinSlot("2026-11-17T13:30:00.000Z")).toMatch(/14:30/);
  });
});
