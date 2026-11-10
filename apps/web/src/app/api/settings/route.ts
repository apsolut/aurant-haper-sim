import { applyCompanyOverlay, getRuntime, writeSettingsOverlay } from "@aurant-haper/sim";
import { postWorker, usesExternalClock } from "@/lib/backend";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const body = (await req.json()) as {
    company?: Record<string, string>;
    economics?: Record<string, number>;
    openingHours?: Record<string, { open: number; close: number; label: string } | null>;
    serviceArea?: { places?: Array<{ plz: string; city: string; landkreis?: string; inArea: boolean }> };
    appearance?: { theme?: "dark" | "light" | "system"; reduceMotion?: boolean };
    providerId?: "stub" | "openai" | "anthropic";
    agentEnabled?: boolean;
  };
  if (usesExternalClock()) {
    const { status, json } = await postWorker("/settings", body);
    return NextResponse.json(json, { status });
  }
  const rt = getRuntime();
  if (body.company || body.economics || body.openingHours || body.serviceArea) {
    const overlay = applyCompanyOverlay({
      company: body.company as never,
      economics: body.economics as never,
      openingHours: body.openingHours as never,
      serviceArea: body.serviceArea as never,
    });
    writeSettingsOverlay({
      company: overlay.company,
      economics: overlay.economics,
      openingHours: overlay.openingHours,
      serviceArea: overlay.serviceArea,
    });
  }
  if (body.appearance) {
    if (body.appearance.theme) rt.theme = body.appearance.theme;
    if (typeof body.appearance.reduceMotion === "boolean") rt.reduceMotion = body.appearance.reduceMotion;
  }
  if (body.providerId) rt.providerId = body.providerId;
  if (typeof body.agentEnabled === "boolean") rt.agentEnabled = body.agentEnabled;
  rt.persistNow();
  return NextResponse.json({ ok: true, snapshot: rt.snapshot() });
}
