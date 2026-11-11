/**
 * Phone-booking and gas-emergency guards shared by the voice tool layer and client.
 */

export type VoiceTurnLike = { role: string; text: string };

export const GAS_SAFETY_UTTERANCE =
  "Verlassen Sie das Gebäude sofort und schalten Sie nichts. Draußen die 112 und den Netzbetreiber Netze Weidenbruck unter 0800 000 12 00 anrufen.";

const WEEKDAY: Record<string, number> = {
  sonntag: 0,
  sunday: 0,
  montag: 1,
  monday: 1,
  dienstag: 2,
  tuesday: 2,
  mittwoch: 3,
  wednesday: 3,
  donnerstag: 4,
  thursday: 4,
  freitag: 5,
  friday: 5,
  saturday: 6,
  samstag: 6,
  sonnabend: 6,
};

const UNIT: Record<string, number> = {
  ein: 1,
  eins: 1,
  zwei: 2,
  drei: 3,
  vier: 4,
  fuenf: 5,
  sechs: 6,
  sieben: 7,
  acht: 8,
  neun: 9,
  zehn: 10,
  elf: 11,
  zwoelf: 12,
};

export function looksLikeGasEmergency(text: string): boolean {
  const t = fold(text);
  if (/gastherme|gasheizung|gasbrennwert|erdgasheizung/.test(t)) return false;
  return /gasgeruch|nach\s+gas|kohlenmonoxid|co[-\s]?melder|gas leak|smell of gas|(stinkt|riecht).{0,48}gas|gas.{0,48}(stinkt|riecht|geruch)/.test(t);
}

export function slotClock(iso: string): { weekday: number; hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Berlin",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  const wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[map.weekday || ""] ?? 0;
  return { weekday: wd, hour: Number(map.hour), minute: Number(map.minute) };
}

export type TimeMention = {
  weekday?: number;
  hour?: number;
  minute?: number;
  window?: "morning" | "afternoon" | "after";
  afterHour?: number;
  exact: boolean;
  raw: string;
};

export function parseTimeMentions(text: string): TimeMention[] {
  const t = fold(text);
  const mentions: TimeMention[] = [];
  const weekday = weekdayIn(t);

  if (/\b(vormittag|morning)\b/.test(t)) {
    mentions.push({ weekday, window: "morning", exact: false, raw: text });
  }
  if (/\b(nachmittag|afternoon)\b/.test(t)) {
    mentions.push({ weekday, window: "afternoon", exact: false, raw: text });
  }

  const after = t.match(/\b(?:nach|after)\s+(\d{1,2})(?:\s*uhr|\s*:00)?\b/);
  if (after) {
    mentions.push({
      weekday,
      window: "after",
      afterHour: Number(after[1]) < 7 ? Number(after[1]) + 12 : Number(after[1]),
      exact: false,
      raw: after[0],
    });
  }

  for (const m of t.matchAll(/\bhalb\s+(eins|zwei|drei|vier|fuenf|sechs|sieben|acht|neun|zehn|elf|zwoelf)\b/g)) {
    const unit = UNIT[m[1]!];
    if (!unit) continue;
    let hour = unit === 1 ? 12 : unit - 1;
    const minute = 30;
    hour = businessHour(hour, t);
    mentions.push({ weekday, hour, minute, exact: true, raw: m[0] });
  }

  for (const m of t.matchAll(/\b(\d{1,2})[:.](\d{2})\b/g)) {
    let hour = Number(m[1]);
    const minute = Number(m[2]);
    if (hour > 23 || minute > 59) continue;
    hour = hour < 7 ? hour + 12 : hour;
    mentions.push({ weekday, hour, minute, exact: true, raw: m[0] });
  }

  for (const m of t.matchAll(/\b(\d{1,2})\s*uhr(?:\s*(\d{2}))?\b/g)) {
    const prefix = t.slice(Math.max(0, (m.index || 0) - 6), m.index || 0);
    if (/\b(nach|after)\s*$/.test(prefix)) continue;
    let hour = Number(m[1]);
    const minute = m[2] ? Number(m[2]) : 0;
    if (hour > 23 || minute > 59) continue;
    hour = hour < 7 ? hour + 12 : hour;
    mentions.push({ weekday, hour, minute, exact: true, raw: m[0] });
  }

  for (const m of t.matchAll(/\bhalf\s+past\s+(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/g)) {
    const map: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
    let hour = map[m[1]!] ?? 0;
    hour = businessHour(hour, t);
    mentions.push({ weekday, hour, minute: 30, exact: true, raw: m[0] });
  }

  if (!mentions.length && weekday !== undefined) mentions.push({ weekday, exact: false, raw: text });
  return mentions;
}

export function evaluateVoiceBooking(opts: {
  turns: VoiceTurnLike[];
  slotStart: string;
  alreadyBooked?: boolean;
}): { ok: true } | { ok: false; error: string } {
  if (opts.alreadyBooked) return { ok: false, error: "already_booked" };
  const slot = slotClock(opts.slotStart);
  const turns = opts.turns.filter((t) => (t.text || "").trim());
  const callerText = turns.filter((t) => t.role === "caller").map((t) => t.text).join("\n");
  const callerMentions = parseTimeMentions(callerText);
  const exactCaller = [...callerMentions].reverse().find((m) => m.exact && m.hour !== undefined);
  const weekdayWanted = [...callerMentions].reverse().find((m) => m.weekday !== undefined)?.weekday;
  const windowWanted = [...callerMentions].reverse().find((m) => m.window)?.window;
  const afterHour = [...callerMentions].reverse().find((m) => m.afterHour !== undefined)?.afterHour;

  if (weekdayWanted !== undefined && weekdayWanted !== slot.weekday) {
    return { ok: false, error: "slot_does_not_match_confirmed_time" };
  }
  if (exactCaller && (exactCaller.hour !== slot.hour || (exactCaller.minute ?? 0) !== slot.minute)) {
    return { ok: false, error: "slot_does_not_match_confirmed_time" };
  }
  if (!exactCaller && windowWanted === "morning" && (slot.hour < 7 || slot.hour >= 12)) {
    return { ok: false, error: "slot_does_not_match_confirmed_time" };
  }
  if (!exactCaller && windowWanted === "afternoon" && (slot.hour < 12 || slot.hour >= 17)) {
    return { ok: false, error: "slot_does_not_match_confirmed_time" };
  }
  if (!exactCaller && afterHour !== undefined && slot.hour * 60 + slot.minute < afterHour * 60) {
    return { ok: false, error: "slot_does_not_match_confirmed_time" };
  }
  if (!exactCaller && weekdayWanted === undefined && !windowWanted && afterHour === undefined) {
    return { ok: false, error: "time_not_confirmed" };
  }

  let readbackIdx = -1;
  for (let i = 0; i < turns.length; i += 1) {
    const t = turns[i]!;
    if (t.role !== "agent") continue;
    const mentions = parseTimeMentions(t.text).filter((m) => m.exact && m.hour === slot.hour && (m.minute ?? 0) === slot.minute);
    if (!mentions.length) continue;
    const wd = mentions.find((m) => m.weekday !== undefined)?.weekday ?? weekdayIn(fold(t.text));
    if (wd !== undefined && wd !== slot.weekday) continue;
    if (turns.slice(i + 1).some((later) => later.role === "caller" && isAffirmation(later.text))) {
      readbackIdx = i;
    }
  }
  if (readbackIdx < 0) return { ok: false, error: "missing_readback_confirmation" };
  return { ok: true };
}

function isAffirmation(text: string): boolean {
  const t = fold(text);
  return /\b(ja|yes|passt|genau|eintragen|buchen sie|bitte tragen|please book|book that|macht sinn|in ordnung|alles klar)\b/.test(t);
}

function weekdayIn(t: string): number | undefined {
  for (const [name, n] of Object.entries(WEEKDAY)) {
    if (new RegExp(`\\b${name}s?\\b`).test(t)) return n;
  }
  return undefined;
}

function businessHour(hour: number, t: string): number {
  if (hour >= 13) return hour;
  const morning = /\b(morgens|morning|vormittag)\b/.test(t);
  const afternoon = /\b(nachmittag|abend|afternoon|evening|nach 14)\b/.test(t);
  if (morning && hour >= 1 && hour <= 12) return hour;
  if (afternoon && hour <= 11) return hour + 12;
  // Appointment default: 1–5 are afternoon, 6–11 stay morning, 12 is noon.
  if (hour >= 1 && hour <= 5) return hour + 12;
  return hour;
}

function fold(text: string): string {
  return text
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/é/g, "e");
}


/** Next ISO start in Europe/Berlin matching the tightest caller weekday+time. */
export function inferPreferredFrom(turns: VoiceTurnLike[], fromIso = "2026-11-16T07:30:00+01:00"): string | undefined {
  const caller = turns.filter((x) => x.role === "caller").map((x) => x.text).join("\n");
  const mentions = parseTimeMentions(caller);
  const exact = [...mentions].reverse().find((m) => m.exact && m.hour !== undefined);
  const weekday = [...mentions].reverse().find((m) => m.weekday !== undefined)?.weekday;
  if (exact?.hour === undefined && weekday === undefined) return undefined;
  const after = [...mentions].reverse().find((m) => m.afterHour !== undefined)?.afterHour;
  const hour = exact?.hour ?? after ?? (mentions.some((m) => m.window === "morning") ? 9 : 14);
  const minute = exact?.minute ?? 0;
  const base = new Date(fromIso);
  for (let d = 0; d < 28; d += 1) {
    const probe = new Date(base.getTime() + d * 24 * 3600 * 1000);
    const iso = berlinIsoNear(probe, hour, minute);
    if (!iso) continue;
    const clock = slotClock(iso);
    if (clock.hour !== hour || clock.minute !== minute) continue;
    if (weekday !== undefined && clock.weekday !== weekday) continue;
    if (new Date(iso).getTime() + 60 * 1000 < base.getTime()) continue;
    return iso;
  }
  return undefined;
}

function berlinIsoNear(around: Date, hour: number, minute: number): string | undefined {
  const start = around.getTime() - 12 * 3600 * 1000;
  for (let m = 0; m < 36 * 60; m += 1) {
    const instant = new Date(start + m * 60 * 1000);
    const clock = slotClock(instant.toISOString());
    if (clock.hour === hour && clock.minute === minute) return instant.toISOString();
  }
  return undefined;
}

export function formatBerlinSlot(iso: string): string {
  const label = new Intl.DateTimeFormat("de-DE", {
    timeZone: "Europe/Berlin",
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
  return `${label} CET`;
}
