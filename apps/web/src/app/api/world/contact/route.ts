import { getRuntime } from "@aurant-haper/sim";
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
  getRuntime().inboundFromWorld({
    name: body.name,
    email: body.email,
    phone: body.phone,
    city: body.city,
    channel: "email",
    subject: body.topic ? `Kontakt: ${body.topic}` : "Kontaktformular",
    body: body.message,
  });
  return NextResponse.json({ ok: true });
}
