import { NextResponse } from "next/server";
import { getSnapshot } from "@/lib/backend";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const state = await getSnapshot();
    return NextResponse.json({
      ok: true,
      playing: state.playing,
      providerId: state.providerId,
      clockReadout: state.clockReadout,
      tickets: state.kpis?.tickets ?? 0,
      eventsRemaining: state.eventsRemaining,
      llmBudget: state.llmBudget ?? null,
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: (err as Error).message }, { status: 500 });
  }
}
