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
import { ListSkeleton, PageSkeleton, RowsSkeleton } from "@/components/loading";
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
/** Page content inside the Midnight shell (sidebar + top bar). */
export function Page({ children, narrow }: { children: ReactNode; narrow?: boolean }) {
  return <div className={cn("flex w-full flex-col gap-5 px-4 pb-12 pt-8 sm:px-9", narrow ? "max-w-[1100px]" : "max-w-[1440px]")}>{children}</div>;
}

export function PageTitle({ title, sub, eyebrow, action }: { title: ReactNode; sub?: ReactNode; eyebrow?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 flex flex-wrap items-end justify-between gap-5">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1.5 text-[13px] font-semibold text-muted-foreground">{eyebrow}</div>}
        <h1 className="font-display text-[30px] font-extrabold leading-tight tracking-[-.025em]">{title}</h1>
        {sub && <div className="mt-2 max-w-[720px] text-muted-foreground">{sub}</div>}
      </div>
      {action && <div className="flex flex-wrap gap-2.5">{action}</div>}
    </div>
  );
}

/** The redesign's content panel: a shadcn Card with the design's padding and radius. */
export function Panel({ className, ...p }: ComponentProps<typeof Card>) {
  return <Card {...p} className={cn("min-w-0 gap-4 rounded-2xl p-6 shadow-card", className)} />;
}

export function PanelTitle({ children, action, sub }: { children: ReactNode; action?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">{children}</h2>
        {sub && <div className="mt-0.5 text-[13.5px] text-muted-foreground">{sub}</div>}
      </div>
      {action}
    </div>
  );
}

export const Eyebrow = ({ children }: { children: ReactNode }) => (
  <div className="text-[11.5px] font-semibold uppercase tracking-[.06em] text-muted-foreground">{children}</div>
);

export function Callout({ children, tone = "tint", className }: { children: ReactNode; tone?: "tint" | "muted"; className?: string }) {
  return <div className={cn("rounded-xl px-4 py-3.5 text-sm", tone === "tint" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground", className)}>{children}</div>;
}

export function Row({ k, v, strong }: { k: ReactNode; v: ReactNode; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-4 border-t border-line-soft py-2.5 first:border-t-0">
      <span className={strong ? "font-semibold" : "text-muted-foreground"}>{k}</span>
      <span className={cn("tabular text-right", strong && "font-semibold")}>{v}</span>
    </div>
  );
}

// ---------- Status pills (shadcn Badge with the HomeLedger tone variants) ----------
export type Tone = "good" | "info" | "warn" | "bad" | "muted";
export function Pill({ tone = "muted", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <Badge variant={tone} className={cn("px-2.5 py-1 text-xs leading-none", className)}>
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

// ---------- Stat tiles ----------
/**
 * The Midnight stat tile: uppercase label, big number, a sub line and an icon chip.
 * tone "hl" = solid navy (the headline number), "bad" = red accent bar and red value.
 */
export function Stat({ label, value, sub, icon, tone, className }: { label: ReactNode; value: ReactNode; sub?: ReactNode; icon?: ReactNode; tone?: "hl" | "bad"; className?: string }) {
  return (
    <Card
      className={cn(
        "relative min-w-0 gap-0 rounded-2xl px-[22px] py-5 shadow-card",
        tone === "hl" && "stat-hl",
        className,
      )}
      style={tone === "bad" ? { boxShadow: "inset 4px 0 0 var(--bad-fg), var(--shadow-card)" } : undefined}
    >
      {icon && <div className="absolute right-[18px] top-[18px] grid size-9 place-items-center rounded-[10px] bg-accent text-accent-foreground [&_svg]:size-[18px]">{icon}</div>}
      <Eyebrow>{label}</Eyebrow>
      <div className={cn("tabular mb-0.5 mt-1.5 pr-10 text-[28px] font-extrabold leading-tight tracking-[-.02em]", tone === "bad" && "text-bad-fg")}>{value}</div>
      {sub && <div className="text-[13px] text-muted-foreground">{sub}</div>}
    </Card>
  );
}

// ---------- Forms ----------
/** Label + control + hint/error, built on the shadcn Label. */
export function Field({ label, error, hint, children, className }: { label: ReactNode; error?: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Label className={cn("flex min-w-0 flex-col items-stretch gap-[7px] text-[13px] font-semibold leading-normal text-foreground/85", className)}>
      {label}
      {children}
      {hint && !error && <span className="text-xs font-normal text-muted-foreground">{hint}</span>}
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

/** Placeholder while a list or section loads: a heading line and list cards (shimmer, see globals.css). */
export const Loading = ({ items = 3 }: { items?: number }) => (
  <div role="status" aria-label="Loading" className="flex flex-col gap-4 py-2">
    <Skeleton className="h-7 w-1/3 max-w-72" />
    <ListSkeleton items={items} />
  </div>
);

/** A whole screen loading: page header, stat cards and a list, with the page's padding. */
export const PageLoading = () => (
  <Page>
    <PageSkeleton />
  </Page>
);

/** A few list rows inside a panel while its data loads. */
export const LoadingRows = ({ rows = 3 }: { rows?: number }) => <RowsSkeleton rows={rows} cols={1} avatar={false} />;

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
      <Progress value={v} aria-label={typeof name === "string" ? name : undefined} className={cn("h-2 rounded-full bg-muted [&>[data-slot=progress-indicator]]:rounded-full", tone === "warn" && "[&>[data-slot=progress-indicator]]:bg-warn-fg")} />
    </div>
  );
}

/** Semicircle score gauge, 300 to 900. */
export function Gauge({ score, width = 220, scale = true }: { score: number; width?: number; scale?: boolean }) {
  const arc = 251.3; // length of the 80-radius semicircle
  const filled = ((score - 300) / 600) * arc;
  return (
    <svg viewBox="0 0 200 118" width={width} role="img" aria-label={`Score ${score} on a scale of 300 to 900`} className="max-w-full">
      <path d="M20 100a80 80 0 0 1 160 0" fill="none" stroke="var(--muted)" strokeWidth="16" strokeLinecap="round" />
      <path d="M20 100a80 80 0 0 1 160 0" fill="none" stroke="var(--primary)" strokeWidth="16" strokeLinecap="round" strokeDasharray={`${filled} ${arc + 1}`} />
      <text x="100" y="94" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="700" fontSize="46" letterSpacing="-1.4" fill="var(--foreground)">{score}</text>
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
export function BuildingArt({ seed = "x", height, className }: { seed?: string; height?: number; className?: string }) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const kind = h % 3; // 0 tower, 1 house, 2 low-rise
  const sun = 190 + ((h >> 4) % 70);
  const win = (x: number, y: number, cols: number, rows: number, w = 9, gap = 6) =>
    Array.from({ length: cols * rows }, (_, i) => (
      <rect key={`${x}-${i}`} x={x + (i % cols) * (w + gap)} y={y + Math.floor(i / cols) * (w + gap)} width={w} height={w} fill="#EEF0FF" opacity=".95" />
    ));
  return (
    <svg viewBox="0 0 300 130" preserveAspectRatio="xMidYMax slice" className={cn("block w-full bg-[#dce2ff] dark:bg-[#1c2150]", className)} style={height ? { height } : undefined} role="img" aria-label="Illustration of the building">
      <circle cx={sun} cy="34" r="13" fill="#FBBF24" />
      <rect x="10" y="58" width="44" height="72" fill="#C3CBF5" className="dark:opacity-30" />
      <rect x="232" y="48" width="52" height="82" fill="#C3CBF5" className="dark:opacity-30" />
      {kind === 0 && (
        <>
          <rect x="96" y="22" width="66" height="108" fill="#5B52EA" />
          {win(104, 30, 4, 6)}
          <rect x="166" y="60" width="40" height="70" fill="#2B2875" />
          {[70, 84, 98, 112].map((y) => <rect key={y} x="172" y={y} width="28" height="3" fill="#EEF0FF" />)}
        </>
      )}
      {kind === 1 && (
        <>
          <path d="M96 66 150 34l54 32z" fill="#7C3AED" />
          <rect x="104" y="66" width="92" height="64" fill="#5B52EA" />
          <rect x="116" y="78" width="20" height="14" fill="#EEF0FF" />
          <rect x="164" y="78" width="20" height="14" fill="#EEF0FF" />
          <rect x="142" y="98" width="16" height="32" fill="#2B2875" />
          <circle cx="82" cy="108" r="13" fill="#10B981" />
          <circle cx="216" cy="112" r="10" fill="#10B981" />
        </>
      )}
      {kind === 2 && (
        <>
          <rect x="84" y="50" width="134" height="6" fill="#7C3AED" />
          <rect x="90" y="56" width="122" height="74" fill="#5B52EA" />
          {win(98, 64, 7, 4, 10, 6.5)}
          <circle cx="76" cy="112" r="12" fill="#10B981" />
        </>
      )}
      <rect x="0" y="122" width="300" height="8" fill="#CDD3E6" className="dark:fill-[#161b42]" />
    </svg>
  );
}

/** Brand lockup: violet gradient tile + wordmark. Pass className to recolour the word (white in the sidebar). */
export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2.5 font-display text-xl font-bold tracking-[-.02em]", className)}>
      <span className="logo-mark grid size-9 place-items-center rounded-[10px]">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
        </svg>
      </span>
      HomeLedger
    </Link>
  );
}

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");

/** Initials avatar on the shadcn Avatar. */
export function Avatar({ name, size = 44, tone = "tint" }: { name: string; size?: number; tone?: "primary" | "tint" }) {
  return (
    <AvatarRoot aria-label={name} role="img" style={{ width: size, height: size }}>
      <AvatarFallback
        className={cn("font-bold", tone === "primary" ? "bg-primary text-primary-foreground" : "bg-[#e5e4ff] text-[#4338ca] dark:bg-[#2a2870] dark:text-[#cfcbff]")}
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
      spacing={1}
      aria-label={label}
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      className={cn("h-[46px] rounded-[10px] bg-muted p-1 shadow-none", className)}
    >
      {options.map((o) => (
        <ToggleGroupItem
          key={o.value}
          value={o.value}
          className="h-full flex-1 rounded-[7px] px-4 text-sm font-semibold text-muted-foreground hover:bg-transparent hover:text-foreground data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-[0_1px_3px_rgba(13,18,48,.1)] dark:data-[state=on]:bg-[#2a3170]"
        >
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
