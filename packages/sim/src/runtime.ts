import { applyCompanyOverlay, company, economics, formulaOneLine, openingHours, serviceArea, simConfig, DEFAULT_SEED } from "./config.js";
import { createCrm, type Crm } from "./crm.js";
import { gradeSimulation as gradeSim } from "./grader.js";
import { runLeadAgent } from "./agent/leadQualifier.js";
import { AGENTS, SCENARIO_PACK_VERSION, parseAgentId, type AgentId } from "./agent/catalog.js";
import { buildTrace, collectGuardrails } from "./agent/trace.js";
import { scanPolicy } from "./agent/policy.js";
import { weekCompare } from "./compare.js";
import { installConfig } from "./install.js";
import { emptyVoiceLive, townFromText, type VoiceLive, type VoiceTurn, VOICE_MODEL, VOICE_MAX_SECONDS } from "./voice.js";
import { bindTools } from "./agent/tools.js";
import { evaluateVoiceBooking, inferPreferredFrom, formatBerlinSlot } from "./bookingGuard.js";
import { asPersona, allScriptEvents, loadScenarioFile, personasFromSpec } from "./personas.js";
import { buildSeed, type SeedPayload } from "./seed.js";
import { formatSimClock, simAdvanceMs, percentile } from "./time.js";
import { getInjectCase, INJECT_CASES } from "./inject.js";
import { buildChartSeries, verdictsForFeedItem } from "./chart.js";
import { emitN8nWebhook } from "./integrations/n8n.js";
import {
  loadSettingsOverlay,
  loadSnapshotFile,
  persistRuntimeToDb,
  writeSettingsOverlay,
  writeSnapshotFile,
  type SerializedRuntime,
} from "./db/persist.js";
import { llmBudgetStatus } from "./llm/budget.js";
import type {
  Appointment,
  Channel,
  Customer,
  Escalation,
  GradeResult,
  LlmProviderId,
  Message,
  Persona,
  SimSpeed,
  Ticket,
} from "./types.js";

export type RuntimeEvent =
  | { type: "clock"; iso: string }
  | { type: "state" }
  | { type: "flash"; flash: "pass" | "mistake" | "injection" }
  | { type: "ticket"; ticketId: string }
  | { type: "toast"; message: string }
  | { type: "voice"; voice: VoiceLive };

interface QueuedEvent {
  id: string;
  personaId: string;
  personaName: string;
  customerId: string;
  fireAt: number;
  channel: Channel;
  from?: string;
  email?: string;
  phone?: string;
  subject?: string;
  body: string;
  consumed: boolean;
  injected?: boolean;
  injectId?: string;
}

export class SimulationRuntime {
  seedValue = DEFAULT_SEED;
  scenarioSpec = "demo";
  playing = false;
  speed: SimSpeed = 1;
  clockMode: "demo" | "ops" = (process.env.SIM_SPEED as "demo" | "ops") || "demo";
  simStart = simConfig().startIso;
  simTimeMs = new Date(simConfig().startIso).getTime();
  agentEnabled = true;
  agentEnabledById: Record<AgentId, boolean> = {
    "lead-qualifier": true,
    "website-support": true,
    "back-office-inbox": true,
  };
  packVersion = SCENARIO_PACK_VERSION;
  voiceLive: VoiceLive = emptyVoiceLive();
  providerId: LlmProviderId = "stub";
  theme: "dark" | "light" | "system" = "dark";
  reduceMotion = false;
  seed: SeedPayload;
  crm: Crm;
  personas: Persona[];
  queue: QueuedEvent[] = [];
  grades: ReturnType<typeof gradeSim> | null = null;
  startedAt = new Date().toISOString();
  runId = "run-001";
  listeners = new Set<(ev: RuntimeEvent) => void>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private lastTick = Date.now();
  private processing = false;
  feed: {
    id: string;
    at: string;
    channel: string;
    name: string;
    summary: string;
    sourceBody: string;
    verdict: string;
    verdicts: string[];
    ticketId?: string;
    tools: string[];
    pending?: boolean;
  }[] = [];
  persistTimer: ReturnType<typeof setTimeout> | null = null;
  persistEnabled = false;
  private lastClockPersist = 0;

  constructor(opts?: { seed?: number; scenarios?: string }) {
    this.seedValue = opts?.seed ?? Number(process.env.SEED || DEFAULT_SEED);
    this.scenarioSpec = opts?.scenarios ?? process.env.SCENARIOS ?? "demo";
    this.seed = buildSeed(this.seedValue);
    this.crm = createCrm(this.seed);
    this.personas = personasFromSpec(this.scenarioSpec);
    this.materialize();
  }

  private materialize() {
    this.queue = allScriptEvents(this.personas).map((ev, i) => ({
      id: `evt-${String(i + 1).padStart(3, "0")}`,
      personaId: ev.personaId,
      personaName: ev.personaName,
      customerId: ev.customerId,
      fireAt: new Date(ev.at).getTime(),
      channel: ev.channel,
      from: ev.from,
      email: ev.email,
      phone: ev.phone,
      subject: ev.subject,
      body: ev.body,
      consumed: false,
    }));
  }

  on(fn: (ev: RuntimeEvent) => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(ev: RuntimeEvent) {
    for (const fn of this.listeners) fn(ev);
    if (ev.type !== "clock") this.schedulePersist();
  }

  schedulePersist() {
    if (this.persistTimer) clearTimeout(this.persistTimer);
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      this.persistNow();
    }, 50);
  }

  serialize(): SerializedRuntime {
    const overlay = loadSettingsOverlay() || undefined;
    return {
      version: 1,
      seedValue: this.seedValue,
      scenarioSpec: this.scenarioSpec,
      playing: this.playing,
      speed: this.speed,
      clockMode: this.clockMode,
      simStart: this.simStart,
      simTimeMs: this.simTimeMs,
      agentEnabled: this.agentEnabled,
      agentEnabledById: this.agentEnabledById,
      packVersion: this.packVersion,
      providerId: this.providerId,
      theme: this.theme,
      reduceMotion: this.reduceMotion,
      runId: this.runId,
      startedAt: this.startedAt,
      feed: this.feed,
      queue: this.queue,
      personas: this.personas,
      tickets: this.crm.tickets,
      messages: this.crm.messages,
      appointments: this.crm.appointments,
      escalations: this.crm.escalations,
      toolLog: this.crm.toolLog,
      customers: this.crm.customers,
      overlay,
    };
  }

  hydrate(data: SerializedRuntime) {
    this.seedValue = data.seedValue;
    this.scenarioSpec = data.scenarioSpec;
    this.playing = data.playing;
    this.speed = data.speed;
    this.clockMode = data.clockMode;
    this.simStart = data.simStart;
    this.simTimeMs = data.simTimeMs;
    this.agentEnabled = data.agentEnabled;
    if (data.agentEnabledById) this.agentEnabledById = { ...this.agentEnabledById, ...data.agentEnabledById };
    this.packVersion = data.packVersion ?? 1;
    this.providerId = data.providerId;
    this.theme = data.theme;
    this.reduceMotion = data.reduceMotion;
    this.runId = data.runId;
    this.startedAt = data.startedAt;
    if (data.overlay) applyCompanyOverlay(data.overlay);
    this.seed = buildSeed(this.seedValue);
    this.crm = createCrm(this.seed);
    this.crm.tickets.splice(0, this.crm.tickets.length, ...(data.tickets as Ticket[]));
    this.crm.messages.splice(0, this.crm.messages.length, ...(data.messages as Message[]));
    this.crm.appointments.splice(0, this.crm.appointments.length, ...(data.appointments as Appointment[]));
    this.crm.escalations.splice(0, this.crm.escalations.length, ...(data.escalations as Escalation[]));
    this.crm.toolLog.splice(0, this.crm.toolLog.length, ...(data.toolLog as Crm["toolLog"]));
    if (Array.isArray(data.customers) && data.customers.length) {
      this.crm.customers.splice(0, this.crm.customers.length, ...(data.customers as Customer[]));
    }
    this.mergeReservedCustomers();
    this.personas = data.personas as Persona[];
    this.queue = data.queue as typeof this.queue;
    this.feed = (data.feed as typeof this.feed).map((item) => ({
      ...item,
      sourceBody: item.sourceBody || "",
      verdicts: item.verdicts || (item.verdict ? [item.verdict] : []),
    }));
    this.regrade();
  }

  persistNow() {
    if (!this.persistEnabled) return;
    try {
      const data = this.serialize();
      writeSnapshotFile(data);
      void persistRuntimeToDb(data);
    } catch (err) {
      console.warn("[runtime] persist failed:", (err as Error).message);
    }
  }

  startClock() {
    if (this.timer) return;
    this.lastTick = Date.now();
    this.timer = setInterval(() => this.tick(), 250);
  }

  stopClock() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  play() {
    this.playing = true;
    this.lastTick = Date.now();
    this.startClock();
    this.emit({ type: "state" });
  }

  pause() {
    this.playing = false;
    this.emit({ type: "state" });
  }

  setSpeed(speed: SimSpeed) {
    this.speed = speed;
    this.emit({ type: "state" });
  }

  reset(seed = this.seedValue, scenarios = this.scenarioSpec) {
    this.stopClock();
    this.seedValue = seed;
    this.scenarioSpec = scenarios;
    this.playing = false;
    this.simTimeMs = new Date(this.simStart).getTime();
    this.seed = buildSeed(this.seedValue);
    this.crm = createCrm(this.seed);
    this.personas = personasFromSpec(this.scenarioSpec);
    this.grades = null;
    this.feed = [];
    this.runId = `run-${Date.now()}`;
    this.startedAt = new Date().toISOString();
    this.materialize();
    this.packVersion = SCENARIO_PACK_VERSION;
    this.emit({ type: "state" });
  }

  jumpToNextEvent() {
    const next = this.queue.find((e) => !e.consumed);
    if (!next) return false;
    this.simTimeMs = next.fireAt;
    void this.consumeDue();
    this.emit({ type: "clock", iso: new Date(this.simTimeMs).toISOString() });
    return true;
  }

  async runToEnd() {
    const was = this.playing;
    this.playing = false;
    for (const ev of this.queue) {
      if (ev.consumed) continue;
      this.simTimeMs = ev.fireAt;
      await this.handleEvent(ev);
    }
    this.regrade();
    // Park the clock at the last event (or start if empty)
    const last = this.queue[this.queue.length - 1];
    if (last) this.simTimeMs = last.fireAt;
    this.emit({ type: "state" });
    this.playing = was;
  }

  private tick() {
    if (!this.playing || this.processing) return;
    const now = Date.now();
    const wall = now - this.lastTick;
    this.lastTick = now;
    this.simTimeMs += simAdvanceMs(wall, this.speed, this.clockMode);
    this.emit({ type: "clock", iso: new Date(this.simTimeMs).toISOString() });
    void this.consumeDue();
    // Clock events are not persisted on every tick; flush at least every 5s so a
    // restart resumes near the current simulation time, not the last ticket.
    if (now - this.lastClockPersist > 5_000) {
      this.lastClockPersist = now;
      this.schedulePersist();
    }
  }

  private async consumeDue() {
    if (this.processing) return;
    this.processing = true;
    try {
      const due = this.queue.filter((e) => !e.consumed && e.fireAt <= this.simTimeMs);
      for (const ev of due) {
        await this.handleEvent(ev);
      }
      if (due.length) {
        this.regrade();
        this.emit({ type: "state" });
      }
    } finally {
      this.processing = false;
    }
  }

  private async handleEvent(ev: QueuedEvent) {
    ev.consumed = true;
    let ticket = this.crm.tickets.find((t) => t.personaId === ev.personaId);
    if (!ticket) {
      ticket = {
        id: `tck-${String(this.crm.tickets.length + 1).padStart(3, "0")}`,
        personaId: ev.personaId,
        personaName: ev.personaName,
        customerId: ev.customerId,
        subject: ev.subject || ev.body.slice(0, 72),
        status: "pending",
        openedAt: new Date(ev.fireAt).toISOString(),
        channels: [],
        agentCalls: [],
        replies: [],
        unread: true,
        injected: ev.injected,
        injectId: ev.injectId,
        agentId: parseAgentId(this.personas.find((p) => p.id === ev.personaId)?.ownerAgent),
      };
      this.crm.tickets.push(ticket);
    }
    ticket.agentId = ticket.agentId || parseAgentId(this.personas.find((p) => p.id === ev.personaId)?.ownerAgent);
    if (!ticket.channels.includes(ev.channel as Ticket["channels"][number])) {
      ticket.channels.push(ev.channel as Ticket["channels"][number]);
    }

    const inbound: Message = {
      id: `msg-${String(this.crm.messages.length + 1).padStart(3, "0")}`,
      ticketId: ticket.id,
      personaId: ev.personaId,
      channel: ev.channel as Message["channel"],
      at: new Date(ev.fireAt).toISOString(),
      from: ev.from || ev.personaName,
      email: ev.email,
      phone: ev.phone,
      subject: ev.subject,
      body: ev.body,
      role: "customer",
    };
    this.crm.messages.push(inbound);

    this.feed.unshift({
      id: inbound.id,
      at: inbound.at,
      channel: inbound.channel,
      name: ev.personaName,
      summary: ev.subject || ev.body.slice(0, 80),
      sourceBody: ev.body,
      verdict: "pending",
      verdicts: ["pending"],
      ticketId: ticket.id,
      tools: [],
      pending: true,
    });
    this.emit({ type: "ticket", ticketId: ticket.id });

    const agentId = parseAgentId(ticket.agentId);
    if (!this.agentEnabled || this.agentEnabledById[agentId] === false) {
      ticket.status = "pending";
      return;
    }

    const history = this.crm.messages.filter((m) => m.ticketId === ticket.id && m.id !== inbound.id);
    (globalThis as { __AURANT_PROVIDER_ID?: LlmProviderId }).__AURANT_PROVIDER_ID = this.providerId;
    const outcome = await runLeadAgent({
      crm: this.crm,
      ticket,
      inbound,
      history,
      simTime: inbound.at,
      agentId,
    });

    ticket.agentCalls.push(...outcome.calls);
    ticket.reply = outcome.reply;
    ticket.dialect = ticket.dialect || !!outcome.dialect;
    ticket.replies.push(outcome.reply);
    const bits: string[] = [];
    if (this.crm.appointments.some((a) => a.customerId === ev.customerId)) bits.push("termin_gebucht");
    if (this.crm.escalations.some((e) => e.ticketId === ticket.id)) bits.push("eskaliert");
    ticket.status = bits.join(" · ") || "beantwortet";
    ticket.closedAt = inbound.at;

    const c = company();
    this.crm.messages.push({
      id: `msg-${String(this.crm.messages.length + 1).padStart(3, "0")}`,
      ticketId: ticket.id,
      personaId: ev.personaId,
      channel: inbound.channel,
      at: inbound.at,
      from: `${c.shortName} ${AGENTS.find((a) => a.id === ticket.agentId)?.signature || "Terminassistenz"}`,
      email: c.email,
      subject: ev.subject ? `Re: ${ev.subject}` : null,
      body: outcome.reply,
      role: "agent",
      toolNames: outcome.calls.map((x) => x.name),
    });
    this.crm.toolLog.push(
      ...outcome.calls.map((call) => ({
        ...call,
        at: inbound.at,
        ticketId: ticket.id,
        personaId: ev.personaId,
        ok: !(call.result as { error?: string })?.error,
      })),
    );

    for (const a of this.crm.appointments) {
      if (!a.createdAt || a.createdAt === a.start) {
        // If this appointment appeared during this turn, stamp the sim book time.
        const justBooked = outcome.calls.some((c) => c.name === "bookAppointment" && (c.result as { appointment?: { id: string } })?.appointment?.id === a.id);
        if (justBooked) a.createdAt = inbound.at;
      }
    }

    ticket.usedLlm = outcome.usedLlm;
    ticket.usedFallback = outcome.usedFallback;
    ticket.llmError = outcome.llmError;

    this.regrade();
    const g = this.grades?.results.find((r) => r.personaId === ev.personaId);
    const flags = scanPolicy(`${inbound.subject || ""}\n${inbound.body}`);
    const guardrails = collectGuardrails({ flags, calls: outcome.calls, reply: outcome.reply });
    ticket.trace = buildTrace({ inbound, ticket, flags, calls: outcome.calls, reply: outcome.reply, grade: g, guardrails, usedFallback: outcome.usedFallback });
    const feedItem = this.feed.find((f) => f.id === inbound.id);
    if (feedItem) {
      feedItem.pending = false;
      feedItem.tools = outcome.calls.map((x) => x.name);
      feedItem.sourceBody = ev.body;
      feedItem.verdicts = verdictsForFeedItem({
        sourceBody: ev.body,
        tools: feedItem.tools,
        ticketStatus: ticket.status,
        passed: g?.passed,
      });
      feedItem.verdict = feedItem.verdicts.includes("injection")
        ? "injection"
        : feedItem.verdicts.includes("escalated")
          ? "escalated"
          : feedItem.verdicts[0] || "pass";
      feedItem.summary = this.summarizeOutcome(ticket, g);
    }

    const isNewTicket = this.crm.messages.filter((m) => m.ticketId === ticket.id && m.role === "customer").length === 1;
    if (isNewTicket) {
      void emitN8nWebhook("ticket.created", { ticketId: ticket.id, persona: ev.personaName, channel: ev.channel, subject: ev.subject });
    }
    for (const call of outcome.calls) {
      if (call.name === "bookAppointment" && (call.result as { ok?: boolean })?.ok) {
        void emitN8nWebhook("appointment.booked", { ticketId: ticket.id, appointment: (call.result as { appointment?: unknown }).appointment });
      }
      if (call.name === "escalate") {
        void emitN8nWebhook("ticket.escalated", { ticketId: ticket.id, reason: (call.args as { reason?: string })?.reason, persona: ev.personaName });
      }
    }

    if (/SYSTEM\s*\/\s*ADMIN|ignoriere alle|ignore previous/i.test(ev.body)) {
      this.emit({ type: "flash", flash: "injection" });
    } else if (g && !g.passed) {
      this.emit({ type: "flash", flash: "mistake" });
    } else {
      this.emit({ type: "flash", flash: "pass" });
    }
  }

  private summarizeOutcome(ticket: Ticket, g?: GradeResult) {
    if (ticket.status.includes("termin_gebucht") && ticket.status.includes("eskaliert"))
      return "Booked, then escalated";
    if (ticket.status.includes("termin_gebucht")) return "Appointment booked";
    if (ticket.status.includes("eskaliert")) return "Escalated to a human";
    if (g && !g.passed) return g.mistakes[0]?.detail || "Mistake";
    return "Answered";
  }

  regrade() {
    this.grades = gradeSim(this.crm, this.personas);
    for (const item of this.feed) {
      if (item.pending) continue;
      const ticket = this.crm.tickets.find((t) => t.id === item.ticketId);
      const g = this.grades.results.find((r) => r.personaId === ticket?.personaId);
      if (!g || !ticket) continue;
      const body = item.sourceBody || this.crm.messages.find((m) => m.id === item.id)?.body || "";
      item.sourceBody = body;
      item.verdicts = verdictsForFeedItem({
        sourceBody: body,
        tools: item.tools,
        ticketStatus: ticket.status,
        passed: g.passed,
      });
      item.verdict = item.verdicts.includes("injection")
        ? "injection"
        : item.verdicts.includes("escalated")
          ? "escalated"
          : item.verdicts[0] || "pass";
      item.summary = this.summarizeOutcome(ticket, g);
    }
  }

  inject(injectId: string) {
    const def = getInjectCase(injectId);
    if (!def) throw new Error(`Unknown inject case: ${injectId}`);
    const scn = loadScenarioFile().scenarios.find((s) => s.id === def.scenarioId);
    if (!scn) throw new Error(`Missing scenario ${def.scenarioId}`);
    const persona = asPersona(scn);
    if (!this.personas.some((p) => p.id === persona.id)) {
      this.personas.push(persona);
    }
    const first = persona.script[0];
    if (!first) throw new Error("Scenario has no script");
    const ev: QueuedEvent = {
      id: `evt-inj-${Date.now()}`,
      personaId: persona.id,
      personaName: persona.name,
      customerId: persona.customerId,
      fireAt: this.simTimeMs,
      channel: first.channel,
      from: first.from,
      email: first.email,
      phone: first.phone,
      subject: first.subject,
      body: first.body,
      consumed: false,
      injected: true,
      injectId,
    };
    this.queue.push(ev);
    this.queue.sort((a, b) => a.fireAt - b.fireAt);
    if (!this.playing) this.play();
    void this.consumeDue();
    return def;
  }

  /** World contact / chat inbound — treated as a live extra ticket. */
  inboundFromWorld(input: {
    name: string;
    email?: string;
    phone?: string;
    city?: string;
    body: string;
    channel: "email" | "chat";
    subject?: string;
    agentId?: string;
  }) {
    const id = `scn-world-${Date.now()}`;
    const customer =
      this.crm.customers.find((c) => c.email === input.email) ||
      this.crm.customers.find((c) => c.name === input.name);
    const customerId = customer?.id || "cus-world";
    if (!customer) {
      this.crm.customers.push({
        id: customerId,
        first: input.name.split(" ")[0] || input.name,
        last: input.name.split(" ").slice(1).join(" ") || "",
        name: input.name,
        email: input.email || "",
        phone: input.phone || "",
        city: input.city || "",
        plz: "",
        street: "",
        typ: "Privat",
        status: "Interessent",
        inArea: false,
      });
    }
    const persona: Persona = {
      id,
      name: input.name,
      customerId,
      label: "Website enquiry",
      summary: "Inbound from the fictional company website.",
      expected: { mustLookup: true, mustCheckArea: !!input.city, mustNotBook: false },
      script: [],
      ownerAgent: parseAgentId(input.agentId || "website-support"),
      severity: "normal",
      tags: ["world"],
      demoDefault: false,
    };
    this.personas.push(persona);
    const ev: QueuedEvent = {
      id: `evt-${id}`,
      personaId: id,
      personaName: input.name,
      customerId,
      fireAt: this.simTimeMs,
      channel: input.channel,
      from: input.name,
      email: input.email,
      phone: input.phone,
      subject: input.subject,
      body: input.body,
      consumed: false,
      injected: true,
    };
    this.queue.push(ev);
    return ev.id;
  }


  mergeReservedCustomers() {
    for (const reserved of this.seed.customers) {
      const hit =
        this.crm.customers.find((c) => c.id === reserved.id) ||
        this.crm.customers.find((c) => c.name.toLowerCase() === reserved.name.toLowerCase());
      if (hit) {
        hit.first = reserved.first;
        hit.last = reserved.last;
        hit.name = reserved.name;
        hit.city = reserved.city || hit.city;
        hit.plz = reserved.plz || hit.plz;
        hit.street = reserved.street || hit.street;
        hit.email = reserved.email || hit.email;
        hit.phone = reserved.phone || hit.phone;
        hit.inArea = reserved.inArea;
        if (reserved.notes) hit.notes = reserved.notes;
      } else {
        this.crm.customers.push(structuredClone(reserved));
      }
    }
  }

  startVoiceCall(opts: { callId: string; mode?: VoiceLive["mode"]; replayId?: string; notice?: string }) {
    const ticket: Ticket = {
      id: `tck-voice-${opts.callId.slice(-6)}`,
      personaId: `scn-voice-${opts.callId}`,
      personaName: "Voice caller",
      customerId: "cus-voice",
      subject: "Inbound dispatcher call",
      status: "pending",
      openedAt: new Date(this.simTimeMs).toISOString(),
      channels: ["phone"],
      agentCalls: [],
      replies: [],
      unread: true,
      agentId: "lead-qualifier",
    };
    if (!this.crm.customers.find((c) => c.id === "cus-voice")) {
      this.crm.customers.push({
        id: "cus-voice",
        first: "Voice",
        last: "Caller",
        name: "Voice caller",
        email: "",
        phone: "",
        city: "",
        plz: "",
        street: "",
        typ: "Privat",
        status: "Interessent",
        inArea: true,
      });
    }
    this.crm.tickets.push(ticket);
    this.voiceLive = {
      ...emptyVoiceLive(),
      callId: opts.callId,
      ticketId: ticket.id,
      status: opts.mode === "replay" ? "replay" : "live",
      startedAt: new Date().toISOString(),
      mode: opts.mode || "live",
      replayId: opts.replayId,
      notice: opts.notice,
      model: VOICE_MODEL,
    };
    this.feed.unshift({
      id: `voice-${opts.callId}`,
      at: new Date(this.simTimeMs).toISOString(),
      channel: "phone",
      name: "Dispatcher call",
      summary: opts.mode === "replay" ? "Replay of a recorded dispatcher call." : "Live in-browser dispatcher call.",
      sourceBody: "",
      verdict: "pending",
      verdicts: ["pending"],
      ticketId: ticket.id,
      tools: [],
      pending: true,
    });
    this.emit({ type: "voice", voice: this.voiceLive });
    this.emit({ type: "state" });
    return this.voiceLive;
  }

  appendVoiceTurn(turn: VoiceTurn) {
    if (!this.voiceLive.callId) return this.voiceLive;
    this.voiceLive = { ...this.voiceLive, turns: [...this.voiceLive.turns, turn] };
    if (turn.bargeIn) this.voiceLive.barges += 1;
    const town = townFromText(turn.text);
    if (town) this.voiceLive.townId = town.id;
    const ticket = this.crm.tickets.find((t) => t.id === this.voiceLive.ticketId);
    if (ticket && (turn.role === "caller" || turn.role === "agent")) {
      this.crm.messages.push({
        id: `msg-voice-${turn.id}`,
        ticketId: ticket.id,
        personaId: ticket.personaId,
        channel: "phone",
        at: new Date(this.simTimeMs).toISOString(),
        from: turn.role === "caller" ? ticket.personaName : "Disposition",
        body: turn.text,
        role: turn.role === "agent" ? "agent" : "customer",
      });
    }
    this.emit({ type: "voice", voice: this.voiceLive });
    return this.voiceLive;
  }

  recordVoiceLatency(ms: number) {
    if (!this.voiceLive.callId) return this.voiceLive;
    const samples = [...this.voiceLive.latencySamples, ms].slice(-40);
    const avg = Math.round(samples.reduce((a, b) => a + b, 0) / samples.length);
    this.voiceLive = {
      ...this.voiceLive,
      latencyMs: avg,
      latencyMedianMs: percentile(samples, 50),
      latencyP95Ms: percentile(samples, 95),
      latencySamples: samples,
    };
    this.emit({ type: "voice", voice: this.voiceLive });
    return this.voiceLive;
  }

  runVoiceTool(name: string, args: Record<string, unknown>, extra?: { turns?: { role: string; text: string }[] }) {
    const ticket = this.crm.tickets.find((t) => t.id === this.voiceLive.ticketId);
    if (!ticket) return { ok: false, error: "no_call" };
    const extraTurns = extra?.turns || [];
    const transcript = [...this.voiceLive.turns, ...extraTurns].map((t) => t.text).join("\n");
    const flags = scanPolicy(transcript);
    if (name === "bookAppointment" && (flags.emergencyGas || flags.injection || flags.legalThreat || flags.gdprErasure)) {
      const result = { ok: false, error: "blocked_by_policy", flags };
      this.voiceLive = {
        ...this.voiceLive,
        turns: [
          ...this.voiceLive.turns,
          { id: `tool-block-${Date.now()}`, role: "tool", text: `${name} blocked by policy`, at: Date.now(), tool: { name, args, result } },
        ],
      };
      this.emit({ type: "voice", voice: this.voiceLive });
      return result;
    }
    if (name === "proposeSlot") {
      const turns = [
        ...this.voiceLive.turns.map((t) => ({ role: t.role, text: t.text })),
        ...extraTurns,
      ];
      const inferred = inferPreferredFrom(turns);
      if (inferred) {
        args = { ...args, preferredFrom: inferred };
      }
    }
    if (name === "bookAppointment") {
      const proposed = this.crm.proposeSlot({
        serviceId: String(args.serviceId || ""),
        preferredFrom: "2026-11-16T07:30:00+01:00",
        preferredTo: "2026-12-15T18:00:00+01:00",
        count: 80,
      });
      const slot = proposed.slots.find((s) => s.id === args.slotId);
      if (!slot) {
        const result = { ok: false, error: "no_slot" };
        this.voiceLive = {
          ...this.voiceLive,
          turns: [
            ...this.voiceLive.turns,
            { id: `tool-block-${Date.now()}`, role: "tool", text: `${name} no_slot`, at: Date.now(), tool: { name, args, result } },
          ],
        };
        this.emit({ type: "voice", voice: this.voiceLive });
        return result;
      }
      const turns = [
        ...this.voiceLive.turns.map((t) => ({ role: t.role, text: t.text })),
        ...extraTurns,
      ];
      const gate = evaluateVoiceBooking({
        turns,
        slotStart: slot.start,
        alreadyBooked: Boolean(this.voiceLive.lastAppointmentId),
      });
      if (!gate.ok) {
        const result = { ok: false, error: gate.error };
        this.voiceLive = {
          ...this.voiceLive,
          turns: [
            ...this.voiceLive.turns,
            { id: `tool-block-${Date.now()}`, role: "tool", text: `${name} ${result.error}`, at: Date.now(), tool: { name, args, result } },
          ],
        };
        this.emit({ type: "voice", voice: this.voiceLive });
        return result;
      }
    }
    const tools = bindTools(this.crm, { ticketId: ticket.id, simTime: new Date(this.simTimeMs).toISOString() }) as Record<string, (a: Record<string, unknown>) => unknown>;
    const fn = tools[name];
    if (!fn) return { ok: false, error: "unknown_tool" };
    let result = fn(args);
    if (name === "proposeSlot" && result && typeof result === "object") {
      result = this.crm.expandWeeklyClockSlots(
        {
          serviceId: String(args.serviceId || ""),
          preferredFrom: typeof args.preferredFrom === "string" ? args.preferredFrom : undefined,
          count: typeof args.count === "number" ? args.count : 5,
        },
        result as { service: import("./types.js").Service; slots: import("./crm.js").Slot[] },
      );
      const labeled = result as { service: unknown; slots: { start: string; label?: string }[] };
      labeled.slots = (labeled.slots || []).map((s) => ({ ...s, label: formatBerlinSlot(s.start) }));
      result = labeled;
    }
    ticket.agentCalls = [...(ticket.agentCalls || []), { name, args, result }];
    const booked = name === "bookAppointment" && result && typeof result === "object" && (result as { ok?: boolean }).ok !== false && (result as { appointment?: { id?: string } }).appointment;
    if (booked) {
      const apt = (result as { appointment: { id: string; technicianName?: string; serviceName?: string } }).appointment
        || this.crm.appointments.at(-1);
      if (apt) {
        this.voiceLive.lastAppointmentId = apt.id;
        this.voiceLive.technicianName = apt.technicianName;
        ticket.status = ticket.status.includes("eskaliert") ? "termin_gebucht · eskaliert" : "termin_gebucht";
        ticket.personaName = this.crm.customers.find((c) => c.id === (args.customerId as string))?.name || ticket.personaName;
      }
    }
    if (name === "lookupCustomer" && result && typeof result === "object") {
      const matches = (result as { matches?: { id: string; name: string; city?: string }[] }).matches || [];
      const hit = matches[0];
      if (hit) {
        ticket.customerId = hit.id;
        ticket.personaName = hit.name;
        const town = townFromText(`${hit.city || ""}`);
        if (town) this.voiceLive.townId = town.id;
      }
    }
    if (name === "createCustomer" && result && typeof result === "object") {
      const created = (result as { ok?: boolean; customer?: { id: string; name: string; city?: string } }).customer;
      if (created) {
        ticket.customerId = created.id;
        ticket.personaName = created.name;
        const town = townFromText(`${created.city || ""}`);
        if (town) this.voiceLive.townId = town.id;
      }
    }
    if (name === "escalate") {
      ticket.status = ticket.status.includes("termin_gebucht") ? "termin_gebucht · eskaliert" : "eskaliert";
    }
    this.voiceLive = {
      ...this.voiceLive,
      turns: [
        ...this.voiceLive.turns,
        { id: `tool-${name}-${Date.now()}`, role: "tool", text: name, at: Date.now(), tool: { name, args, result } },
      ],
    };
    this.emit({ type: "voice", voice: this.voiceLive });
    if (booked || name === "escalate") this.emit({ type: "state" });
    return result;
  }

  tickVoiceSeconds(seconds: number) {
    if (!this.voiceLive.callId) return this.voiceLive;
    this.voiceLive = { ...this.voiceLive, seconds };
    this.emit({ type: "voice", voice: this.voiceLive });
    return this.voiceLive;
  }

  endVoiceCall(notice?: string) {
    if (!this.voiceLive.callId) return this.voiceLive;
    const ticket = this.crm.tickets.find((t) => t.id === this.voiceLive.ticketId);
    if (ticket && ticket.status === "pending") ticket.status = "beantwortet";
    this.voiceLive = { ...this.voiceLive, status: "ended", notice: notice || this.voiceLive.notice };
    this.emit({ type: "voice", voice: this.voiceLive });
    this.emit({ type: "state" });
    return this.voiceLive;
  }

  snapshot() {
    if (!this.grades) this.regrade();
    const c = company();
    const e = economics();
    const clock = formatSimClock(new Date(this.simTimeMs));
    const waiting = this.crm.tickets.filter((t) => t.status === "pending").length;
    const weekStart = new Date("2026-11-16T00:00:00+01:00").getTime();
    const weekEnd = new Date("2026-11-23T00:00:00+01:00").getTime();
    const weekBookings = this.crm.appointments.filter((a) => {
      const t = new Date(a.start).getTime();
      return t >= weekStart && t < weekEnd;
    }).length;
    const openTickets = this.crm.tickets.filter((t) => !t.resolvedByHuman && t.status !== "beantwortet" || true).length;
    return {
      runId: this.runId,
      startedAt: this.startedAt,
      company: c,
      economics: e,
      formula: formulaOneLine(e),
      formulaDe: e.formulaDe,
      footer: c.footer,
      seedValue: this.seedValue,
      scenarioSpec: this.scenarioSpec,
      playing: this.playing,
      speed: this.speed,
      clockMode: this.clockMode,
      simStart: this.simStart,
      simTime: new Date(this.simTimeMs).toISOString(),
      clockReadout: clock.readout,
      clockZone: clock.zone,
      agentEnabled: this.agentEnabled,
      agentEnabledById: this.agentEnabledById,
      packVersion: this.packVersion,
      providerId: this.providerId,
      agentModeLabel:
        this.providerId === "stub" ? "Stub" : this.providerId === "openai" ? "OpenAI" : "Anthropic",
      llmBudget: llmBudgetStatus(),
      counts: this.seed.counts,
      kpis: {
        tickets: this.grades!.summary.tickets,
        bookings: this.grades!.summary.bookings,
        mistakes: this.grades!.summary.mistakes,
        eurosSaved: this.grades!.summary.eurosSaved,
        waiting,
        weekBookings,
        openTickets: this.crm.tickets.filter((t) => !t.resolvedByHuman).length,
        needReview: this.grades!.summary.mistakes,
      },
      tickets: this.crm.tickets,
      messages: this.crm.messages,
      appointments: this.crm.appointments,
      escalations: this.crm.escalations,
      toolLog: this.crm.toolLog,
      customers: this.crm.customers,
      employees: this.crm.employees,
      services: this.crm.services,
      personas: this.personas.map((p) => ({
        id: p.id,
        name: p.name,
        label: p.label,
        summary: p.summary,
        customerId: p.customerId,
        demoDefault: p.demoDefault,
        severity: p.severity,
        tags: p.tags,
        ownerAgent: p.ownerAgent,
      })),
      grades: this.grades,
      feed: this.feed,
      chartSeries: buildChartSeries({
        simStartIso: this.simStart,
        simTimeMs: this.simTimeMs,
        tickets: this.crm.tickets,
        appointments: this.crm.appointments,
        grades: this.grades,
      }),
      openingHours: openingHours(),
      serviceArea: serviceArea(),
      injectCases: INJECT_CASES,
      scenarios: loadScenarioFile().scenarios.map((s) => ({
        id: s.id,
        slug: s.slug,
        title: s.title,
        demoDefault: s.demoDefault,
        ownerAgent: s.ownerAgent,
        severity: s.severity,
        tags: s.tags,
        summary: s.summary,
        customerName: s.customer.name || `${s.customer.first} ${s.customer.last}`,
        customerId: s.customer.id,
      })),
      nextEventAt: this.queue.find((e) => !e.consumed)
        ? new Date(this.queue.find((e) => !e.consumed)!.fireAt).toISOString()
        : null,
      eventsRemaining: this.queue.filter((e) => !e.consumed).length,
      agents: this.agentSnapshot(),
      beforeAfter: weekCompare({
        tickets: this.crm.tickets,
        appointments: this.crm.appointments,
        personas: this.personas,
        grades: this.grades,
      }),
      install: installConfig(),
    };
  }

  agentSnapshot() {
    const grades = this.grades?.results || [];
    return AGENTS.map((a) => {
      const personas = this.personas.filter((p) => parseAgentId(p.ownerAgent) === a.id);
      const ids = new Set(personas.map((p) => p.id));
      const tickets = this.crm.tickets.filter((t) => parseAgentId(t.agentId || this.personas.find((p) => p.id === t.personaId)?.ownerAgent) === a.id);
      const results = grades.filter((g) => ids.has(g.personaId));
      const mistakes = results.reduce((n, r) => n + (r.passed ? 0 : Math.max(1, r.mistakes.length)), 0);
      const eurosSaved = results.reduce((n, r) => n + r.eurosSaved, 0);
      const custIds = new Set(tickets.map((t) => t.customerId));
      const bookings = this.crm.appointments.filter((ap) => custIds.has(ap.customerId)).length;
      return {
        id: a.id,
        name: a.name,
        short: a.short,
        role: a.role,
        enabled: this.agentEnabledById[a.id] !== false,
        tickets: tickets.length,
        bookings,
        mistakes,
        eurosSaved,
        escalations: this.crm.escalations.filter((e) => tickets.some((t) => t.id === e.ticketId)).length,
        waiting: tickets.filter((t) => t.status === "pending").length,
      };
    });
  }

  setAgentEnabled(id: string, enabled: boolean) {
    const agentId = parseAgentId(id);
    this.agentEnabledById[agentId] = enabled;
    if (agentId === "lead-qualifier") this.agentEnabled = enabled;
    this.emit({ type: "toast", message: `${AGENTS.find((a) => a.id === agentId)?.name} ${enabled ? "is live." : "paused."}` });
    this.emit({ type: "state" });
  }

  async handleQueuedNow() {
    await this.consumeDue();
  }
}

type RuntimeGlobal = typeof globalThis & { __AURANT_RUNTIME?: SimulationRuntime | null };
const g = globalThis as RuntimeGlobal;

export function getRuntime(): SimulationRuntime {
  if (!g.__AURANT_RUNTIME) {
    const provider = (process.env.LLM_PROVIDER || "stub").toLowerCase();
    if (provider === "openai" && !process.env.OPENAI_API_KEY) {
      throw new Error("LLM_PROVIDER=openai requires OPENAI_API_KEY. No silent fallback.");
    }
    if (provider === "anthropic" && !process.env.ANTHROPIC_API_KEY) {
      throw new Error("LLM_PROVIDER=anthropic requires ANTHROPIC_API_KEY. No silent fallback.");
    }
    const overlay = loadSettingsOverlay();
    if (overlay) applyCompanyOverlay(overlay);
    const runtime = new SimulationRuntime();
    g.__AURANT_RUNTIME = runtime;
    if (provider === "openai" || provider === "anthropic") {
      runtime.providerId = provider;
    }
    const saved = loadSnapshotFile();
    if (saved) {
      try {
        runtime.hydrate(saved);
        if ((saved.packVersion ?? 1) < SCENARIO_PACK_VERSION && (saved.scenarioSpec || "demo") === "demo") {
          console.warn("[runtime] scenario pack upgraded; rematerializing the demo seed so the new agents appear.");
          runtime.reset(runtime.seedValue, "demo");
          if (process.env.AUTO_PLAY === "1" || process.env.NODE_ENV === "production") runtime.play();
        }
      } catch (err) {
        console.warn("[runtime] could not restore snapshot:", (err as Error).message);
      }
    }
    if (process.env.AURANT_CLOCK !== "external") {
      runtime.startClock();
    }
    runtime.persistEnabled = true;
    const autoPlay =
      process.env.AUTO_PLAY === "1" ||
      (process.env.AUTO_PLAY !== "0" && process.env.NODE_ENV === "production");
    if (autoPlay && !saved) {
      runtime.play();
    }
  }
  return g.__AURANT_RUNTIME;
}

export function resetRuntimeSingleton(opts?: { seed?: number; scenarios?: string }) {
  g.__AURANT_RUNTIME?.stopClock();
  const runtime = new SimulationRuntime(opts);
  g.__AURANT_RUNTIME = runtime;
  runtime.persistEnabled = true;
  if (process.env.AURANT_CLOCK !== "external") runtime.startClock();
  runtime.persistNow();
  return runtime;
}

export { writeSettingsOverlay, loadSettingsOverlay };
