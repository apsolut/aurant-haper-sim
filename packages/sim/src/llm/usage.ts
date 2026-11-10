export type UsageSnapshot = {
  calls: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  model: string;
  estimatedUsd: number;
};

const RATES: Record<string, { in: number; out: number }> = {
  // USD per 1M tokens, approximate public list prices.
  "gpt-4o-mini": { in: 0.15, out: 0.6 },
  "gpt-4.1-mini": { in: 0.4, out: 1.6 },
  "gpt-4.1-nano": { in: 0.1, out: 0.4 },
  "gpt-4.1": { in: 2.0, out: 8.0 },
  "gpt-5-mini": { in: 0.25, out: 2.0 },
  "gpt-5.4-mini": { in: 0.25, out: 2.0 },
};

let calls = 0;
let promptTokens = 0;
let completionTokens = 0;
let lastModel = "";

export function recordUsage(model: string, usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number }) {
  calls += 1;
  lastModel = model || lastModel;
  promptTokens += usage?.prompt_tokens ?? 0;
  completionTokens += usage?.completion_tokens ?? 0;
}

export function resetUsage() {
  calls = 0;
  promptTokens = 0;
  completionTokens = 0;
  lastModel = "";
}

export function estimateUsd(model: string, prompt: number, completion: number): number {
  const key = Object.keys(RATES).find((k) => model.startsWith(k)) || "gpt-4.1-mini";
  const r = RATES[key]!;
  return (prompt * r.in + completion * r.out) / 1_000_000;
}

export function usageSnapshot(): UsageSnapshot {
  return {
    calls,
    promptTokens,
    completionTokens,
    totalTokens: promptTokens + completionTokens,
    model: lastModel,
    estimatedUsd: Number(estimateUsd(lastModel || "gpt-4.1-mini", promptTokens, completionTokens).toFixed(4)),
  };
}
