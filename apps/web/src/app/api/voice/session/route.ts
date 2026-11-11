import { NextResponse } from "next/server";
import {
  allowVoiceCall,
  clientIp,
  DEMO_CALLERS,
  getRuntime,
  loadVoiceMetrics,
  realtimeSessionConfig,
  realtimeTurnDetection,
  realtimeTurnDetectionServerVad,
  type RealtimeTurnDetection,
  secretHeaderMatches,
  VOICE_DAILY_MINUTES,
  VOICE_MAX_SECONDS,
  VOICE_MODEL,
  VOICE_REPLAYS,
  voiceMinutesLeft,
} from "@aurant-haper/sim";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    model: VOICE_MODEL,
    maxSeconds: VOICE_MAX_SECONDS,
    dailyMinutes: VOICE_DAILY_MINUTES,
    minutesLeft: voiceMinutesLeft(),
    callers: DEMO_CALLERS.map(({ id, title, blurb, language, lines }) => ({ id, title, blurb, language, lines })),
    replays: VOICE_REPLAYS.map((r) => ({
      id: r.id,
      title: r.title,
      blurb: r.blurb,
      durationSec: r.durationSec,
      audioHref: r.audioHref,
      latencyMs: r.latencyMs,
      barges: r.barges,
      appointment: r.appointment,
    })),
    measurement: loadVoiceMetrics()?.latest || null,
  });
}

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "Voice is not configured on this instance.", replay: true, replays: VOICE_REPLAYS }, { status: 503 });
  }
  const body = (await req.json().catch(() => ({}))) as { mode?: string; prewarm?: boolean; consume?: boolean };
  const ip = clientIp(req.headers);
  const measure = secretHeaderMatches(req.headers.get("x-ahs-measure"), process.env.VOICE_MEASURE_TOKEN);
  const gate = allowVoiceCall(ip, Date.now(), { skipIpLimit: measure, prewarm: !!body.prewarm });
  if (!gate.ok) {
    const reason =
      gate.reason === "ip"
        ? "This network already used its two live calls this hour. A recorded replay is shown instead."
        : "Today's 30 voice-minute budget is spent. A recorded replay is shown instead.";
    return NextResponse.json({ ok: false, replay: true, reason, minutesLeft: gate.minutesLeft, replays: VOICE_REPLAYS }, { status: 429 });
  }

  const callId = `vc-${Date.now().toString(36)}`;
  const safety = `aurant-haper:${ip === "unknown" ? "anon" : ip.slice(0, 32)}`;
  const mode = body.mode === "synthetic" ? "synthetic" : "live";

  try {
    if (body.consume) {
      const rt = getRuntime();
      const live = rt.startVoiceCall({ callId, mode });
      return NextResponse.json({
        ok: true,
        callId,
        model: VOICE_MODEL,
        maxSeconds: VOICE_MAX_SECONDS,
        minutesLeft: gate.minutesLeft,
        remainingCalls: gate.remaining,
        ticketId: live.ticketId,
        consumed: true,
      });
    }

    async function mint(turn: RealtimeTurnDetection = realtimeTurnDetection()) {
      const ttl = body.prewarm ? 300 : 60;
      const res = await fetch("https://api.openai.com/v1/realtime/client_secrets", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          "Content-Type": "application/json",
          "OpenAI-Safety-Identifier": safety,
        },
        body: JSON.stringify({ session: realtimeSessionConfig(turn), expires_after: { anchor: "created_at", seconds: ttl } }),
      });
      const data = (await res.json()) as {
        value?: string;
        client_secret?: { value?: string; expires_at?: number };
        expires_at?: number;
        error?: { message?: string };
      };
      return { res, data };
    }
    let { res, data } = await mint();
    if (!res.ok) {
      ({ res, data } = await mint(realtimeTurnDetectionServerVad()));
    }
    if (!res.ok) {
      return NextResponse.json(
        { error: "The voice session could not be minted. A recorded replay is available.", replay: true, replays: VOICE_REPLAYS, status: res.status },
        { status: 502 },
      );
    }
    const secret = data.value || data.client_secret?.value;
    if (!secret) {
      return NextResponse.json({ error: "The voice session arrived without a client secret.", replay: true, replays: VOICE_REPLAYS }, { status: 502 });
    }
    const expiresAt = data.expires_at || data.client_secret?.expires_at;
    if (body.prewarm) {
      return NextResponse.json({
        ok: true,
        prewarmed: true,
        model: VOICE_MODEL,
        maxSeconds: VOICE_MAX_SECONDS,
        minutesLeft: gate.minutesLeft,
        remainingCalls: gate.remaining,
        clientSecret: secret,
        expiresAt,
      });
    }
    const rt = getRuntime();
    const live = rt.startVoiceCall({ callId, mode });
    return NextResponse.json({
      ok: true,
      callId,
      model: VOICE_MODEL,
      maxSeconds: VOICE_MAX_SECONDS,
      minutesLeft: gate.minutesLeft,
      remainingCalls: gate.remaining,
      clientSecret: secret,
      expiresAt,
      ticketId: live.ticketId,
    });
  } catch {
    return NextResponse.json({ error: "The voice session could not be opened.", replay: true, replays: VOICE_REPLAYS }, { status: 502 });
  }
}
