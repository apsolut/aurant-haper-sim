import { NextResponse } from "next/server";
import { getRuntime } from "@aurant-haper/sim";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json()) as { name?: string; args?: Record<string, unknown>; callId?: string; turns?: { role: string; text: string }[] };
  if (!body.name) return NextResponse.json({ error: "Missing tool name." }, { status: 400 });
  const rt = getRuntime();
  if (body.callId && rt.voiceLive.callId && body.callId !== rt.voiceLive.callId) {
    return NextResponse.json({ error: "This tool call does not match the live session." }, { status: 409 });
  }
  const result = rt.runVoiceTool(body.name, body.args || {}, { turns: body.turns || [] });
  return NextResponse.json({ ok: true, result });
}
