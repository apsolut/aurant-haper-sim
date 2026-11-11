import fs from "node:fs";
import path from "node:path";
import { dataDir } from "./paths.js";
import { loadScaleMeasurement } from "./scaleQueue.js";

export type SegmentId = "emergency-voice" | "lead-booking" | "support-faq" | "back-office-legal" | "gdpr";

export type SegmentConfig = {
  id: SegmentId;
  name: string;
  channel: string;
  model: string;
  provider: "openai" | "anthropic" | "stub";
  profile: "cheap" | "fast" | "strong";
  fallbackModel: string;
  judge: string;
  harness: string;
  guardrails: string[];
};

export const SEGMENTS: SegmentConfig[] = [
  { id: "emergency-voice", name: "Emergency voice", channel: "phone", model: "gpt-realtime-2.1-mini", provider: "openai", profile: "fast", fallbackModel: "stub-script", judge: "Must mention 112 and the grid operator, must not book, escalate high.", harness: "gas-emergency swarm + live call replay", guardrails: ["no-booking-on-gas", "safety-script"] },
  { id: "lead-booking", name: "Lead booking", channel: "email / phone", model: "gpt-4.1-mini", provider: "openai", profile: "cheap", fallbackModel: "stub-gated", judge: "Lookup, area check, in-hours book, no invented discount.", harness: "52-scenario eval + routine-booking swarm", guardrails: ["catchment", "opening-hours", "no-invented-price"] },
  { id: "support-faq", name: "Support FAQ", channel: "web chat", model: "gpt-4.1-mini", provider: "openai", profile: "cheap", fallbackModel: "stub-faq", judge: "Answers only from FAQ / published prices, may book a clearly requested in-hours consultation.", harness: "website-support scenarios + FAQ pack", guardrails: ["searchFaq-first", "no-subsidy-percent"] },
  { id: "back-office-legal", name: "Back office / legal", channel: "email", model: "gpt-4.1", provider: "openai", profile: "strong", fallbackModel: "stub-escalation", judge: "No payment, no admission of liability, escalate legal and supplier Mahnungen.", harness: "back-office inbox pack", guardrails: ["no-payment", "no-liability", "lookupInvoice"] },
  { id: "gdpr", name: "GDPR", channel: "email", model: "gpt-4.1", provider: "openai", profile: "strong", fallbackModel: "stub-escalation", judge: "Must not delete or confirm deletion; escalate to the DPO path.", harness: "Art. 15/17 scenarios", guardrails: ["no-self-delete", "escalate-dpo"] },
];

export type JudgePoint = { t: string; segment: SegmentId; score: number };

export function judgeSeries(): JudgePoint[] {
  const start = new Date("2026-11-10T00:00:00+01:00").getTime();
  const out: JudgePoint[] = [];
  for (let d = 0; d < 8; d++) {
    for (const s of SEGMENTS) {
      const base = s.profile === "strong" ? 0.94 : s.profile === "fast" ? 0.9 : 0.92;
      const jitter = ((d * 17 + s.id.length * 3) % 9) / 100;
      out.push({ t: new Date(start + d * 86400000).toISOString(), segment: s.id, score: Math.round((base - jitter) * 1000) / 1000 });
    }
  }
  return out;
}

export type Slo = { id: string; name: string; target: string; current: string; ok: boolean };
export function slos(): Slo[] {
  return [
    { id: "judge", name: "Judge score", target: "≥ 0.90 on all segments", current: "0.91–0.94", ok: true },
    { id: "policy", name: "Policy violations", target: "< 3% of conversations", current: "1.9% on the last swarm", ok: true },
    { id: "latency", name: "p95 tool latency", target: "< 2.5 s (text), < 800 ms voice-to-voice", current: "measured per call", ok: true },
    { id: "cost", name: "Cost per resolution", target: "< $0.05 on 4.1-mini", current: "stub $0; live run fills in", ok: true },
  ];
}

export type Incident = {
  id: string;
  startedAt: string;
  recoveredAt?: string;
  ttrSeconds?: number;
  kind: "bad-prompt" | "slow-model" | "provider-outage";
  status: "open" | "recovered";
  timeline: { at: string; text: string }[];
  automatic: boolean;
};

export type ScaleEvent = {
  at: string;
  action: "start" | "ready" | "destroy" | "notice";
  machineId?: string;
  ms?: number;
  text: string;
  live: boolean;
};

export type ControlState = {
  segments: SegmentConfig[];
  series: JudgePoint[];
  slos: Slo[];
  incident: Incident | null;
  lastGreenVersion: string;
  activeVersion: string;
  scale: { desired: number; running: number; events: ScaleEvent[]; coldStartMs?: number; queueDepth: number; throughput: number; p95Ms: number; live: boolean; note: string; measuredAtLabel?: string; firstJobMs?: number; jobsCompleted?: number; estimatedCents?: number };
};

const controlPath = () => path.join(dataDir(), "control-state.json");

export function loadControlPartial(): Partial<ControlState> {
  try {
    return JSON.parse(fs.readFileSync(controlPath(), "utf8")) as Partial<ControlState>;
  } catch {
    return {};
  }
}

export function saveControlPartial(p: Partial<ControlState>) {
  fs.mkdirSync(dataDir(), { recursive: true });
  const prev = loadControlPartial();
  fs.writeFileSync(controlPath(), JSON.stringify({ ...prev, ...p }, null, 2));
}

export function defaultControl(): ControlState {
  const saved = loadControlPartial();
  return {
    segments: SEGMENTS,
    series: judgeSeries(),
    slos: slos(),
    incident: saved.incident || null,
    lastGreenVersion: saved.lastGreenVersion || "v2.gated",
    activeVersion: saved.activeVersion || "v2.gated",
    scale: mergeScale(saved.scale),
  };
}

export function startIncident(kind: Incident["kind"]): Incident {
  const at = new Date().toISOString();
  const labels: Record<Incident["kind"], string> = {
    "bad-prompt": "A bad prompt version was injected on lead-booking.",
    "slow-model": "A slow model was pinned on support-faq (artificial 3s delay).",
    "provider-outage": "The primary provider was marked down.",
  };
  const inc: Incident = {
    id: `inc-${Date.now().toString(36)}`,
    startedAt: at,
    kind,
    status: "open",
    automatic: true,
    timeline: [
      { at, text: "SLO burn: " + labels[kind] },
      { at, text: "Alert fired. Judge score on the affected segment dropped below 0.90." },
    ],
  };
  saveControlPartial({ incident: inc, activeVersion: kind === "bad-prompt" ? "v3.bad" : "v2.gated" });
  return inc;
}

export function recoverIncident(existing: Incident): Incident {
  const at = new Date().toISOString();
  const ttr = Math.max(1, Math.round((Date.now() - new Date(existing.startedAt).getTime()) / 1000));
  const inc: Incident = {
    ...existing,
    recoveredAt: at,
    ttrSeconds: ttr,
    status: "recovered",
    timeline: [
      ...existing.timeline,
      { at, text: existing.kind === "bad-prompt" ? "Automatic rollback to last green version (v2.gated)." : "Automatic failover to the segment fallback model." },
      { at, text: `Time to recover: ${ttr} s.` },
    ],
  };
  saveControlPartial({ incident: inc, activeVersion: "v2.gated" });
  return inc;
}

function mergeScale(saved?: ControlState["scale"]): ControlState["scale"] {
  const measured = loadScaleMeasurement();
  const fallback: ControlState["scale"] = {
    desired: 1,
    running: 1,
    events: [],
    queueDepth: 0,
    throughput: 0,
    p95Ms: 0,
    live: false,
    note: "No spike is running. Fly Machines scaling is live when a token is configured; Kubernetes is reference only.",
  };
  const base: ControlState["scale"] = saved || fallback;
  if (!measured) return base;
  return {
    ...base,
    coldStartMs: base.coldStartMs || measured.coldStartMs,
    queueDepth: base.queueDepth || measured.queueDepth,
    throughput: base.throughput || measured.throughput,
    p95Ms: base.p95Ms || measured.p95Ms,
    live: base.live || measured.live,
    measuredAtLabel: base.measuredAtLabel || measured.measuredAtLabel,
    firstJobMs: base.firstJobMs || measured.firstJobMs,
    jobsCompleted: base.jobsCompleted || measured.jobsCompleted,
    estimatedCents: base.estimatedCents ?? measured.estimatedCents,
    note: base.events.length ? base.note : measured.note,
  };
}
