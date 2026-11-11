import { NextResponse } from "next/server";
import { getRuntime, recordVoiceMinutes, VOICE_MAX_SECONDS } from "@aurant-haper/sim";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { callId?: string; seconds?: number; notice?: string };
  const rt = getRuntime();
  const seconds = Math.min(VOICE_MAX_SECONDS, Math.max(0, body.seconds || rt.voiceLive.seconds || 0));
  recordVoiceMinutes(seconds / 60);
  const voice = rt.endVoiceCall(body.notice);
  return NextResponse.json({ voice });
}
