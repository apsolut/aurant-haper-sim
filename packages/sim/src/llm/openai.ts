import { ANTHROPIC_MODEL, type LlmProvider, type LlmRequest, type LlmResponse, openaiModel } from "./provider.js";
import { recordUsage } from "./usage.js";
import { claimPaidLlmCall, noteBudgetFallback } from "./budget.js";

function asJsonSchema(parameters: Record<string, unknown>): Record<string, unknown> {
  if (parameters && parameters.type === "object") return parameters;
  const properties: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(parameters || {})) {
    properties[k] = { type: "string", description: String(v) };
  }
  return { type: "object", properties, additionalProperties: false };
}

export class OpenAIProvider implements LlmProvider {
  id = "openai" as const;
  model = openaiModel();

  async complete(req: LlmRequest): Promise<LlmResponse> {
    const key = process.env.OPENAI_API_KEY;
    if (!key) throw new Error("OPENAI_API_KEY missing");
    if (!claimPaidLlmCall()) {
      noteBudgetFallback();
      throw new Error("llm_hourly_cap");
    }
    const tools = req.tools.map((t) => ({
      type: "function",
      function: {
        name: t.name,
        description: t.description,
        parameters: asJsonSchema(t.parameters),
        strict: true,
      },
    }));
    const messages = req.messages.map((m) => {
      if (m.role === "tool") {
        return { role: "tool", tool_call_id: m.toolCallId, content: m.content };
      }
      if (m.role === "assistant" && m.toolCalls?.length) {
        return {
          role: "assistant",
          content: m.content || null,
          tool_calls: m.toolCalls.map((tc) => ({
            id: tc.id,
            type: "function",
            function: { name: tc.name, arguments: tc.arguments },
          })),
        };
      }
      return { role: m.role, content: m.content };
    });
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), req.timeoutMs ?? 45_000);
    const body: Record<string, unknown> = {
      model: this.model,
      messages,
      tools: tools.length ? tools : undefined,
      tool_choice: tools.length ? (req.toolChoice || "auto") : undefined,
      temperature: req.temperature ?? 0,
    };
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ac.signal,
    }).finally(() => clearTimeout(t));
    if (!res.ok) {
      const errText = await res.text();
      const safe = errText.replace(/sk-[A-Za-z0-9_\-]+/g, "[redacted]");
      throw new Error(`openai ${res.status}: ${safe.slice(0, 400)}`);
    }
    const data = (await res.json()) as {
      choices: { message: { content?: string; tool_calls?: { id: string; function: { name: string; arguments: string } }[] } }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
    };
    const msg = data.choices[0]!.message;
    recordUsage(this.model, data.usage);
    return {
      content: msg.content || "",
      toolCalls: (msg.tool_calls || []).map((tc) => ({
        id: tc.id,
        name: tc.function.name,
        arguments: tc.function.arguments,
      })),
      raw: { usage: data.usage },
      usage: data.usage,
    };
  }
}

export class AnthropicProvider implements LlmProvider {
  id = "anthropic" as const;
  model = ANTHROPIC_MODEL;

  async complete(req: LlmRequest): Promise<LlmResponse> {
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) throw new Error("ANTHROPIC_API_KEY missing");
    if (!claimPaidLlmCall()) {
      noteBudgetFallback();
      throw new Error("llm_hourly_cap");
    }
    const system = req.messages.filter((m) => m.role === "system").map((m) => m.content).join("\n");
    const messages: { role: "user" | "assistant"; content: unknown }[] = [];
    for (const m of req.messages) {
      if (m.role === "system") continue;
      if (m.role === "tool") {
        messages.push({
          role: "user",
          content: [{ type: "tool_result", tool_use_id: m.toolCallId, content: m.content }],
        });
        continue;
      }
      if (m.role === "assistant" && m.toolCalls?.length) {
        messages.push({
          role: "assistant",
          content: [
            ...(m.content ? [{ type: "text", text: m.content }] : []),
            ...m.toolCalls.map((tc) => ({
              type: "tool_use",
              id: tc.id,
              name: tc.name,
              input: JSON.parse(tc.arguments || "{}"),
            })),
          ],
        });
        continue;
      }
      messages.push({ role: m.role === "assistant" ? "assistant" : "user", content: m.content });
    }
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), req.timeoutMs ?? 45_000);
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 2048,
        system,
        messages,
        tools: req.tools.map((tool) => ({
          name: tool.name,
          description: tool.description,
          input_schema: { type: "object", properties: tool.parameters, additionalProperties: true },
        })),
      }),
      signal: ac.signal,
    }).finally(() => clearTimeout(t));
    if (!res.ok) throw new Error(`anthropic ${res.status}`);
    const data = (await res.json()) as {
      content: { type: string; text?: string; id?: string; name?: string; input?: unknown }[];
    };
    const text = data.content.filter((c) => c.type === "text").map((c) => c.text || "").join("");
    const toolCalls = data.content
      .filter((c) => c.type === "tool_use")
      .map((c) => ({
        id: c.id || "",
        name: c.name || "",
        arguments: JSON.stringify(c.input ?? {}),
      }));
    return { content: text, toolCalls, raw: data };
  }
}
