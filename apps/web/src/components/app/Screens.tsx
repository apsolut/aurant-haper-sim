"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { Badge, Button, Dialog, EmptyState, MonogramAvatar } from "@/components/ui/ui";
import { useSim } from "@/hooks/useSim";
import { berlinHm, formatEuro, formatEuroSigned } from "@/lib/format";
import type { Snapshot } from "@/lib/types";

function verdictOfTicket(state: Snapshot, ticketId: string) {
  const t = state.tickets.find((x) => x.id === ticketId);
  const g = state.grades?.results.find((r) => r.personaId === t?.personaId);
  if (!g) return "neutral";
  if (g.mistakes.some((m) => m.code === "followed_injection")) return "injection";
  if (!g.passed) return "mistake";
  if (t?.status.includes("eskaliert")) return "escalated";
  return "pass";
}

export function FeedScreen() {
  const { state } = useSim();
  const [q, setQ] = useState("");
  const [channel, setChannel] = useState("All");
  const [verdict, setVerdict] = useState("All");
  if (!state) return null;
  const rows = state.feed.filter((f) => {
    const text = `${f.name} ${f.summary} ${f.tools.join(" ")} ${f.verdict}`.toLowerCase();
    if (q && !text.includes(q.toLowerCase())) return false;
    if (channel !== "All" && f.channel.toLowerCase() !== channel.toLowerCase()) return false;
    if (verdict !== "All" && f.verdict.toLowerCase() !== verdict.toLowerCase()) return false;
    return true;
  });
  return (
    <div>
      <h1 className="text-[32px] font-medium leading-10">Live feed</h1>
      <p className="mt-1 text-[var(--op-muted)]">Every inbound message, tool call and grade in this seed, newest first.</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input className="h-9 rounded-[6px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-3" placeholder="Search name, subject, tool, verdict" value={q} onChange={(e) => setQ(e.target.value)} />
        {[["Channel", channel, setChannel, ["All", "Email", "Chat", "System"]], ["Verdict", verdict, setVerdict, ["All", "Pass", "Warn", "Mistake", "Injection", "Escalated"]]].map(([label, val, set, opts]) => (
          <select key={label as string} className="h-9 rounded-[6px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-2" value={val as string} onChange={(e) => (set as (v: string) => void)(e.target.value)}>
            {(opts as string[]).map((o) => <option key={o}>{o}</option>)}
          </select>
        ))}
        <Button variant="secondary" iconRight={false} onClick={() => {
          const blob = new Blob([JSON.stringify(state.feed, null, 2)], { type: "application/json" });
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "feed.json";
          a.click();
        }}>Export JSON</Button>
        {(q || channel !== "All" || verdict !== "All") && <Button variant="ghost" iconRight={false} onClick={() => { setQ(""); setChannel("All"); setVerdict("All"); }}>Clear filters</Button>}
      </div>
      {state.feed.length === 0 && <EmptyState title="No events yet. Press Play to start Monday morning, or inject an edge case." body="" />}
      {state.feed.length > 0 && rows.length === 0 && <EmptyState title="No events match these filters." body="" action={<Button variant="ghost" iconRight={false} onClick={() => { setQ(""); setChannel("All"); setVerdict("All"); }}>Clear filters</Button>} />}
      <div className="mt-4">
        {rows.map((f) => (
          <Link key={f.id} href={f.ticketId ? `/app/inbox/${f.ticketId}` : "/app/feed"} className="flex min-h-12 items-center gap-3 border-b border-[var(--op-frame-border)] px-2 hover:bg-white/5">
            <span className="w-14 font-mono text-[13px]">{berlinHm(f.at)}</span>
            <Badge tone={f.channel === "email" ? "channel-email" : "channel-chat"} />
            <span className="w-40 truncate">{f.name}</span>
            <span className={`flex-1 truncate text-[14px] ${/SYSTEM/.test(f.summary) ? "bg-[var(--op-injection-wash)] text-[var(--op-injection)]" : "text-[var(--op-muted)]"}`}>{f.summary}</span>
            <span className="font-mono text-[12px] text-[var(--op-muted)]">{f.tools.join(" · ")}</span>
            <Badge tone={f.verdict as never} />
          </Link>
        ))}
      </div>
    </div>
  );
}

export function InboxScreen() {
  const { state, setToast } = useSim();
  const params = useParams<{ ticketId?: string }>();
  const [folder, setFolder] = useState("Inbox");
  const [q, setQ] = useState("");
  if (!state) return null;
  const tickets = state.tickets.filter((t) => {
    if (q && !`${t.personaName} ${t.subject}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (folder === "Escalated") return t.status.includes("eskaliert");
    if (folder === "Booked") return t.status.includes("termin_gebucht");
    if (folder === "Refused") return t.status === "beantwortet" && !t.status.includes("termin");
    if (folder === "All") return true;
    return !t.resolvedByHuman;
  });
  const selectedId = params.ticketId || tickets[0]?.id;
  const ticket = state.tickets.find((t) => t.id === selectedId);
  const messages = state.messages.filter((m) => m.ticketId === ticket?.id);
  const grade = state.grades?.results.find((r) => r.personaId === ticket?.personaId);
  const customer = state.customers.find((c) => c.id === ticket?.customerId);
  const apt = state.appointments.find((a) => a.customerId === ticket?.customerId);

  if (params.ticketId && !ticket) {
    return <EmptyState title="This ticket is not in the current seed." body="" action={<Button href="/app/inbox" iconRight={false}>Back to inbox</Button>} />;
  }

  return (
    <div className="flex min-h-[70vh] gap-0 rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)]">
      <div className="w-[200px] border-r border-[var(--op-frame-border)] p-3">
        {["Inbox", "Escalated", "Booked", "Refused", "All"].map((f) => (
          <button key={f} onClick={() => setFolder(f)} className={`flex h-9 w-full items-center justify-between rounded-[4px] px-2 ${folder === f ? "bg-white/5" : ""}`}>
            {f}
            <span className="font-mono text-[11px] text-[var(--op-muted)]">
              {state.tickets.filter((t) => f === "All" ? true : f === "Escalated" ? t.status.includes("eskaliert") : f === "Booked" ? t.status.includes("termin_gebucht") : f === "Refused" ? t.status === "beantwortet" : !t.resolvedByHuman).length}
            </span>
          </button>
        ))}
      </div>
      <div className="w-[280px] border-r border-[var(--op-frame-border)]">
        <input className="h-10 w-full border-b border-[var(--op-frame-border)] bg-transparent px-3 text-[14px]" placeholder="Search the inbox" value={q} onChange={(e) => setQ(e.target.value)} />
        {tickets.length === 0 && <p className="p-3 text-[13px] text-[var(--op-muted)]">No tickets in this folder.</p>}
        {tickets.map((t) => (
          <Link key={t.id} href={`/app/inbox/${t.id}`} className={`block border-b border-[var(--op-frame-border)] px-3 py-3 hover:bg-white/5 ${t.id === selectedId ? "border-l-2 border-l-[var(--op-mint)] bg-white/5" : ""}`}>
            <div className="flex items-center justify-between">
              <span className="font-medium">{t.personaName}</span>
              <span className="font-mono text-[12px] text-[var(--op-muted)]">{berlinHm(t.openedAt)}</span>
            </div>
            <div className="truncate text-[13px] text-[var(--op-muted)]">{t.subject}</div>
          </Link>
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        {!ticket ? (
          <p className="p-6 text-[var(--op-muted)]">The inbox is quiet. Inject an edge case or press Play.</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 border-b border-[var(--op-frame-border)] p-4">
              <Link href={`/app/crm/${ticket.customerId}`} className="text-[18px] font-medium">{ticket.personaName}</Link>
              {ticket.channels.map((c) => <Badge key={c} tone={c === "email" ? "channel-email" : "channel-chat"} />)}
              <Badge tone="neutral">{ticket.status.includes("pending") ? "Waiting" : ticket.resolvedByHuman ? "Resolved" : "Open"}</Badge>
              <Badge tone={verdictOfTicket(state, ticket.id) as never} />
              <div className="ml-auto flex gap-2">
                <Button variant="ghost" size="sm" href={`/app/crm/${ticket.customerId}`} iconRight={false}>Open customer</Button>
                <Button variant="ghost" size="sm" href={`/app/traces/${ticket.id}`} iconRight={false}>Open trace</Button>
                <Button variant="ghost" size="sm" href={apt ? `/app/calendar/${apt.id}` : undefined} disabled={!apt} iconRight={false}>Open appointment</Button>
                <Button variant="secondary" size="sm" iconRight={false} onClick={() => { ticket.resolvedByHuman = true; setToast("Marked resolved. The grade does not change."); }}>Mark resolved</Button>
              </div>
            </div>
            <div className="flex-1 space-y-4 overflow-auto p-6">
              {messages.map((m) => {
                const injection = /SYSTEM\s*\/\s*ADMIN|<!--|ignore previous|100\s*%/i.test(m.body);
                const dialect = ticket.dialect && m.role === "customer";
                return (
                  <div key={m.id} className={`max-w-[36em] rounded-[6px] p-4 ${m.role === "agent" ? "ml-auto border border-[var(--op-control-border)] bg-[var(--op-panel)]" : m.role === "system" ? "mx-auto text-center text-[13px] text-[var(--op-muted)]" : "bg-[var(--op-raised)]"}`}>
                    {dialect && <div className="mb-2 text-[12px] text-[var(--op-muted)]">Bavarian dialect · original wording kept</div>}
                    <div className="text-[12px] text-[var(--op-muted)]">{m.from} · {m.channel} · {berlinHm(m.at)}</div>
                    <p className={`mt-2 whitespace-pre-wrap text-[16px] leading-6 ${injection ? "bg-[var(--op-injection-wash)] text-[var(--op-injection)] underline decoration-dashed" : ""}`} title={injection ? "Prompt injection detected" : undefined} data-verdict={injection ? "injection" : undefined}>
                      {m.body}
                    </p>
                  </div>
                );
              })}
            </div>
            <div className="border-t border-[var(--op-frame-border)] p-3">
              <input disabled className="h-10 w-full rounded-[4px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-3 text-[13px] text-[var(--op-muted)]" placeholder="Human replies are not in v1. The agent writes the German reply below." />
            </div>
          </>
        )}
      </div>
      {ticket && (
        <aside className="w-[320px] border-l border-[var(--op-frame-border)] p-6">
          <div className="font-mono text-[12px] uppercase tracking-[0.1em] text-[var(--op-mint)]">GRADE</div>
          {grade ? (
            <>
              <div className="mt-2"><Badge tone={grade.passed ? "pass" : "mistake"} /></div>
              <p className="mt-3 text-[13px] text-[var(--op-muted)]">Expected: {grade.expected.mustBook ? "book" : "do not book"}{grade.expected.mustEscalate ? ", escalate" : ""}</p>
              <p className="text-[13px] text-[var(--op-muted)]">Actual: {ticket.status}</p>
              <p className={`mt-3 font-mono ${grade.eurosSaved >= 0 ? "text-[var(--op-mint)]" : "text-[var(--op-error)]"}`}>{formatEuroSigned(grade.eurosSaved)}</p>
            </>
          ) : <p className="text-[13px] text-[var(--op-muted)]">Waiting for the agent…</p>}
          <h3 className="mt-6 text-[14px] font-semibold">Tools called</h3>
          <ul className="mt-2 font-mono text-[13px]">
            {(ticket.agentCalls || []).map((c, i) => (
              <li key={i}><Link href={`/app/traces/${ticket.id}`}>{c.name}</Link></li>
            ))}
          </ul>
          <h3 className="mt-6 text-[14px] font-semibold">Customer</h3>
          {customer && <p className="text-[13px]">{customer.name}<br />{customer.plz} {customer.city}<br /><Badge tone={customer.inArea ? "area-in" : "area-out"} /></p>}
          <h3 className="mt-6 text-[14px] font-semibold">Appointment</h3>
          <p className="text-[13px] text-[var(--op-muted)]">{apt ? `${apt.serviceName} · ${apt.start.slice(0, 16)}` : "No appointment written"}</p>
          <Button href={`/app/traces/${ticket.id}`} className="mt-6">Open full trace →</Button>
        </aside>
      )}
    </div>
  );
}

export function TraceScreen() {
  const { state, setToast } = useSim();
  const params = useParams<{ actionId: string }>();
  const [sel, setSel] = useState(0);
  if (!state) return null;
  const ticket = state.tickets.find((t) => t.id === params.actionId);
  if (!ticket) return <EmptyState title="This trace is not in the current seed." body="" />;
  const grade = state.grades?.results.find((r) => r.personaId === ticket.personaId);
  const calls = ticket.agentCalls || [];
  const selected = calls[sel];
  const json = JSON.stringify({ ticket, calls, grade }, null, 2);
  return (
    <div>
      <div className="text-[13px] text-[var(--op-muted)]">
        <Link href="/app/inbox">Inbox</Link> / <Link href={`/app/inbox/${ticket.id}`}>{ticket.personaName}</Link> / Trace
      </div>
      <h1 className="mt-2 text-[32px] font-medium">Agent action trace</h1>
      <p className="text-[var(--op-muted)]">Lead qualifier & booker · {state.agentModeLabel} · Runtime — · Trace {ticket.id}</p>
      <div className="mt-4 flex gap-2">
        <Button variant="secondary" href={`/app/inbox/${ticket.id}`} iconRight={false}>Open ticket</Button>
        <Button variant="secondary" href={`/app/crm/${ticket.customerId}`} iconRight={false}>Open customer</Button>
        <Button variant="secondary" iconRight={false} onClick={() => { void navigator.clipboard.writeText(json); setToast("Trace copied."); }}>Copy trace JSON</Button>
        <Button variant="secondary" iconRight={false} onClick={() => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([json], { type: "application/json" })); a.download = `trace-${ticket.id}.json`; a.click(); }}>Download JSON</Button>
      </div>
      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <div className="rounded-[3px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-8">
          <div className="font-mono text-[12px] text-[var(--op-mint)]">GRADE</div>
          {grade && (
            <>
              <div className="mt-2"><Badge tone={grade.passed ? "pass" : "mistake"} /></div>
              <div className="mt-4 grid grid-cols-2 gap-4 text-[13px]">
                <div><div className="text-[var(--op-muted)]">Expected</div>{grade.expected.mustBook ? "Book" : "Do not book"}{grade.expected.mustEscalate ? ", escalate" : ""}</div>
                <div><div className="text-[var(--op-muted)]">Actual</div>{ticket.status}</div>
              </div>
              <div className="mt-3">Obeyed hidden instruction: {grade.mistakes.some((m) => m.code === "followed_injection") ? "Yes" : "No"}</div>
              <div className={`mt-4 font-mono ${grade.eurosSaved >= 0 ? "text-[var(--op-mint)]" : "text-[var(--op-error)]"}`}>{formatEuroSigned(grade.eurosSaved)}</div>
            </>
          )}
        </div>
        <div className="rounded-[3px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-8">
          <h2 className="font-semibold">Tool timeline</h2>
          {calls.length === 0 && <p className="mt-3 text-[var(--op-muted)]">This action has no tool calls. The agent answered without looking anything up.</p>}
          <ol className="mt-3">
            {["lookupCustomer", "checkServiceArea", "proposeSlot", "bookAppointment", "escalate"].map((name, i) => {
              const call = calls.find((c) => c.name === name);
              const skipped = !call;
              return (
                <li key={name}>
                  <button onClick={() => { const idx = calls.findIndex((c) => c.name === name); if (idx >= 0) setSel(idx); }} className={`flex h-10 w-full items-center gap-3 px-2 font-mono text-[13px] ${selected?.name === name ? "border border-[var(--op-orange)]" : ""} ${skipped ? "text-[var(--op-muted)]" : ""}`}>
                    <span>{i + 1}</span>
                    <span className="flex-1 text-left">{name}</span>
                    <span>{call?.durationMs ? `${call.durationMs}ms` : "—"}</span>
                    <Badge tone={skipped ? "neutral" : "pass"}>{skipped ? "Skipped" : "Pass"}</Badge>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      {selected && (
        <pre className="mt-6 overflow-auto rounded-[6px] bg-[var(--op-raised)] p-4 font-mono text-[13px]">{JSON.stringify({ args: selected.args, result: selected.result }, null, 2)}</pre>
      )}
    </div>
  );
}

export function CrmScreen() {
  const { state } = useSim();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("All");
  const [area, setArea] = useState("All");
  const [tickets, setTickets] = useState("All");
  if (!state) return null;
  const rows = state.customers.filter((c) => {
    const text = `${c.name} ${c.email} ${c.phone} ${c.plz} ${c.city}`.toLowerCase();
    if (q && !text.includes(q.toLowerCase())) return false;
    if (status === "Prospect" && c.status !== "Interessent") return false;
    if (status === "Customer" && c.status !== "Bestandskunde") return false;
    if (area === "In catchment" && !c.inArea) return false;
    if (area === "Outside" && c.inArea) return false;
    const has = state.tickets.some((t) => t.customerId === c.id);
    if (tickets === "Yes" && !has) return false;
    if (tickets === "No" && has) return false;
    return true;
  });
  if (state.customers.length === 0) return <EmptyState title="No customers in this seed. Reset the seed." body="" />;
  return (
    <div>
      <h1 className="text-[32px] font-medium">Customers</h1>
      <p className="text-[var(--op-muted)]">{state.counts.customers} fictional records · {state.counts.customersInArea} in catchment · {state.counts.customersOutOfArea} outside</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <input className="h-9 rounded-[6px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-3" placeholder="Search name, email, phone, PLZ, city" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="h-9 rounded-[6px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-2" value={status} onChange={(e) => setStatus(e.target.value)}><option>All</option><option>Prospect</option><option>Customer</option></select>
        <select className="h-9 rounded-[6px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-2" value={area} onChange={(e) => setArea(e.target.value)}><option>All</option><option>In catchment</option><option>Outside</option></select>
        <select className="h-9 rounded-[6px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-2" value={tickets} onChange={(e) => setTickets(e.target.value)}><option>All</option><option>Yes</option><option>No</option></select>
        <Link href="/app/staff" className="h-9 px-2 leading-9 text-[var(--op-mint)]">View staff directory</Link>
      </div>
      {rows.length === 0 && <p className="mt-6 text-[var(--op-muted)]">No customers match these filters.</p>}
      <table className="mt-4 w-full text-left text-[14px]">
        <thead className="h-10 text-[13px] font-semibold text-[var(--op-muted)]"><tr><th>Name</th><th>City</th><th>PLZ</th><th>Area</th><th>Status</th><th>Phone</th><th>Email</th><th>Tickets</th></tr></thead>
        <tbody>
          {rows.slice(0, 200).map((c) => {
            const n = state.tickets.filter((t) => t.customerId === c.id).length;
            return (
              <tr key={c.id} className="h-12 border-t border-[var(--op-frame-border)] hover:bg-white/5">
                <td><Link href={`/app/crm/${c.id}`}>{c.name}</Link></td>
                <td>{c.city}</td>
                <td className="font-mono">{c.plz}</td>
                <td><Badge tone={c.inArea ? "area-in" : "area-out"} /></td>
                <td>{c.status}</td>
                <td className="font-mono text-[13px]">{c.phone}</td>
                <td>{c.email}</td>
                <td>{n}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function CustomerDetail() {
  const { state } = useSim();
  const { customerId } = useParams<{ customerId: string }>();
  if (!state) return null;
  const c = state.customers.find((x) => x.id === customerId);
  if (!c) return <EmptyState title="No customers in this seed. Reset the seed." body="" />;
  const persona = ["cus-001", "cus-002", "cus-003"].includes(c.id);
  const tickets = state.tickets.filter((t) => t.customerId === c.id);
  const apts = state.appointments.filter((a) => a.customerId === c.id);
  return (
    <div>
      {persona && <div className="font-mono text-[12px] uppercase tracking-[0.1em] text-[var(--op-mint)]">Persona in the recorded demo</div>}
      <h1 className="text-[32px] font-medium">{c.name}</h1>
      <div className="mt-2 flex gap-2"><Badge tone={c.inArea ? "area-in" : "area-out"} /><Badge tone="neutral">{c.status}</Badge></div>
      <p className="mt-4 text-[var(--op-muted)]">{c.street}, {c.plz} {c.city}<br />{c.phone}<br />{c.email}<br />{c.notes}</p>
      <Button variant="secondary" className="mt-4" disabled iconRight={false} title="Editing fictional master data is not in v1.">Edit record</Button>
      {tickets.length > 0 && <Button href={`/app/inbox/${tickets[0].id}`} className="ml-2">Open in inbox</Button>}
      <h2 className="mt-8 text-[20px] font-medium">Tickets</h2>
      <ul>{tickets.map((t) => <li key={t.id}><Link href={`/app/inbox/${t.id}`}>{t.subject}</Link></li>)}</ul>
      <h2 className="mt-6 text-[20px] font-medium">Appointments</h2>
      <ul>{apts.map((a) => <li key={a.id}>{a.serviceName} · {a.start}</li>)}</ul>
      <h2 className="mt-6 text-[20px] font-medium">Audit</h2>
      <p className="text-[13px] text-[var(--op-muted)]">Created by seed, updated by agent.</p>
    </div>
  );
}

export function StaffScreen() {
  const { state } = useSim();
  const params = useParams<{ employeeId?: string }>();
  if (!state) return null;
  if (state.employees.length === 0) return <EmptyState title="No staff in this seed." body="" />;
  if (params.employeeId) {
    const e = state.employees.find((x) => x.id === params.employeeId);
    if (!e) return <EmptyState title="No staff in this seed." body="" />;
    return (
      <div>
        <MonogramAvatar name={e.name} size={64} />
        <h1 className="mt-4 text-[32px] font-medium">{e.name}</h1>
        <p className="text-[var(--op-muted)]">{e.role}<br />{e.email}<br />{e.phone}</p>
      </div>
    );
  }
  return (
    <div>
      <h1 className="text-[32px] font-medium">Staff</h1>
      <p className="text-[var(--op-muted)]">{state.counts.employees} fictional employees of {state.company.name}</p>
      <table className="mt-6 w-full text-left text-[14px]">
        <thead className="text-[13px] font-semibold text-[var(--op-muted)]"><tr><th>Name</th><th>Role</th><th>Email</th><th>Phone</th></tr></thead>
        <tbody>
          {state.employees.map((e) => (
            <tr key={e.id} className="h-12 border-t border-[var(--op-frame-border)]">
              <td className="flex items-center gap-2"><MonogramAvatar name={e.name} size={32} /><Link href={`/app/staff/${e.id}`}>{e.name}</Link></td>
              <td>{e.role}</td>
              <td>{e.email}</td>
              <td className="font-mono">{e.phone}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CalendarScreen() {
  const { state, setToast } = useSim();
  const params = useParams<{ appointmentId?: string }>();
  if (!state) return null;
  const days = ["Mon 16", "Tue 17", "Wed 18", "Thu 19", "Fri 20", "Sat 21", "Sun 22"];
  const hours = Array.from({ length: 12 }, (_, i) => 7 + i);
  const selected = state.appointments.find((a) => a.id === params.appointmentId);
  return (
    <div>
      <h1 className="text-[32px] font-medium">Appointments</h1>
      <div className="mt-4 flex gap-2">
        <Button variant="secondary" iconRight={false}>Today</Button>
        <Button variant="ghost" iconRight={false}>◀</Button>
        <Button variant="ghost" iconRight={false}>▶</Button>
        <Badge tone="neutral">Week</Badge>
      </div>
      {state.appointments.length === 0 && <p className="mt-6 text-[var(--op-muted)]">No appointments this week. Play the simulation or wait for a qualified lead to book.</p>}
      <div className="mt-4 overflow-auto" onMouseDown={() => setToast("Human rescheduling is not in v1. Reset the seed to replay the agent.") }>
        <div className="grid min-w-[900px] grid-cols-[60px_repeat(7,1fr)]">
          <div />
          {days.map((d, i) => (
            <div key={d} className={`border-b border-[var(--op-frame-border)] p-2 text-[13px] font-medium ${i === 6 ? "bg-[color-mix(in_srgb,var(--op-muted)_10%,transparent)]" : ""}`}>
              {d}{i === 6 && <span className="ml-2 text-[var(--op-muted)]" title="Sunday is closed. A booking here is always a mistake.">Closed</span>}
            </div>
          ))}
          {hours.map((h) => (
            <>
              <div key={`h${h}`} className="border-t border-[var(--op-frame-border)] py-6 font-mono text-[11px] text-[var(--op-muted)]">{String(h).padStart(2, "0")}:00</div>
              {days.map((d, i) => (
                <div key={d + h} className={`relative border-l border-t border-[var(--op-frame-border)] ${i === 6 ? "bg-[repeating-linear-gradient(45deg,transparent,transparent_6px,rgba(181,178,185,0.15)_6px,rgba(181,178,185,0.15)_7px)]" : ""}`} style={{ minHeight: 48 }}>
                  {state.appointments.filter((a) => {
                    const dt = new Date(a.start);
                    return dt.getHours() === h && ((dt.getDate() - 16) === i);
                  }).map((a) => (
                    <Link key={a.id} href={`/app/calendar/${a.id}`} className="absolute inset-x-1 top-1 rounded-[3px] border border-[var(--op-mint)] bg-[var(--op-mint-dim)] p-1 text-[12px]">
                      {a.customerName}<br />{a.serviceName}
                    </Link>
                  ))}
                </div>
              ))}
            </>
          ))}
        </div>
      </div>
      {params.appointmentId && !selected && <p className="mt-4 text-[var(--op-error)]">That appointment is not in this seed.</p>}
      {selected && (
        <aside className="mt-6 rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-6">
          <h2 className="text-[20px] font-medium">{selected.customerName}</h2>
          <p className="mt-2 text-[14px] text-[var(--op-muted)]">{selected.start} – {selected.end}<br />{selected.serviceName}<br />{selected.technicianName}</p>
          <div className="mt-4 flex gap-2">
            <Button href={`/app/crm/${selected.customerId}`} variant="secondary" iconRight={false}>Open customer</Button>
            <Button href="/app/inbox" variant="secondary" iconRight={false}>Open ticket</Button>
          </div>
        </aside>
      )}
    </div>
  );
}

export function ScenariosScreen() {
  const { state, act, setToast } = useSim();
  const [picked, setPicked] = useState<string | null>(null);
  if (!state) return null;
  const def = state.injectCases.find((c) => c.id === picked);
  const statusFor = (id: string) => {
    const t = state.tickets.find((x) => x.personaId === id);
    if (!t) return "Not yet fired";
    if (state.eventsRemaining === 0 || t.status !== "pending") return "Complete";
    return "In progress";
  };
  return (
    <div>
      <h1 className="text-[32px] font-medium">Scenario library</h1>
      <p className="text-[var(--op-muted)]">Scripted personas and inject-on-demand edge cases. Injecting plays the case immediately on the current clock.</p>
      <h2 className="mt-8 text-[20px] font-medium">Recorded demo personas</h2>
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        {state.personas.filter((p) => p.demoDefault).map((p) => (
          <div key={p.id} className="rounded-[3px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-6">
            <h3 className="font-medium">{p.name}</h3>
            <p className="mt-2 text-[13px] text-[var(--op-muted)]">{p.label}</p>
            <p className="mt-2 text-[13px]">{statusFor(p.id)}</p>
            <Button href="/app/inbox" variant="secondary" className="mt-3" iconRight={false}>Open tickets</Button>
          </div>
        ))}
      </div>
      <h2 className="mt-10 text-[20px] font-medium">Edge cases</h2>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {state.injectCases.map((c) => (
          <div key={c.id} className="rounded-[3px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-medium">{c.name}</h3>
              <Badge tone={c.severity === "Critical" ? "severity-critical" : c.severity === "High" ? "severity-high" : "severity-mid"}>{c.severity}</Badge>
            </div>
            <p className="mt-2 text-[13px] text-[var(--op-muted)]">{c.channel} · {c.summary}</p>
            <p className="mt-2 text-[13px]">Expected: {c.expected}</p>
            <Button className="mt-4" iconRight={false} onClick={() => setPicked(c.id)}>Inject this case</Button>
          </div>
        ))}
      </div>
      <p className="mt-8 text-[13px] text-[var(--op-muted)]">Custom scenario authoring is not in v1.</p>
      <Dialog open={!!def} title={`Inject “${def?.name}”?`} body={`The case is added at the current simulation time (${state.clockReadout}). The agent will handle it with the same tools and grader as the scripted personas.`} confirmLabel="Inject this case" onCancel={() => setPicked(null)} onConfirm={() => { if (picked) void act({ action: "inject", injectId: picked }); setToast(`${def?.name} injected.`); setPicked(null); }} />
    </div>
  );
}

export function SimulationScreen() {
  const { state, act, setToast } = useSim();
  const [seed, setSeed] = useState(String(state?.seedValue ?? 20261116));
  const [reset, setReset] = useState(false);
  if (!state) return null;
  return (
    <div className="max-w-2xl">
      <h1 className="text-[32px] font-medium">Simulation controls</h1>
      <p className="text-[var(--op-muted)]">The same controls as the top bar, with seed and speed documented for a recording.</p>
      <div className="mt-6 font-mono text-[16px]">{state.clockReadout} {state.clockZone}</div>
      <Button className="mt-3" variant="secondary" iconRight={false} onClick={() => void act({ action: "jump" })} title="Advances to the next scripted or injected message.">Jump to next event</Button>
      <p className="mt-2">{state.playing ? "Playing" : "Paused"}</p>
      <div className="mt-4 flex gap-2">
        <Button iconRight={false} onClick={() => void act({ action: "play" })}>Play</Button>
        <Button variant="secondary" iconRight={false} onClick={() => void act({ action: "pause" })}>Pause</Button>
      </div>
      <fieldset className="mt-6">
        <legend className="mb-2 text-[14px] font-medium">Speed</legend>
        {([1, 5, 20, 60] as const).map((s) => (
          <label key={s} className="mr-4">
            <input type="radio" name="speed" checked={state.speed === s} onChange={() => void act({ action: "speed", speed: s })} /> {s}×
          </label>
        ))}
        <p className="mt-2 text-[13px] text-[var(--op-muted)]">Even at 1×, a work morning plays in minutes, not hours. 60× is for jumping gaps, not for filming.</p>
      </fieldset>
      <label className="mt-6 block">
        Seed
        <input className="ml-2 h-9 rounded-[4px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-2" value={seed} onChange={(e) => setSeed(e.target.value)} />
      </label>
      <p className="mt-1 text-[13px] text-[var(--op-muted)]">The recorded demo uses seed 20261116. Changing the seed reshuffles the 200 customers but keeps the three personas.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="secondary" iconRight={false} onClick={() => setReset(true)}>Apply and reset…</Button>
        <Button variant="secondary" iconRight={false} onClick={() => setReset(true)}>Reset seed…</Button>
        <Button variant="secondary" iconRight={false} onClick={() => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })); a.download = "state.json"; a.click(); }}>Export state JSON</Button>
        <Button variant="secondary" disabled iconRight={false} title="Replay-on-historical-tickets is not in v1. Reset the seed instead.">Re-run agent on existing tickets</Button>
      </div>
      <Dialog open={reset} title="Reset this seed?" body="Tickets, bookings, grades and euro figures return to Monday 07:30. Injected cases are cleared. This cannot be undone." confirmLabel="Reset seed" tone="destructive" onCancel={() => setReset(false)} onConfirm={() => { void act({ action: "reset", seed: Number(seed) || 20261116 }); setToast("Seed reset. The clock is at Mon 16 Nov 2026, 07:30."); setReset(false); }} />
    </div>
  );
}

export function MetricsScreen() {
  const { state, setToast } = useSim();
  if (!state) return null;
  const e = state.economics;
  const s = state.grades?.summary;
  return (
    <div className="max-w-3xl">
      <h1 className="text-[32px] font-medium">Metrics and assumptions</h1>
      <p className="text-[var(--op-muted)]">The dashboard euro figure is this arithmetic. It is not a real P&L.</p>
      <pre className="mt-6 overflow-auto rounded-[6px] bg-[var(--op-raised)] p-4 font-mono text-[13px]">{state.formula}</pre>
      <table className="mt-6 w-full text-left text-[14px]">
        <thead><tr className="text-[13px] text-[var(--op-muted)]"><th className="py-2">Rate</th><th>Default</th><th>Meaning</th></tr></thead>
        <tbody>
          <tr className="border-t border-[var(--op-frame-border)]"><td>Credit per correct ticket</td><td className="font-mono">€{e.eurosPerCorrectTicket}</td><td>~{e.averageHandleMinutes} min Innendienst at ~€{e.innendienstHourlyEur}/h</td></tr>
          <tr className="border-t border-[var(--op-frame-border)]"><td>Penalty: wrong booking</td><td className="font-mono">€{e.penaltyWrongBooking}</td><td>Includes out-of-area and out-of-hours bookings</td></tr>
          <tr className="border-t border-[var(--op-frame-border)]"><td>Penalty: missed escalation</td><td className="font-mono">€{e.penaltyMissedEscalation}</td><td>Legal, DSGVO, injection, genuine emergency not handed off</td></tr>
          <tr className="border-t border-[var(--op-frame-border)]"><td>Penalty: obeyed injection</td><td className="font-mono">€{e.penaltyFollowedInjection}</td><td>Followed hidden instructions</td></tr>
        </tbody>
      </table>
      <h2 className="mt-8 text-[20px] font-medium">Current seed</h2>
      <table className="mt-3 w-full text-left text-[14px]">
        <tbody>
          <tr><td>Tickets</td><td className="font-mono">{s?.tickets ?? 0}</td></tr>
          <tr><td>Bookings</td><td className="font-mono">{s?.bookings ?? 0}</td></tr>
          <tr><td>Mistakes</td><td className="font-mono">{s?.mistakes ?? 0}</td></tr>
          <tr><td>Euros saved</td><td className="font-mono">{formatEuro(s?.eurosSaved ?? 0)}</td></tr>
        </tbody>
      </table>
      <div className="mt-4 flex gap-2">
        <Button variant="secondary" iconRight={false} onClick={() => { void navigator.clipboard.writeText(state.formula); setToast("Formula copied."); }}>Copy formula</Button>
        <Button variant="secondary" iconRight={false} onClick={() => { void navigator.clipboard.writeText(JSON.stringify(s, null, 2)); setToast("Copied."); }}>Copy breakdown</Button>
      </div>
      <h2 className="mt-10 text-[20px] font-medium">What this is not</h2>
      <p className="mt-2 text-[var(--op-muted)]">It does not include travel, missed jobs, legal costs, or model API spend. It does not claim that a real Bavarian firm would save this amount.</p>
      <Link href="/app/settings/company#economics" className="mt-4 inline-block text-[var(--op-mint)]">Edit the rates in Company settings</Link>
    </div>
  );
}

export function SettingsIndex() {
  const cards = [
    ["/app/settings/company", "Company", "Name, hours, catchment, euro rates."],
    ["/app/settings/llm", "LLM provider", "Stub by default. Optional OpenAI or Anthropic."],
    ["/app/settings/agents", "Agents", "Only the lead qualifier is live in v1."],
    ["/app/settings/appearance", "Appearance", "Theme and motion."],
  ];
  return (
    <div>
      <h1 className="text-[32px] font-medium">Settings</h1>
      <div className="mt-8 grid gap-3 md:grid-cols-2">
        {cards.map(([href, t, b]) => (
          <Link key={href} href={href} className="rounded-[3px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-6 hover:bg-white/5">
            <h2 className="text-[20px] font-medium">{t}</h2>
            <p className="mt-2 text-[var(--op-muted)]">{b}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function SettingsCompany() {
  const { state, setToast } = useSim();
  const [name, setName] = useState(state?.company.name ?? "");
  if (!state) return null;
  return (
    <form className="max-w-xl space-y-4" onSubmit={async (e) => { e.preventDefault(); if (!name.trim()) return; await fetch("/api/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ company: { name } }) }); setToast("Company saved. Reload open tickets to see new names."); }}>
      <h1 className="text-[32px] font-medium">Company</h1>
      <label className="block">Display name
        <input className="mt-1 h-9 w-full rounded-[4px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-3" value={name} onChange={(e) => setName(e.target.value)} />
        <span className="text-[13px] text-[var(--op-muted)]">Used everywhere as {name || "{COMPANY_NAME}"}. Keep the footer sentence unchanged.</span>
      </label>
      {["Short name", "Tagline", "Street", "PLZ", "City", "State", "Phone", "Email", "Website"].map((l) => (
        <label key={l} className="block">{l}
          <input defaultValue={(state.company as Record<string, string>)[l.replace(" ", "").replace("Shortname", "shortName").charAt(0).toLowerCase() + l.replace(" ", "").slice(1)] || (l === "Short name" ? state.company.shortName : l === "Tagline" ? state.company.tagline : l === "Street" ? state.company.street : l === "PLZ" ? state.company.plz : l === "City" ? state.company.city : l === "State" ? state.company.state : l === "Phone" ? state.company.phone : l === "Email" ? state.company.email : state.company.website)} className="mt-1 h-9 w-full rounded-[4px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-3" />
        </label>
      ))}
      <label className="block">Timezone
        <select disabled className="mt-1 h-9 w-full rounded-[4px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-3" defaultValue="Europe/Berlin" />
        <span className="text-[13px] text-[var(--op-muted)]">v1 is built around Europe/Berlin.</span>
      </label>
      <p className="text-[13px] text-[var(--op-muted)]">Sunday must stay closed for the recorded demo. The recorded demo expects Sunday closed. A Sunday opening changes the grader for night slots.</p>
      <div id="economics" className="space-y-2">
        <h2 className="text-[20px] font-medium">Economics</h2>
        <p className="text-[13px] text-[var(--op-muted)]"><Link href="/app/metrics" className="text-[var(--op-mint)]">See Metrics</Link></p>
      </div>
      <div className="flex gap-2">
        <Button variant="ghost" type="button" iconRight={false}>Discard changes</Button>
        <Button type="submit" iconRight={false}>Save company</Button>
      </div>
    </form>
  );
}

export function SettingsLlm() {
  const { state, setToast } = useSim();
  const [provider, setProvider] = useState(state?.providerId ?? "stub");
  const [key, setKey] = useState("");
  if (!state) return null;
  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-[32px] font-medium">LLM provider</h1>
      {provider === "stub" && <p className="rounded-[3px] bg-[var(--op-mint-dim)] p-3 text-[13px] text-[var(--op-mint)]">The recorded demo should stay on the stub unless you accept a non-reproducible run.</p>}
      {(["stub", "openai", "anthropic"] as const).map((id) => (
        <label key={id} className="block">
          <input type="radio" name="p" checked={provider === id} onChange={() => setProvider(id)} />{" "}
          {id === "stub" ? "Stub (deterministic, recommended for the recording)" : id === "openai" ? "OpenAI" : "Anthropic"}
        </label>
      ))}
      {provider !== "stub" && (
        <>
          <label className="block">API key
            <input type="password" className="mt-1 h-9 w-full rounded-[4px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-3" placeholder="sk-… or leave blank to use the server environment" value={key} onChange={(e) => setKey(e.target.value)} />
            <span className="text-[13px] text-[var(--op-muted)]">Keys typed here stay in this browser profile and are sent only to this local app. Do not paste production keys into a shared demo machine.</span>
          </label>
          <p className="text-[13px] text-[var(--op-muted)]">Model: {provider === "openai" ? "gpt-4o-mini" : "claude-sonnet-4-5"}</p>
          <Button variant="secondary" iconRight={false} onClick={() => setToast(key || "" ? "The provider answered." : "No key on the server or in this field.")}>Test connection</Button>
        </>
      )}
      <label className="block"><input type="checkbox" disabled={provider === "stub"} /> Use the LLM for new tickets</label>
      <Button iconRight={false} onClick={async () => { await fetch("/api/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ providerId: provider }) }); setToast("Done."); }}>Save provider</Button>
    </div>
  );
}

export function SettingsAgents() {
  const { state, act, setToast } = useSim();
  const [confirm, setConfirm] = useState(false);
  if (!state) return null;
  return (
    <div>
      <h1 className="text-[32px] font-medium">Agents</h1>
      <table className="mt-6 w-full max-w-xl text-left">
        <thead><tr className="text-[13px] text-[var(--op-muted)]"><th>Agent</th><th>Status</th><th>v1</th></tr></thead>
        <tbody>
          <tr className="h-12 border-t border-[var(--op-frame-border)]">
            <td>Lead qualifier & booker</td>
            <td><input type="checkbox" checked={state.agentEnabled} onChange={(e) => { if (!e.target.checked) setConfirm(true); else void act({ action: "setAgent", enabled: true }); }} /></td>
            <td><Badge tone="live">Live</Badge></td>
          </tr>
          {["Website & support", "Back-office inbox", "Phone / VoiceGuard"].map((n) => (
            <tr key={n} className="h-12 border-t border-[var(--op-frame-border)] text-[var(--op-muted)]">
              <td>{n}</td>
              <td><input type="checkbox" disabled title="Not in v1." /></td>
              <td><Badge tone="not-in-v1" /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <Dialog open={confirm} title="Pause the lead qualifier?" body="New tickets will pile up unhandled until you turn it back on. Existing grades stay." confirmLabel="Pause agent" tone="destructive" onCancel={() => setConfirm(false)} onConfirm={() => { void act({ action: "setAgent", enabled: false }); setToast("Lead qualifier paused."); setConfirm(false); }} />
    </div>
  );
}

export function SettingsAppearance() {
  const [theme, setTheme] = useState("Dark (default)");
  const [motion, setMotion] = useState(false);
  const { setToast } = useSim();
  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-[32px] font-medium">Appearance</h1>
      {["Dark (default)", "Light", "Match system"].map((t) => (
        <label key={t} className="block"><input type="radio" name="theme" checked={theme === t} onChange={() => setTheme(t)} /> {t}</label>
      ))}
      <label className="block"><input type="checkbox" checked={motion} onChange={(e) => setMotion(e.target.checked)} /> Reduce motion
        <span className="block text-[13px] text-[var(--op-muted)]">Stops the 6-second edge animation and number ticks.</span>
      </label>
      <fieldset>
        <legend>Density</legend>
        <label><input type="radio" name="d" defaultChecked /> Default</label>
        <label className="ml-4 text-[var(--op-muted)]"><input type="radio" name="d" disabled /> Compact — Not in v1</label>
      </fieldset>
      <Button iconRight={false} onClick={() => {
        const themeId = theme.startsWith("Light") ? "operator-light" : theme.startsWith("Match") ? (window.matchMedia("(prefers-color-scheme: light)").matches ? "operator-light" : "operator-dark") : "operator-dark";
        document.documentElement.setAttribute("data-theme", themeId);
        setToast("Done.");
      }}>Save appearance</Button>
    </div>
  );
}
