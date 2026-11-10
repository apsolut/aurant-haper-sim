import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

export async function POST(req: Request) {
  const body = (await req.json()) as { name?: string; email?: string; company?: string; message?: string };
  if (!body.name?.trim()) {
    return NextResponse.json({ error: "Add your name." }, { status: 400 });
  }
  if (!body.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
    return NextResponse.json({ error: "Enter an email Alek can answer." }, { status: 400 });
  }
  try {
    const dir = path.join(process.cwd(), "../../.data");
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, "install-messages.jsonl");
    fs.appendFileSync(
      file,
      JSON.stringify({ ...body, at: new Date().toISOString() }) + "\n",
    );
    return NextResponse.json({ ok: true, stored: true });
  } catch {
    return NextResponse.json({ ok: false, error: "The form could not be stored. Use the mail draft instead." }, { status: 200 });
  }
}
