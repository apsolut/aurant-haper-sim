import { getSnapshot } from "@/lib/backend";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const snap = await getSnapshot();
    return NextResponse.json(snap);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
