"use client";
/** Phase 5 building blocks: stars, rating form, review cards, verification badges, KYC upload, receipts, documents. */
import { useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BadgeCheckIcon, DownloadIcon, FileTextIcon, FlagIcon, Loader2Icon, StarIcon, UploadIcon } from "lucide-react";
import {
  BADGE_LABELS,
  formatINR,
  KYC_CONTENT_TYPES,
  KYC_DOC_INFO,
  KYC_MAX_BYTES,
  type KycDocType,
  type KycDocumentDTO,
  type PendingReviewDTO,
  type ReviewDTO,
  type VerificationBadge,
} from "@/contracts";
import { ErrorText, Field, Pill, type Tone } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { putFile } from "@/lib/maintenance";
import { currentFy, downloadFile, openSignedFile, useMyReviews, useReceipts, useUserReviews, useUserTrust } from "@/lib/trust";
import { cn } from "@/lib/utils";
import { CategoryAverages, distributionOf, RatingSummary, ReviewItem, VisibilityNote } from "@/components/reviews";

const fmtDay = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const daysLeft = (s: string) => Math.max(0, Math.ceil((new Date(s).getTime() - Date.now()) / 86_400_000));

// ---------- Stars ----------
export function Stars({ value, size = 16, className }: { value: number; size?: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} role="img" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <StarIcon key={i} style={{ width: size, height: size }} className={i <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40"} />
      ))}
    </span>
  );
}

export function RatingLine({ average, count, empty = "No ratings yet" }: { average: number | null; count: number; empty?: string }) {
  if (!count || average == null) return <span className="text-[13px] text-muted-foreground">{empty}</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px]">
      <Stars value={average} size={14} />
      <b className="tabular">{average.toFixed(1)}</b>
      <span className="text-muted-foreground">({count} {count === 1 ? "rating" : "ratings"})</span>
    </span>
  );
}

function StarInput({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm">{label}</span>
      <span className="inline-flex gap-1" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} type="button" role="radio" aria-checked={value === i} aria-label={`${i} star${i > 1 ? "s" : ""}`} onClick={() => onChange(i)} className="rounded p-0.5 hover:bg-muted">
            <StarIcon className={cn("size-6", i <= value ? "fill-amber-400 text-amber-400" : "text-muted-foreground/50")} />
          </button>
        ))}
      </span>
    </div>
  );
}

// ---------- Rate someone ----------
export function RateDialog({ item, open, onOpenChange }: { item: PendingReviewDTO; open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient();
  const [rating, setRating] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [comment, setComment] = useState("");
  const send = useMutation({
    mutationFn: () => api<ReviewDTO>("/reviews", { method: "POST", json: { kind: item.kind, leaseId: item.leaseId, ticketId: item.ticketId ?? undefined, rating, answers, comment: comment.trim() || undefined } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reviews"] });
      onOpenChange(false);
    },
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Rate {item.ratee.name}</DialogTitle>
          <DialogDescription>
            {item.subject}. Your rating stays sealed until {item.ratee.name.split(" ")[0]} rates you too, or the window closes on {fmtDay(item.closesAt)}.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <StarInput label="Overall" value={rating} onChange={setRating} />
          {item.questions.map((q) => (
            <StarInput key={q.key} label={q.label} value={answers[q.key] ?? 0} onChange={(v) => setAnswers((a) => ({ ...a, [q.key]: v }))} />
          ))}
          <Field label="Comment (optional)" hint="Stick to the tenancy: no personal details or insults. Comments can be reported and hidden.">
            <Textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} rows={3} />
          </Field>
          <ErrorText error={send.error} />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={!rating || send.isPending} onClick={() => send.mutate()}>{send.isPending ? "Sending…" : "Submit rating"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function PendingReviewRow({ item }: { item: PendingReviewDTO }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3">
      <div className="min-w-0">
        <div className="font-semibold">Rate {item.ratee.name}</div>
        <div className="text-[13px] text-muted-foreground">
          {item.subject} · {daysLeft(item.closesAt)} days left{item.otherSideDone ? ` · ${item.ratee.name.split(" ")[0]} has already rated you` : ""}
        </div>
      </div>
      <Button onClick={() => setOpen(true)}><StarIcon /> Rate</Button>
      <RateDialog item={item} open={open} onOpenChange={setOpen} />
    </div>
  );
}

// ---------- Reviews ----------
function ReportButton({ review }: { review: ReviewDTO }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const send = useMutation({
    mutationFn: () => api(`/reviews/${review.id}/report`, { method: "POST", json: { reason } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reviews"] });
      setOpen(false);
    },
  });
  if (review.reported) return <span className="text-[12.5px] text-muted-foreground">Reported · we&apos;re looking at it</span>;
  return (
    <>
      <Button variant="ghost" size="sm" className="h-7 px-2 text-[12.5px] text-muted-foreground" onClick={() => setOpen(true)}><FlagIcon className="size-3.5" /> Report</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>Report this comment</DialogTitle>
            <DialogDescription>HomeLedger can hide a comment that breaks the review rules (insults, personal details, things unrelated to the tenancy). The star rating stays.</DialogDescription>
          </DialogHeader>
          <Field label="What's wrong with it?"><Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} /></Field>
          <ErrorText error={send.error} />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={reason.trim().length < 10 || send.isPending} onClick={() => send.mutate()}>Send report</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function ReviewCard({ review, perspective, canReport }: { review: ReviewDTO; perspective: "given" | "received" | "public"; canReport?: boolean }) {
  const who = perspective === "given" ? review.ratee : review.rater;
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Stars value={review.rating} />
          <span className="text-sm font-semibold">{perspective === "given" ? `You rated ${who.name}` : who.name}</span>
        </div>
        <div className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
          {review.kind === "TICKET" && <Pill tone="info" className="px-1.5 py-0.5 text-[11px]">Repair</Pill>}
          {review.visibleAt ? fmtDay(review.visibleAt) : <Pill tone="warn" className="px-1.5 py-0.5 text-[11px]">Sealed until {fmtDay(review.windowClosesAt)}</Pill>}
        </div>
      </div>
      <div className="text-[13px] text-muted-foreground">{review.subject}</div>
      {review.comment ? (
        <p className="text-sm">“{review.comment}”</p>
      ) : review.hidden ? (
        <p className="text-[13px] italic text-muted-foreground">Comment hidden by HomeLedger{review.hiddenReason && perspective === "given" ? `: ${review.hiddenReason}` : ""}.</p>
      ) : null}
      {canReport && review.comment && !review.hidden && <div className="-ml-2"><ReportButton review={review} /></div>}
    </div>
  );
}

// ---------- Verification badges ----------
export function Badges({ badges, className, empty }: { badges: (VerificationBadge | string)[]; className?: string; empty?: ReactNode }) {
  if (!badges.length) return empty ? <>{empty}</> : null;
  return (
    <span className={cn("flex flex-wrap gap-1.5", className)}>
      {badges.map((b) => (
        <span key={b} className="inline-flex items-center gap-1 rounded-full bg-good-bg px-2 py-0.5 text-[12px] font-semibold text-good-fg">
          <BadgeCheckIcon className="size-3.5" /> {BADGE_LABELS[b as VerificationBadge] ?? b}
        </span>
      ))}
    </span>
  );
}

const statusTone: Record<string, Tone> = { PENDING: "warn", APPROVED: "good", REJECTED: "bad", EXPIRED: "muted", TODO: "muted", DONE: "good" };
export const kycTone = (s: string) => statusTone[s] ?? "muted";
export const kycStatusLabel = (s: string) => ({ PENDING: "Waiting for review", APPROVED: "Verified", REJECTED: "Not accepted", EXPIRED: "Expired", TODO: "To do", DONE: "Done" })[s] ?? s;

// ---------- KYC upload ----------
export function KycUploadForm({ types, onDone, properties }: { types: KycDocType[]; onDone?: () => void; properties?: { id: string; title: string }[] }) {
  const qc = useQueryClient();
  const [type, setType] = useState<KycDocType>(types[0]!);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const info = KYC_DOC_INFO[type];

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const f = new FormData(e.currentTarget);
    if (!file) return setError(new Error("Choose a file"));
    if (!(KYC_CONTENT_TYPES as readonly string[]).includes(file.type)) return setError(new Error("Use a JPG, PNG, WebP or PDF file"));
    if (file.size > KYC_MAX_BYTES) return setError(new Error("Files can be up to 10 MB"));
    setBusy(true);
    try {
      const up = await api<{ key: string; upload: { url: string; method: string; headers: Record<string, string> } }>("/kyc/documents/upload-url", { method: "POST", json: { type, contentType: file.type, sizeBytes: file.size } });
      await putFile(up.upload, file);
      const income = String(f.get("income") ?? "").replace(/[,₹\s]/g, "");
      await api<KycDocumentDTO>("/kyc/documents", {
        method: "POST",
        json: {
          type, key: up.key,
          pan: type === "ID_PAN" ? String(f.get("pan") ?? "") : undefined,
          last4: type === "ID_AADHAAR" || type === "ID_PASSPORT" ? String(f.get("last4") ?? "") : undefined,
          monthlyIncomePaise: info.group === "INCOME" && income ? Math.round(Number(income) * 100) : undefined,
          employer: info.group === "INCOME" ? String(f.get("employer") ?? "") || undefined : undefined,
          propertyId: info.group === "OWNERSHIP" ? String(f.get("propertyId") ?? "") || undefined : undefined,
          note: String(f.get("note") ?? "") || undefined,
        },
      });
      qc.invalidateQueries({ queryKey: ["kyc"] });
      setFile(null);
      onDone?.();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      {types.length > 1 && (
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Document type">
          {types.map((t) => (
            <button key={t} type="button" role="radio" aria-checked={t === type} onClick={() => setType(t)} className={cn("rounded-full border px-3 py-1.5 text-[13px] font-semibold", t === type ? "border-primary bg-accent text-accent-foreground" : "hover:bg-muted")}>
              {KYC_DOC_INFO[t].label}
            </button>
          ))}
        </div>
      )}
      <p className="text-[13px] text-muted-foreground">{info.hint}</p>
      {type === "ID_PAN" && <Field label="PAN"><Input name="pan" placeholder="ABCDE1234F" maxLength={10} className="uppercase" required /></Field>}
      {(type === "ID_AADHAAR" || type === "ID_PASSPORT") && (
        <Field label={type === "ID_AADHAAR" ? "Last 4 digits of your Aadhaar" : "Last 4 characters of your passport number"} hint={type === "ID_AADHAAR" ? "Never type the full number. We keep only these 4 digits." : undefined}>
          <Input name="last4" maxLength={4} inputMode={type === "ID_AADHAAR" ? "numeric" : "text"} required />
        </Field>
      )}
      {info.group === "INCOME" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Monthly take-home (₹)"><Input name="income" inputMode="numeric" placeholder="85,000" required /></Field>
          <Field label="Employer (optional)"><Input name="employer" maxLength={120} /></Field>
        </div>
      )}
      {info.group === "OWNERSHIP" && properties && properties.length > 0 && (
        <Field label="For which property?">
          <select name="propertyId" className="h-10 rounded-[10px] border bg-background px-3 text-sm">
            {properties.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </Field>
      )}
      <Field label="File" hint="JPG, PNG, WebP or PDF, up to 10 MB. Stored privately; only you and HomeLedger's verification team can open it.">
        <Input type="file" accept={KYC_CONTENT_TYPES.join(",")} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </Field>
      <ErrorText error={error} />
      <div><Button type="submit" disabled={busy}>{busy ? <Loader2Icon className="animate-spin" /> : <UploadIcon />} Send for verification</Button></div>
    </form>
  );
}

export function KycDocRow({ d, onWithdraw }: { d: KycDocumentDTO; onWithdraw?: () => void }) {
  const qc = useQueryClient();
  const withdraw = useMutation({
    mutationFn: () => api(`/kyc/documents/${d.id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["kyc"] });
      onWithdraw?.();
    },
  });
  const bits = [
    d.last4 ? `ending ${d.last4}` : null,
    d.details.panMasked ?? null,
    d.details.monthlyIncomePaise ? `${formatINR(d.details.monthlyIncomePaise)} a month` : null,
    d.details.propertyTitle ?? null,
    `sent ${fmtDay(d.createdAt)}`,
    d.expiresAt && d.status === "APPROVED" ? `valid until ${fmtDay(d.expiresAt)}` : null,
  ].filter(Boolean);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t py-3 first:border-t-0">
      <div className="min-w-0">
        <div className="flex items-center gap-2 font-semibold"><FileTextIcon className="size-4 text-muted-foreground" />{d.label}<span className="text-[12px] font-normal text-muted-foreground">{d.no}</span></div>
        <div className="text-[13px] text-muted-foreground">{bits.join(" · ")}</div>
        {d.status === "REJECTED" && d.rejectReason && <div className="mt-1 text-[13px] text-bad-fg">Reason: {d.rejectReason}</div>}
      </div>
      <div className="flex items-center gap-2">
        {d.fileUrl && <a href={d.fileUrl} target="_blank" rel="noopener noreferrer" className="text-[13px] font-semibold text-primary hover:underline">View</a>}
        {d.status === "PENDING" && <Button variant="ghost" size="sm" disabled={withdraw.isPending} onClick={() => withdraw.mutate()}>Withdraw</Button>}
        <Pill tone={kycTone(d.status)}>{kycStatusLabel(d.status)}</Pill>
      </div>
    </div>
  );
}

// ---------- Documents and downloads ----------
export function DownloadButton({ path, name, children, variant = "outline", size }: { path: string; name: string; children: ReactNode; variant?: "outline" | "ghost" | "default"; size?: "sm" | "default" }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col gap-1">
      <Button
        variant={variant}
        size={size}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            await downloadFile(path, name);
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? <Loader2Icon className="animate-spin" /> : <DownloadIcon />} {children}
      </Button>
      {error && <span role="alert" className="text-[12.5px] text-bad-fg">{error}</span>}
    </span>
  );
}

export function AgreementButton({ leaseId, variant = "outline" }: { leaseId: string; variant?: "outline" | "ghost" | "default" }) {
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col gap-1">
      <Button variant={variant} onClick={() => openSignedFile(`/leases/${leaseId}/agreement`).catch((e: Error) => setError(e.message))}>
        <FileTextIcon /> Rental agreement (PDF)
      </Button>
      {error && <span role="alert" className="text-[12.5px] text-bad-fg">{error}</span>}
    </span>
  );
}

// ---------- Rent receipts (HRA) ----------
export function ReceiptsPanel({ leaseId, title = "Rent receipts" }: { leaseId: string; title?: string }) {
  const [fy, setFy] = useState(currentFy());
  const q = useReceipts(leaseId, fy);
  const d = q.data;
  const years = [currentFy(), currentFy() - 1, currentFy() - 2];
  const month = (s: string) => new Date(s).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">{title}</h2>
          <div className="mt-0.5 text-[13.5px] text-muted-foreground">One receipt per paid month, for HRA. Financial year April to March.</div>
        </div>
        <div className="flex items-center gap-2">
          <select aria-label="Financial year" value={fy} onChange={(e) => setFy(Number(e.target.value))} className="h-9 rounded-[10px] border bg-background px-2.5 text-sm">
            {years.map((y) => <option key={y} value={y}>FY {y}-{String((y + 1) % 100).padStart(2, "0")}</option>)}
          </select>
          {d && d.items.length > 0 && <DownloadButton path={`/receipts/annual.pdf?leaseId=${leaseId}&fy=${fy}`} name={`rent-statement-FY${fy}.pdf`}>Annual statement</DownloadButton>}
        </div>
      </div>
      {d?.panRequired && !d.panAvailable && (
        <div className="rounded-xl bg-warn-bg px-4 py-3 text-[13px] text-warn-fg">Rent is over ₹1 lakh a year, so HRA rules need the landlord&apos;s PAN on receipts. It will print once the owner verifies their PAN in HomeLedger.</div>
      )}
      {q.isLoading ? (
        <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
      ) : d && d.items.length ? (
        <div>
          {d.items.map((r) => (
            <div key={r.invoiceId} className="flex flex-wrap items-center justify-between gap-3 border-t py-2.5 first:border-t-0">
              <div>
                <div className="font-semibold">{month(r.periodStart)}</div>
                <div className="text-[13px] text-muted-foreground">{r.no} · paid {fmtDay(r.paidAt)}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="tabular font-semibold">{formatINR(r.amountPaise)}</span>
                <DownloadButton size="sm" variant="ghost" path={`/receipts/${r.invoiceId}.pdf`} name={`rent-receipt-${r.periodStart.slice(0, 7)}.pdf`}>PDF</DownloadButton>
              </div>
            </div>
          ))}
          <div className="flex justify-between border-t pt-2.5 font-semibold"><span>Total {d.fyLabel}</span><span className="tabular">{formatINR(d.totalPaise)}</span></div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No fully paid months in this financial year yet.</p>
      )}
    </div>
  );
}

/** Rating prompts for the dashboard (all) or a ticket page (that ticket only). Renders nothing when there's nothing to rate. */
export function RatingPrompts({ ticketId, limit = 3 }: { ticketId?: string; limit?: number }) {
  const q = useMyReviews();
  const items = (q.data?.pending ?? []).filter((p) => (ticketId ? p.ticketId === ticketId : true)).slice(0, limit);
  if (!items.length) return null;
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-primary bg-card p-4">
      <div className="text-[13px] font-semibold text-muted-foreground">{ticketId ? "How did this repair go?" : "Ratings waiting for you"}</div>
      {items.map((p) => <PendingReviewRow key={`${p.kind}-${p.ticketId ?? p.leaseId}`} item={p} />)}
    </div>
  );
}

/**
 * A tenant's ratings from past owners, as an owner sees them (tenant or applicant). D5.2 (2026-12-09): only owners
 * who leased to the tenant, or have an open enquiry from them, can see these; anyone else gets nothing back.
 */
export function UserTrustBlock({ userId, badges, context }: { userId: string; badges?: string[]; context?: string }) {
  const q = useUserReviews(userId);
  const trust = useUserTrust(userId, badges === undefined);
  const [all, setAll] = useState(false);
  const d = q.data;
  const shown = badges ?? trust.data?.badges;
  const first = d?.name.split(" ")[0] ?? "this tenant";
  if (!d) return <span className="text-[13px] text-muted-foreground">{q.isError ? "Ratings are unavailable right now." : "Loading ratings…"}</span>;
  const items = all ? d.items : d.items.slice(0, 3);
  return (
    <div className="flex flex-col gap-4">
      {shown && <Badges badges={shown} empty={<span className="text-[13px] text-muted-foreground">No verification yet</span>} />}
      {!d.ratingsVisible ? (
        <VisibilityNote kind="private" title={`${first}'s ratings are private`}>
          Owners see a tenant&apos;s ratings only while they have an open enquiry or a lease with them.
        </VisibilityNote>
      ) : (
        <>
          <VisibilityNote kind="private" title={d.access === "lease" ? `You can see ${first}'s ratings because you have leased to ${first}` : `You can see ${first}'s ratings because ${first} has an open enquiry${context ? ` on ${context}` : " with you"}`}>
            Tenant ratings and comments are private. Only owners {first} has leased from, and owners {first} is enquiring with, can see them.{d.access === "enquiry" ? " If you decline the enquiry or it closes, they are hidden again." : ""}
          </VisibilityNote>
          {d.count === 0 ? (
            <p className="text-sm text-muted-foreground">No ratings from owners yet.</p>
          ) : (
            <>
              <RatingSummary average={d.average} count={d.count} who={d.count === 1 ? "owner rating" : "owner ratings"} distribution={distributionOf(d.items.map((r) => r.rating))} />
              {d.questions.length > 0 && <div className="border-t border-line-soft pt-4"><CategoryAverages items={d.questions} /></div>}
              <div className="border-t border-line-soft pt-2">
                {items.map((r) => (
                  <ReviewItem key={r.id} review={r} meta={r.kind === "TENANCY" ? `Owner · ${r.property.title}` : `Repair ticket · ${r.subject}`} />
                ))}
              </div>
              {d.items.length > 3 && (
                <Button variant="link" className="h-auto self-start p-0" onClick={() => setAll((a) => !a)}>{all ? "Show fewer" : `Show all ${d.items.length} ratings`}</Button>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
