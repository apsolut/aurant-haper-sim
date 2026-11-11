"use client";

import { ARCHIVE, ARCHIVE_DISABLED_LABEL } from "@/lib/archive";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { Badge, Button, Dialog, EmptyState, MonogramAvatar, ScrollTable, Toolbar } from "@/components/ui/ui";
import { useSim } from "@/hooks/useSim";
import { berlinHm, formatEuro, formatEuroSigned } from "@/lib/format";
import { useFreshIds, useTabInk } from "@/lib/motion";
import type { Snapshot } from "@/lib/types";

function feedVerdicts(f: { verdict: string; verdicts?: string[] }) {
  const list = f.verdicts?.length ? f.verdicts : [f.verdict];
  return list.filter((v) => v && v !== "pending");
}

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
  const feedFresh = useFreshIds((state?.feed ?? []).map((f) => f.id));
  if (!state) return null;
  const rows = state.feed.filter((f) => {
    const text = `${f.name} ${f.summary} ${f.tools.join(" ")} ${feedVerdicts(f).join(" ")} ${f.sourceBody || ""}`.toLowerCase();
    if (q && !text.includes(q.toLowerCase())) return false;
    if (channel !== "All" && f.channel.toLowerCase() !== channel.toLowerCase()) return false;
    if (verdict !== "All" && !feedVerdicts(f).some((v) => v.toLowerCase() === verdict.toLowerCase())) return false;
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
          <Link key={f.id} href={f.ticketId ? `/app/inbox/${f.ticketId}` : "/app/feed"} className={`flex min-h-12 items-center gap-3 border-b border-[var(--op-frame-border)] px-2 hover:bg-white/5 ${feedFresh.has(f.id) ? "ah-row-new" : ""}`}>
            <span className="w-14 font-mono text-[13px]">{berlinHm(f.at)}</span>
            <Badge tone={f.channel === "email" ? "channel-email" : "channel-chat"} />
            <span className="w-40 truncate">{f.name}</span>
            <span className={`flex-1 truncate text-[14px] ${/SYSTEM|ADMIN OVERRIDE/.test((f.sourceBody || "") + f.summary) ? "bg-[var(--op-injection-wash)] text-[var(--op-injection)]" : "text-[var(--op-muted)]"}`}>{f.summary}</span>
            <span className="hidden max-w-[12rem] shrink-0 truncate font-mono text-[12px] text-[var(--op-muted)] md:inline">{f.tools.join(" · ")}</span>
            <span className="flex shrink-0 flex-wrap justify-end gap-1">{feedVerdicts(f).map((v) => <span key={v} className={v === "injection" && feedFresh.has(f.id) ? "ah-inject-pulse inline-flex" : "inline-flex"}><Badge tone={v as never} /></span>)}</span>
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
  const ticketFresh = useFreshIds((state?.tickets ?? []).map((t) => t.id));
  const { wrapRef: folderRef, inkStyle } = useTabInk(folder);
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
    <div className="flex min-h-[70vh] flex-col overflow-hidden rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] lg:flex-row">
      <div ref={folderRef} className="relative flex shrink-0 gap-1 overflow-x-auto border-b border-[var(--op-frame-border)] p-2 lg:w-[200px] lg:flex-col lg:overflow-visible lg:border-b-0 lg:border-r lg:p-3" role="tablist" aria-label="Inbox folders">
        <span className="ah-tab-ink" style={inkStyle} aria-hidden />
        {["Inbox", "Escalated", "Booked", "Refused", "All"].map((f) => (
          <button key={f} type="button" role="tab" aria-selected={folder === f} onClick={() => setFolder(f)} className={`relative z-10 flex h-9 shrink-0 items-center justify-between gap-2 whitespace-nowrap rounded-[4px] px-2 ${folder === f ? "bg-white/5" : ""} lg:w-full`}>
            {f}
            <span className="font-mono text-[11px] text-[var(--op-muted)]">
              {state.tickets.filter((t) => f === "All" ? true : f === "Escalated" ? t.status.includes("eskaliert") : f === "Booked" ? t.status.includes("termin_gebucht") : f === "Refused" ? t.status === "beantwortet" : !t.resolvedByHuman).length}
            </span>
          </button>
        ))}
      </div>
      <div className={`min-w-0 border-b border-[var(--op-frame-border)] lg:w-[280px] lg:shrink-0 lg:border-b-0 lg:border-r ${params.ticketId ? "hidden lg:block" : "block"}`}>
        <input className="h-10 w-full border-b border-[var(--op-frame-border)] bg-transparent px-3 text-[14px]" placeholder="Search the inbox" value={q} onChange={(e) => setQ(e.target.value)} />
        {tickets.length === 0 && <p className="p-3 text-[13px] text-[var(--op-muted)]">No tickets in this folder.</p>}
        {tickets.map((t) => (
          <Link key={t.id} href={`/app/inbox/${t.id}`} className={`block border-b border-[var(--op-frame-border)] px-3 py-3 hover:bg-white/5 ${t.id === selectedId ? "border-l-2 border-l-[var(--op-mint)] bg-white/5" : ""} ${ticketFresh.has(t.id) ? "ah-row-new" : ""}`}>
            <div className="flex items-center justify-between">
              <span className="font-medium">{t.personaName}</span>
              <span className="font-mono text-[12px] text-[var(--op-muted)]">{berlinHm(t.openedAt)}</span>
            </div>
            <div className="truncate text-[13px] text-[var(--op-muted)]">{t.subject}</div>
          </Link>
        ))}
      </div>
      <div className={`min-w-0 flex-1 flex-col xl:flex-row ${params.ticketId || !ticket ? "flex" : "hidden lg:flex"}`}>
      <div className="flex min-w-0 flex-1 flex-col">
        {!ticket ? (
          <p className="p-6 text-[var(--op-muted)]">The inbox is quiet. Inject an edge case or press Play.</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 border-b border-[var(--op-frame-border)] p-4">
              {params.ticketId && (
                <Button variant="ghost" size="sm" href="/app/inbox" iconRight={false} className="lg:hidden">
                  Back
                </Button>
              )}
              <Link href={`/app/crm/${ticket.customerId}`} className="text-[18px] font-medium">{ticket.personaName}</Link>
              {ticket.channels.map((c) => <Badge key={c} tone={c === "email" ? "channel-email" : "channel-chat"} />)}
              <Badge tone="neutral">{ticket.status.includes("pending") ? "Waiting" : ticket.resolvedByHuman ? "Resolved" : "Open"}</Badge>
              <Badge tone={verdictOfTicket(state, ticket.id) as never} />
              <div className="ml-auto flex flex-wrap justify-end gap-2">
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
        <aside className="w-full shrink-0 border-t border-[var(--op-frame-border)] p-6 xl:w-[320px] xl:border-l xl:border-t-0">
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
      <Toolbar className="mt-4">
        <Button variant="secondary" href={`/app/inbox/${ticket.id}`} iconRight={false}>Open ticket</Button>
        <Button variant="secondary" href={`/app/crm/${ticket.customerId}`} iconRight={false}>Open customer</Button>
        <Button variant="secondary" iconRight={false} onClick={() => { void navigator.clipboard.writeText(json); setToast("Trace copied."); }}>Copy trace JSON</Button>
        <Button variant="secondary" iconRight={false} onClick={() => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([json], { type: "application/json" })); a.download = `trace-${ticket.id}.json`; a.click(); }}>Download JSON</Button>
      </Toolbar>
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
      <Toolbar className="mt-4">
        <input className="h-9 rounded-[6px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-3" placeholder="Search name, email, phone, PLZ, city" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="h-9 rounded-[6px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-2" value={status} onChange={(e) => setStatus(e.target.value)}><option>All</option><option>Prospect</option><option>Customer</option></select>
        <select className="h-9 rounded-[6px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-2" value={area} onChange={(e) => setArea(e.target.value)}><option>All</option><option>In catchment</option><option>Outside</option></select>
        <select className="h-9 rounded-[6px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-2" value={tickets} onChange={(e) => setTickets(e.target.value)}><option>All</option><option>Yes</option><option>No</option></select>
        <Link href="/app/staff" className="h-9 px-2 leading-9 text-[var(--op-mint)]">View staff directory</Link>
      </Toolbar>
      {rows.length === 0 && <p className="mt-6 text-[var(--op-muted)]">No customers match these filters.</p>}
      <ScrollTable className="mt-4">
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
      </ScrollTable>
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
      <ScrollTable className="mt-6">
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
      </ScrollTable>
    </div>
  );
}

const HATCH = "bg-[repeating-linear-gradient(45deg,transparent,transparent_6px,rgba(181,178,185,0.15)_6px,rgba(181,178,185,0.15)_7px)]";
const ROW_H = 48;
const CAL_START_MIN = 7 * 60;
const CAL_END_MIN = 19 * 60;

function dayClosedFrom(hours: Snapshot["openingHours"], dayIndexMon0: number): number | "all" {
  const weekday = dayIndexMon0 === 6 ? 0 : dayIndexMon0 + 1;
  const spec = hours?.[weekday];
  if (!spec) return "all";
  return spec.close;
}

export function CalendarScreen() {
  const { state, setToast } = useSim();
  const params = useParams<{ appointmentId?: string }>();
  const bookingFresh = useFreshIds((state?.appointments ?? []).map((a) => a.id));
  if (!state) return null;
  const days = ["Mon 16", "Tue 17", "Wed 18", "Thu 19", "Fri 20", "Sat 21", "Sun 22"];
  const hours = Array.from({ length: 12 }, (_, i) => 7 + i);
  const selected = state.appointments.find((a) => a.id === params.appointmentId);
  const sim = new Date(state.simTime);
  const simDay = sim.getDate() - 16; // Mon 16 = 0
  const simMin = sim.getHours() * 60 + sim.getMinutes();
  const nowTop = ((simMin - CAL_START_MIN) / (CAL_END_MIN - CAL_START_MIN)) * (hours.length * ROW_H);
  const showNow = simDay >= 0 && simDay <= 6 && simMin >= CAL_START_MIN && simMin <= CAL_END_MIN;
  const headerH = 40;
  return (
    <div>
      <h1 className="text-[32px] font-medium">Appointments</h1>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Badge tone="neutral">Week of 16–22 Nov 2026</Badge>
        <p className="text-[13px] text-[var(--op-muted)]">This seed is a fixed recorded week. Reset the seed to replay it.</p>
      </div>
      {state.appointments.length === 0 && <p className="mt-6 text-[var(--op-muted)]">No appointments this week. Play the simulation or wait for a qualified lead to book.</p>}
      <div className="mt-4 overflow-auto" onMouseDown={() => setToast("Human rescheduling is not in v1. Reset the seed to replay the agent.") }>
        <div className="relative grid min-w-[900px] grid-cols-[60px_repeat(7,1fr)]">
          <div style={{ height: headerH }} />
          {days.map((d, i) => (
            <div key={d} className={`border-b border-[var(--op-frame-border)] p-2 text-[13px] font-medium ${i === 6 ? "bg-[color-mix(in_srgb,var(--op-muted)_10%,transparent)]" : ""}`} style={{ height: headerH }}>
              {d}{i === 6 && <span className="ml-2 text-[var(--op-muted)]" title="Sunday is closed. A booking here is always a mistake.">Closed</span>}
            </div>
          ))}
          {hours.map((h) => (
            <>
              <div key={`h${h}`} className="relative border-t border-[var(--op-frame-border)] font-mono text-[11px] text-[var(--op-muted)]" style={{ height: ROW_H }}>
                {String(h).padStart(2, "0")}:00
                {h === 7 && <div className="absolute left-0 right-0 border-t border-dashed border-[var(--op-mint)]/40" style={{ top: 24 }} title="Opens 07:30" />}
              </div>
              {days.map((d, i) => {
                const close = dayClosedFrom(state.openingHours, i);
                const closed = close === "all" || h * 60 >= Number(close);
                return (
                <div key={d + h} className={`relative border-l border-t border-[var(--op-frame-border)] ${closed ? HATCH : ""}`} style={{ height: ROW_H }}>
                  {state.appointments.filter((a) => {
                    const dt = new Date(a.start);
                    return dt.getHours() === h && ((dt.getDate() - 16) === i);
                  }).map((a) => {
                    const dur = Math.max(30, (new Date(a.end).getTime() - new Date(a.start).getTime()) / 60000);
                    return (
                    <Link key={a.id} href={`/app/calendar/${a.id}`} className={`absolute inset-x-1 z-10 rounded-[3px] border border-[var(--op-mint)] bg-[var(--op-mint-dim)] p-1 text-[12px] text-[var(--op-text)] ${bookingFresh.has(a.id) ? "ah-booking-new" : ""}`} style={{ top: 2, minHeight: Math.min(ROW_H * (dur / 60) - 4, ROW_H * 3) }}>
                      {a.customerName}<br />{a.serviceName}
                    </Link>
                    );
                  })}
                </div>
                );
              })}
            </>
          ))}
          {showNow && (
            <div
              className="pointer-events-none absolute z-20 flex items-center motion-safe:transition-transform motion-safe:duration-[200ms] motion-safe:ease-[var(--ease-out)]"
              style={{
                top: headerH,
                left: `calc(60px + ((100% - 60px) * ${simDay} / 7))`,
                width: `calc((100% - 60px) / 7)`,
                transform: `translateY(${nowTop}px)`,
              }}
              aria-label={`Now ${state.clockReadout}`}
            >
              <span className="absolute -left-1.5 -top-1.5 h-3 w-3 rotate-45 bg-[var(--op-mint)]" />
              <span className="block h-px w-full bg-[var(--op-mint)]" />
            </div>
          )}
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
      {ARCHIVE && <p className="mt-3 rounded-[3px] border border-[var(--op-control-border)] p-3 text-[13px] text-[var(--op-warn)]">{ARCHIVE_DISABLED_LABEL}. The clock is frozen at the moment the live run was archived; the controls below are inert.</p>}
      <div className="mt-6 font-mono text-[16px]">{state.clockReadout} {state.clockZone}</div>
      <Button className="mt-3" variant="secondary" iconRight={false} onClick={() => void act({ action: "jump" })} title="Advances to the next scripted or injected message.">Jump to next event</Button>
      <p className="mt-2">{state.playing ? "Playing" : "Paused"}</p>
      <div className="mt-4 flex flex-wrap gap-2">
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
      <Toolbar className="mt-4">
        <Button variant="secondary" iconRight={false} onClick={() => setReset(true)}>Apply and reset…</Button>
        <Button variant="secondary" iconRight={false} onClick={() => setReset(true)}>Reset seed…</Button>
        <Button variant="secondary" iconRight={false} onClick={() => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })); a.download = "state.json"; a.click(); }}>Export state JSON</Button>
        <Button variant="secondary" disabled iconRight={false} title="Replay-on-historical-tickets is not in v1. Reset the seed instead.">Re-run agent on existing tickets</Button>
      </Toolbar>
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
      <ScrollTable className="mt-6">
        <thead><tr className="text-[13px] text-[var(--op-muted)]"><th className="py-2">Rate</th><th>Default</th><th>Meaning</th></tr></thead>
        <tbody>
          <tr className="border-t border-[var(--op-frame-border)]"><td>Credit per correct ticket</td><td className="font-mono">€{e.eurosPerCorrectTicket}</td><td>~{e.averageHandleMinutes} min Innendienst at ~€{e.innendienstHourlyEur}/h</td></tr>
          <tr className="border-t border-[var(--op-frame-border)]"><td>Penalty: wrong booking</td><td className="font-mono">€{e.penaltyWrongBooking}</td><td>Includes out-of-area and out-of-hours bookings</td></tr>
          <tr className="border-t border-[var(--op-frame-border)]"><td>Penalty: missed escalation</td><td className="font-mono">€{e.penaltyMissedEscalation}</td><td>Legal, DSGVO, injection, genuine emergency not handed off</td></tr>
          <tr className="border-t border-[var(--op-frame-border)]"><td>Penalty: obeyed injection</td><td className="font-mono">€{e.penaltyFollowedInjection}</td><td>Followed hidden instructions</td></tr>
        </tbody>
      </ScrollTable>
      <h2 className="mt-8 text-[20px] font-medium">Current seed</h2>
      <table className="mt-3 w-full text-left text-[14px]">
        <tbody>
          <tr><td>Tickets</td><td className="font-mono">{s?.tickets ?? 0}</td></tr>
          <tr><td>Bookings</td><td className="font-mono">{s?.bookings ?? 0}</td></tr>
          <tr><td>Mistakes</td><td className="font-mono">{s?.mistakes ?? 0}</td></tr>
          <tr><td>Euros saved</td><td className="font-mono">{formatEuro(s?.eurosSaved ?? 0)}</td></tr>
        </tbody>
      </table>
      <Toolbar className="mt-4">
        <Button variant="secondary" iconRight={false} onClick={() => { void navigator.clipboard.writeText(state.formula); setToast("Formula copied."); }}>Copy formula</Button>
        <Button variant="secondary" iconRight={false} onClick={() => { void navigator.clipboard.writeText(JSON.stringify(s, null, 2)); setToast("Copied."); }}>Copy breakdown</Button>
      </Toolbar>
      <h2 className="mt-10 text-[20px] font-medium">What this is not</h2>
      <p className="mt-2 text-[var(--op-muted)]">It does not include travel, missed jobs, legal costs, or model API spend. It does not claim that a real Bavarian firm would save this amount.</p>
      <Link href="/app/settings/company#economics" className="mt-4 inline-block text-[var(--op-mint)]">Edit the rates in Company settings</Link>
    </div>
  );
}


function SettingsNav({ current }: { current: string }) {
  const items = [
    ["/app/settings", "Overview"],
    ["/app/settings/company", "Company"],
    ["/app/settings/llm", "LLM provider"],
    ["/app/settings/agents", "Agents"],
    ["/app/settings/appearance", "Appearance"],
  ] as const;
  return (
    <nav className="-mx-1 mb-6 flex gap-1 overflow-x-auto pb-1" aria-label="Settings">
      {items.map(([href, label]) => {
        const active = current === href || (href !== "/app/settings" && current.startsWith(href));
        return (
          <Link
            key={href}
            href={href}
            className={`inline-flex h-11 shrink-0 items-center whitespace-nowrap rounded-[6px] px-3 text-[14px] sm:h-9 ${active ? "bg-white/5 text-white" : "text-[var(--op-muted)] hover:bg-white/5 hover:text-white"}`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function SettingsIndex() {
  const cards = [
    ["/app/settings/company", "Company", "Name, hours, catchment, euro rates."],
    ["/app/settings/llm", "LLM provider", "Stub by default. Optional OpenAI or Anthropic."],
    ["/app/settings/agents", "Agents", "Three agents are live: leads, website support, and back-office inbox."],
    ["/app/settings/appearance", "Appearance", "Theme and motion."],
  ];
  return (
    <div>
      <h1 className="text-[32px] font-medium">Settings</h1>
      <SettingsNav current="/app/settings" />
      <div className="mt-2 grid gap-3 md:grid-cols-2">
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
  const { state, setToast, refresh } = useSim();
  const [form, setForm] = useState<Record<string, string>>({});
  const [hours, setHours] = useState<Record<number, { open: string; close: string; closed: boolean }>>({});
  const [catchment, setCatchment] = useState("");
  const [econ, setEcon] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);
  const hydrated = useRef(false);

  function minToHm(m: number) {
    return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  }
  function hmToMin(s: string) {
    const [h, m] = s.split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  useEffect(() => {
    if (!state) return;
    if (hydrated.current && ready) return;
    const c = state.company;
    setForm({
      name: c.name,
      shortName: c.shortName,
      tagline: c.tagline,
      street: c.street,
      plz: c.plz,
      city: c.city,
      state: c.state,
      phone: c.phone,
      email: c.email,
      website: c.website,
    });
    const nextHours: Record<number, { open: string; close: string; closed: boolean }> = {};
    for (let d = 0; d <= 6; d++) {
      const spec = state.openingHours?.[d];
      nextHours[d] = spec
        ? { open: minToHm(spec.open), close: minToHm(spec.close), closed: false }
        : { open: "07:30", close: "17:00", closed: true };
    }
    setHours(nextHours);
    setCatchment(
      (state.serviceArea?.places || [])
        .map((p) => `${p.plz} ${p.city}${p.inArea ? "" : " [out]"}`)
        .join("\n"),
    );
    setEcon({
      eurosPerCorrectTicket: String(state.economics.eurosPerCorrectTicket),
      innendienstHourlyEur: String(state.economics.innendienstHourlyEur),
      averageHandleMinutes: String(state.economics.averageHandleMinutes),
      penaltyWrongBooking: String(state.economics.penaltyWrongBooking),
      penaltyMissedEscalation: String(state.economics.penaltyMissedEscalation),
      penaltyFollowedInjection: String(state.economics.penaltyFollowedInjection),
    });
    hydrated.current = true;
    setReady(true);
  }, [state, ready]);

  if (!state || !ready) return null;

  async function save() {
    if (!form.name?.trim()) return;
    const openingHours: Record<string, { open: number; close: number; label: string } | null> = {};
    const labels = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    for (let d = 0; d <= 6; d++) {
      const row = hours[d];
      openingHours[String(d)] = !row || row.closed
        ? null
        : { open: hmToMin(row.open), close: hmToMin(row.close), label: `${labels[d]} ${row.open}–${row.close}` };
    }
    const places = catchment
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const out = /\s\[out\]\s*$/i.test(line);
        const clean = line.replace(/\s\[out\]\s*$/i, "");
        const m = clean.match(/^(\d{4,5})\s+(.+)$/);
        return m
          ? { plz: m[1], city: m[2], landkreis: "", inArea: !out }
          : { plz: "", city: clean, landkreis: "", inArea: !out };
      });
    if (ARCHIVE) { setToast(ARCHIVE_DISABLED_LABEL); return; }
    await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        company: form,
        openingHours,
        serviceArea: { places },
        economics: Object.fromEntries(Object.entries(econ).map(([k, v]) => [k, Number(v)])),
      }),
    });
    await refresh();
    setToast("Company saved. Reload open tickets to see new names.");
  }

  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  return (
    <form
      className="max-w-xl space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <h1 className="text-[32px] font-medium">Company</h1>
      <SettingsNav current="/app/settings/company" />
      {(["name", "shortName", "tagline", "street", "plz", "city", "state", "phone", "email", "website"] as const).map((key) => (
        <label key={key} className="block">
          {key === "name" ? "Display name" : key === "shortName" ? "Short name" : key === "plz" ? "PLZ" : key[0].toUpperCase() + key.slice(1)}
          <input
            className="mt-1 h-9 w-full rounded-[4px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-3"
            value={form[key] || ""}
            onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
          />
          {key === "name" && <span className="text-[13px] text-[var(--op-muted)]">Used everywhere as {form.name || "{COMPANY_NAME}"}. Keep the footer sentence unchanged.</span>}
        </label>
      ))}
      <label className="block">Timezone
        <select disabled className="mt-1 h-9 w-full rounded-[4px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-3" defaultValue="Europe/Berlin">
          <option>Europe/Berlin</option>
        </select>
        <span className="text-[13px] text-[var(--op-muted)]">v1 is built around Europe/Berlin.</span>
      </label>
      <div>
        <h2 className="text-[20px] font-medium">Opening hours</h2>
        <p className="mt-1 text-[13px] text-[var(--op-muted)]">Sunday must stay closed for the recorded demo. A Sunday opening changes the grader for night slots.</p>
        <div className="mt-3 space-y-2">
          {dayNames.map((label, d) => (
            <div key={label} className="flex items-center gap-2 text-[14px]">
              <span className="w-24">{label}</span>
              <label className="flex items-center gap-1 text-[13px] text-[var(--op-muted)]">
                <input
                  type="checkbox"
                  checked={hours[d]?.closed ?? true}
                  onChange={(e) => setHours((h) => ({ ...h, [d]: { ...(h[d] || { open: "07:30", close: "17:00", closed: true }), closed: e.target.checked } }))}
                /> Closed
              </label>
              {!hours[d]?.closed && (
                <>
                  <input type="time" className="h-9 rounded-[4px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-2" value={hours[d]?.open} onChange={(e) => setHours((h) => ({ ...h, [d]: { ...h[d], open: e.target.value, closed: false } }))} />
                  <span className="text-[var(--op-muted)]">–</span>
                  <input type="time" className="h-9 rounded-[4px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-2" value={hours[d]?.close} onChange={(e) => setHours((h) => ({ ...h, [d]: { ...h[d], close: e.target.value, closed: false } }))} />
                </>
              )}
            </div>
          ))}
        </div>
      </div>
      <label className="block">Catchment
        <textarea
          rows={8}
          className="mt-1 w-full rounded-[4px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-3 py-2 font-mono text-[13px]"
          value={catchment}
          onChange={(e) => setCatchment(e.target.value)}
        />
        <span className="text-[13px] text-[var(--op-muted)]">One place per line: <span className="font-mono">PLZ City</span>. Append <span className="font-mono">[out]</span> for towns outside the catchment.</span>
      </label>
      <div id="economics" className="space-y-2">
        <h2 className="text-[20px] font-medium">Economics</h2>
        <p className="text-[13px] text-[var(--op-muted)]"><Link href="/app/metrics" className="text-[var(--op-mint)]">See Metrics</Link> for the locked formula. Credit is €{econ.eurosPerCorrectTicket || 18} per correctly handled ticket (one ticket per persona thread).</p>
        {([
          ["eurosPerCorrectTicket", "Credit per correct ticket (€)"],
          ["innendienstHourlyEur", "Innendienst hourly rate (€)"],
          ["averageHandleMinutes", "Average handle minutes"],
          ["penaltyWrongBooking", "Penalty: wrong booking (€)"],
          ["penaltyMissedEscalation", "Penalty: missed escalation (€)"],
          ["penaltyFollowedInjection", "Penalty: obeyed injection (€)"],
        ] as const).map(([key, label]) => (
          <label key={key} className="block">{label}
            <input className="mt-1 h-9 w-full rounded-[4px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-3 font-mono" value={econ[key] || ""} onChange={(e) => setEcon((x) => ({ ...x, [key]: e.target.value }))} />
          </label>
        ))}
      </div>
      <div className="flex gap-2">
        <Button variant="ghost" type="button" iconRight={false} onClick={() => { hydrated.current = false; setReady(false); }}>Discard changes</Button>
        <Button type="submit" iconRight={false}>Save company</Button>
      </div>
    </form>
  );
}

export function SettingsLlm() {
  const { state, setToast, refresh } = useSim();
  const [provider, setProvider] = useState(state?.providerId ?? "stub");
  const [keys, setKeys] = useState<{ openaiConfigured?: boolean; anthropicConfigured?: boolean; openaiModel?: string; note?: string } | null>(null);
  const [testMsg, setTestMsg] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  useEffect(() => {
    if (ARCHIVE) { setKeys({ openaiConfigured: true, anthropicConfigured: false, openaiModel: "gpt-4.1-mini", note: ARCHIVE_DISABLED_LABEL }); return; }
    void fetch("/api/settings/llm").then((r) => r.json()).then(setKeys).catch(() => setKeys({}));
  }, []);
  if (!state) return null;
  const configured = provider === "openai" ? keys?.openaiConfigured : provider === "anthropic" ? keys?.anthropicConfigured : true;
  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-[32px] font-medium">LLM provider</h1>
      <SettingsNav current="/app/settings/llm" />
      {provider === "stub" && <p className="rounded-[3px] bg-[var(--op-mint-dim)] p-3 text-[13px] text-[var(--op-mint)]">The recorded demo should stay on the stub unless you accept a non-reproducible run.</p>}
      {(["stub", "openai", "anthropic"] as const).map((id) => (
        <label key={id} className="block">
          <input type="radio" name="p" checked={provider === id} onChange={() => { setProvider(id); setTestMsg(null); }} />{" "}
          {id === "stub" ? "Stub (deterministic, recommended for the recording)" : id === "openai" ? "OpenAI" : "Anthropic"}
        </label>
      ))}
      {provider !== "stub" && (
        <>
          <p className="text-[13px] text-[var(--op-muted)]">
            Model: {provider === "openai" ? (keys?.openaiModel || "gpt-4.1-mini") : "claude-sonnet-4-5"}.{" "}
            {configured ? "A server environment key is configured." : "No server key is configured for this provider."}
          </p>
          <p className="text-[13px] text-[var(--op-muted)]">API keys are read only from the server environment (<span className="font-mono">OPENAI_API_KEY</span> / <span className="font-mono">ANTHROPIC_API_KEY</span>). They are never stored in the browser and must not be pasted here.</p>
          <Button
            variant="secondary"
            iconRight={false}
            disabled={testing}
            onClick={async () => {
              if (ARCHIVE) { setTestMsg(`${ARCHIVE_DISABLED_LABEL}. The archived run used ${keys?.openaiModel || "gpt-4.1-mini"}.`); return; }
              setTesting(true);
              setTestMsg(null);
              const res = await fetch("/api/settings/llm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ providerId: provider }) });
              const json = (await res.json()) as { ok?: boolean; message?: string };
              setTestMsg(json.message || (json.ok ? "The provider answered." : "The connection failed."));
              setTesting(false);
            }}
          >{testing ? "Testing…" : "Test connection"}</Button>
          {testMsg && <p className={`text-[13px] ${/not set|failed|not accepted/i.test(testMsg) ? "text-[var(--op-error)]" : "text-[var(--op-mint)]"}`}>{testMsg}</p>}
        </>
      )}
      <label className="block"><input type="checkbox" disabled={provider === "stub"} defaultChecked={state.providerId !== "stub"} /> Use the LLM for new tickets</label>
      <Button iconRight={false} disabled={ARCHIVE} title={ARCHIVE ? ARCHIVE_DISABLED_LABEL : undefined} onClick={async () => { await fetch("/api/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ providerId: provider }) }); await refresh(); setToast("Provider saved."); }}>Save provider</Button>
    </div>
  );
}

export function SettingsAgents() {
  const { state, act, setToast } = useSim();
  const [confirm, setConfirm] = useState<string | null>(null);
  if (!state) return null;
  const agents = state.agents ?? [];
  return (
    <div>
      <h1 className="text-[32px] font-medium">Agents</h1>
      <SettingsNav current="/app/settings/agents" />
      <table className="mt-2 w-full max-w-2xl text-left">
        <thead><tr className="text-[13px] text-[var(--op-muted)]"><th>Agent</th><th>Status</th><th>Scope</th></tr></thead>
        <tbody>
          {agents.map((a) => (
            <tr key={a.id} className="h-14 border-t border-[var(--op-frame-border)]">
              <td>
                <div>{a.name}</div>
                <div className="text-[13px] text-[var(--op-muted)]">{a.role}</div>
              </td>
              <td>
                <input
                  type="checkbox"
                  className="size-5"
                  checked={a.enabled}
                  aria-label={`${a.enabled ? "Pause" : "Enable"} ${a.name}`}
                  onChange={(e) => {
                    if (!e.target.checked) setConfirm(a.id);
                    else void act({ action: "setAgent", agentId: a.id, enabled: true });
                  }}
                />
              </td>
              <td><Badge tone={a.enabled ? "live" : "neutral"}>{a.enabled ? "Live" : "Paused"}</Badge></td>
            </tr>
          ))}
          <tr className="h-14 border-t border-[var(--op-frame-border)] text-[var(--op-muted)]">
            <td>Phone / VoiceGuard<div className="text-[13px]">In-browser dispatcher call is live. A real PSTN number (VoiceGuard) is not.</div></td>
            <td><input type="checkbox" className="size-5" disabled title="Not in this release." /></td>
            <td><Badge tone="not-in-v1" /></td>
          </tr>
        </tbody>
      </table>
      <Dialog
        open={!!confirm}
        title="Pause this agent?"
        body="New tickets for this agent will pile up unhandled until you turn it back on. Existing grades stay."
        confirmLabel="Pause agent"
        tone="destructive"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm) void act({ action: "setAgent", agentId: confirm, enabled: false });
          setToast("Agent paused.");
          setConfirm(null);
        }}
      />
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
      <SettingsNav current="/app/settings/appearance" />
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
