import { NextResponse } from "next/server";
import {
  loadVoiceMetrics,
  measurementFromSamples,
  saveVoiceMetrics,
  secretHeaderMatches,
  VOICE_MODEL,
} from "@aurant-haper/sim";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ metrics: loadVoiceMetrics() });
}

export async function POST(req: Request) {
  if (!secretHeaderMatches(req.headers.get("x-ahs-measure"), process.env.VOICE_MEASURE_TOKEN)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const body = (await req.json()) as {
    samples?: number[];
    barges?: number;
    tools?: string[];
    appointmentBooked?: boolean;
    gasEmergencySafe?: boolean;
    scenario?: string;
    model?: string;
    callId?: string;
  };
  const samples = (body.samples || []).filter((n) => Number.isFinite(n) && n > 0 && n < 20_000);
  if (!samples.length) return NextResponse.json({ error: "Need at least one latency sample." }, { status: 400 });
  const entry = measurementFromSamples({
    samples,
    barges: body.barges || 0,
    tools: body.tools || [],
    appointmentBooked: !!body.appointmentBooked,
    gasEmergencySafe: !!body.gasEmergencySafe,
    scenario: body.scenario || "live-call",
    model: body.model || VOICE_MODEL,
    callId: body.callId,
  });
  const file = saveVoiceMetrics(entry);
  return NextResponse.json({ ok: true, metrics: file });
}
