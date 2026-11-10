import { llmKeyStatus, openaiModel, testLlmConnection, type LlmProviderId } from "@aurant-haper/sim";
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ ...llmKeyStatus(), openaiModel: openaiModel() });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { providerId?: LlmProviderId };
  const providerId = body.providerId || "stub";
  // Never accept or persist an API key from the request body.
  if ("apiKey" in (body as object) || "key" in (body as object)) {
    return NextResponse.json(
      { ok: false, message: "API keys are not accepted from the browser. Set OPENAI_API_KEY or ANTHROPIC_API_KEY on the server." },
      { status: 400 },
    );
  }
  const result = await testLlmConnection(providerId);
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
