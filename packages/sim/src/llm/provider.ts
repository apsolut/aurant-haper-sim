export interface LlmToolDef {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface LlmMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  toolCallId?: string;
  toolCalls?: { id: string; name: string; arguments: string }[];
}

export interface LlmRequest {
  messages: LlmMessage[];
  tools: LlmToolDef[];
  timeoutMs?: number;
  temperature?: number;
  toolChoice?: "auto" | "none" | "required";
}

export interface LlmResponse {
  content: string;
  toolCalls: { id: string; name: string; arguments: string }[];
  raw?: unknown;
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
}

export interface LlmProvider {
  id: "stub" | "openai" | "anthropic";
  model: string;
  complete(req: LlmRequest): Promise<LlmResponse>;
}

export class MissingKeyError extends Error {
  constructor(provider: string) {
    super(`LLM_PROVIDER=${provider} requires an API key, and none was set. No silent fallback.`);
    this.name = "MissingKeyError";
  }
}

export function resolveProviderId(): "stub" | "openai" | "anthropic" {
  const raw = (process.env.LLM_PROVIDER || "").toLowerCase();
  if (raw === "openai" || raw === "anthropic" || raw === "stub") return raw;
  if (process.env.USE_LLM === "1") {
    if (process.env.OPENAI_API_KEY) return "openai";
    if (process.env.ANTHROPIC_API_KEY) return "anthropic";
    return "stub";
  }
  return "stub";
}

export function assertProviderConfig(id: "stub" | "openai" | "anthropic") {
  if (id === "openai" && !process.env.OPENAI_API_KEY) throw new MissingKeyError("openai");
  if (id === "anthropic" && !process.env.ANTHROPIC_API_KEY) throw new MissingKeyError("anthropic");
}

export function openaiModel(): string {
  return process.env.OPENAI_MODEL || "gpt-4.1-mini";
}

/** Resolved at import time for simple callers; prefer openaiModel() so env changes apply. */
export const OPENAI_MODEL = openaiModel();

export const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5";

export async function createProvider(id: "stub" | "openai" | "anthropic"): Promise<LlmProvider> {
  assertProviderConfig(id);
  if (id === "openai") {
    const { OpenAIProvider } = await import("./openai.js");
    return new OpenAIProvider();
  }
  if (id === "anthropic") {
    const { AnthropicProvider } = await import("./openai.js");
    return new AnthropicProvider();
  }
  throw new Error("Stub has no network provider.");
}
