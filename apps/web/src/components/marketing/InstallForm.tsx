"use client";

import { ARCHIVE } from "@/lib/archive";
import { useState } from "react";
import Link from "next/link";
import { Button, Eyebrow } from "@/components/ui/ui";

type InstallProps = {
  install: {
    contactHref: string;
    contactLabel: string;
    packages: Array<{ id: string; name: string; price: string; pricePlaceholder: boolean; blurb: string; includes: string[] }>;
    weeks: Array<{ week: string; title: string; body: string }>;
  };
};

export function InstallForm({ install }: InstallProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const [fallback, setFallback] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = "Add your name.";
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = "Enter an email Alek can answer.";
    setErrors(next);
    if (Object.keys(next).length) return;
    if (ARCHIVE) {
      setDone(true);
      setFallback(true);
      return;
    }
    const res = await fetch("/api/install", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, company, message }),
    });
    const data = await res.json();
    setDone(true);
    setFallback(!data.stored);
  }

  const contact = install.contactHref;
  const mailto = contact.startsWith("mailto:")
    ? `${contact}${contact.includes("?") ? "&" : "?"}subject=${encodeURIComponent("AI Agent Install")}&body=${encodeURIComponent(`Name: ${name}\nEmail: ${email}\nCompany: ${company}\n\n${message}`)}`
    : contact;

  return (
    <div>
    <section className="px-6 pt-16 xl:px-[120px]">
      <Eyebrow>THREE PACKAGES</Eyebrow>
      <h2 className="mt-4 text-[32px] font-medium">Start with a pilot, or install and stay.</h2>
      <p className="mt-2 text-[14px] text-[var(--op-muted)]">Prices are placeholders marked “Price on request”. They are not an offer.</p>
      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        {install.packages.map((pkg) => (
          <article key={pkg.id} className="flex min-w-0 flex-col rounded-[3px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-6">
            <h3 className="text-[20px] font-medium">{pkg.name}</h3>
            <p className="mt-1 font-mono text-[13px] text-[var(--op-mint)]">{pkg.price} <span className="text-[var(--op-muted)]">(placeholder)</span></p>
            <p className="mt-3 text-[14px] text-[var(--op-muted)]">{pkg.blurb}</p>
            <ul className="mt-4 space-y-1 text-[14px]">
              {pkg.includes.map((item) => <li key={item}>• {item}</li>)}
            </ul>
            <div className="mt-6">
              <Button href={install.contactHref} variant="secondary" iconRight={false}>{install.contactLabel}</Button>
            </div>
          </article>
        ))}
      </div>
    </section>
    <section className="px-6 py-16 xl:px-[120px]">
      <Eyebrow>THE PROCESS</Eyebrow>
      <h2 className="mt-4 text-[32px] font-medium">Three weeks, then a decision.</h2>
      <ol className="mt-8 grid gap-4 lg:grid-cols-3">
        {install.weeks.map((w) => (
          <li key={w.week} className="min-w-0 rounded-[3px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-6">
            <div className="font-mono text-[12px] uppercase tracking-[0.1em] text-[var(--op-mint)]">{w.week}</div>
            <h3 className="mt-2 text-[20px] font-medium">{w.title}</h3>
            <p className="mt-2 text-[14px] text-[var(--op-muted)]">{w.body}</p>
          </li>
        ))}
      </ol>
    </section>
    <div className="mx-auto grid max-w-[1100px] gap-16 px-6 pb-20 lg:grid-cols-2">
      <div>
        <Eyebrow>AI AGENT INSTALL</Eyebrow>
        <h1 className="mt-4 text-[40px] font-medium leading-[44px] tracking-[-0.03em] md:text-[52px] md:leading-[56px]">
          Have the agent proven on a firm like this, then installed on yours.
        </h1>
        <p className="mt-6 text-[20px] leading-7 text-[var(--op-muted)]">
          Alek (Aleksandar Perisic, apsolut) installs and evaluates operators for inbox, booking and back office. This simulator is the public proof.
        </p>
        <div className="mt-8 flex flex-col gap-3">
          <Button href={install.contactHref} dataCta="primary">{install.contactLabel}</Button>
          <div className="flex flex-col gap-2 text-[var(--op-mint)]">
            <Link href="/app">{ARCHIVE ? "Open archived dashboard" : "Open live dashboard"}</Link>
            <Link href="/how-it-works">Read how the grader works</Link>
          </div>
        </div>
      </div>
      <div className="rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-8">
        {done ? (
          <div>
            <h2 className="text-[24px] font-medium">Message recorded.</h2>
            <p className="mt-3 text-[16px] text-[var(--op-muted)]">
              If outbound mail is configured, Alek has it. Otherwise write him from your own client — the button below opens a draft.
            </p>
            <Button href={mailto} className="mt-6" iconRight={false}>
              Open a mail draft
            </Button>
            {fallback && <p className="mt-3 text-[13px] text-[var(--op-error)]">The form could not be stored. Use the mail draft instead.</p>}
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            <Field label="Name *" value={name} onChange={setName} placeholder="Ada Schmidt" error={errors.name} />
            <Field label="Email *" value={email} onChange={setEmail} placeholder="ada@firma.example" error={errors.email} />
            <Field label="Company" value={company} onChange={setCompany} placeholder="Firma GmbH" />
            <label className="block text-[14px]">
              What should we look at?
              <textarea
                className="mt-1 h-28 w-full rounded-[4px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-3 py-2"
                placeholder="We want a lead qualifier on a regional service inbox…"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </label>
            <Button type="submit">Send the message →</Button>
            <p className="text-[13px] text-[var(--op-muted)]">
              No mailing list. Alek replies within two working days. If this instance cannot send mail, the form still confirms and shows a mailto fallback.
            </p>
          </form>
        )}
      </div>
    </div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder, error }: { label: string; value: string; onChange: (v: string) => void; placeholder: string; error?: string }) {
  return (
    <label className="block text-[14px]">
      {label}
      <input
        className="mt-1 h-11 w-full sm:h-9 rounded-[4px] border border-[var(--op-control-border)] bg-[var(--op-raised)] px-3"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
      />
      {error && <span className="mt-1 block text-[13px] text-[var(--op-error)]">{error}</span>}
    </label>
  );
}
