import { applyCompanyOverlay, getRuntime } from "@aurant-haper/sim";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const body = (await req.json()) as {
    company?: Record<string, string>;
    economics?: Record<string, number>;
    appearance?: { theme?: "dark" | "light" | "system"; reduceMotion?: boolean };
    providerId?: "stub" | "openai" | "anthropic";
    agentEnabled?: boolean;
  };
  const rt = getRuntime();
  if (body.company || body.economics) {
    applyCompanyOverlay({
      company: body.company as never,
      economics: body.economics as never,
    });
  }
  if (body.appearance) {
    if (body.appearance.theme) rt.theme = body.appearance.theme;
    if (typeof body.appearance.reduceMotion === "boolean") rt.reduceMotion = body.appearance.reduceMotion;
  }
  if (body.providerId) rt.providerId = body.providerId;
  if (typeof body.agentEnabled === "boolean") rt.agentEnabled = body.agentEnabled;
  return NextResponse.json({ ok: true, snapshot: rt.snapshot() });
}
