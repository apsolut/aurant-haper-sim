"use client";

import { ARCHIVE, ARCHIVE_DISABLED_LABEL } from "@/lib/archive";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Calendar,
  Command,
  Euro,
  FlaskConical,
  Gauge,
  GitCompare,
  Cpu,
  Route,
  Inbox,
  LayoutDashboard,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Shield,
  Phone,
  Users,
  PanelLeft,
  Menu,
  X,
  MoreHorizontal,
  Globe,
} from "lucide-react";
import { BrandMark, Button, Dialog, FooterLegal, Toast } from "@/components/ui/ui";
import { useSim } from "@/hooks/useSim";
import { formatEuro } from "@/lib/format";

const FOOTER = "Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.";

const NAV = [
  { href: "/app", label: "Dashboard", icon: LayoutDashboard, match: (p: string) => p === "/app" },
  { href: "/app/feed", label: "Live feed", icon: Activity, match: (p: string) => p.startsWith("/app/feed") },
  { href: "/app/inbox", label: "Inbox", icon: Inbox, match: (p: string) => p.startsWith("/app/inbox") || p.startsWith("/app/traces") },
  { href: "/app/call", label: "Call", icon: Phone, match: (p: string) => p.startsWith("/app/call") },
  { href: "/app/calendar", label: "Calendar", icon: Calendar, match: (p: string) => p.startsWith("/app/calendar") },
  { href: "/app/crm", label: "Customers", icon: Users, match: (p: string) => p.startsWith("/app/crm") || p.startsWith("/app/staff") },
  { href: "/app/scenarios", label: "Scenarios", icon: FlaskConical, match: (p: string) => p.startsWith("/app/scenarios") },
  { href: "/app/attack", label: "Attack mode", icon: Shield, match: (p: string) => p.startsWith("/app/attack") },
  { href: "/app/release", label: "Release", icon: GitCompare, match: (p: string) => p.startsWith("/app/release") },
  { href: "/app/control", label: "Control", icon: Cpu, match: (p: string) => p.startsWith("/app/control") },
  { href: "/app/journey", label: "Journey", icon: Route, match: (p: string) => p.startsWith("/app/journey") },
  { href: "/app/metrics", label: "Metrics", icon: Euro, match: (p: string) => p.startsWith("/app/metrics") },
  { href: "/app/simulation", label: "Simulation", icon: Gauge, match: (p: string) => p.startsWith("/app/simulation") },
  { href: "/app/settings", label: "Settings", icon: Settings,
  Shield, match: (p: string) => p.startsWith("/app/settings") },
];



function parseClock(readout: string) {
  const m = readout.trim().match(/^(\w{3})\s+(\d{1,2})\s+(\w{3})\s+(\d{4})\s+(\d{2}:\d{2})$/);
  if (!m) {
    const time = readout.trim().split(/\s+/).at(-1) || readout;
    return { full: readout, noday: readout, time };
  }
  const [, weekday, day, month, year, time] = m;
  return {
    full: `${weekday} ${day} ${month} ${year}  ${time}`,
    noday: `${day} ${month} ${year}  ${time}`,
    time,
  };
}

function SimClock({ readout, zone }: { readout: string; zone: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const [level, setLevel] = useState<0 | 1 | 2>(2);
  const parts = useMemo(() => parseClock(readout), [readout]);
  const fullTitle = `${parts.full} ${zone}`;

  useLayoutEffect(() => {
    const host = hostRef.current;
    const label = labelRef.current;
    if (!host || !label) return;
    const probe = document.createElement("span");
    probe.className = label.className;
    probe.style.cssText = "position:absolute;left:-9999px;top:0;white-space:nowrap;visibility:hidden;pointer-events:none;";
    document.body.appendChild(probe);
    const widthOf = (text: string) => {
      probe.textContent = text;
      return probe.offsetWidth;
    };
    const fit = () => {
      const avail = host.clientWidth;
      const w0 = widthOf(`${parts.full} ${zone}`);
      const w1 = widthOf(`${parts.noday} ${zone}`);
      setLevel(w0 <= avail ? 0 : w1 <= avail ? 1 : 2);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(host);
    fit();
    return () => {
      ro.disconnect();
      probe.remove();
    };
  }, [parts, zone]);

  const visible = level === 0 ? parts.full : level === 1 ? parts.noday : parts.time;
  return (
    <div ref={hostRef} className="min-w-[7.5rem] flex-1">
      <span ref={labelRef} className="block whitespace-nowrap font-mono text-[13px] tabular-nums sm:text-[16px]" title={fullTitle}>
        {visible} <span className="text-[var(--op-muted)]">{zone}</span>
      </span>
    </div>
  );
}

function NavLinks({
  path,
  collapsed,
  inboxBadge,
  calBadge,
  onNavigate,
}: {
  path: string;
  collapsed: boolean;
  inboxBadge: number;
  calBadge: number;
  onNavigate?: () => void;
}) {
  return (
    <>
      {NAV.map((n) => {
        const active = n.match(path);
        const badge = n.label === "Inbox" ? inboxBadge : n.label === "Calendar" ? calBadge : 0;
        const Icon = n.icon;
        return (
          <Link
            key={n.href}
            href={n.href}
            onClick={onNavigate}
            className={`mb-0.5 flex h-9 items-center gap-2 rounded-[6px] px-2 text-[14px] font-medium whitespace-nowrap ${active ? "bg-white/5 text-white" : "text-[var(--op-muted)] hover:bg-white/5 hover:text-white"}`}
          >
            <Icon className="size-4 shrink-0" strokeWidth={1.75} />
            {!collapsed && <span className="whitespace-nowrap">{n.label}</span>}
            {!collapsed && badge > 0 && (
              <span className="rounded-full bg-[var(--op-mint-dim)] px-1.5 font-mono text-[11px] text-[var(--op-mint)]">
                {badge}
              </span>
            )}
          </Link>
        );
      })}
    </>
  );
}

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
  const [mobileNav, setMobileNav] = useState(false);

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
        setMobileNav(false);
        return;
      }
      if (isField(e.target)) return;
      if (ARCHIVE && (e.key === " " || ["1", "2", "3", "4"].includes(e.key) || (e.key === "R" && e.shiftKey))) {
        if (e.key === " ") e.preventDefault();
        setToast(ARCHIVE_DISABLED_LABEL);
        return;
      }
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
    <div data-theme="operator-dark" className="flex h-dvh flex-col overflow-hidden bg-[var(--op-canvas)] text-[var(--op-text)]">
      <a href="#sim-clock" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-black focus:px-3 focus:py-2">
        Skip to simulation clock
      </a>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-black focus:px-3 focus:py-2">
        Skip to main
      </a>
      <div className="flex min-h-0 flex-1">
        <aside
          className={`hidden flex-col border-r border-[var(--op-frame-border)] bg-[var(--op-panel)] lg:flex ${collapsed ? "w-16" : "w-[220px]"}`}
        >
          <div className="flex h-[52px] items-center gap-2 px-3 text-[14px] font-medium">
            <BrandMark />
            {!collapsed && <span className="truncate">Aurant Haper Simulator</span>}
          </div>
          <nav className="flex-1 px-2 py-2">
            <NavLinks path={path} collapsed={collapsed} inboxBadge={inboxBadge} calBadge={calBadge} />
          </nav>
          <button
            className="m-2 flex h-9 items-center gap-2 whitespace-nowrap rounded-[6px] px-2 text-[13px] text-[var(--op-muted)] hover:text-white"
            onClick={() => setCollapsed((v) => !v)}
          >
            <PanelLeft className="size-4 shrink-0" />
            {!collapsed && "Collapse nav"}
          </button>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col max-lg:pb-12">
          <header className="flex min-h-[52px] flex-wrap items-center gap-2 border-b border-[var(--op-frame-border)] bg-[var(--op-panel)] px-3 py-2 lg:flex-nowrap lg:py-0">
            <button
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-[6px] text-[var(--op-muted)] hover:bg-white/5 hover:text-white lg:hidden"
              onClick={() => setMobileNav(true)}
              aria-label="Open navigation"
            >
              <Menu className="size-5" />
            </button>
            <div id="sim-clock" className="flex min-w-[11rem] flex-1 items-center gap-2 sm:gap-3">
              <span className="shrink-0 font-mono text-[12px] uppercase tracking-[0.1em] text-[var(--op-mint)]">SIM</span>
              <SimClock readout={state?.clockReadout ?? "Mon 16 Nov 2026  07:30"} zone={state?.clockZone ?? "CET"} />
              <span className="hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[var(--op-raised)] px-2 py-0.5 text-[12px] sm:inline-flex">
                <span
                  data-live-dot
                  data-playing={state?.playing ? "true" : "false"}
                  className={`ah-live size-2 rounded-full ${state?.playing ? "bg-[var(--op-mint)]" : "bg-[var(--op-muted)]"}`}
                />
                {state?.playing ? "Playing" : "Paused"}
              </span>
            </div>
            <div className="ml-auto flex w-full shrink-0 items-center justify-end gap-2 lg:w-auto">
              {ARCHIVE ? (
                <span className="inline-flex h-9 shrink-0 items-center rounded-full border border-[var(--op-control-border)] px-3 font-mono text-[12px] text-[var(--op-muted)]" title="The simulation clock is frozen in the archive.">
                  {ARCHIVE_DISABLED_LABEL}
                </span>
              ) : (
              <>
              <Button
                variant="secondary"
                onClick={() => {
                  void act({ action: state?.playing ? "pause" : "play" });
                  setToast(state?.playing ? "Simulation paused." : `Simulation playing at ${state?.speed ?? 1}×.`);
                }}
                iconRight={false}
                title="Space"
                ariaLabel={state?.playing ? "Pause" : "Play"}
              >
                {state?.playing ? (
                  <>
                    <Pause className="size-4" /> <span className="hidden sm:inline">Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="size-4" /> <span className="hidden sm:inline">Play</span>
                  </>
                )}
              </Button>
              <select
                className="h-11 shrink-0 rounded-[6px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-2 font-mono text-[13px] sm:h-9"
                value={state?.speed ?? 1}
                title="1 2 3 4"
                aria-label="Simulation speed"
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
              <Button variant="secondary" onClick={() => setResetOpen(true)} iconRight={false} title="Reset seed" ariaLabel="Reset seed">
                <RotateCcw className="size-4" /> <span className="hidden md:inline">Reset seed…</span>
              </Button>
              </>
              )}
              <span className="hidden lg:inline-flex xl:hidden">
                <Button variant="ghost" href="/world" iconRight={false} title="View company site" ariaLabel="View company site">
                  <Globe className="size-4" />
                </Button>
              </span>
              <span className="hidden xl:inline-flex">
                <Button variant="ghost" href="/world" iconRight={false}>
                  View company site
                </Button>
              </span>
              <Button variant="ghost" onClick={() => setPalette(true)} iconRight={false} title="Open command palette" ariaLabel="Open command palette">
                <Command className="size-4" /> <span className="hidden sm:inline">⌘K</span>
              </Button>
            </div>
          </header>
          <main id="main" className="min-h-0 flex-1 overflow-auto p-4 sm:p-6">
            {loading && !state && <p className="text-[var(--op-muted)]">Loading the instrument…</p>}
            {children}
          </main>
          <FooterLegal variant="app-sticky" sentence={FOOTER} />
        </div>
      </div>
      {mobileNav && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-label="Navigation">
          <div className="ah-backdrop absolute inset-0 bg-black/50" onClick={() => setMobileNav(false)} />
          <aside className="ah-drawer absolute inset-y-0 left-0 flex w-[min(280px,86vw)] flex-col border-r border-[var(--op-frame-border)] bg-[var(--op-panel)] shadow-[var(--shadow-raise)]">
            <div className="flex h-[52px] items-center justify-between gap-2 px-3">
              <span className="flex min-w-0 items-center gap-2 text-[14px] font-medium">
                <BrandMark />
                <span className="truncate">Aurant Haper Simulator</span>
              </span>
              <button className="inline-flex size-9 items-center justify-center rounded-[6px]" onClick={() => setMobileNav(false)} aria-label="Close navigation">
                <X className="size-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-auto px-2 py-2">
              <NavLinks path={path} collapsed={false} inboxBadge={inboxBadge} calBadge={calBadge} onNavigate={() => setMobileNav(false)} />
            </nav>
            <div className="space-y-1 border-t border-[var(--op-frame-border)] p-2">
              <Link href="/world" onClick={() => setMobileNav(false)} className="flex h-9 items-center gap-2 rounded-[6px] px-2 text-[14px] text-[var(--op-muted)] hover:bg-white/5 hover:text-white">
                <Globe className="size-4" /> View company site
              </Link>
              <p className="px-2 py-2 text-pretty text-[11px] leading-4 text-[var(--op-muted)]">{FOOTER}</p>
            </div>
          </aside>
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex h-12 border-t border-[var(--op-frame-border)] bg-[var(--op-panel)] lg:hidden">
        {NAV.filter((n) => ["Dashboard", "Inbox", "Calendar"].includes(n.label)).map((n) => (
          <Link key={n.href} href={n.href} className={`flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] ${n.match(path) ? "text-white" : "text-[var(--op-muted)]"}`}>
            <n.icon className="size-4" />
            <span className="whitespace-nowrap">{n.label}</span>
          </Link>
        ))}
        <button type="button" onClick={() => setMobileNav(true)} className="flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] text-[var(--op-muted)]">
          <MoreHorizontal className="size-4" />
          <span className="whitespace-nowrap">More</span>
        </button>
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
        <div className="ah-backdrop fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-24" onClick={() => setPalette(false)}>
          <div
            className="ah-dialog w-full max-w-[640px] rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-raised)] shadow-[var(--shadow-raise)]"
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
                ["Play", () => { void act({ action: "play" }); setToast("Simulation playing."); }],
                ["Pause", () => { void act({ action: "pause" }); setToast("Simulation paused."); }],
                ["Jump to next event", () => { void act({ action: "jump" }); setToast("Jumped to the next event."); }],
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
