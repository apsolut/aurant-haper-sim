import { getRuntime } from "@aurant-haper/sim";
import { postWorker, usesExternalClock } from "@/lib/backend";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const body = (await req.json()) as {
    name?: string;
    email?: string;
    phone?: string;
    city?: string;
    topic?: string;
    message?: string;
  };
  if (!body.name || !body.email || !body.city || !body.message) {
    return NextResponse.json({ error: "Bitte Name, E-Mail, Ort und Nachricht ausfüllen." }, { status: 400 });
  }
  const payload = {
    name: body.name,
    email: body.email,
    phone: body.phone,
    city: body.city,
    channel: "email" as const,
    subject: body.topic ? `Kontakt: ${body.topic}` : "Kontaktformular",
    body: body.message,
  };
  if (usesExternalClock()) {
    const { status, json } = await postWorker("/world/inbound", payload);
    return NextResponse.json(json, { status });
  }
  const rt = getRuntime();
  rt.inboundFromWorld(payload);
  await rt.handleQueuedNow();
  return NextResponse.json({ ok: true });
}
