import { getRuntime, invokeIntegrationTool, verifyN8nSecret } from "@aurant-haper/sim";
import { postWorker, usesExternalClock } from "@/lib/backend";
import { NextResponse } from "next/server";

export async function POST(req: Request, ctx: { params: Promise<{ name: string }> }) {
  if (!verifyN8nSecret(req.headers.get("X-N8N-Secret"))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { name } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as { args?: Record<string, unknown>; ticketId?: string };
  if (usesExternalClock()) {
    const { status, json } = await postWorker(`/integrations/tools/${name}`, body, { "X-N8N-Secret": req.headers.get("X-N8N-Secret") || "" });
    return NextResponse.json(json, { status });
  }
  const rt = getRuntime();
  const result = invokeIntegrationTool(rt.crm, name, body.args || body, {
    ticketId: body.ticketId,
    simTime: new Date(rt.simTimeMs).toISOString(),
  });
  if (!result.ok) return NextResponse.json(result, { status: 400 });
  rt.persistNow();
  return NextResponse.json(result);
}
