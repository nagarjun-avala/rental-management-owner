/**
 * Review display pieces (server-safe): home rating badge, rating summary, category averages, public review items.
 * Visibility (D5.2, 2026-12-09): owners' ratings and comments are public to all tenants, homes' ratings show on
 * search cards, and a tenant's own ratings are seen only by owners they lease from or enquire with.
 */
import type { ReactNode } from "react";
import { EyeIcon, GlobeIcon, LockIcon, StarIcon } from "lucide-react";
import type { ReviewDTO } from "@/contracts";
import { Avatar, Pill } from "@/components/common";
import { cn } from "@/lib/utils";

const fmtMonth = (s: string) => new Date(s).toLocaleDateString("en-IN", { month: "short", year: "numeric" });

/** Five stars with half-star support. */
export function StarRow({ value, size = 14, className }: { value: number; size?: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} role="img" aria-label={`${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = value >= i - 0.25 ? 1 : value >= i - 0.75 ? 0.5 : 0;
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <StarIcon style={{ width: size, height: size }} className="absolute inset-0 fill-muted-foreground/25 text-transparent" />
            {fill > 0 && (
              <StarIcon
                style={{ width: size, height: size, clipPath: fill === 0.5 ? "inset(0 50% 0 0)" : undefined }}
                className="absolute inset-0 fill-amber-400 text-amber-400"
              />
            )}
          </span>
        );
      })}
    </span>
  );
}

/** "★ 4.6 (23)" pill for a home, or "New · no reviews yet". */
export function HomeRatingBadge({ rating, className }: { rating?: { average: number | null; count: number } | null; className?: string }) {
  if (!rating || rating.average == null || !rating.count)
    return <span className={cn("inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-[12.5px] text-muted-foreground", className)}>New · no reviews yet</span>;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[13px] font-semibold text-amber-700 dark:text-amber-300", className)} aria-label={`Home rated ${rating.average.toFixed(1)} out of 5 by ${rating.count} past tenants`}>
      <StarIcon className="size-3.5 fill-amber-400 text-amber-400" />
      {rating.average.toFixed(1)}
      <span className="font-medium opacity-80">({rating.count})</span>
    </span>
  );
}

/** Big average, stars, and a 5-to-1 distribution. distribution = [5s, 4s, 3s, 2s, 1s]. */
export function RatingSummary({ average, count, who, distribution }: { average: number | null; count: number; who: string; distribution: number[] }) {
  const max = Math.max(1, ...distribution);
  return (
    <div className="flex flex-wrap items-center gap-7 pb-2">
      <div className="flex min-w-[150px] flex-col gap-1.5">
        <span className="tabular font-display text-[52px] font-bold leading-none tracking-[-.03em]">{average != null ? average.toFixed(1) : "—"}</span>
        <StarRow value={average ?? 0} size={18} />
        <span className="text-[12.5px] text-muted-foreground">{count ? `${count} ${who}` : "No ratings yet"}</span>
      </div>
      <div className="flex min-w-[200px] flex-1 flex-col gap-1.5">
        {distribution.map((c, i) => (
          <div key={i} className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
            <span className="w-2.5 text-right">{5 - i}</span>
            <StarIcon className="size-3 fill-amber-400 text-amber-400" />
            <div className="h-[7px] flex-1 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-amber-400" style={{ width: `${Math.round((c / max) * 100)}%` }} />
            </div>
            <span className="w-6 text-right tabular">{c}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Builds [5s..1s] from a list of ratings. */
export const distributionOf = (ratings: number[]) => [5, 4, 3, 2, 1].map((n) => ratings.filter((r) => r === n).length);

export function CategoryAverages({ items, columns = 2 }: { items: { key: string; label: string; average: number }[]; columns?: 1 | 2 }) {
  if (!items.length) return null;
  return (
    <div className={cn("grid gap-x-7 gap-y-2.5", columns === 2 && "sm:grid-cols-2")}>
      {items.map((q) => (
        <div key={q.key} className="flex items-center justify-between gap-3 text-sm">
          <span>{q.label}</span>
          <span className="flex items-center gap-1.5"><StarRow value={q.average} size={13} /><b className="tabular text-[13.5px]">{q.average.toFixed(1)}</b></span>
        </div>
      ))}
    </div>
  );
}

/** One review as others see it. `stars` defaults to the review's overall rating; pass homeRating for home reviews. */
export function ReviewItem({ review, meta, stars, tags, foot }: { review: ReviewDTO; meta: ReactNode; stars?: number; tags?: string[]; foot?: ReactNode }) {
  return (
    <div className="border-t border-line-soft py-4 first:border-t-0 first:pt-1">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={review.rater.name} size={36} />
          <div className="min-w-0">
            <div className="font-semibold">{review.rater.name}</div>
            <div className="text-[12.5px] text-muted-foreground">{meta}</div>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <StarRow value={stars ?? review.rating} />
          {review.visibleAt && <span className="text-[12px] text-muted-foreground">{fmtMonth(review.visibleAt)}</span>}
        </div>
      </div>
      {tags && tags.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">{tags.map((t) => <span key={t} className="rounded-full bg-muted px-2.5 py-0.5 text-[12px]">{t}</span>)}</div>
      )}
      {review.comment ? (
        <p className="mt-2.5 text-[14.5px] leading-relaxed">{review.comment}</p>
      ) : review.hidden ? (
        <p className="mt-2.5 text-[13px] italic text-muted-foreground">Comment hidden by HomeLedger.</p>
      ) : null}
      {review.kind === "TICKET" && <Pill tone="info" className="mt-2 px-1.5 py-0.5 text-[11px]">Repair</Pill>}
      {foot && <div className="mt-2.5 flex items-center gap-1.5 text-[12.5px] text-muted-foreground">{foot}</div>}
    </div>
  );
}

/** Who-can-see-this banner. */
export function VisibilityNote({ kind, title, children }: { kind: "public" | "private" | "seen"; title: ReactNode; children?: ReactNode }) {
  const Icon = kind === "public" ? GlobeIcon : kind === "private" ? LockIcon : EyeIcon;
  return (
    <div className={cn("flex items-start gap-3 rounded-2xl border px-4 py-3.5", kind === "public" ? "border-info-fg/25 bg-info-bg text-info-fg" : "border-primary/30 bg-accent text-accent-foreground")}>
      <Icon className="mt-0.5 size-[18px] shrink-0" />
      <div>
        <div className="text-[14.5px] font-semibold text-foreground">{title}</div>
        {children && <div className="mt-0.5 text-[13.5px] text-foreground/80">{children}</div>}
      </div>
    </div>
  );
}
