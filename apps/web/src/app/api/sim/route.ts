import { getRuntime, type SimSpeed } from "@aurant-haper/sim";
import { postWorker, usesExternalClock } from "@/lib/backend";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json()) as {
    action: string;
    speed?: SimSpeed;
    seed?: number;
    scenarios?: string;
    injectId?: string;
    enabled?: boolean;
    providerId?: string;
    agentId?: string;
  };
  if (usesExternalClock()) {
    const { status, json } = await postWorker("/sim", body);
    return NextResponse.json(json, { status });
  }
  const rt = getRuntime();
  switch (body.action) {
    case "play":
      rt.play();
      break;
    case "pause":
      rt.pause();
      break;
    case "speed":
      if (body.speed) rt.setSpeed(body.speed);
      break;
    case "reset":
      rt.reset(body.seed ?? rt.seedValue, body.scenarios ?? rt.scenarioSpec);
      break;
    case "jump":
      rt.jumpToNextEvent();
      break;
    case "inject":
      if (!body.injectId) return NextResponse.json({ error: "injectId required" }, { status: 400 });
      rt.inject(body.injectId);
      break;
    case "runToEnd":
      await rt.runToEnd();
      break;
    case "setAgent":
      if (body.agentId) rt.setAgentEnabled(body.agentId, body.enabled !== false);
      else {
        rt.agentEnabled = body.enabled !== false;
        rt.setAgentEnabled("lead-qualifier", rt.agentEnabled);
      }
      break;
    case "setProvider":
      rt.providerId = (body.providerId as typeof rt.providerId) || "stub";
      break;
    default:
      return NextResponse.json({ error: "unknown action" }, { status: 400 });
  }
  return NextResponse.json(rt.snapshot());
}
