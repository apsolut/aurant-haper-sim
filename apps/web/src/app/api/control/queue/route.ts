import { NextResponse } from "next/server";
import { claimJob, completeJob, queueStats, secretHeaderMatches, loadQueue } from "@aurant-haper/sim";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ stats: queueStats(), live: true });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { action?: "claim" | "complete"; id?: string; latencyMs?: number; workerId?: string };
  const provided = req.headers.get("x-queue-token") || (typeof body === "object" ? (body as { token?: string }).token : undefined);
  const q = loadQueue();
  if (!q || !secretHeaderMatches(provided, q.token)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  if (body.action === "claim") {
    const job = claimJob(q.token, body.workerId);
    return NextResponse.json({ job, stats: queueStats() });
  }
  if (body.action === "complete" && body.id) {
    const job = completeJob(q.token, body.id, body.latencyMs);
    return NextResponse.json({ job, stats: queueStats() });
  }
  return NextResponse.json({ error: "unknown_action" }, { status: 400 });
}
