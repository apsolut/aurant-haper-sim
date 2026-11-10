import { getRuntime, verifyN8nSecret } from "@aurant-haper/sim";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  if (!verifyN8nSecret(req.headers.get("X-N8N-Secret"))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = (await req.json()) as { channel?: "email" | "chat"; payload?: Record<string, string> };
  const p = body.payload || {};
  getRuntime().inboundFromWorld({
    name: p.from || p.name || "n8n",
    email: p.email,
    body: p.body || p.text || "",
    channel: body.channel === "chat" ? "chat" : "email",
    subject: p.subject,
  });
  return NextResponse.json({ ok: true });
}
