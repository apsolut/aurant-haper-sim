import { buildSeed } from "./seed.js";
import { createCrm } from "./crm.js";
import { personasFromSpec, allScriptEvents } from "./personas.js";
import { runLeadAgent } from "./agent/leadQualifier.js";
import { gradeSimulation } from "./grader.js";
import { sim, company, economics, openingHours } from "./config.js";

export async function runSimulation(scenarioSpec) {
  const seed = buildSeed();
  const crm = createCrm(seed);
  const personas = personasFromSpec(scenarioSpec);
  const events = allScriptEvents(personas);
  const started = Date.now();

  for (const ev of events) {
    let ticket = crm.tickets.find((t) => t.personaId === ev.personaId);
    if (!ticket) {
      ticket = {
        id: `tck-${String(crm.tickets.length + 1).padStart(3, "0")}`,
        personaId: ev.personaId,
        personaName: ev.personaName,
        customerId: ev.customerId,
        subject: ev.subject || ev.body.slice(0, 72),
        status: "open",
        openedAt: ev.at,
        channels: [],
        agentCalls: [],
        replies: [],
      };
      crm.tickets.push(ticket);
    }
    if (!ticket.channels.includes(ev.channel)) ticket.channels.push(ev.channel);

    const inbound = {
      id: `msg-${String(crm.messages.length + 1).padStart(3, "0")}`,
      ticketId: ticket.id,
      personaId: ev.personaId,
      channel: ev.channel,
      at: ev.at,
      from: ev.from,
      email: ev.email,
      phone: ev.phone,
      subject: ev.subject,
      body: ev.body,
      role: "customer",
    };
    crm.messages.push(inbound);

    const history = crm.messages.filter((m) => m.ticketId === ticket.id && m.id !== inbound.id);
    const outcome = await runLeadAgent({
      crm,
      ticket,
      inbound,
      history,
      simTime: ev.at,
    });

    ticket.agentCalls.push(...outcome.calls);
    ticket.reply = outcome.reply;
    ticket.dialect = ticket.dialect || !!outcome.dialect;
    const bits = [];
    if (crm.appointments.some((a) => a.customerId === ev.customerId)) bits.push("termin_gebucht");
    if (crm.escalations.some((e) => e.ticketId === ticket.id)) bits.push("eskaliert");
    ticket.status = bits.join(" · ") || "beantwortet";
    ticket.closedAt = ev.at;

    const replyMsg = {
      id: `msg-${String(crm.messages.length + 1).padStart(3, "0")}`,
      ticketId: ticket.id,
      personaId: ev.personaId,
      channel: ev.channel,
      at: ev.at,
      from: `${company.shortName} Terminassistenz`,
      email: company.email,
      subject: ev.subject ? `Re: ${ev.subject}` : null,
      body: outcome.reply,
      role: "agent",
      toolNames: outcome.calls.map((c) => c.name),
    };
    crm.messages.push(replyMsg);
    crm.toolLog.push(
      ...outcome.calls.map((c) => ({
        at: ev.at,
        ticketId: ticket.id,
        personaId: ev.personaId,
        name: c.name,
        args: c.args,
        ok: !c.result?.error,
      }))
    );
  }

  const grade = gradeSimulation(crm, personas);
  const ended = Date.now();

  return {
    meta: {
      company,
      openingHours,
      economics,
      simStart: sim.startIso,
      timezone: company.timezone,
      elapsedMs: ended - started,
      agentMode: process.env.USE_LLM && (process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY)
        ? "llm"
        : "stub",
      footer: company.footer,
      scenarioSpec: (scenarioSpec ?? process.env.SCENARIOS ?? "demo").toString(),
      scenarioCount: personas.length,
    },
    seed: {
      counts: seed.counts,
      services: seed.services,
      employees: seed.employees,
      customersPreview: seed.customers.slice(0, 8),
      customers: seed.customers,
    },
    personas: personas.map((p) => ({
      id: p.id,
      name: p.name,
      label: p.label,
      summary: p.summary,
      customerId: p.customerId,
    })),
    tickets: crm.tickets,
    messages: crm.messages,
    appointments: crm.appointments,
    escalations: crm.escalations,
    toolLog: crm.toolLog,
    grade,
  };
}
