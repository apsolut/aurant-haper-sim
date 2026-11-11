import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { findRepoRoot } from "@aurant-haper/sim";

export const dynamic = "force-dynamic";

export async function GET() {
  const root = findRepoRoot();
  const candidates = [
    path.join(root, "seed", "swarm-latest.json"),
    path.join(root, "seed", "swarm-public.json"),
    path.join(root, "reports", "swarm-latest.json"),
  ];
  const file = candidates.find((f) => fs.existsSync(f));
  if (!file) return NextResponse.json({ error: "No swarm report." }, { status: 404 });
  const body = fs.readFileSync(file);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": "attachment; filename=\"aurant-haper-swarm.json\"",
    },
  });
}
