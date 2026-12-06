import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { AlertTriangleIcon } from "lucide-react";
import { Avatar as AvatarRoot, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

/*
 * HomeLedger building blocks made from the shadcn/ui components in ./ui (same setup as admin/).
 * Screens import shadcn primitives (Button, Input, Select, Table, Dialog…) straight from ./ui,
 * and these composites for the redesign's page chrome, status pills and score visuals.
 */

/** A shadcn Button rendered as a Next.js link. */
export function ButtonLink({ href, external, children, ...p }: Omit<ComponentProps<typeof Button>, "asChild"> & { href: string; external?: boolean }) {
  return (
    <Button asChild {...p}>
      {external ? <a href={href}>{children}</a> : <Link href={href}>{children}</Link>}
    </Button>
  );
}

// ---------- Layout ----------
export function Page({ children, narrow }: { children: ReactNode; narrow?: boolean }) {
  return <div className={cn("mx-auto flex flex-col gap-6 px-4 pb-12 pt-8 sm:px-8", narrow ? "max-w-[1100px]" : "max-w-[1280px]")}>{children}</div>;
}

export function PageTitle({ title, sub, eyebrow, action }: { title: ReactNode; sub?: ReactNode; eyebrow?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && <div className="text-sm text-muted-foreground">{eyebrow}</div>}
        <h1 className="font-display text-[32px] font-bold leading-tight">{title}</h1>
        {sub && <div className="mt-1 text-muted-foreground">{sub}</div>}
      </div>
      {action && <div className="flex flex-wrap gap-2.5">{action}</div>}
    </div>
  );
}

/** The redesign's content panel: a shadcn Card with the design's padding and radius. */
export function Panel({ className, ...p }: ComponentProps<typeof Card>) {
  return <Card {...p} className={cn("min-w-0 gap-4 rounded-2xl p-7 shadow-none", className)} />;
}

export function PanelTitle({ children, action, sub }: { children: ReactNode; action?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-display text-xl font-bold">{children}</h2>
        {sub && <div className="text-sm text-muted-foreground">{sub}</div>}
      </div>
      {action}
    </div>
  );
}

export const Eyebrow = ({ children }: { children: ReactNode }) => (
  <div className="text-xs font-semibold uppercase tracking-[.1em] text-muted-foreground">{children}</div>
);

export function Callout({ children, tone = "tint", className }: { children: ReactNode; tone?: "tint" | "muted"; className?: string }) {
  return <div className={cn("rounded-xl px-4 py-3.5 text-sm", tone === "tint" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground", className)}>{children}</div>;
}

export function Row({ k, v, strong }: { k: ReactNode; v: ReactNode; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-4 border-t py-2.5">
      <span className={strong ? "font-semibold" : "text-muted-foreground"}>{k}</span>
      <span className={cn("tabular text-right", strong && "font-semibold")}>{v}</span>
    </div>
  );
}

// ---------- Status pills (shadcn Badge with the HomeLedger tone variants) ----------
export type Tone = "good" | "info" | "warn" | "bad" | "muted";
export function Pill({ tone = "muted", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <Badge variant={tone} className={cn("px-2.5 py-1 text-[13px] leading-none", className)}>
      {children}
    </Badge>
  );
}

const statusTone: Record<string, Tone> = {
  ACTIVE: "good", LET: "info", SOLD: "info", PENDING_TENANT: "warn", NOTICE: "warn", NEW: "warn",
  SHORTLISTED: "good", RESPONDED: "info", REJECTED: "bad", CANCELLED: "muted", ENDED: "muted",
  DRAFT: "muted", PAUSED: "muted", ARCHIVED: "muted", CLOSED: "muted",
  // Phase 2: invoices and payments
  ISSUED: "info", PARTLY_PAID: "warn", PAID: "good", OVERDUE: "bad", VOID: "muted",
  CREATED: "muted", CAPTURED: "good", CONFIRMED: "good", PENDING_CONFIRMATION: "warn", FAILED: "bad", REFUNDED: "muted",
};
export const toneFor = (status: string): Tone => statusTone[status] ?? "muted";

/** Marks a section that shows sample data because its feature arrives in a later phase. */
export function SampleTag({ phase }: { phase: number }) {
  return (
    <Badge variant="outline" title={`This section shows sample data. The real feature arrives in Phase ${phase}.`} className="border-dashed px-2.5 font-semibold text-muted-foreground">
      Sample data · Phase {phase}
    </Badge>
  );
}

// ---------- Forms ----------
/** Label + control + hint/error, built on the shadcn Label. */
export function Field({ label, error, hint, children, className }: { label: ReactNode; error?: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Label className={cn("flex min-w-0 flex-col items-stretch gap-1 text-[13px] font-normal leading-normal text-muted-foreground", className)}>
      {label}
      {children}
      {hint && !error && <span className="text-xs text-muted-foreground">{hint}</span>}
      {error && <span className="text-xs font-medium text-bad-fg">{error}</span>}
    </Label>
  );
}

export function ErrorText({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <p role="alert" className="flex items-center gap-2.5 rounded-xl bg-bad-bg px-4 py-3 text-sm text-bad-fg">
      <AlertTriangleIcon className="size-4 shrink-0" />
      {error instanceof Error ? error.message : "Something went wrong"}
    </p>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed px-6 py-8 text-center text-sm text-muted-foreground">{children}</div>;
}

export const Loading = () => (
  <div role="status" aria-label="Loading" className="flex flex-col gap-3 py-6">
    <Skeleton className="h-8 w-1/3" />
    <Skeleton className="h-28 w-full" />
    <Skeleton className="h-28 w-full" />
  </div>
);

// ---------- Data viz ----------
/** Labelled score bar on a shadcn Progress. */
export function Bar({ name, value, weight, tone = "primary" }: { name: ReactNode; value: number; weight?: string; tone?: "primary" | "warn" }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span>{name} {weight && <span className="text-muted-foreground">· {weight}</span>}</span>
        <span className="tabular font-semibold">{value}</span>
      </div>
      <Progress value={v} aria-label={typeof name === "string" ? name : undefined} className={cn("rounded bg-muted", tone === "warn" && "[&>[data-slot=progress-indicator]]:bg-warn-fg")} />
    </div>
  );
}

/** Semicircle score gauge, 300 to 900. */
export function Gauge({ score, width = 220, scale = true }: { score: number; width?: number; scale?: boolean }) {
  const arc = 251.3; // length of the 80-radius semicircle
  const filled = ((score - 300) / 600) * arc;
  return (
    <svg viewBox="0 0 200 118" width={width} role="img" aria-label={`Score ${score} on a scale of 300 to 900`} className="max-w-full">
      <path d="M20 100a80 80 0 0 1 160 0" fill="none" stroke="var(--muted)" strokeWidth="14" strokeLinecap="round" />
      <path d="M20 100a80 80 0 0 1 160 0" fill="none" stroke="var(--primary)" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${filled} ${arc + 1}`} />
      <text x="100" y="92" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="700" fontSize="44" fill="var(--foreground)">{score}</text>
      {scale && (
        <>
          <text x="20" y="116" textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">300</text>
          <text x="180" y="116" textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">900</text>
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
    <svg viewBox="0 0 300 130" preserveAspectRatio="xMidYMax slice" className={cn("block w-full bg-accent", className)} style={{ height }} role="img" aria-label="Illustration of the building">
      <rect x={x1} y="34" width="62" height="96" fill="var(--primary)" opacity=".9" />
      <rect x={x2} y="56" width="50" height="74" fill="var(--accent-foreground)" opacity=".55" />
      <rect x={x3} y="22" width="44" height="108" fill="var(--primary)" opacity=".55" />
      <rect x="0" y="122" width="300" height="8" fill="var(--accent-foreground)" opacity=".6" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 font-display text-[21px] font-bold">
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
        <rect width="30" height="30" rx="8" fill="var(--primary)" />
        <path d="M7 14.5 15 8l8 6.5V22H7z" fill="none" stroke="var(--primary-foreground)" strokeWidth="2" strokeLinejoin="round" />
        <path d="M11.5 18h7" stroke="var(--primary-foreground)" strokeWidth="2" strokeLinecap="round" />
      </svg>
      HomeLedger
    </Link>
  );
}

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");

/** Initials avatar on the shadcn Avatar. */
export function Avatar({ name, size = 44, tone = "primary" }: { name: string; size?: number; tone?: "primary" | "tint" }) {
  return (
    <AvatarRoot aria-label={name} role="img" style={{ width: size, height: size }}>
      <AvatarFallback
        className={cn("font-semibold", tone === "primary" ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground")}
        style={{ fontSize: size > 50 ? 20 : size < 42 ? 14 : 15 }}
      >
        {initials(name)}
      </AvatarFallback>
    </AvatarRoot>
  );
}

/** Checkbox with its label, on the shadcn Checkbox. Works in forms (name/value/defaultChecked). */
export function Check({ children, className, ...p }: ComponentProps<typeof Checkbox> & { children: ReactNode }) {
  return (
    <Label className={cn("flex min-h-8 items-center gap-2.5 text-[15px] font-normal leading-normal text-foreground", className)}>
      <Checkbox {...p} className="size-[18px]" />
      {children}
    </Label>
  );
}

/** Segmented control (e.g. Rent / Buy) on the shadcn ToggleGroup. Always keeps one option selected. */
export function Segmented<T extends string>({ value, options, onChange, className, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; className?: string; label?: string }) {
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      aria-label={label}
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      className={cn("rounded-[10px] shadow-none", className)}
    >
      {options.map((o) => (
        <ToggleGroupItem
          key={o.value}
          value={o.value}
          className="h-11 flex-1 bg-card px-5 text-[15px] font-semibold data-[spacing=0]:first:rounded-l-[10px] data-[spacing=0]:last:rounded-r-[10px] hover:bg-muted hover:text-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
        >
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
