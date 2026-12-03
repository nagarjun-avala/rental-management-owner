import Link from "next/link";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

// ---------- Buttons ----------
type BtnVariant = "primary" | "secondary" | "danger" | "ghost";
const btn = (variant: BtnVariant, size: "md" | "lg" = "md") =>
  cx(
    "inline-flex items-center justify-center gap-2 font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
    size === "lg" ? "min-h-12 rounded-xl px-7 text-base" : "min-h-11 rounded-[10px] px-4",
    variant === "primary" && "bg-primary text-onprimary hover:brightness-110",
    variant === "secondary" && "border border-line bg-surface text-fg hover:bg-surface2",
    variant === "danger" && "border border-line bg-surface text-redfg hover:bg-redbg",
    variant === "ghost" && "text-muted hover:bg-surface2 hover:text-fg",
  );

export function Button({ variant = "primary", size, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: "md" | "lg" }) {
  return <button type="button" {...p} className={cx(btn(variant, size), className)} />;
}

export function ButtonLink({ href, variant = "primary", size, className, children, external }: { href: string; variant?: BtnVariant; size?: "md" | "lg"; className?: string; children: ReactNode; external?: boolean }) {
  if (external) return <a href={href} className={cx(btn(variant, size), className)}>{children}</a>;
  return <Link href={href} className={cx(btn(variant, size), className)}>{children}</Link>;
}

// ---------- Layout ----------
export function Page({ children, narrow }: { children: ReactNode; narrow?: boolean }) {
  return <div className={cx("mx-auto flex flex-col gap-6 px-4 pb-12 pt-8 sm:px-8", narrow ? "max-w-[1100px]" : "max-w-[1280px]")}>{children}</div>;
}

export function PageTitle({ title, sub, eyebrow, action }: { title: ReactNode; sub?: ReactNode; eyebrow?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && <div className="text-sm text-muted">{eyebrow}</div>}
        <h1 className="font-display text-[32px] font-bold leading-tight">{title}</h1>
        {sub && <div className="mt-1 text-muted">{sub}</div>}
      </div>
      {action && <div className="flex flex-wrap gap-2.5">{action}</div>}
    </div>
  );
}

export function Card({ children, className, as: As = "section" }: { children: ReactNode; className?: string; as?: "section" | "div" | "aside" | "article" }) {
  return <As className={cx("flex min-w-0 flex-col gap-4 rounded-2xl border border-line bg-surface p-7", className)}>{children}</As>;
}

export function CardTitle({ children, action, sub }: { children: ReactNode; action?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-display text-xl font-bold">{children}</h2>
        {sub && <div className="text-sm text-muted">{sub}</div>}
      </div>
      {action}
    </div>
  );
}

export const Eyebrow = ({ children }: { children: ReactNode }) => (
  <div className="text-xs font-semibold uppercase tracking-[.1em] text-muted">{children}</div>
);

export function Callout({ children, tone = "tint", className }: { children: ReactNode; tone?: "tint" | "muted"; className?: string }) {
  return <div className={cx("rounded-xl px-4 py-3.5 text-sm", tone === "tint" ? "bg-tint text-tintfg" : "bg-surface2 text-muted", className)}>{children}</div>;
}

export function Row({ k, v, strong }: { k: ReactNode; v: ReactNode; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-4 border-t border-line py-2.5">
      <span className={strong ? "font-semibold" : "text-muted"}>{k}</span>
      <span className={cx("tabular text-right", strong && "font-semibold")}>{v}</span>
    </div>
  );
}

// ---------- Pills ----------
export type Tone = "good" | "info" | "warn" | "bad" | "muted";
const toneCls: Record<Tone, string> = {
  good: "bg-tint text-tintfg",
  info: "bg-bluebg text-bluefg",
  warn: "bg-amberbg text-amberfg",
  bad: "bg-redbg text-redfg",
  muted: "bg-surface2 text-muted",
};
export function Pill({ tone = "muted", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cx("inline-block shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] font-semibold leading-none", toneCls[tone], className)}>{children}</span>;
}

const statusTone: Record<string, Tone> = {
  ACTIVE: "good", LET: "info", SOLD: "info", PENDING_TENANT: "warn", NOTICE: "warn", NEW: "warn",
  SHORTLISTED: "good", RESPONDED: "info", REJECTED: "bad", CANCELLED: "muted", ENDED: "muted",
  DRAFT: "muted", PAUSED: "muted", ARCHIVED: "muted", CLOSED: "muted",
};
export const toneFor = (status: string): Tone => statusTone[status] ?? "muted";

/** Marks a section that shows sample data because its feature arrives in a later phase. */
export function SampleTag({ phase }: { phase: number }) {
  return (
    <span title={`This section shows sample data. The real feature arrives in Phase ${phase}.`} className="inline-flex items-center gap-1 rounded-full border border-dashed border-line px-2.5 py-0.5 text-xs font-semibold text-muted">
      Sample data · Phase {phase}
    </span>
  );
}

// ---------- Forms ----------
export function Field({ label, error, hint, children, className }: { label: ReactNode; error?: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={cx("flex min-w-0 flex-col gap-1 text-[13px] text-muted", className)}>
      {label}
      {children}
      {hint && !error && <span className="text-xs text-muted">{hint}</span>}
      {error && <span className="text-xs font-medium text-redfg">{error}</span>}
    </label>
  );
}
const inputCls = "min-h-11 w-full rounded-[10px] border border-line bg-bg px-3 text-[15px] text-fg placeholder:text-muted/70 focus:border-primary focus:outline-none disabled:opacity-60";
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(inputCls, p.className)} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cx(inputCls, "py-2.5", p.className)} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(inputCls, p.className)} />;

export function Check({ children, className, ...p }: InputHTMLAttributes<HTMLInputElement> & { children: ReactNode }) {
  return (
    <label className={cx("flex min-h-8 items-center gap-2.5 text-[15px] text-fg", className)}>
      <input type="checkbox" {...p} className="size-[18px]" />
      {children}
    </label>
  );
}

/** Segmented control, e.g. Rent / Buy. */
export function Segmented<T extends string>({ value, options, onChange, className }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; className?: string }) {
  return (
    <div role="group" className={cx("flex overflow-hidden rounded-[10px] border border-line", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx("min-h-11 flex-1 whitespace-nowrap px-5 font-semibold", o.value === value ? "bg-primary text-onprimary" : "bg-surface font-medium text-fg hover:bg-surface2")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ErrorText({ error }: { error: unknown }) {
  if (!error) return null;
  return <p className="rounded-xl bg-redbg px-4 py-3 text-sm text-redfg">{error instanceof Error ? error.message : "Something went wrong"}</p>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-line px-6 py-8 text-center text-sm text-muted">{children}</div>;
}

export const Loading = () => <p className="py-10 text-center text-muted">Loading…</p>;

// ---------- Data viz ----------
export function Bar({ name, value, weight, tone = "primary" }: { name: ReactNode; value: number; weight?: string; tone?: "primary" | "warn" }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span>{name} {weight && <span className="text-muted">· {weight}</span>}</span>
        <span className="tabular font-semibold">{value}</span>
      </div>
      <div className="h-2 rounded bg-surface2">
        <div className={cx("h-2 rounded", tone === "warn" ? "bg-amberfg" : "bg-primary")} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
    </div>
  );
}

/** Semicircle score gauge, 300 to 900. */
export function Gauge({ score, width = 220, scale = true }: { score: number; width?: number; scale?: boolean }) {
  const arc = 251.3; // length of the 80-radius semicircle
  const filled = ((score - 300) / 600) * arc;
  return (
    <svg viewBox="0 0 200 118" width={width} role="img" aria-label={`Score ${score} on a scale of 300 to 900`} className="max-w-full">
      <path d="M20 100a80 80 0 0 1 160 0" fill="none" stroke="var(--surface2)" strokeWidth="14" strokeLinecap="round" />
      <path d="M20 100a80 80 0 0 1 160 0" fill="none" stroke="var(--primary)" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${filled} ${arc + 1}`} />
      <text x="100" y="92" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="700" fontSize="44" fill="var(--fg)">{score}</text>
      {scale && (
        <>
          <text x="20" y="116" textAnchor="middle" fontSize="11" fill="var(--muted)">300</text>
          <text x="180" y="116" textAnchor="middle" fontSize="11" fill="var(--muted)">900</text>
        </>
      )}
    </svg>
  );
}

export const scoreBand = (s: number) => (s >= 750 ? "Excellent" : s >= 650 ? "Good" : s >= 500 ? "Fair" : "Rebuilding");

/** The flat building illustration used when a listing has no photo. Seeded so each listing looks a little different. */
export function BuildingArt({ seed = "x", height = 130, className }: { seed?: string; height?: number; className?: string }) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const x1 = 20 + (h % 100), x2 = 20 + ((h >> 3) % 150), x3 = 20 + ((h >> 6) % 200);
  return (
    <svg viewBox="0 0 300 130" preserveAspectRatio="xMidYMax slice" className={cx("block w-full bg-tint", className)} style={{ height }} role="img" aria-label="Illustration of the building">
      <rect x={x1} y="34" width="62" height="96" fill="var(--primary)" opacity=".9" />
      <rect x={x2} y="56" width="50" height="74" fill="var(--tintfg)" opacity=".55" />
      <rect x={x3} y="22" width="44" height="108" fill="var(--primary)" opacity=".55" />
      <rect x="0" y="122" width="300" height="8" fill="var(--tintfg)" opacity=".6" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 font-display text-[21px] font-bold">
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
        <rect width="30" height="30" rx="8" fill="var(--primary)" />
        <path d="M7 14.5 15 8l8 6.5V22H7z" fill="none" stroke="var(--onprimary)" strokeWidth="2" strokeLinejoin="round" />
        <path d="M11.5 18h7" stroke="var(--onprimary)" strokeWidth="2" strokeLinecap="round" />
      </svg>
      HomeLedger
    </Link>
  );
}

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");

export function Avatar({ name, size = 44, tone = "primary" }: { name: string; size?: number; tone?: "primary" | "tint" }) {
  return (
    <div
      role="img"
      aria-label={name}
      className={cx("flex shrink-0 items-center justify-center rounded-full font-semibold", tone === "primary" ? "bg-primary text-onprimary" : "bg-tint text-tintfg")}
      style={{ width: size, height: size, fontSize: size > 50 ? 20 : size < 42 ? 14 : 15 }}
    >
      {initials(name)}
    </div>
  );
}
