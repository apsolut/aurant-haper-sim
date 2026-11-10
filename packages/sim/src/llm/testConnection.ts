import type { LlmProviderId } from "../types.js";
import { createProvider } from "./provider.js";

export async function testLlmConnection(
  providerId: LlmProviderId,
): Promise<{ ok: boolean; message: string; latencyMs: number; model?: string }> {
  const started = Date.now();
  if (providerId === "stub") {
    return {
      ok: true,
      message: "Stub provider is always available. No network call was made.",
      latencyMs: Date.now() - started,
      model: "stub",
    };
  }
  const envKey = providerId === "openai" ? "OPENAI_API_KEY" : "ANTHROPIC_API_KEY";
  if (!process.env[envKey]) {
    return {
      ok: false,
      message: `${envKey} is not set on the server. Keys are never accepted from the browser.`,
      latencyMs: Date.now() - started,
    };
  }
  try {
    const provider = await createProvider(providerId);
    const result = await provider.complete({
      messages: [
        { role: "system", content: "You are a connection test. Reply with the single word pong." },
        { role: "user", content: "ping" },
      ],
      tools: [],
    });
    const latencyMs = Date.now() - started;
    const text = (result.content || "").trim();
    return {
      ok: true,
      message: text
        ? `The provider answered (${latencyMs} ms).`
        : `The provider responded without text (${latencyMs} ms).`,
      latencyMs,
      model: provider.model,
    };
  } catch (err) {
    return {
      ok: false,
      message: (err as Error).message || "The provider could not be reached.",
      latencyMs: Date.now() - started,
    };
  }
}

export function llmKeyStatus() {
  return {
    openaiConfigured: Boolean(process.env.OPENAI_API_KEY),
    anthropicConfigured: Boolean(process.env.ANTHROPIC_API_KEY),
    note: "Keys are read only from the server environment and are never stored in the browser.",
  };
}
