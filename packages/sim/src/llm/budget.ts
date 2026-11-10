/**
 * Caps paid LLM calls in a rolling one-hour window so a 24/7 public demo
 * cannot burn an unbounded OpenAI/Anthropic bill. When the cap is hit the
 * agent falls back to the deterministic stub for new tickets.
 *
 * LLM_MAX_CALLS_PER_HOUR:
 *   unset + NODE_ENV=production → 40
 *   unset otherwise             → unlimited (local / eval)
 *   "0"                         → never use a paid provider
 *   a positive integer          → that many paid complete() calls per hour
 *
 * State lives on globalThis so Next.js instrumentation and API routes share
 * one cap even if the module is evaluated twice in the same process.
 */
const HOUR_MS = 60 * 60 * 1000;
const PRODUCTION_DEFAULT = 40;

type BudgetState = { windowStarts: number[]; fallbacks: number; warned: boolean };
type BudgetGlobal = typeof globalThis & { __AURANT_LLM_BUDGET?: BudgetState };

function state(): BudgetState {
  const g = globalThis as BudgetGlobal;
  if (!g.__AURANT_LLM_BUDGET) {
    g.__AURANT_LLM_BUDGET = { windowStarts: [], fallbacks: 0, warned: false };
  }
  return g.__AURANT_LLM_BUDGET;
}

export function maxCallsPerHour(): number | null {
  const raw = process.env.LLM_MAX_CALLS_PER_HOUR;
  if (raw === undefined || raw === "") {
    if (process.env.NODE_ENV === "production") return PRODUCTION_DEFAULT;
    return null;
  }
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return PRODUCTION_DEFAULT;
  return n;
}

function prune(now = Date.now()) {
  const cutoff = now - HOUR_MS;
  const windowStarts = state().windowStarts;
  while (windowStarts.length && windowStarts[0]! < cutoff) windowStarts.shift();
}

export function paidCallsInLastHour(): number {
  prune();
  return state().windowStarts.length;
}

export function shouldUsePaidLlm(): boolean {
  const max = maxCallsPerHour();
  if (max === null) return true;
  if (max === 0) return false;
  return paidCallsInLastHour() < max;
}

/** Reserve one paid complete() slot. Returns false when the cap is reached. */
export function claimPaidLlmCall(): boolean {
  if (!shouldUsePaidLlm()) return false;
  state().windowStarts.push(Date.now());
  return true;
}

export function noteBudgetFallback() {
  const s = state();
  s.fallbacks += 1;
  if (!s.warned) {
    s.warned = true;
    const max = maxCallsPerHour();
    console.warn(
      `[llm] hourly cap reached (${paidCallsInLastHour()}/${max ?? "unlimited"} paid calls). Falling back to the stub provider until the window frees a slot.`,
    );
  }
}

export function llmBudgetStatus() {
  const max = maxCallsPerHour();
  const s = state();
  return {
    maxCallsPerHour: max,
    paidCallsInLastHour: paidCallsInLastHour(),
    fallbacks: s.fallbacks,
    paidAllowed: shouldUsePaidLlm(),
  };
}

/** Test helper. */
export function resetLlmBudget() {
  const s = state();
  s.windowStarts.splice(0, s.windowStarts.length);
  s.fallbacks = 0;
  s.warned = false;
}
