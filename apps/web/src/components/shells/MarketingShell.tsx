"use client";

import { ARCHIVE } from "@/lib/archive";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Ellipsis, X } from "lucide-react";
import { BrandMark, Button, FooterLegal } from "@/components/ui/ui";

const FOOTER = "Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.";

const DASH_LABEL = ARCHIVE ? "Open archived dashboard" : "Open live dashboard";

const cols = [
  { heading: "PRODUCT", links: [
    { href: "/how-it-works", label: "How it works" },
    { href: "/app", label: DASH_LABEL },
    { href: "/app/metrics", label: "Metrics formula" },
  ]},
  { heading: "DEMO", links: [
    { href: "/app", label: DASH_LABEL },
    { href: "/app/scenarios", label: "Scenarios" },
    { href: "/world", label: "Company site" },
  ]},
  { heading: "SERVICE", links: [
    { href: "/install", label: "AI Agent Install" },
    { href: "/how-it-works", label: "What is in v1" },
    { href: "/how-it-works#later", label: "What comes later" },
  ]},
  { heading: "LEGAL", links: [
    { href: "/legal/imprint", label: "Imprint" },
    { href: "/legal/privacy", label: "Privacy" },
    { href: "/legal/disclaimer", label: "Disclaimer" },
  ]},
  { heading: "ALEK", links: [
    { href: "https://apsolut.io", label: "apsolut", ext: true },
    { href: "/install", label: "Contact" },
  ]},
];

export function MarketingShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const nav = [
    { href: "/how-it-works", label: "How it works" },
    { href: "/install", label: "AI Agent Install" },
  ];
  return (
    <div data-theme="operator-dark" className="min-h-screen bg-[var(--op-canvas)] text-[var(--op-text)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4">
        Skip to main
      </a>
      <header className="flex h-[70px] items-center justify-between gap-4 px-6 xl:px-[120px]">
        <Link href="/" className="flex min-w-0 shrink items-center gap-2 text-[16px] font-medium">
          <BrandMark />
          <span className="truncate whitespace-nowrap">Aurant Haper Simulator</span>
        </Link>
        <nav className="hidden items-center gap-1 lg:flex">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`whitespace-nowrap rounded-[6px] px-3 py-2 text-[16px] font-medium ${path === n.href ? "text-white" : "text-[var(--op-muted)] hover:bg-white/5 hover:text-white"}`}
            >
              {n.label}
            </Link>
          ))}
          <Button href="/app" className="ml-3" dataCta="primary">
            {DASH_LABEL}
          </Button>
        </nav>
        <button className="inline-flex size-11 items-center justify-center lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
          <Ellipsis className="size-6" />
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 bg-[var(--op-canvas)] p-6 lg:hidden" role="dialog">
          <div className="flex justify-end">
            <button onClick={() => setOpen(false)} aria-label="Close">
              <X />
            </button>
          </div>
          <div className="mt-8 flex flex-col gap-3">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="text-[20px]" onClick={() => setOpen(false)}>
                {n.label}
              </Link>
            ))}
            <Button href="/app" dataCta="primary">{DASH_LABEL}</Button>
          </div>
        </div>
      )}
      <main id="main">{children}</main>
      <footer className="mt-24 border-t border-[var(--op-frame-border)] px-6 pt-16 xl:px-[120px]">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {cols.map((c) => (
            <div key={c.heading}>
              <div className="text-[16px] font-semibold text-[var(--op-orange)]">{c.heading}</div>
              <ul className="mt-3">
                {c.links.map((l) => (
                  <li key={l.label} className="h-8">
                    {"ext" in l && l.ext ? (
                      <a href={l.href} className="text-[var(--op-muted)] hover:text-white" target="_blank" rel="noreferrer">
                        {l.label}
                      </a>
                    ) : (
                      <Link href={l.href} className="text-[var(--op-muted)] hover:text-white">
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div
          className="mt-16 overflow-hidden text-[clamp(40px,10vw,120px)] font-medium leading-none text-transparent"
          style={{ WebkitTextStroke: "1px color-mix(in srgb, white 12%, transparent)" }}
          aria-hidden
        >
          AURANT HAPER SIMULATOR
        </div>
      </footer>
      <FooterLegal sentence={FOOTER} />
    </div>
  );
}
