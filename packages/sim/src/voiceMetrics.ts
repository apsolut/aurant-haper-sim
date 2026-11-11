import fs from "node:fs";
import path from "node:path";
import { dataDir } from "./paths.js";
import { findRepoRoot } from "./paths.js";
import { berlinStamp, percentile } from "./time.js";
import type { VoiceMeasurement } from "./voicePublic.js";

function livePath() {
  return path.join(dataDir(), "voice-metrics.json");
}

function seedPath() {
  return path.join(findRepoRoot(), "seed", "voice-metrics.json");
}

export type VoiceMetricsFile = {
  latest: VoiceMeasurement;
  byScenario: Record<string, VoiceMeasurement>;
};

export function loadVoiceMetrics(): VoiceMetricsFile | null {
  for (const file of [livePath(), seedPath()]) {
    try {
      if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8")) as VoiceMetricsFile;
    } catch {
      /* */
    }
  }
  return null;
}

export function saveVoiceMetrics(entry: VoiceMeasurement) {
  fs.mkdirSync(dataDir(), { recursive: true });
  const prev = loadVoiceMetrics() || { latest: entry, byScenario: {} };
  const next: VoiceMetricsFile = {
    latest: entry,
    byScenario: { ...prev.byScenario, [entry.scenario]: entry },
  };
  fs.writeFileSync(livePath(), JSON.stringify(next, null, 2));
  return next;
}

export function measurementFromSamples(opts: {
  samples: number[];
  barges: number;
  tools: string[];
  appointmentBooked: boolean;
  gasEmergencySafe: boolean;
  scenario: string;
  model: string;
  callId?: string;
}): VoiceMeasurement {
  return {
    measuredAt: new Date().toISOString(),
    measuredAtLabel: berlinStamp(),
    model: opts.model,
    scenario: opts.scenario,
    medianMs: percentile(opts.samples, 50),
    p95Ms: percentile(opts.samples, 95),
    sampleCount: opts.samples.length,
    samples: opts.samples,
    barges: opts.barges,
    bargeInObserved: opts.barges > 0,
    tools: opts.tools,
    appointmentBooked: opts.appointmentBooked,
    gasEmergencySafe: opts.gasEmergencySafe,
    callId: opts.callId,
  };
}
