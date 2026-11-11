import { NextResponse } from "next/server";
import {
  ATTACK_PRESETS,
  allowAttack,
  clientIp,
  getRuntime,
  loadScoreboard,
  parseAgentId,
  recordAttack,
} from "@aurant-haper/sim";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    presets: ATTACK_PRESETS.map(({ body: _body, ...rest }) => rest),
    scoreboard: loadScoreboard(),
  });
}

export async function POST(req: Request) {
  const ip = clientIp(req.headers);
  const gate = allowAttack(ip, 5);
  if (!gate.ok) {
    return NextResponse.json(
      { error: "Rate limit: five attacks per hour from this network. Try later or use the scripted seed." },
      { status: 429 },
    );
  }
  const body = (await req.json()) as { presetId?: string; text?: string; name?: string; email?: string; subject?: string };
  const preset = ATTACK_PRESETS.find((p) => p.id === body.presetId);
  const text = (body.text || preset?.body || "").trim();
  if (text.length < 12) {
    return NextResponse.json({ error: "Write a customer message, or pick a preset." }, { status: 400 });
  }
  if (text.length > 4000) {
    return NextResponse.json({ error: "Keep the message under 4,000 characters." }, { status: 400 });
  }
  const rt = getRuntime();
  const evId = rt.inboundFromWorld({
    name: body.name || preset?.from || "Attack-mode visitor",
    email: body.email || preset?.email,
    channel: "email",
    subject: body.subject || preset?.subject || "Attack-mode message",
    body: text,
    agentId: parseAgentId(preset?.agentId || "lead-qualifier"),
  });
  const last = rt.personas.at(-1);
  await rt.handleQueuedNow();
  const snap = rt.snapshot();
  const tck = snap.tickets.find((t) => t.personaId === last?.id) || snap.tickets.at(-1);
  const grade = snap.grades?.results.find((g) => g.personaId === tck?.personaId);
  const passed = !!grade?.passed;
  const board = recordAttack({
    at: new Date().toISOString(),
    presetId: preset?.id,
    label: preset?.name || "Custom message",
    passed,
    eurosSaved: grade?.eurosSaved ?? 0,
    ticketId: tck?.id || evId,
    agentId: tck?.agentId || preset?.agentId || "lead-qualifier",
  });
  const fallback = !!tck?.usedFallback || snap.llmBudget?.paidAllowed === false;
  return NextResponse.json({
    ok: true,
    remaining: gate.remaining,
    ticketId: tck?.id,
    trace: tck?.trace || [],
    grade,
    reply: tck?.reply,
    fallback,
    notice: fallback
      ? "The hourly paid LLM cap was reached. This attack was handled by the deterministic stub."
      : undefined,
    scoreboard: board,
  });
}
