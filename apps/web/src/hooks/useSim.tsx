"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Snapshot } from "@/lib/types";
import { ARCHIVE, ARCHIVE_DISABLED_LABEL, apiPath } from "@/lib/archive";

const SimCtx = createContext<{
  state: Snapshot | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  act: (body: Record<string, unknown>) => Promise<Snapshot | null>;
  toast: string | null;
  setToast: (t: string | null) => void;
  flash: "pass" | "mistake" | "injection" | null;
} | null>(null);

export function SimProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [flash, setFlash] = useState<"pass" | "mistake" | "injection" | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(apiPath("/api/state"), { cache: ARCHIVE ? "force-cache" : "no-store" });
      if (!res.ok) throw new Error("The dashboard could not read simulation state.");
      const data = (await res.json()) as Snapshot;
      setState(data);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "error");
    } finally {
      setLoading(false);
    }
  }, []);

  const act = useCallback(async (body: Record<string, unknown>) => {
    if (ARCHIVE) {
      void body;
      // Deferred so it wins over any optimistic toast the caller sets next.
      setTimeout(() => setToast(`${ARCHIVE_DISABLED_LABEL}. The simulation clock is frozen.`), 0);
      return null;
    }
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Snapshot;
    setState(data);
    return data;
  }, []);

  useEffect(() => {
    void refresh();
    if (ARCHIVE) return;
    const es = new EventSource("/api/events");
    es.onmessage = (e) => {
      try {
        const ev = JSON.parse(e.data) as {
          type: string;
          snapshot?: Snapshot;
          iso?: string;
          readout?: string;
          zone?: "CET" | "CEST";
          flash?: "pass" | "mistake" | "injection";
          message?: string;
          voice?: Snapshot["voice"];
        };
        if (ev.snapshot) setState(ev.snapshot);
        if (ev.type === "voice" && ev.voice) {
          setState((prev) => (prev ? { ...prev, voice: ev.voice } : prev));
        }
        if (ev.type === "clock" && ev.readout) {
          setState((prev) =>
            prev
              ? { ...prev, simTime: ev.iso || prev.simTime, clockReadout: ev.readout!, clockZone: ev.zone || prev.clockZone }
              : prev,
          );
        }
        if (ev.type === "flash" && ev.flash) {
          setFlash(ev.flash);
          setTimeout(() => setFlash(null), 2000);
        }
        if (ev.type === "toast" && ev.message) setToast(ev.message);
      } catch {
        /* ignore */
      }
    };
    return () => es.close();
  }, [refresh]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const value = useMemo(
    () => ({ state, loading, error, refresh, act, toast, setToast, flash }),
    [state, loading, error, refresh, act, toast, flash],
  );
  return <SimCtx.Provider value={value}>{children}</SimCtx.Provider>;
}

export function useSim() {
  const ctx = useContext(SimCtx);
  if (!ctx) throw new Error("useSim outside SimProvider");
  return ctx;
}

export function useSimOptional() {
  return useContext(SimCtx);
}
