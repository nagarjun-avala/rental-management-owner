"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ApplicantScoreDTO, EnquiryDTO, ScoreDTO, ScoreEventDTO } from "@/contracts";
import { Bar, Callout, Empty, ErrorText, Gauge, Panel, PanelTitle, Pill, LoadingRows } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { fmtScoreDate, impactLabel, useApplicantScore, useMyScore, useScoreEvents } from "@/lib/scores";
import { cn } from "@/lib/utils";

const bandTone: Record<string, string> = {
  Excellent: "bg-good-bg text-good-fg",
  Good: "bg-good-bg text-good-fg",
  Fair: "bg-warn-bg text-warn-fg",
  Rebuilding: "bg-bad-bg text-bad-fg",
};
export function BandPill({ band }: { band: string }) {
  return <div className={cn("rounded-full px-3 py-1 text-xs font-semibold", bandTone[band] ?? "bg-muted")}>{band}</div>;
}
export function scoreSubline(s: ScoreDTO) {
  const parts: string[] = [];
  if (s.change3m != null && s.change3m !== 0) parts.push(`${s.change3m > 0 ? "+" : "−"}${Math.abs(s.change3m)} in the last 3 months`);
  parts.push(s.lowConfidence ? "Building history" : `confidence ${s.confidence >= 0.75 ? "high" : "medium"}`);
  return parts.join(" · ");
}

function ContestButton({ e }: { e: ScoreEventDTO }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const go = useMutation({
    mutationFn: (statement: string) => api("/scores/appeals", { method: "POST", json: { eventId: e.id, statement } }),
    onSuccess: () => {
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["score"] });
    },
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="outline" size="sm">Contest</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Contest this event</DialogTitle>
          <DialogDescription>&ldquo;{e.reason}&rdquo; ({fmtScoreDate(e.occurredAt)}). A HomeLedger reviewer checks the records. If you&apos;re right, it stops counting and your score is recalculated.</DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-3"
          onSubmit={(ev: FormEvent<HTMLFormElement>) => {
            ev.preventDefault();
            go.mutate(String(new FormData(ev.currentTarget).get("statement") ?? ""));
          }}
        >
          <Textarea name="statement" rows={5} required minLength={20} placeholder="What's wrong with it? Mention dates or references (at least 20 characters)." aria-label="Why this event is wrong" />
          <ErrorText error={go.error} />
          <DialogFooter><Button type="submit" disabled={go.isPending}>Send for review</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const appealLabel = { OPEN: "Under review", UPHELD: "Upheld", REJECTED: "Not upheld" } as const;
const appealTone = { OPEN: "warn", UPHELD: "good", REJECTED: "muted" } as const;

/** The owner's own HomeTrust score, categories and recent events (dashboard #hometrust). */
export function OwnerScoreCard() {
  const q = useMyScore();
  const events = useScoreEvents(6);
  const s = q.data;
  const weakest = s?.categories.filter((c) => c.ready).sort((a, b) => a.value - b.value)[0];
  return (
    <Panel id="hometrust" className="scroll-mt-24 gap-5">
      <PanelTitle sub="Tenants see your score and band on your listings.">Your HomeTrust score as an owner</PanelTitle>
      {!s ? (
        <Empty>{q.isError ? "Your score couldn't load right now." : "Working out your score…"}</Empty>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-8">
            <div className="flex flex-[0_0_220px] flex-col items-center gap-1">
              <Gauge score={s.score} />
              <BandPill band={s.band} />
              <div className="text-center text-sm text-muted-foreground">{scoreSubline(s)}</div>
            </div>
            <div className="grid min-w-0 flex-[1_1_480px] grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-x-8 gap-y-3">
              {s.categories.map((c) => (
                <Bar key={c.category} name={c.ready ? c.label : <span className="text-muted-foreground">{c.label} <span className="text-xs">(Phase {c.readyInPhase})</span></span>} weight={`${c.weightPct}%`} value={c.value} tone={c.value < 60 ? "warn" : "primary"} />
              ))}
            </div>
          </div>
          <div>
            <div className="mb-1 font-semibold">Recent events</div>
            {events.data?.items.length ? (
              events.data.items.map((e) => (
                <div key={e.id} className="flex items-center gap-3 border-t py-2.5">
                  <span className={cn("tabular flex-[0_0_48px] rounded-lg py-0.5 text-center text-sm font-bold", e.voidedAt ? "bg-muted text-muted-foreground line-through" : e.impact >= 0 ? "bg-accent text-accent-foreground" : "bg-warn-bg text-warn-fg")}>{e.voidedAt ? "0" : impactLabel(e.impact)}</span>
                  <div className="min-w-0 flex-1">
                    <div className={cn("text-sm font-semibold", e.voidedAt && "text-muted-foreground line-through")}>{e.reason}</div>
                    <div className="text-xs text-muted-foreground">{fmtScoreDate(e.occurredAt)} · {e.categoryLabel}{e.voidedAt && e.voidReason ? ` · No longer counts: ${e.voidReason}` : ""}</div>
                  </div>
                  {e.appeal ? <Pill tone={appealTone[e.appeal.status]}>{appealLabel[e.appeal.status]}</Pill> : !e.voidedAt && e.category !== "SERIOUS" && e.outcome < 1 && <ContestButton e={e} />}
                </div>
              ))
            ) : (
              events.isLoading ? <LoadingRows rows={2} /> : <div className="text-sm text-muted-foreground">{"No events yet. Acknowledging and fixing tickets, reviewing repair bills and refunding deposits all count."}</div>
            )}
          </div>
          <div className="border-t pt-3.5 text-sm text-muted-foreground">
            {weakest && weakest.value < 70 ? <><b className="text-foreground">{weakest.label}:</b> {weakest.tip}</> : "Fastest way up: acknowledge urgent tickets within 4 hours and review tenant-logged expenses within 7 days."} Scoring model {s.modelVersion}.
          </div>
        </>
      )}
    </Panel>
  );
}

/** A tenant's score as an owner sees it (shared on an enquiry, or the current tenant through the lease). */
export function TenantScoreBlock({ data, compact }: { data: ApplicantScoreDTO; compact?: boolean }) {
  const s = data.score;
  const h = data.history;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-4">
        <div>
          <div className="font-display text-[40px] font-bold leading-none">{s.score}</div>
          <div className="mt-1 flex items-center gap-2"><BandPill band={s.band} /><span className="text-xs text-muted-foreground">{s.lowConfidence ? "Building history" : `confidence ${s.confidence >= 0.75 ? "high" : "medium"}`}</span></div>
        </div>
        <div className="min-w-0 flex-1 text-sm text-muted-foreground">
          {h.leases ? `${h.leases} ${h.leases === 1 ? "tenancy" : "tenancies"} on HomeLedger · ${h.monthsRented} months rented` : "No tenancies on HomeLedger yet"}
          {h.invoicesPaid ? ` · ${h.onTimePct}% of ${h.invoicesPaid} rent payments on time or within grace` : ""}
        </div>
      </div>
      {!compact && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-x-7 gap-y-2.5">
          {s.categories.map((c) => <Bar key={c.category} name={c.ready ? c.label : <span className="text-muted-foreground">{c.label} <span className="text-xs">(Phase {c.readyInPhase})</span></span>} value={c.value} tone={c.value < 60 ? "warn" : "primary"} />)}
        </div>
      )}
      <div className="text-xs text-muted-foreground">{data.via === "enquiry" ? "Shared by the applicant for this enquiry. They can stop sharing at any time." : "Visible to you while this lease is active."} Age, gender, religion, caste and neighbourhood are never used. <Link href="/dashboard#hometrust" className="underline">How scores work</Link></div>
    </div>
  );
}

/** Phase 4: the applicant's HomeTrust score if they shared it, their offer if below the minimum. */
export function ApplicantScore({ e, compact = true }: { e: EnquiryDTO; compact?: boolean }) {
  const q = useApplicantScore(e.id, e.scoreShared);
  const min = e.listing.minScore;
  return (
    <div className="flex flex-col gap-2.5 rounded-xl bg-muted/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">HomeTrust score</span>
        {min != null && <span className="text-xs text-muted-foreground">Your minimum: {min}</span>}
      </div>
      {!e.scoreShared ? (
        <div className="text-sm text-muted-foreground">Not shared. Tenants choose whether to share their score with each owner.{e.scoreAtApply != null ? ` They shared ${e.scoreAtApply} when they applied.` : ""}</div>
      ) : q.data ? (
        <>
          <TenantScoreBlock data={q.data} compact={compact} />
          {min != null && <Pill tone={q.data.score.score >= min ? "good" : "warn"} className="self-start">{q.data.score.score >= min ? "Meets your minimum" : `${min - q.data.score.score} below your minimum`}</Pill>}
        </>
      ) : (
        q.isLoading ? <LoadingRows rows={2} /> : <div className="text-sm text-muted-foreground">{"Not available right now."}</div>
      )}
      {e.offerKind && (
        <Callout className="text-sm"><b>Offers {e.offerKind === "GUARANTOR" ? "a guarantor" : "a higher deposit"}</b>{e.offerNote ? `: ${e.offerNote}` : ""}</Callout>
      )}
    </div>
  );
}
