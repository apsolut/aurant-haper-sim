import { NextResponse } from "next/server";
import { getRuntime, type VoiceTurn } from "@aurant-haper/sim";

export const dynamic = "force-dynamic";

export async function GET() {
  const rt = getRuntime();
  return NextResponse.json({ voice: rt.voiceLive, minutesLeft: undefined });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    callId?: string;
    turn?: VoiceTurn;
    latencyMs?: number;
    seconds?: number;
  };
  const rt = getRuntime();
  if (body.callId && rt.voiceLive.callId && body.callId !== rt.voiceLive.callId) {
    return NextResponse.json({ error: "stale_call" }, { status: 409 });
  }
  if (body.turn) rt.appendVoiceTurn(body.turn);
  if (typeof body.latencyMs === "number" && Number.isFinite(body.latencyMs)) rt.recordVoiceLatency(Math.round(body.latencyMs));
  if (typeof body.seconds === "number") rt.tickVoiceSeconds(body.seconds);
  return NextResponse.json({ voice: rt.voiceLive });
}
