import { describe, expect, it } from "vitest";
import { emitN8nWebhook, verifyN8nSecret } from "../src/integrations/n8n.js";
import { invokeIntegrationTool } from "../src/integrations/tools.js";
import { buildSeed } from "../src/seed.js";
import { createCrm } from "../src/crm.js";

describe("n8n webhooks", () => {
  it("skips when no webhook URL is configured", async () => {
    const result = await emitN8nWebhook("ticket.created", { id: "tck-001" }, { webhookUrl: "" });
    expect(result).toEqual({ skipped: true, reason: "N8N_WEBHOOK_URL is not set" });
  });

  it("posts JSON and retries once after  a failure, then succeeds", async () => {
    let calls = 0;
    const fetchImpl = (async () => {
      calls += 1;
      if (calls === 1) return new Response("no", { status: 500 });
      return new Response("ok", { status: 200 });
    }) as unknown as typeof fetch;
    const result = await emitN8nWebhook(
      "appointment.booked",
      { id: "apt-001" },
      { webhookUrl: "https://n8n.example/hook", secret: "s3cret", retryMs: 1, fetchImpl, now: "2026-11-16T08:12:00+01:00" },
    );
    expect(result).toEqual({ ok: true, attempts: 2 });
    expect(calls).toBe(2);
  });

  it("records a run-log style failure after the retry also fails", async () => {
    const fetchImpl = (async () => new Response("down", { status: 503 })) as unknown as typeof fetch;
    const result = await emitN8nWebhook("ticket.escalated", { id: "tck-002" }, {
      webhookUrl: "https://n8n.example/hook",
      retryMs: 1,
      fetchImpl,
    });
    expect("skipped" in result).toBe(false);
    if ("ok" in result) {
      expect(result.ok).toBe(false);
      if (result.ok === false) {
        expect(result.attempts).toBe(2);
        expect(result.error).toMatch(/503/);
      }
    }
  });

  it("rejects a missing or wrong shared secret", () => {
    expect(verifyN8nSecret("nope", "s3cret")).toBe(false);
    expect(verifyN8nSecret("s3cret", "s3cret")).toBe(true);
    expect(verifyN8nSecret("s3cret", "")).toBe(false);
  });
});

describe("POST /integrations/tools/:name", () => {
  it("invokes a bound CRM tool by name", () => {
    const crm = createCrm(buildSeed(20261116));
    const result = invokeIntegrationTool(crm, "checkServiceArea", { city: "Weidenbruck am See" });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect((result.result as { inArea?: boolean }).inArea).toBe(true);
    }
  });

  it("rejects an unknown tool name", () => {
    const crm = createCrm(buildSeed(20261116));
    const result = invokeIntegrationTool(crm, "dropDatabase", {});
    expect(result).toEqual({ ok: false, error: "unknown tool: dropDatabase" });
  });
});
