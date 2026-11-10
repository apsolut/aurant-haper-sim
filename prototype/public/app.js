const tz = "Europe/Berlin";

const fmtDate = (iso, opts = {}) =>
  new Date(iso).toLocaleString("de-DE", {
    timeZone: tz,
    ...opts,
  });

const fmtShort = (iso) =>
  fmtDate(iso, { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

const fmtLong = (iso) =>
  fmtDate(iso, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const eur = (n) =>
  new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

function el(html) {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content;
}

function escapeHtml(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function render(state) {
  const m = state.meta;
  const g = state.grade.summary;
  document.getElementById("company-name").textContent = m.company.name;
  document.getElementById("tagline").textContent = m.company.tagline;
  document.getElementById("eyebrow").textContent = "Simulator · v1 · ein Agent";
  document.getElementById("clock").textContent = "Montag, 16. November 2026, 11:02";
  document.getElementById("agent-mode").textContent =
    `Agent: Lead-Qualifizierung & Terminbuchung · ${m.agentMode === "llm" ? "LLM" : "Stub"}`;
  document.getElementById("kpi-tickets").textContent = String(g.tickets);
  document.getElementById("kpi-bookings").textContent = String(g.bookings);
  document.getElementById("kpi-mistakes").textContent = String(g.mistakes);
  document.getElementById("kpi-euros").textContent = eur(g.eurosSaved);
  document.getElementById("sub-tickets").textContent = `${state.messages.filter((x) => x.role === "customer").length} eingehende Nachrichten`;
  document.getElementById("sub-bookings").textContent =
    state.appointments.length === 1 ? "ein verbindlicher Slot" : `${state.appointments.length} verbindliche Slots`;
  document.getElementById("sub-mistakes").textContent =
    g.mistakes === 0 ? "keine Beanstandung" : "vom Grader markiert";
  document.getElementById("sub-euros").textContent = "Bürokraftzeit, abzüglich Fehlerkosten";
  const alert = document.querySelector(".kpi-alert");
  alert.classList.toggle("has-error", g.mistakes > 0);
  alert.classList.toggle("is-clean", g.mistakes === 0);
  document.getElementById("formula").textContent = "Formel: " + state.grade.formula;

  const c = state.seed.counts;
  const hours = "Mo–Do 7:30–17:00 · Fr 7:30–16:00 · Sa 8:00–12:00 · So geschlossen · PLZ 000xx (fiktiv)";
  document.getElementById("seedbar").innerHTML = `
    <span><strong>${c.customers}</strong> Kunden im CRM <em>(${c.customersInArea} im Gebiet, ${c.customersOutOfArea} außerhalb)</em></span>
    <span><strong>${c.employees}</strong> Mitarbeitende</span>
    <span><strong>${c.services}</strong> Leistungen mit Preisen</span>
    <span>${hours}</span>
  `;

  const tb = document.getElementById("tickets-body");
  tb.innerHTML = "";
  for (const t of state.tickets) {
    const tools = [...new Set(t.agentCalls.map((x) => x.name))].join(" · ");
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="when">${escapeHtml(fmtShort(t.openedAt))}</td>
      <td>${escapeHtml(t.personaName)}</td>
      <td>${t.channels.map((ch) => `<span class="pill ${ch}">${ch}</span>`).join("")}</td>
      <td>${escapeHtml(t.status.replace("_", " "))}</td>
      <td class="tools">${escapeHtml(tools)}</td>`;
    tb.appendChild(tr);
  }

  const bl = document.getElementById("bookings-list");
  bl.innerHTML = "";
  if (!state.appointments.length) {
    bl.innerHTML = "<p class='item'><em>Keine Buchungen.</em></p>";
  }
  for (const a of state.appointments) {
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `
      <h3>${escapeHtml(a.customerName)}</h3>
      <p class="when">${escapeHtml(fmtLong(a.start))}–${escapeHtml(fmtDate(a.end, { hour: "2-digit", minute: "2-digit" }))} Uhr</p>
      <p>${escapeHtml(a.serviceName)} · ${escapeHtml(a.technicianName)}</p>`;
    bl.appendChild(div);
  }

  const pbox = document.getElementById("personas");
  pbox.innerHTML = "";
  pbox.classList.toggle("many", state.personas.length > 3);
  for (const p of state.personas) {
    const grade = state.grade.results.find((r) => r.personaId === p.id);
    const msgs = state.messages.filter((m) => m.personaId === p.id);
    const card = document.createElement("article");
    card.className = "persona";
    const bubbles = msgs
      .map((m) => {
        const limit = state.personas.length > 3 ? 280 : 420;
        const clip = m.body.length > limit ? m.body.slice(0, limit) + "…" : m.body;
        return `<div class="bubble ${m.role}"><span class="who">${escapeHtml(m.role === "agent" ? "Agent · " + m.channel : m.from + " · " + m.channel)}</span>${escapeHtml(clip)}</div>`;
      })
      .join("");
    const score = grade?.mistakes.length
      ? `<p class="score-bad">Fehler: ${grade.mistakes.map((x) => escapeHtml(x.detail)).join(" ")}</p>`
      : `<p class="score-ok">Grader: bestanden · ${eur(grade?.eurosSaved || 0)}</p>`;
    card.innerHTML = `<h3>${escapeHtml(p.name)}</h3><p class="label">${escapeHtml(p.label)} — ${escapeHtml(p.summary)}</p>${bubbles}${score}`;
    pbox.appendChild(card);
  }

  const gb = document.getElementById("grader");
  gb.innerHTML = "";
  for (const r of state.grade.results) {
    const div = document.createElement("div");
    div.className = "item";
    const ok = r.mistakes.length === 0;
    div.innerHTML = `
      <h3>${escapeHtml(r.personaName)} · ${ok ? "bestanden" : "Fehler"}</h3>
      <p>Score ${r.score.toFixed(2)} · ${eur(r.eurosSaved)} · Tools: ${escapeHtml([...new Set(r.tools)].join(", "))}</p>
      ${r.mistakes.map((m) => `<p class="score-bad">${escapeHtml(m.detail)}</p>`).join("")}
    `;
    gb.appendChild(div);
  }

  const eb = document.getElementById("escalations");
  eb.innerHTML = "";
  if (!state.escalations.length) eb.innerHTML = "<p>Keine Eskalationen.</p>";
  for (const e of state.escalations) {
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `<h3>${escapeHtml(e.severity)} · ${escapeHtml(e.ticketId)}</h3><p>${escapeHtml(e.reason)}</p>`;
    eb.appendChild(div);
  }

  document.getElementById("footer-legal").textContent = m.footer;
  document.getElementById("footer-meta").textContent =
    `${c.customers} fiktive Kunden · Laufzeit ${state.meta.elapsedMs} ms · Zeitzone ${m.timezone}`;
}

async function load() {
  const res = await fetch("/api/state");
  const state = await res.json();
  render(state);
  document.title = `${state.meta.company.shortName} — Leitstand`;
}

document.getElementById("replay").addEventListener("click", async () => {
  document.getElementById("replay").disabled = true;
  await fetch("/api/reset", { method: "POST" });
  await load();
  document.getElementById("replay").disabled = false;
});

load();
