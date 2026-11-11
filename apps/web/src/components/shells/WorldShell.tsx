"use client";

import { ARCHIVE, ARCHIVE_DISABLED_LABEL } from "@/lib/archive";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Button, FooterLegal } from "@/components/ui/ui";

const FOOTER = "Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.";

export function WorldShell({
  children,
  companyName,
}: {
  children: React.ReactNode;
  companyName: string;
}) {
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  const hideChatDefault = path.endsWith("/impressum") || path.endsWith("/datenschutz");
  const defaultOpen = path === "/world/kontakt";
  const links = [
    ["/world/leistungen", "Leistungen"],
    ["/world/faq", "FAQ"],
    ["/world/notdienst", "Notdienst"],
    ["/world/ueber-uns", "Über uns"],
    ["/world/kontakt", "Kontakt"],
  ] as const;
  return (
    <div data-theme="world" lang="de" className="min-h-screen bg-[var(--w-canvas)] font-[family-name:var(--font-plex-sans)] text-[var(--w-ink)]">
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-1 bg-[var(--w-petrol)] px-4 py-1 text-[13px] text-[var(--w-petrol-text)] md:px-6">
        <a href="tel:04500904000" className="whitespace-nowrap font-mono">
          Notdienst 04500 90 40 00
        </a>
        <span className="hidden whitespace-nowrap sm:inline">Mo–Do 07:30–17:00 · Fr 07:30–16:00 · Sa nach Vereinbarung</span>
      </div>
      <header className="flex h-16 items-center justify-between gap-3 bg-[var(--w-panel)] px-4 shadow-[var(--shadow-world)] md:px-6">
        <Link href="/world" className="truncate text-[20px] font-semibold">
          {companyName}
        </Link>
        <nav className="hidden items-center gap-5 text-[16px] lg:flex">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className={`whitespace-nowrap ${path.startsWith(href) ? "font-semibold" : "text-[var(--w-muted)]"}`}>
              {label}
            </Link>
          ))}
          <Button href="/world/kontakt#form" iconRight={false} className="!bg-[var(--w-copper)] !text-white">
            Termin anfragen
          </Button>
        </nav>
        <button className="inline-flex size-11 items-center justify-center lg:hidden" onClick={() => setMenu(true)} aria-label="Menü öffnen">
          <Menu className="size-6" />
        </button>
      </header>
      {menu && (
        <div className="fixed inset-0 z-50 bg-[var(--w-panel)] p-6 lg:hidden" role="dialog" aria-label="Menü">
          <div className="flex justify-end">
            <button onClick={() => setMenu(false)} aria-label="Schließen" className="inline-flex size-11 items-center justify-center">
              <X className="size-6" />
            </button>
          </div>
          <div className="mt-8 flex flex-col gap-4 text-[20px]">
            {links.map(([href, label]) => (
              <Link key={href} href={href} onClick={() => setMenu(false)}>
                {label}
              </Link>
            ))}
            <Button href="/world/kontakt#form" iconRight={false} className="!bg-[var(--w-copper)] !text-white" >
              Termin anfragen
            </Button>
          </div>
        </div>
      )}
      <main className="mx-auto w-full max-w-[1120px] px-6 py-10"><div className="pb-28">{children}</div></main>
      <footer className="bg-[var(--w-petrol)] px-6 py-10 text-[var(--w-petrol-text)]">
        <div className="mx-auto max-w-[1120px]">
          <div className="font-semibold">
            {companyName} · Heizung & Sanitär · Weidenbruck am See
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[14px]">
            <Link href="/world/leistungen">Leistungen</Link>
            <Link href="/world/notdienst">Notdienst</Link>
            <Link href="/world/ueber-uns">Über uns</Link>
            <Link href="/world/kontakt">Kontakt</Link>
            <Link href="/world/impressum">Impressum</Link>
            <Link href="/world/datenschutz">Datenschutz</Link>
          </div>
          <p className="mt-3 font-mono text-[14px]">
            Kalmenweg 8, 00012 Weidenbruck am See · 04500 90 40 00 · termin@aurant-haper.example
          </p>
          <div className="mt-6">
            <FooterLegal variant="world" sentence={FOOTER} />
          </div>
        </div>
      </footer>
      <ChatWidget companyName={companyName} defaultCollapsed={hideChatDefault} defaultOpen={defaultOpen && !hideChatDefault} />
    </div>
  );
}

function ChatWidget({
  companyName,
  defaultCollapsed,
  defaultOpen,
}: {
  companyName: string;
  defaultCollapsed: boolean;
  defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [messages, setMessages] = useState<{ role: "system" | "customer" | "agent"; body: string }[]>([
    { role: "system", body: `Guten Tag, hier ist ${companyName}. Wie können wir helfen?` },
  ]);
  const [text, setText] = useState("");
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const pre = sessionStorage.getItem("ahs.chat.prefill");
    if (pre) {
      setText(pre);
      sessionStorage.removeItem("ahs.chat.prefill");
      setOpen(true);
    }
  }, []);

  async function send() {
    if (!text.trim()) return;
    const body = text.trim();
    setMessages((m) => [...m, { role: "customer", body }]);
    setText("");
    if (ARCHIVE) {
      setOffline(true);
      setMessages((m) => [...m, { role: "system", body: `${ARCHIVE_DISABLED_LABEL}. Im Archiv antwortet der Chat-Agent nicht mehr live.` }]);
      return;
    }
    const res = await fetch("/api/world/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: body, name: "Website-Besucher" }),
    });
    const data = await res.json();
    if (data.offline) {
      setOffline(true);
      setMessages((m) => [...m, { role: "system", body: data.reply }]);
    } else {
      setMessages((m) => [...m, { role: "agent", body: data.reply || "Vielen Dank, wir haben Ihre Nachricht erhalten." }]);
    }
  }

  if (defaultCollapsed && !open) {
    return (
      <button
        className="ah-fab-in ah-press fixed bottom-6 right-6 z-30 flex h-14 items-center rounded-full bg-[var(--w-petrol)] px-5 text-white shadow-[var(--shadow-world)]"
        onClick={() => setOpen(true)}
      >
        Chat
      </button>
    );
  }
  if (!open) {
    return (
      <button
        className="ah-fab-in ah-press fixed bottom-6 right-6 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--w-petrol)] text-white shadow-[var(--shadow-world)]"
        onClick={() => setOpen(true)}
        aria-label="Chat"
      >
        Chat
      </button>
    );
  }
  return (
    <div
      role="dialog"
      aria-label="Chat"
      className="ah-dialog fixed bottom-3 right-3 z-30 flex h-[min(520px,calc(100vh-24px))] w-[min(360px,calc(100vw-24px))] flex-col rounded-[6px] bg-[var(--w-panel)] shadow-[var(--shadow-world)]"
    >
      <div className="flex items-start justify-between bg-[var(--w-petrol)] px-4 py-3 text-[var(--w-petrol-text)]">
        <div>
          <div className="font-semibold">{companyName}</div>
          <div className="text-[13px] opacity-80">Wir antworten in wenigen Minuten.</div>
        </div>
        <button onClick={() => setOpen(false)} aria-label="Schließen">
          <X className="size-5" />
        </button>
      </div>
      <div className="flex-1 space-y-3 overflow-auto p-3 text-[15px]">
        {offline && <p className="text-[var(--w-muted)]">Der Chat ist gerade nicht besetzt. Rufen Sie 04500 90 40 00 an.</p>}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-[85%] rounded-[6px] px-3 py-2 ${
              m.role === "customer"
                ? "ml-auto bg-[var(--w-copper-dim)]"
                : m.role === "agent"
                  ? "border border-[var(--w-line)] bg-white"
                  : "mx-auto text-center text-[13px] text-[var(--w-muted)]"
            }`}
          >
            <span className="whitespace-pre-wrap">{m.body}</span>
          </div>
        ))}
      </div>
      <div className="border-t border-[var(--w-line)] p-2">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <input
            className="h-10 flex-1 rounded-[4px] border border-[var(--w-line)] px-3"
            placeholder="Nachricht schreiben…"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button type="submit" className="h-10 rounded-[4px] bg-[var(--w-petrol)] px-3 text-white">
            Senden
          </button>
        </form>
        <FooterLegal variant="widget" sentence={FOOTER} />
      </div>
    </div>
  );
}
