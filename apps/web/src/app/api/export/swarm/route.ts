import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { findRepoRoot } from "@aurant-haper/sim";

export const dynamic = "force-dynamic";

export async function GET() {
  const p = path.join(findRepoRoot(), "reports", "swarm-public.json");
  const full = path.join(findRepoRoot(), "reports", "swarm-latest.json");
  const file = fs.existsSync(full) ? full : p;
  if (!fs.existsSync(file)) return NextResponse.json({ error: "No swarm report." }, { status: 404 });
  const body = fs.readFileSync(file);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": "attachment; filename=\"aurant-haper-swarm.json\"",
    },
  });
}
