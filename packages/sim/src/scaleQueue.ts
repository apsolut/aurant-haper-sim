import fs from "node:fs";
import path from "node:path";
import { dataDir, findRepoRoot } from "./paths.js";
import { berlinStamp, percentile } from "./time.js";
import { randomBytes } from "node:crypto";

export type ScaleJob = {
  id: string;
  enqueuedAt: number;
  startedAt?: number;
  completedAt?: number;
  latencyMs?: number;
  workerId?: string;
};

export type ScaleMeasurement = {
  measuredAt: string;
  measuredAtLabel: string;
  live: true;
  coldStartMs: number;
  firstJobMs?: number;
  machinesRequested: number;
  machinesReady: number;
  jobsEnqueued: number;
  jobsCompleted: number;
  maxQueueDepth: number;
  queueDepth: number;
  throughput: number;
  p95Ms: number;
  medianMs: number;
  note: string;
  machineIds: string[];
  destroyed?: boolean;
  estimatedCents?: number;
};

export type QueueState = {
  token: string;
  jobs: ScaleJob[];
  maxDepth: number;
  startedAt: number;
  depths: { at: number; depth: number }[];
};

const queuePath = () => path.join(dataDir(), "scale-queue.json");
const measureLivePath = () => path.join(dataDir(), "scale-metrics.json");
const measureSeedPath = () => path.join(findRepoRoot(), "seed", "scale-metrics.json");

export function newQueueToken(): string {
  return randomBytes(24).toString("hex");
}

export function loadQueue(): QueueState | null {
  try {
    return JSON.parse(fs.readFileSync(queuePath(), "utf8")) as QueueState;
  } catch {
    return null;
  }
}

function saveQueue(q: QueueState) {
  fs.mkdirSync(dataDir(), { recursive: true });
  fs.writeFileSync(queuePath(), JSON.stringify(q));
}

export function seedQueue(n: number, token: string): QueueState {
  const now = Date.now();
  const jobs: ScaleJob[] = Array.from({ length: n }, (_, i) => ({
    id: `job-${now.toString(36)}-${i}`,
    enqueuedAt: now,
  }));
  const q: QueueState = { token, jobs, maxDepth: n, startedAt: now, depths: [{ at: now, depth: n }] };
  saveQueue(q);
  return q;
}

export function claimJob(token: string, workerId?: string): ScaleJob | null {
  const q = loadQueue();
  if (!q || q.token !== token) return null;
  const job = q.jobs.find((j) => !j.startedAt && !j.completedAt);
  if (!job) return null;
  job.startedAt = Date.now();
  job.workerId = workerId;
  const depth = q.jobs.filter((j) => !j.completedAt).length;
  q.depths.push({ at: Date.now(), depth });
  if (depth > q.maxDepth) q.maxDepth = depth;
  saveQueue(q);
  return job;
}

export function completeJob(token: string, id: string, latencyMs?: number): ScaleJob | null {
  const q = loadQueue();
  if (!q || q.token !== token) return null;
  const job = q.jobs.find((j) => j.id === id);
  if (!job) return null;
  job.completedAt = Date.now();
  job.latencyMs = latencyMs ?? (job.startedAt ? job.completedAt - job.startedAt : 0);
  const depth = q.jobs.filter((j) => !j.completedAt).length;
  q.depths.push({ at: Date.now(), depth });
  saveQueue(q);
  return job;
}

export function queueStats() {
  const q = loadQueue();
  if (!q) {
    return { depth: 0, completed: 0, enqueued: 0, maxDepth: 0, throughput: 0, p95Ms: 0, medianMs: 0, firstJobMs: undefined as number | undefined };
  }
  const completed = q.jobs.filter((j) => j.completedAt);
  const pending = q.jobs.filter((j) => !j.completedAt);
  const lats = completed.map((j) => j.latencyMs || 0).filter((n) => n >= 0);
  const elapsedSec = Math.max(0.001, (Date.now() - q.startedAt) / 1000);
  const first = completed.map((j) => j.completedAt!).sort((a, b) => a - b)[0];
  return {
    depth: pending.length,
    completed: completed.length,
    enqueued: q.jobs.length,
    maxDepth: q.maxDepth,
    throughput: Math.round((completed.length / elapsedSec) * 100) / 100,
    p95Ms: percentile(lats, 95),
    medianMs: percentile(lats, 50),
    firstJobMs: first ? first - q.startedAt : undefined,
  };
}

export function loadScaleMeasurement(): ScaleMeasurement | null {
  for (const file of [measureLivePath(), measureSeedPath()]) {
    try {
      if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8")) as ScaleMeasurement;
    } catch {
      /* */
    }
  }
  return null;
}

export function saveScaleMeasurement(m: ScaleMeasurement) {
  fs.mkdirSync(dataDir(), { recursive: true });
  fs.writeFileSync(measureLivePath(), JSON.stringify(m, null, 2));
  return m;
}

export function buildScaleMeasurement(partial: Omit<ScaleMeasurement, "measuredAt" | "measuredAtLabel" | "live">): ScaleMeasurement {
  return {
    ...partial,
    live: true,
    measuredAt: new Date().toISOString(),
    measuredAtLabel: berlinStamp(),
  };
}
