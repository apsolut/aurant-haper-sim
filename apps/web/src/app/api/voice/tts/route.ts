import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Short TTS clips for the synthetic demo caller. Never used as a general TTS endpoint. */
export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "TTS is not configured." }, { status: 503 });
  }
  const body = (await req.json()) as { text?: string; voice?: string };
  const text = (body.text || "").trim();
  if (text.length < 8 || text.length > 500) {
    return NextResponse.json({ error: "Provide a short line of speech." }, { status: 400 });
  }
  const res = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini-tts",
      voice: body.voice || "alloy",
      input: text,
      format: "mp3",
    }),
  });
  if (!res.ok) {
    return NextResponse.json({ error: "The spoken line could not be synthesized." }, { status: 502 });
  }
  const buf = Buffer.from(await res.arrayBuffer());
  return new NextResponse(buf, {
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "no-store",
    },
  });
}
