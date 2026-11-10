export type N8nEventName = "ticket.created" | "appointment.booked" | "ticket.escalated";

export type N8nEmitResult =
  | { skipped: true; reason: string }
  | { ok: true; attempts: number }
  | { ok: false; attempts: number; error: string };

const DEFAULT_RETRY_MS = 5_000;

export async function emitN8nWebhook(
  event: N8nEventName,
  payload: unknown,
  opts?: { fetchImpl?: typeof fetch; webhookUrl?: string; secret?: string; retryMs?: number; now?: string },
): Promise<N8nEmitResult> {
  const url = opts?.webhookUrl ?? process.env.N8N_WEBHOOK_URL ?? "";
  if (!url) return { skipped: true, reason: "N8N_WEBHOOK_URL is not set" };
  const body = JSON.stringify({
    event,
    payload,
    at: opts?.now ?? new Date().toISOString(),
  });
  const secret = opts?.secret ?? process.env.N8N_SECRET ?? "";
  const retryMs = opts?.retryMs ?? Number(process.env.N8N_RETRY_MS ?? DEFAULT_RETRY_MS);
  const doFetch = opts?.fetchImpl ?? fetch;

  const send = async () => {
    const res = await doFetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(secret ? { "X-N8N-Secret": secret } : {}),
      },
      body,
    });
    if (!res.ok) {
      throw new Error(`n8n webhook ${res.status}`);
    }
  };

  try {
    await send();
    return { ok: true, attempts: 1 };
  } catch (first) {
    await new Promise((r) => setTimeout(r, retryMs));
    try {
      await send();
      return { ok: true, attempts: 2 };
    } catch (second) {
      const error = (second as Error).message || String(second);
      console.warn("[n8n] webhook failed after retry:", event, error, "(first:", (first as Error).message, ")");
      return { ok: false, attempts: 2, error };
    }
  }
}

export function verifyN8nSecret(header: string | null | undefined, expected = process.env.N8N_SECRET ?? ""): boolean {
  if (!expected) return false;
  return header === expected;
}
