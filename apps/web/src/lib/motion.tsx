"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/** Ids that appeared after the first snapshot are "new" (for enter animations). */
export function useFreshIds(ids: string[]): Set<string> {
  const seen = useRef<Set<string>>(new Set());
  const primed = useRef(false);
  const [fresh, setFresh] = useState<Set<string>>(() => new Set());
  const key = ids.join("\0");

  useEffect(() => {
    const list = key ? key.split("\0") : [];
    if (!primed.current) {
      if (list.length === 0) return;
      for (const id of list) seen.current.add(id);
      primed.current = true;
      setFresh(new Set());
      return;
    }
    const next = new Set<string>();
    for (const id of list) {
      if (!seen.current.has(id)) {
        seen.current.add(id);
        next.add(id);
      }
    }
    setFresh((prev) => (next.size === 0 && prev.size === 0 ? prev : next));
  }, [key]);

  return fresh;
}

export function CountUp({
  value,
  format,
  className = "",
  playFromZero = false,
  armed = true,
}: {
  value: number;
  format?: (n: number) => string;
  className?: string;
  playFromZero?: boolean;
  armed?: boolean;
}) {
  const reduced = usePrefersReducedMotion();
  const display = format ?? ((n: number) => String(Math.round(n)));
  const [shown, setShown] = useState(() => (playFromZero ? 0 : value));
  const [flash, setFlash] = useState(false);
  const shownRef = useRef(shown);
  shownRef.current = shown;
  const started = useRef(false);
  const nodeRef = useRef<HTMLSpanElement>(null);
  const [inView, setInView] = useState(!playFromZero);

  useEffect(() => {
    if (!playFromZero) return;
    const el = nodeRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [playFromZero]);

  const run = useCallback(
    (from: number, to: number) => {
      if (reduced || from === to) {
        setShown(to);
        return;
      }
      setFlash(true);
      const start = performance.now();
      const dur = 320;
      let raf = 0;
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - (1 - p) ** 3;
        setShown(from + (to - from) * eased);
        if (p < 1) raf = requestAnimationFrame(tick);
        else setShown(to);
      };
      raf = requestAnimationFrame(tick);
      const clear = window.setTimeout(() => setFlash(false), dur);
      return () => {
        cancelAnimationFrame(raf);
        window.clearTimeout(clear);
      };
    },
    [reduced],
  );

  useEffect(() => {
    if (!armed || (playFromZero && !inView)) return;
    if (playFromZero && !started.current) {
      started.current = true;
      return run(0, value);
    }
    if (started.current && shownRef.current !== value) return run(shownRef.current, value);
    if (!playFromZero && shownRef.current !== value) {
      started.current = true;
      return run(shownRef.current, value);
    }
  }, [value, armed, playFromZero, inView, run]);

  useEffect(() => {
    if (reduced) {
      setShown(value);
      setFlash(false);
    }
  }, [reduced, value]);

  return (
    <span
      ref={nodeRef}
      className={`tabular-nums ${flash ? "ah-kpi-flash " : ""}${className}`}
      data-metric
      data-count-up
      data-value={Math.round(value)}
    >
      {display(shown)}
    </span>
  );
}

export function Reveal({
  children,
  className = "",
  delay = 0,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "section";
}) {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLElement | null>(null);
  const [on, setOn] = useState(reduced);

  useEffect(() => {
    if (reduced) {
      setOn(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setOn(true);
          io.disconnect();
        }
      },
      { threshold: 0.14, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  return (
    <Tag
      ref={(node) => {
        ref.current = node;
      }}
      className={`ah-reveal ${on ? "is-in" : ""} ${className}`}
      style={{ transitionDelay: on && !reduced ? `${delay}ms` : undefined }}
      data-reveal={on ? "in" : "pending"}
    >
      {children}
    </Tag>
  );
}

/** Sliding mint indicator for a tab/folder list. Uses transform only. */
export function useTabInk(value: string) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<CSSProperties>({ opacity: 0 });

  const measure = useCallback(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const el = wrap.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!el) return;
    const wr = wrap.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const vertical = wr.height > wr.width;
    if (vertical) {
      setStyle({
        opacity: 1,
        width: 2,
        height: 1,
        top: 0,
        left: 0,
        transform: `translateY(${r.top - wr.top}px) scaleY(${r.height})`,
        transformOrigin: "top center",
      });
    } else {
      setStyle({
        opacity: 1,
        width: 1,
        height: 2,
        top: "auto",
        bottom: 0,
        left: 0,
        transform: `translateX(${r.left - wr.left}px) scaleX(${r.width})`,
        transformOrigin: "left center",
      });
    }
  }, []);

  useLayoutEffect(() => {
    measure();
    const wrap = wrapRef.current;
    if (!wrap) return;
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [value, measure]);

  return { wrapRef, inkStyle: style };
}
