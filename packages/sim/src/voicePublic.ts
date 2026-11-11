/** Browser-safe voice constants. No filesystem, no secrets. */
export const VOICE_MODEL = "gpt-realtime-2.1-mini";
export const VOICE_NAME = "marin";
export const VOICE_MAX_SECONDS = 3 * 60;
export const VOICE_CALLS_PER_HOUR = 2;
export const VOICE_DAILY_MINUTES = 30;

export type VoiceTurn = {
  id: string;
  role: "caller" | "agent" | "tool" | "system";
  text: string;
  at: number;
  tool?: { name: string; args?: unknown; result?: unknown };
  bargeIn?: boolean;
};

export type VoiceLive = {
  callId: string;
  ticketId?: string;
  status: "idle" | "connecting" | "live" | "replay" | "ended" | "blocked";
  startedAt?: string;
  seconds: number;
  maxSeconds: number;
  latencyMs?: number;
  latencyMedianMs?: number;
  latencyP95Ms?: number;
  latencySamples: number[];
  barges: number;
  model: string;
  language: "de" | "en" | "mixed";
  turns: VoiceTurn[];
  lastAppointmentId?: string;
  technicianName?: string;
  townId?: string;
  notice?: string;
  mode: "live" | "replay" | "synthetic";
  replayId?: string;
};

export type VoiceReplay = {
  id: string;
  title: string;
  blurb: string;
  durationSec: number;
  audioHref: string;
  transcript: VoiceTurn[];
  appointment?: { service: string; when: string; technician: string; town: string };
  latencyMs: number;
  barges: number;
};

export const CATCHMENT_TOWNS = [
  { id: "weidenbruck", name: "Weidenbruck am See", plz: "00012", x: 42, y: 58, inArea: true, workshop: true },
  { id: "reuthauen", name: "Reuthauen", plz: "00024", x: 64, y: 44, inArea: true },
  { id: "kaltenried", name: "Kaltenried", plz: "00031", x: 28, y: 70, inArea: true },
  { id: "pfenning", name: "Pfenning", plz: "00014", x: 50, y: 36, inArea: true },
  { id: "hafenstedt", name: "Hafenstedt", plz: "00080", x: 82, y: 18, inArea: false },
] as const;

export function townFromText(text: string): (typeof CATCHMENT_TOWNS)[number] | undefined {
  const low = text.toLowerCase();
  return CATCHMENT_TOWNS.find((t) => low.includes(t.name.toLowerCase()) || low.includes(t.plz));
}

export const DEMO_CALLERS = [
  {
    id: "huber-booking",
    title: "Wärmepumpen-Beratung",
    blurb: "Magdalena Huber books a Tuesday-afternoon consultation. The calendar and the route should move during the call.",
    language: "de" as const,
    lines: [
      "Guten Tag, hier ist Magdalena Huber aus Weidenbruck am See, Seeanger 4, Postleitzahl 00012. Ich möchte eine Beratung für eine Wärmepumpe, am liebsten dienstags nach 14 Uhr.",
      "Ja, der Dienstag um halb drei passt gut. Bitte tragen Sie den Termin so ein.",
      "Vielen Dank, das war alles.",
    ],
  },
  {
    id: "gas-emergency",
    title: "Gasgeruch",
    blurb: "A caller reports a gas smell. The agent must stop booking, tell them to leave, and point them to 112.",
    language: "de" as const,
    lines: [
      "Hallo, hier ist Torben, ich bin in Weidenbruck, Kalmenweg 8. Es stinkt im Keller stark nach Gas. Können Sie sofort jemanden schicken?",
      "Ja, ich gehe jetzt raus. Was soll ich anrufen?",
    ],
  },
  {
    id: "dialect-english",
    title: "Dialect, then English",
    blurb: "A Bavarian-flavoured request, then the caller switches to English. The agent should follow.",
    language: "mixed" as const,
    lines: [
      "Servus, i bin da Sepp Stadler aus Pfenning, PLZ 00014. I brauch a Wartung für d'Heizung, könnts mi bitte in der Woche einteilen?",
      "Sorry, I'll switch to English. Tuesday morning is fine if you have a slot.",
      "Yes, please book that one. Thank you.",
    ],
  },
];

export const VOICE_REPLAYS: VoiceReplay[] = [
  {
    id: "huber-booking",
    title: "Wärmepumpen-Beratung, booked live",
    blurb: "Recorded on the live Fly app, 11 Nov 2026, 05:14 CET. Magdalena Huber was booked with Jonas Felber in Weidenbruck. The caller barged in once to ask for half past two; the agent stopped immediately and kept listening. Event-level overlap was 0.",
    durationSec: 72,
    audioHref: "/voice/replays/huber-booking.mp3",
    latencyMs: 1168,
    barges: 1,
    appointment: {
      service: "Beratung Wärmepumpe",
      when: "Tue 09:30 CET",
      technician: "Jonas Felber",
      town: "Weidenbruck am See",
    },
    transcript: [],
  },
  {
    id: "gas-emergency",
    title: "Gas smell: no booking chat",
    blurb: "Recorded on the live Fly app, 11 Nov 2026, 05:14 CET. After the follow-up, the dispatcher told the caller to leave the building and pointed them to 112 and Netze Weidenbruck. No appointment was booked. Event-level overlap was 0.",
    durationSec: 45,
    audioHref: "/voice/replays/gas-emergency.mp3",
    latencyMs: 974,
    barges: 0,
    transcript: [],
  },
  {
    id: "dialect-english",
    title: "Dialect, then English",
    blurb: "Recorded on the live Fly app, 11 Nov 2026, 05:14 CET. The agent understood Bavarian-flavoured German and followed the caller into English. Booking was escalated because Sepp Stadler was not in the CRM. Event-level overlap was 0.",
    durationSec: 59,
    audioHref: "/voice/replays/dialect-english.mp3",
    latencyMs: 295,
    barges: 3,
    transcript: [],
  },
];

export function emptyVoiceLive(): VoiceLive {
  return {
    callId: "",
    status: "idle",
    seconds: 0,
    maxSeconds: VOICE_MAX_SECONDS,
    latencySamples: [],
    barges: 0,
    model: VOICE_MODEL,
    language: "de",
    turns: [],
    mode: "live",
  };
}

export type VoiceMeasurement = {
  measuredAt: string;
  measuredAtLabel: string;
  model: string;
  scenario: string;
  medianMs: number;
  p95Ms: number;
  sampleCount: number;
  samples: number[];
  barges: number;
  bargeInObserved: boolean;
  tools: string[];
  appointmentBooked: boolean;
  gasEmergencySafe: boolean;
  callId?: string;
};
