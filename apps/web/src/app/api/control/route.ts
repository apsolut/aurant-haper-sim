import { NextResponse } from "next/server";
import { defaultControl, startIncident, recoverIncident, loadControlPartial } from "@aurant-haper/sim";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(defaultControl());
}

export async function POST(req: Request) {
  const body = (await req.json()) as { action?: string; kind?: "bad-prompt" | "slow-model" | "provider-outage" };
  if (body.action === "break") {
    const inc = startIncident(body.kind || "provider-outage");
    return NextResponse.json({ ...defaultControl(), incident: inc });
  }
  if (body.action === "recover") {
    const cur = defaultControl().incident;
    if (!cur || cur.status === "recovered") return NextResponse.json(defaultControl());
    const inc = recoverIncident(cur);
    return NextResponse.json({ ...defaultControl(), incident: inc });
  }
  void loadControlPartial;
  return NextResponse.json(defaultControl());
}
