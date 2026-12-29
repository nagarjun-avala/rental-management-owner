"use client";
import { RequireAuth } from "@/lib/auth";
import Link from "next/link";
import { useState } from "react";
import { formatINR, label, type EnquiryDTO, type LeaseDTO } from "@/contracts";
import { EnquiryList } from "@/components/EnquiryList";
import { Avatar, ButtonLink, Callout, Panel, PanelTitle, Empty, Page, PageTitle, Pill, toneFor, PageLoading, LoadingRows } from "@/components/common";
import { MessageButton } from "@/components/messages";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ApplicantScore, TenantScoreBlock } from "@/components/OwnerScore";
import { UserTrustBlock } from "@/components/trust";
import { useTenantScore } from "@/lib/scores";
import { isUpcoming } from "@/lib/leases";
import { useInvoices, useLeases, useReceivedEnquiries } from "@/lib/queries";

type Person = { key: string; name: string; sub: string; lease?: LeaseDTO; enquiry?: EnquiryDTO };
const d = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

function TenantDetail({ l }: { l: LeaseDTO }) {
  const invoices = useInvoices("ALL", l.id);
  const active = l.status === "ACTIVE" || l.status === "NOTICE";
  const score = useTenantScore(l.id, active);
  const months = (invoices.data?.items ?? [])
    .filter((i) => i.kind === "RENT" && i.status !== "VOID")
    .sort((a, b) => a.periodStart.localeCompare(b.periodStart))
    .map((i) => ({
      label: new Date(`${i.periodStart}T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" }),
      note: i.status === "PAID" ? (i.paidOnTime ? "On time" : "Late") : i.displayStatus === "OVERDUE" ? "Overdue" : i.status === "PARTLY_PAID" ? "Part paid" : "Due",
      tone: i.status === "PAID" ? (i.paidOnTime ? "good" : "warn") : i.displayStatus === "OVERDUE" ? "bad" : "muted",
      title: `${i.number}: ${formatINR(i.totalPaise)}`,
    }));
  const owed = (invoices.data?.items ?? []).reduce((s, i) => s + i.outstandingPaise, 0);
  return (
    <Panel className="gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={l.tenant.name} size={60} tone="tint" />
          <div>
            <h2 className="font-display text-[22px] font-bold tracking-[-.02em]">{l.tenant.name}</h2>
            <div className="text-sm text-muted-foreground">{l.property.title} · Lease {d(l.startDate)} to {d(l.endDate)} · Deposit {formatINR(l.depositPaise)}</div>
          </div>
        </div>
        {score.data && <div className="text-right"><div className="font-display text-[40px] font-bold leading-none">{score.data.score.score}</div><div className="text-[13px] font-semibold text-muted-foreground">HomeTrust · {score.data.score.band}</div></div>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Pill tone={toneFor(l.status)}>{label(l.status)}</Pill>
        <Pill tone="muted">{formatINR(l.rentPaise)}/month · due day {l.rentDueDay}</Pill>
        {l.status === "NOTICE" && l.moveOutDate && <Pill tone="warn">Moves out {d(l.moveOutDate)}</Pill>}
      </div>
      <div>
        <div className="mb-2 flex items-center justify-between"><span className="font-semibold">Rent this lease</span>{owed > 0 ? <Pill tone="warn">{formatINR(owed)} unpaid</Pill> : months.length ? <Pill tone="good">All paid</Pill> : null}</div>
        {months.length ? (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(56px,1fr))] gap-2">
            {months.map((m, i) => (
              <div key={i} title={m.title} className={cn("rounded-[10px] px-1 py-2 text-center text-[13px] font-semibold", m.tone === "good" ? "bg-accent text-accent-foreground" : m.tone === "warn" ? "bg-warn-bg text-warn-fg" : m.tone === "bad" ? "bg-bad-bg text-bad-fg" : "bg-muted text-muted-foreground")}>
                <div>{m.label}</div><div className="text-[11px] font-medium">{m.note}</div>
              </div>
            ))}
          </div>
        ) : (
          invoices.isLoading ? <LoadingRows rows={2} /> : <div className="text-sm text-muted-foreground">{l.status === "PENDING_TENANT" ? "Invoices start once the tenant accepts the lease." : "No rent invoices yet. The first goes out a week before it's due."}</div>
        )}
      </div>
      <div>
        <div className="mb-2.5 font-semibold">HomeTrust score</div>
        {active ? (score.data ? <TenantScoreBlock data={score.data} /> : score.isLoading ? <LoadingRows rows={2} /> : <div className="text-sm text-muted-foreground">Not available right now.</div>) : <div className="text-sm text-muted-foreground">You&apos;ll see your tenant&apos;s score once they accept the lease.</div>}
      </div>
      <div>
        <div className="mb-2.5 font-semibold">Ratings from past owners</div>
        <UserTrustBlock userId={l.tenantId} />
      </div>
      <div className="flex flex-wrap gap-2.5 border-t pt-4">
        <ButtonLink href={`/leases/${l.id}`}>Open lease</ButtonLink>
        <ButtonLink href={`mailto:${l.tenant.email}`} external variant="outline">Message</ButtonLink>
        <Button variant="outline" disabled title="Renewals arrive in a later phase">Offer lease renewal</Button>
        <ButtonLink href="/reviews" variant="outline">Ratings</ButtonLink>
      </div>
    </Panel>
  );
}

function ApplicantDetail({ e }: { e: EnquiryDTO }) {
  return (
    <Panel className="gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={e.fromUser.name} size={60} tone="tint" />
          <div>
            <h2 className="font-display text-[22px] font-bold tracking-[-.02em]">{e.fromUser.name}</h2>
            <div className="text-sm text-muted-foreground">Applicant for {e.listing.title} · {e.fromUser.email}{e.phone ? ` · ${e.phone}` : ""}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <MessageButton userId={e.fromUser.id} label="Message" />
          <Pill tone={toneFor(e.status)}>{label(e.status)}</Pill>
        </div>
      </div>
      <Callout tone="muted"><span className="whitespace-pre-line text-foreground">{e.message}</span>{e.moveInDate && <div className="mt-1">Wants to move in {d(e.moveInDate)}</div>}</Callout>
      <ApplicantScore e={e} compact={false} />
      <div>
        <div className="mb-2.5 font-semibold">Verification and ratings from past owners</div>
        <UserTrustBlock userId={e.fromUser.id} badges={e.applicantTrust?.badges} context={e.listing.title} />
      </div>
      <EnquiryList items={[e]} canLease />
    </Panel>
  );
}

function TenantsView() {
  const leases = useLeases();
  const enquiries = useReceivedEnquiries();
  const current = (leases.data?.items ?? []).filter((l) => ["ACTIVE", "NOTICE", "PENDING_TENANT"].includes(l.status) && !isUpcoming(l));
  const applicants = (enquiries.data?.items ?? []).filter((e) => e.listing.kind === "RENT" && ["NEW", "RESPONDED", "SHORTLISTED"].includes(e.status));
  const people: Person[] = [
    ...current.map((l) => ({ key: `l-${l.id}`, name: l.tenant.name, sub: `${l.property.title}${l.status === "PENDING_TENANT" ? " · lease sent" : ""}`, lease: l })),
    ...applicants.map((e) => ({ key: `e-${e.id}`, name: `${e.fromUser.name}, applicant`, sub: e.listing.title, enquiry: e })),
  ];
  const [selected, setSelected] = useState<string | null>(null);
  const sel = people.find((p) => p.key === selected) ?? people[0];
  const past = (leases.data?.items ?? []).filter((l) => !["ACTIVE", "NOTICE", "PENDING_TENANT"].includes(l.status));

  if (leases.isLoading || enquiries.isLoading) return <PageLoading />;
  return (
    <Page>
      <PageTitle eyebrow="Tenants" title="Tenants" sub={`${current.filter((l) => l.status !== "PENDING_TENANT").length} current ${current.length === 1 ? "tenant" : "tenants"} · ${applicants.length} open ${applicants.length === 1 ? "applicant" : "applicants"}`} />
      <div className="flex flex-wrap items-start gap-6">
        <Panel className="flex-[0_1_380px] gap-1 p-5">
          <h2 className="mx-2 mb-2.5 mt-1 font-display text-lg font-bold">People</h2>
          {people.length ? people.map((p) => (
            <Button
              key={p.key}
              variant="ghost"
              onClick={() => setSelected(p.key)}
              aria-current={sel?.key === p.key}
              className={cn("h-auto min-h-11 justify-start gap-3 whitespace-normal rounded-xl p-3 text-left font-normal", sel?.key === p.key ? "bg-accent hover:bg-accent" : "hover:bg-muted")}
            >
              <Avatar name={p.name.replace(", applicant", "")} size={40} tone="tint" />
              <div className="min-w-0 flex-1"><div className="font-semibold">{p.name}</div><div className="truncate text-[13px] text-muted-foreground">{p.sub}</div></div>
              {p.lease ? <Pill tone={toneFor(p.lease.status)} className="text-xs">{p.lease.status === "PENDING_TENANT" ? "Sent" : label(p.lease.status)}</Pill> : <Pill tone="warn" className="text-xs">New</Pill>}
            </Button>
          )) : <Empty>No tenants or applicants yet.</Empty>}
        </Panel>
        <div className="flex min-w-0 flex-[1_1_640px] flex-col gap-6">
          {sel?.lease && <TenantDetail l={sel.lease} />}
          {sel?.enquiry && <ApplicantDetail e={sel.enquiry} />}
          {!sel && <Empty>When a tenant applies to one of your listings, or accepts a lease, they appear here.</Empty>}
          {applicants[0] && sel?.enquiry?.id !== applicants[0].id && (
            <Panel className="flex-row flex-wrap items-center justify-between gap-4 px-7 py-6">
              <div className="min-w-0 flex-[1_1_300px]">
                <h2 className="mb-1 font-display text-lg font-bold">New applicant: {applicants[0].fromUser.name}</h2>
                <div className="text-sm text-muted-foreground">{applicants[0].listing.title} · Applied {d(applicants[0].createdAt)}</div>
              </div>
              <Button variant="outline" onClick={() => setSelected(`e-${applicants[0]!.id}`)}>Review application</Button>
            </Panel>
          )}
        </div>
      </div>

      <Panel>
        <PanelTitle sub="Every enquiry across your rent and sale listings">All enquiries</PanelTitle>
        <EnquiryList items={enquiries.data?.items ?? []} showListing canLease />
      </Panel>

      {past.length > 0 && (
        <Panel className="gap-1">
          <h2 className="mb-2 font-display text-[16.5px] font-bold tracking-[-.02em]">Past and draft leases</h2>
          {past.map((l) => (
            <Link key={l.id} href={`/leases/${l.id}`} className="flex flex-wrap items-center justify-between gap-3 border-t py-3 hover:text-accent-foreground">
              <span><b>{l.property.title}</b> <span className="text-muted-foreground">· {l.tenant.name} · {d(l.startDate)} to {d(l.endDate)}</span></span>
              <Pill tone={toneFor(l.status)}>{label(l.status)}</Pill>
            </Link>
          ))}
        </Panel>
      )}
    </Page>
  );
}

// Signed-in only. The gate sits in the page (not the layout) so Next can render and validate this segment.
export default function Tenants() {
  return (
    <RequireAuth>
      <TenantsView />
    </RequireAuth>
  );
}
