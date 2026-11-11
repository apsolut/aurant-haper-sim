"use client";

import { ARCHIVE } from "@/lib/archive";
import { useState } from "react";

export function ContactForm() {
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const payload = {
      name: String(fd.get("name") || ""),
      email: String(fd.get("email") || ""),
      phone: String(fd.get("phone") || ""),
      city: String(fd.get("city") || ""),
      topic: String(fd.get("topic") || ""),
      message: String(fd.get("message") || ""),
    };
    if (!payload.name || !payload.email || !payload.city || !payload.message) {
      setErr("Bitte Name, E-Mail, Ort und Nachricht ausfüllen.");
      return;
    }
    if (ARCHIVE) {
      setErr("");
      setOk(true);
      return;
    }
    const res = await fetch("/api/world/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      setErr("Bitte Name, E-Mail, Ort und Nachricht ausfüllen.");
      return;
    }
    setErr("");
    setOk(true);
  }
  if (ok) {
    return (
      <p id="form">
        Danke. In der Simulation nimmt der Betrieb (und der Agent im Chat) die Anfrage entgegen. Es geht keine echte E-Mail hinaus.
      </p>
    );
  }
  return (
    <form id="form" onSubmit={submit} className="space-y-3 bg-white p-6" noValidate>
      {["Name *", "E-Mail *", "Telefon", "PLZ / Ort *"].map((l) => {
        const name = l.startsWith("Name") ? "name" : l.startsWith("E-Mail") ? "email" : l.startsWith("Telefon") ? "phone" : "city";
        return (
          <label key={l} className="block text-[16px]">
            {l}
            <input name={name} className="mt-1 h-10 w-full rounded-[4px] border border-[var(--w-line)] px-3" />
          </label>
        );
      })}
      <label className="block">
        Anliegen
        <select name="topic" className="mt-1 h-10 w-full rounded-[4px] border border-[var(--w-line)] px-3">
          {["Termin", "Wartung", "Störung", "Notdienst", "Sonstiges"].map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </label>
      <label className="block">
        Nachricht *
        <textarea name="message" className="mt-1 h-28 w-full rounded-[4px] border border-[var(--w-line)] px-3 py-2" />
      </label>
      {err && <p className="text-[13px] text-[var(--w-notdienst)]">{err}</p>}
      <button type="submit" className="h-11 rounded-[4px] bg-[var(--w-copper)] px-4 text-white">
        Nachricht senden
      </button>
    </form>
  );
}
