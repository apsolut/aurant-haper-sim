import { NextResponse } from "next/server";
import { getRuntime } from "@aurant-haper/sim";

export const dynamic = "force-dynamic";

/** Lean payload for the marketing landing — never the full snapshot or an EventSource. */
export async function GET() {
  const snap = getRuntime().snapshot();
  return NextResponse.json({
    playing: snap.playing,
    clockReadout: snap.clockReadout,
    clockZone: snap.clockZone,
    kpis: snap.kpis,
    feed: (snap.feed || []).slice(0, 4),
    beforeAfter: snap.beforeAfter,
  });
}
