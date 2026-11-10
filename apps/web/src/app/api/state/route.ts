import { getRuntime } from "@aurant-haper/sim";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const snap = getRuntime().snapshot();
    return NextResponse.json(snap);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
