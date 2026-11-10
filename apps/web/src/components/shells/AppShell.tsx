"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Calendar,
  Command,
  Euro,
  FlaskConical,
  Gauge,
  Inbox,
  LayoutDashboard,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Users,
  PanelLeft,
} from "lucide-react";
import { BrandMark, Button, Dialog, FooterLegal, Toast } from "@/components/ui/ui";
import { useSim } from "@/hooks/useSim";
import { formatEuro } from "@/lib/format";

const FOOTER = "Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.";

const NAV = [
  { href: "/app", label: "Dashboard", icon: LayoutDashboard, match: (p: string) => p === "/app" },
  { href: "/app/feed", label: "Live feed", icon: Activity, match: (p: string) => p.startsWith("/app/feed") },
  { href: "/app/inbox", label: "Inbox", icon: Inbox, match: (p: string) => p.startsWith("/app/inbox") || p.startsWith("/app/traces") },
  { href: "/app/calendar", label: "Calendar", icon: Calendar, match: (p: string) => p.startsWith("/app/calendar") },
  { href: "/app/crm", label: "Customers", icon: Users, match: (p: string) => p.startsWith("/app/crm") || p.startsWith("/app/staff") },
  { href: "/app/scenarios", label: "Scenarios", icon: FlaskConical, match: (p: string) => p.startsWith("/app/scenarios") },
  { href: "/app/metrics", label: "Metrics", icon: Euro, match: (p: string) => p.startsWith("/app/metrics") },
  { href: "/app/simulation", label: "Simulation", icon: Gauge, match: (p: string) => p.startsWith("/app/simulation") },
  { href: "/app/settings", label: "Settings", icon: Settings, match: (p: string) => p.startsWith("/app/settings") },
];

export function AppShell({ children, embedded = false }: { children: React.ReactNode; embedded?: boolean }) {
  const path = usePathname();
  const router = useRouter();
  const { state, act, toast, setToast, loading } = useSim();
  const [collapsed, setCollapsed] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [palette, setPalette] = useState(false);
  const [query, setQuery] = useState("");
  const [help, setHelp] = useState(false);
  const [gPending, setGPending] = useState(false);

  const pending = state?.eventsRemaining ?? 0;
  const inboxBadge = state?.kpis.openTickets ?? 0;
  const calBadge = state?.kpis.weekBookings ?? 0;

  useEffect(() => {
    const isField = (el: EventTarget | null) => {
      const t = el as HTMLElement | null;
      return t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPalette(false);
        setHelp(false);
        setResetOpen(false);
        return;
      }
      if (isField(e.target)) return;
      if (e.key === " " && !palette) {
        e.preventDefault();
        void act({ action: state?.playing ? "pause" : "play" });
        setToast(state?.playing ? "Simulation paused." : `Simulation playing at ${state?.speed ?? 1}×.`);
      }
      if (e.key === "1") void act({ action: "speed", speed: 1 }).then(() => setToast("Speed set to 1×."));
      if (e.key === "2") void act({ action: "speed", speed: 5 }).then(() => setToast("Speed set to 5×."));
      if (e.key === "3") void act({ action: "speed", speed: 20 }).then(() => setToast("Speed set to 20×."));
      if (e.key === "4") void act({ action: "speed", speed: 60 }).then(() => setToast("Speed set to 60×."));
      if (e.key === "R" && e.shiftKey) setResetOpen(true);
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || e.key === "/") {
        e.preventDefault();
        setPalette(true);
      }
      if (e.key === "?") setHelp(true);
      if (e.key === "g" || e.key === "G") {
        setGPending(true);
        setTimeout(() => setGPending(false), 800);
      }
      if (gPending) {
        const map: Record<string, string> = { d: "/app", f: "/app/feed", i: "/app/inbox", c: "/app/crm", a: "/app/calendar", s: "/app/scenarios", m: "/app/metrics", ",": "/app/settings" };
        const dest = map[e.key.toLowerCase()] || (e.key === "," ? "/app/settings" : "");
        if (dest) {
          router.push(dest);
          setGPending(false);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [act, state?.playing, state?.speed, setToast, palette, gPending, router]);

  const items = useMemo(
    () =>
      [
        { group: "Go to", items: [
          ["Dashboard", "/app"], ["Live feed", "/app/feed"], ["Inbox", "/app/inbox"],
          ["Calendar", "/app/calendar"], ["Customers", "/app/crm"], ["Scenarios", "/app/scenarios"],
          ["Metrics", "/app/metrics"], ["Simulation", "/app/simulation"], ["Settings", "/app/settings"],
          ["Company site", "/world"], ["Landing", "/"],
        ]},
      ] as { group: string; items: [string, string][] }[],
    [],
  );
  const filtered = items
    .map((g) => ({
      ...g,
      items: g.items.filter(([l]) => l.toLowerCase().includes(query.toLowerCase())),
    }))
    .filter((g) => g.items.length);

  if (embedded) {
    return (
      <div data-theme="operator-dark" className="min-h-[480px] bg-[var(--op-canvas)] text-[var(--op-text)]">
        {children}
        <div className="px-4 py-2 text-[11px] text-[var(--op-muted)]">{FOOTER}</div>
      </div>
    );
  }

  return (
    <div data-theme="operator-dark" className="flex min-h-screen flex-col bg-[var(--op-canvas)] text-[var(--op-text)]">
      <a href="#sim-clock" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-black focus:px-3 focus:py-2">
        Skip to simulation clock
      </a>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-black focus:px-3 focus:py-2">
        Skip to main
      </a>
      <div className="flex min-h-0 flex-1">
        <aside
          className={`hidden flex-col border-r border-[var(--op-frame-border)] bg-[var(--op-panel)] md:flex ${collapsed ? "w-16" : "w-[220px]"}`}
        >
          <div className="flex h-[52px] items-center gap-2 px-3 text-[14px] font-medium">
            <BrandMark />
            {!collapsed && <span className="truncate">Aurant Haper Simulator</span>}
          </div>
          <nav className="flex-1 px-2 py-2">
            {NAV.map((n) => {
              const active = n.match(path);
              const badge = n.label === "Inbox" ? inboxBadge : n.label === "Calendar" ? calBadge : 0;
              const Icon = n.icon;
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={`mb-0.5 flex h-9 items-center gap-2 rounded-[6px] px-2 text-[14px] font-medium ${active ? "bg-white/5 text-white" : "text-[var(--op-muted)] hover:bg-white/5 hover:text-white"}`}
                >
                  <Icon className="size-4 shrink-0" strokeWidth={1.75} />
                  {!collapsed && <span className="flex-1">{n.label}</span>}
                  {!collapsed && badge > 0 && (
                    <span className="rounded-full bg-[var(--op-mint-dim)] px-1.5 font-mono text-[11px] text-[var(--op-mint)]">
                      {badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
          <button
            className="m-2 flex h-9 items-center gap-2 rounded-[6px] px-2 text-[13px] text-[var(--op-muted)] hover:text-white"
            onClick={() => setCollapsed((v) => !v)}
          >
            <PanelLeft className="size-4" />
            {!collapsed && "Collapse nav"}
          </button>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-[52px] items-center gap-3 border-b border-[var(--op-frame-border)] bg-[var(--op-panel)] px-3">
            <div id="sim-clock" className="flex min-w-0 items-center gap-3">
              <span className="font-mono text-[12px] uppercase tracking-[0.1em] text-[var(--op-mint)]">SIM</span>
              <span className="font-mono text-[16px] tabular-nums">
                {state?.clockReadout ?? "Mon 16 Nov 2026  07:30"}{" "}
                <span className="text-[var(--op-muted)]">{state?.clockZone ?? "CET"}</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--op-raised)] px-2 py-0.5 text-[12px]">
                <span className={`size-2 rounded-full ${state?.playing ? "bg-[var(--op-mint)]" : "bg-[var(--op-muted)]"}`} />
                {state?.playing ? "Playing" : "Paused"}
              </span>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  void act({ action: state?.playing ? "pause" : "play" });
                  setToast(state?.playing ? "Simulation paused." : `Simulation playing at ${state?.speed ?? 1}×.`);
                }}
                iconRight={false}
                title="Space"
              >
                {state?.playing ? (
                  <>
                    <Pause className="size-4" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="size-4" /> Play
                  </>
                )}
              </Button>
              <select
                className="h-9 rounded-[6px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-2 font-mono text-[13px]"
                value={state?.speed ?? 1}
                title="1 2 3 4"
                onChange={(e) => {
                  const speed = Number(e.target.value) as 1 | 5 | 20 | 60;
                  void act({ action: "speed", speed });
                  setToast(`Speed set to ${speed}×.`);
                }}
              >
                <option value={1}>1×</option>
                <option value={5}>5×</option>
                <option value={20}>20×</option>
                <option value={60}>60×</option>
              </select>
              <Button variant="secondary" onClick={() => setResetOpen(true)} iconRight={false}>
                <RotateCcw className="size-4" /> Reset seed…
              </Button>
              <Button variant="ghost" href="/world" className="hidden lg:inline-flex" iconRight={false}>
                View company site
              </Button>
              <Button variant="ghost" onClick={() => setPalette(true)} iconRight={false} title="Open command palette">
                <Command className="size-4" /> ⌘K
              </Button>
            </div>
          </header>
          <main id="main" className="min-h-0 flex-1 overflow-auto p-6">
            {loading && !state ? <p className="text-[var(--op-muted)]">Loading the instrument…</p> : children}
          </main>
          <FooterLegal variant="app-sticky" sentence={FOOTER} />
        </div>
      </div>
      {/* mobile tabs */}
      <nav className="fixed inset-x-0 bottom-9 z-20 flex h-12 border-t border-[var(--op-frame-border)] bg-[var(--op-panel)] md:hidden">
        {NAV.filter((n) => ["Dashboard", "Inbox", "Calendar"].includes(n.label)).map((n) => (
          <Link key={n.href} href={n.href} className="flex flex-1 flex-col items-center justify-center text-[11px] text-[var(--op-muted)]">
            <n.icon className="size-4" />
            {n.label}
          </Link>
        ))}
        <Link href="/app/settings" className="flex flex-1 flex-col items-center justify-center text-[11px] text-[var(--op-muted)]">
          More
        </Link>
      </nav>
      <Dialog
        open={resetOpen}
        title="Reset this seed?"
        body="Tickets, bookings, grades and euro figures return to Monday 07:30. Injected cases are cleared. This cannot be undone."
        confirmLabel="Reset seed"
        tone="destructive"
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          void act({ action: "reset" });
          setResetOpen(false);
          setToast("Seed reset. The clock is at Mon 16 Nov 2026, 07:30.");
        }}
      />
      {palette && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 pt-24" onClick={() => setPalette(false)}>
          <div
            className="w-full max-w-[640px] rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-raised)] shadow-[var(--shadow-raise)]"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
          >
            <input
              autoFocus
              className="h-12 w-full border-b border-[var(--op-frame-border)] bg-transparent px-4 outline-none"
              placeholder="Jump to a view, ticket, customer, or command…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div className="max-h-80 overflow-auto p-2">
              {filtered.length === 0 && <p className="p-3 text-[var(--op-muted)]">Nothing matches.</p>}
              {filtered.map((g) => (
                <div key={g.group}>
                  <div className="px-2 py-1 font-mono text-[11px] uppercase tracking-wider text-[var(--op-muted)]">{g.group}</div>
                  {g.items.map(([label, href]) => (
                    <button
                      key={href + label}
                      className="flex h-9 w-full items-center rounded-[4px] px-3 text-left hover:bg-white/5"
                      onClick={() => {
                        setPalette(false);
                        if (href === "/world") window.open("/world", "_blank");
                        else router.push(href);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              ))}
              <div className="px-2 py-1 font-mono text-[11px] uppercase tracking-wider text-[var(--op-muted)]">Simulation</div>
              {[
                ["Play", () => act({ action: "play" })],
                ["Pause", () => act({ action: "pause" })],
                ["Jump to next event", () => act({ action: "jump" })],
                ["Reset seed…", () => setResetOpen(true)],
              ].map(([label, fn]) => (
                <button
                  key={String(label)}
                  className="flex h-9 w-full items-center rounded-[4px] px-3 text-left hover:bg-white/5"
                  onClick={() => {
                    setPalette(false);
                    void (fn as () => void)();
                  }}
                >
                  {label as string}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {help && (
        <Dialog
          open
          title="Keyboard shortcuts"
          body="Space play/pause · 1–4 speed · Shift+R reset · ⌘K palette · G then D/F/I/C/A/S/M/, to go · J/K next row · E open trace · ? this sheet."
          confirmLabel="Close"
          onCancel={() => setHelp(false)}
          onConfirm={() => setHelp(false)}
        />
      )}
      <Toast message={toast} />
      <span className="sr-only">{formatEuro(state?.kpis.eurosSaved ?? 0)} · {pending} events remaining</span>
    </div>
  );
}
