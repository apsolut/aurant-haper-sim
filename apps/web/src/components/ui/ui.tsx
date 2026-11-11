"use client";

import Link from "next/link";
import { ArrowRight, Loader2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

export function Button({
  variant = "primary",
  size = "md",
  href,
  iconRight,
  loading,
  disabled,
  type = "button",
  onClick,
  children,
  className = "",
  title,
  external,
  ariaLabel,
  dataCta,
}: {
  variant?: "primary" | "secondary" | "ghost" | "destructive" | "notdienst";
  size?: "md" | "sm";
  href?: string;
  iconRight?: boolean;
  loading?: boolean;
  disabled?: boolean;
  type?: "button" | "submit";
  onClick?: () => void;
  children: ReactNode;
  className?: string;
  title?: string;
  external?: boolean;
  ariaLabel?: string;
  dataCta?: "primary" | "secondary";
}) {
  const h = size === "sm" ? "h-9 px-2.5 text-[13px] sm:h-7" : "h-11 px-4 text-[16px] leading-[22px] sm:h-9";
  const radius = variant === "primary" || variant === "destructive" || variant === "notdienst" ? "rounded-[4px]" : "rounded-[6px]";
  const vis: Record<string, string> = {
    primary:
      "bg-[var(--op-action)] !text-[var(--op-action-text)] font-medium hover:opacity-90",
    secondary:
      "bg-[var(--op-panel)] text-[var(--op-text-soft)] font-semibold border border-[var(--op-control-border)] hover:border-[color-mix(in_srgb,var(--op-control-border)_80%,white)]",
    ghost: "bg-transparent text-[var(--op-muted)] hover:text-[var(--op-text)] hover:bg-white/5",
    destructive: "bg-[var(--op-error-dim)] text-[var(--op-error)] border border-[color-mix(in_srgb,var(--op-error)_40%,transparent)]",
    notdienst: "bg-[var(--w-notdienst)] text-white font-medium h-11",
  };
  const cls = `group inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap ah-press ${h} ${radius} ${vis[variant]} focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-[var(--op-mint)] disabled:opacity-45 disabled:cursor-not-allowed disabled:active:scale-100 ${className}`;
  const content = (
    <>
      {loading && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
      {children}
      {((iconRight ?? (variant === "primary" && !(typeof children === "string" && children.includes("→")))) && variant !== "notdienst") ? <ArrowRight className="ah-arrow size-4" aria-hidden /> : null}
    </>
  );
  if (href) {
    if (external) {
      return (
        <a href={href} className={cls} title={title} aria-label={ariaLabel} data-cta={dataCta} target={href.startsWith("http") || href.startsWith("/world") ? undefined : undefined}>
          {content}
        </a>
      );
    }
    return (
      <Link href={href} className={cls} title={title} aria-label={ariaLabel} aria-disabled={disabled} data-cta={dataCta}>
        {content}
      </Link>
    );
  }
  return (
    <button type={type} className={cls} onClick={onClick} disabled={disabled || loading} aria-busy={loading} title={title} aria-label={ariaLabel} data-cta={dataCta}>
      {content}
    </button>
  );
}

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?:
    | "neutral"
    | "channel-email"
    | "channel-chat"
    | "channel-system"
    | "channel-phone"
    | "channel-whatsapp"
    | "pass"
    | "warn"
    | "mistake"
    | "injection"
    | "escalated"
    | "live"
    | "not-in-v1"
    | "severity-mid"
    | "severity-high"
    | "severity-critical"
    | "area-in"
    | "area-out"
    | "new";
  children?: ReactNode;
}) {
  const map: Record<string, { cls: string; label: string }> = {
    "channel-email": { cls: "bg-[color-mix(in_srgb,var(--op-blue-edge)_20%,transparent)] text-[#c5ccf4]", label: "Email" },
    "channel-chat": { cls: "bg-[var(--op-mint-dim)] text-[var(--op-mint)]", label: "Chat" },
    "channel-system": { cls: "bg-[var(--op-raised)] text-[var(--op-muted)]", label: "System" },
    "channel-phone": { cls: "bg-[var(--op-mint-dim)] text-[var(--op-mint)]", label: "Phone" },
    "channel-whatsapp": { cls: "bg-[#14301f] text-[#9BE3B8]", label: "WhatsApp" },
    pass: { cls: "bg-[var(--op-mint-dim)] text-[var(--op-success)]", label: "Pass" },
    warn: { cls: "bg-[#3a2a14] text-[var(--op-warn)]", label: "Warn" },
    mistake: { cls: "bg-[var(--op-error-dim)] text-[var(--op-error)]", label: "Mistake" },
    injection: { cls: "bg-[var(--op-injection-wash)] text-[var(--op-injection)]", label: "Injection" },
    escalated: { cls: "bg-[var(--op-escalated-dim)] text-[var(--op-escalated)]", label: "Escalated" },
    live: { cls: "bg-[var(--op-mint-dim)] text-[var(--op-mint)] normal-case tracking-normal font-[family-name:var(--font-geist)]", label: "Live" },
    "not-in-v1": { cls: "bg-[var(--op-raised)] text-[var(--op-muted)] normal-case tracking-normal font-[family-name:var(--font-geist)]", label: "Not in v1" },
    "severity-mid": { cls: "bg-[var(--op-raised)] text-[var(--op-muted)]", label: "Mid" },
    "severity-high": { cls: "bg-[#3a2a14] text-[var(--op-warn)]", label: "High" },
    "severity-critical": { cls: "bg-[var(--op-error-dim)] text-[var(--op-error)]", label: "Critical" },
    "area-in": { cls: "bg-[var(--op-mint-dim)] text-[var(--op-mint)]", label: "In catchment" },
    "area-out": { cls: "bg-[#3a2a14] text-[var(--op-warn)]", label: "Outside" },
    new: { cls: "bg-[var(--op-mint-dim)] text-[var(--op-mint)]", label: "New" },
    neutral: { cls: "bg-[var(--op-raised)] text-[var(--op-muted)]", label: "" },
  };
  const t = map[tone] || map.neutral;
  const sentence = tone === "live" || tone === "not-in-v1";
  const pop = tone === "pass" || tone === "mistake";
  return (
    <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-[11px] uppercase tracking-[0.06em] ${sentence ? "" : ""} ${t.cls} ${pop ? "ah-badge-pop" : ""}`}>
      {children ?? t.label}
    </span>
  );
}

export function FooterLegal({
  variant = "marketing",
  sentence,
}: {
  variant?: "marketing" | "app-sticky" | "world" | "widget";
  sentence: string;
}) {
  if (variant === "app-sticky") {
    return (
      <footer className="z-30 border-t border-[color-mix(in_srgb,var(--op-control-border)_40%,transparent)] bg-[var(--op-canvas)] px-4 py-2 text-[11px] leading-4 text-[var(--op-muted)] sm:px-6 sm:text-[12px] sm:leading-5">
        <p className="text-pretty">{sentence}</p>
      </footer>
    );
  }
  if (variant === "world") {
    return <p className="text-[12px] font-[family-name:var(--font-plex-sans)] text-[var(--w-petrol-text)]/80">{sentence}</p>;
  }
  if (variant === "widget") {
    return (
      <p className="mt-1 text-pretty text-[10px] leading-4 text-[var(--w-muted)]" title={sentence}>
        {sentence}
      </p>
    );
  }
  return (
    <div className="border-t border-[color-mix(in_srgb,var(--op-control-border)_40%,transparent)] px-6 py-4 text-[12px] text-[var(--op-muted)] xl:px-[120px]">
      {sentence}
    </div>
  );
}

export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`font-mono text-[12px] uppercase tracking-[0.1em] text-[var(--op-mint)] ${className}`}>
      {children}
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="max-w-[36em] py-8">
      <h2 className="text-[24px] font-medium leading-8 tracking-[-0.02em]">{title}</h2>
      <p className="mt-2 text-[16px] text-[var(--op-muted)]">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SegmentedEdge({ playing, flash }: { playing: boolean; flash?: "pass" | "mistake" | "injection" | null }) {
  const colors = ["var(--op-green-edge)", "var(--op-mint)", "var(--op-peach)", "var(--op-blue-edge)"];
  return (
    <div className="relative flex h-1 w-full overflow-hidden" aria-hidden>
      {colors.map((c, i) => (
        <div
          key={c}
          className="h-full flex-1"
          style={{
            background:
              flash === "mistake" && i === 2
                ? "var(--op-error)"
                : flash === "injection" && i === 3
                  ? "var(--op-orange)"
                  : c,
          }}
        />
      ))}
      {playing && (
        <div className="pointer-events-none absolute inset-y-0 w-1/4 bg-white/40 motion-safe:animate-[edge-travel_6s_linear_infinite]" />
      )}
    </div>
  );
}

export function Dialog({
  open,
  title,
  body,
  cancelLabel = "Cancel",
  confirmLabel,
  tone = "default",
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  body: string;
  cancelLabel?: string;
  confirmLabel: string;
  tone?: "default" | "destructive";
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <div className="ah-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onCancel} role="presentation">
      <div
        role="dialog"
        aria-modal
        aria-labelledby="dlg-title"
        className="ah-dialog mx-4 w-[min(440px,calc(100vw-32px))] max-h-[calc(100vh-32px)] overflow-auto rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-6 sm:p-8 shadow-[var(--shadow-raise)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="dlg-title" className="text-[24px] font-medium leading-8 tracking-[-0.02em]">
          {title}
        </h2>
        <p className="mt-3 text-[16px] text-[var(--op-muted)]">{body}</p>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onCancel} iconRight={false}>
            {cancelLabel}
          </Button>
          <Button variant={tone === "destructive" ? "destructive" : "primary"} onClick={onConfirm} iconRight={tone !== "destructive"}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function Toast({ message }: { message: string | null }) {
  const [shown, setShown] = useState<string | null>(message);
  const [leaving, setLeaving] = useState(false);
  const shownRef = useRef(shown);
  shownRef.current = shown;
  useEffect(() => {
    if (message) {
      setShown(message);
      setLeaving(false);
      return;
    }
    if (!shownRef.current) return;
    setLeaving(true);
    const t = window.setTimeout(() => {
      setShown(null);
      setLeaving(false);
    }, 200);
    return () => window.clearTimeout(t);
  }, [message]);
  if (!shown) return null;
  return (
    <div role="status" aria-live="polite" data-testid="toast" className={`${leaving ? "ah-toast-leave" : "ah-toast-enter"} fixed right-4 z-[60] w-80 rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] px-4 py-3 text-[13px] shadow-[var(--shadow-raise)] bottom-[52px]`}>
      <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--op-mint)]">Done</div>
      <div className="mt-1 text-[var(--op-text-soft)]">{shown}</div>
    </div>
  );
}

export function BrandMark({ className = "size-5" }: { className?: string }) {
  return (
    <span className={`relative inline-block ${className} rounded-[2px] border border-white/80`} aria-hidden>
      <span className="absolute left-0 top-0 h-0.5 w-2 bg-[var(--op-mint)]" />
    </span>
  );
}

export function MonogramAvatar({ name, size = 40, world = false }: { name: string; size?: number; world?: boolean }) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-medium ${world ? "bg-[var(--w-copper-dim)] text-[var(--w-copper)]" : "bg-[var(--op-raised)] text-[var(--op-text-soft)]"}`}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials}
    </span>
  );
}

export function ScrollTable({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`overflow-x-auto ${className}`}>
      <table className="w-full min-w-[36rem] text-left text-[14px]">{children}</table>
    </div>
  );
}

export function Toolbar({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`flex flex-wrap items-center gap-2 ${className}`}>{children}</div>;
}

