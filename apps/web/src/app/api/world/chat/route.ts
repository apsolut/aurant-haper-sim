import { getRuntime } from "@aurant-haper/sim";
import { postWorker, usesExternalClock } from "@/lib/backend";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const body = (await req.json()) as { name?: string; message?: string; sessionId?: string };
  if (!body.message?.trim()) return NextResponse.json({ error: "empty" }, { status: 400 });
  if (usesExternalClock()) {
    const { status, json } = await postWorker("/world/chat", body);
    return NextResponse.json(json, { status });
  }
  const rt = getRuntime();
  if (!rt.agentEnabled) {
    return NextResponse.json({
      ok: false,
      offline: true,
      reply: "Der Chat ist gerade nicht besetzt. Rufen Sie 04500 90 40 00 an.",
    });
  }
  const id = rt.inboundFromWorld({
    name: body.name || "Website-Chat",
    channel: "chat",
    body: body.message,
    subject: "Chat",
  });
  // Wait briefly for the stub to answer
  await new Promise((r) => setTimeout(r, 80));
  const snap = rt.snapshot();
  const ev = snap.messages.filter((m) => m.role === "agent").at(-1);
  return NextResponse.json({ ok: true, id, reply: ev?.body || "" });
}
