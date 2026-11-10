import { getRuntime, verifyN8nSecret } from "@aurant-haper/sim";
import { postWorker, usesExternalClock } from "@/lib/backend";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  if (!verifyN8nSecret(req.headers.get("X-N8N-Secret"))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = (await req.json()) as { channel?: "email" | "chat"; payload?: Record<string, string> };
  const p = body.payload || {};
  const inbound = {
    name: p.from || p.name || "n8n",
    email: p.email,
    body: p.body || p.text || "",
    channel: (body.channel === "chat" ? "chat" : "email") as "email" | "chat",
    subject: p.subject,
  };
  if (usesExternalClock()) {
    const { status, json } = await postWorker("/world/inbound", inbound);
    return NextResponse.json(json, { status });
  }
  getRuntime().inboundFromWorld(inbound);
  return NextResponse.json({ ok: true });
}
