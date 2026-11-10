import { afterEach, describe, expect, it } from "vitest";
import {
  claimPaidLlmCall,
  llmBudgetStatus,
  maxCallsPerHour,
  resetLlmBudget,
  shouldUsePaidLlm,
} from "../src/llm/budget.js";

const hadMax = process.env.LLM_MAX_CALLS_PER_HOUR;
const hadNode = process.env.NODE_ENV;

afterEach(() => {
  resetLlmBudget();
  if (hadMax === undefined) delete process.env.LLM_MAX_CALLS_PER_HOUR;
  else process.env.LLM_MAX_CALLS_PER_HOUR = hadMax;
  if (hadNode === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = hadNode;
});

describe("llm hourly budget", () => {
  it("is unlimited outside production when the env is unset", () => {
    delete process.env.LLM_MAX_CALLS_PER_HOUR;
    process.env.NODE_ENV = "test";
    expect(maxCallsPerHour()).toBeNull();
    expect(shouldUsePaidLlm()).toBe(true);
  });

  it("defaults to 40 calls per hour in production", () => {
    delete process.env.LLM_MAX_CALLS_PER_HOUR;
    process.env.NODE_ENV = "production";
    expect(maxCallsPerHour()).toBe(40);
  });

  it("falls back to the stub once the cap is claimed", () => {
    process.env.LLM_MAX_CALLS_PER_HOUR = "2";
    process.env.NODE_ENV = "production";
    expect(claimPaidLlmCall()).toBe(true);
    expect(claimPaidLlmCall()).toBe(true);
    expect(claimPaidLlmCall()).toBe(false);
    expect(shouldUsePaidLlm()).toBe(false);
    expect(llmBudgetStatus()).toMatchObject({ maxCallsPerHour: 2, paidCallsInLastHour: 2, paidAllowed: false });
  });

  it("treats a cap of 0 as always-stub", () => {
    process.env.LLM_MAX_CALLS_PER_HOUR = "0";
    expect(shouldUsePaidLlm()).toBe(false);
    expect(claimPaidLlmCall()).toBe(false);
  });
});
