import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { findRepoRoot } from "@aurant-haper/sim";

export const dynamic = "force-dynamic";

export async function GET() {
  const p = path.join(findRepoRoot(), "reports", "eval-latest.json");
  if (!fs.existsSync(p)) return NextResponse.json({ error: "No eval report." }, { status: 404 });
  const body = fs.readFileSync(p);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": "attachment; filename=\"aurant-haper-eval.json\"",
    },
  });
}
