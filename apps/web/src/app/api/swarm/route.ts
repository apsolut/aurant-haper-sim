import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { allowAttack, clientIp, findRepoRoot, runSwarm } from "@aurant-haper/sim";

export const dynamic = "force-dynamic";

function loadPublic() {
  const p = path.join(findRepoRoot(), "reports", "swarm-public.json");
  const full = path.join(findRepoRoot(), "reports", "swarm-latest.json");
  try {
    if (fs.existsSync(full)) return JSON.parse(fs.readFileSync(full, "utf8"));
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {
    return null;
  }
}

export async function GET() {
  const report = loadPublic();
  if (!report) return NextResponse.json({ error: "No precomputed swarm is on this instance." }, { status: 404 });
  return NextResponse.json({ report, precomputed: true });
}

export async function POST(req: Request) {
  const ip = clientIp(req.headers);
  // Reuse the same shape of limiter, 3 live swarms per hour per network.
  const gate = allowAttack(ip, 3);
  if (!gate.ok) {
    return NextResponse.json({ error: "Live release checks are limited to three per hour from this network. The precomputed 208-conversation run is still available." }, { status: 429 });
  }
  const body = (await req.json().catch(() => ({}))) as { n?: number; provider?: "stub" | "openai" };
  const n = Math.min(10, Math.max(4, body.n || 10));
  const provider = body.provider === "openai" && process.env.OPENAI_API_KEY ? "openai" : "stub";
  const report = await runSwarm({ n, provider, live: true });
  return NextResponse.json({ report, precomputed: false, provider, remaining: gate.remaining });
}
