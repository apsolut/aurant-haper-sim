/**
 * Short-lived Fly worker: drains the control-plane load-test queue, then exits.
 * Hash work only — no LLM calls, no secrets other than the short-lived queue token.
 */
const base = process.env.QUEUE_URL || "https://aurant-haper-sim.fly.dev";
const token = process.env.QUEUE_TOKEN || "";
const workerId = process.env.FLY_MACHINE_ID || process.env.FLY_ALLOC_ID || "worker";

if (!token) {
  console.error("swarm-worker: no QUEUE_TOKEN, exiting");
  process.exit(1);
}

function hashWork() {
  let x = 0;
  for (let i = 0; i < 400000; i++) x = (x + i * 17) % 1000000007;
  return x;
}

async function once() {
  const res = await fetch(`${base}/api/control/queue`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-queue-token": token },
    body: JSON.stringify({ action: "claim", workerId }),
  });
  if (!res.ok) return "forbidden";
  const json = await res.json();
  if (!json.job) return "empty";
  const t0 = Date.now();
  hashWork();
  const latencyMs = Date.now() - t0;
  await fetch(`${base}/api/control/queue`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-queue-token": token },
    body: JSON.stringify({ action: "complete", id: json.job.id, latencyMs, workerId }),
  });
  return "ok";
}

const deadline = Date.now() + 8 * 60 * 1000;
let idle = 0;
while (Date.now() < deadline) {
  try {
    const r = await once();
    if (r === "forbidden") break;
    if (r === "empty") {
      idle += 1;
      if (idle >= 8) break;
      await new Promise((res) => setTimeout(res, 500));
    } else {
      idle = 0;
    }
  } catch {
    await new Promise((res) => setTimeout(res, 800));
  }
}
console.log("swarm-worker done", workerId);
