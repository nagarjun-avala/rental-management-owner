"use client";
import Link from "next/link";
import { RatingPrompts } from "@/components/trust";
import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { formatINR } from "@/contracts";
import { ApplicantScore, OwnerScoreCard } from "@/components/OwnerScore";
import { Avatar, ButtonLink, Callout, Panel, PanelTitle, Empty, Page, PageTitle, Pill, Stat, type Tone, LoadingRows } from "@/components/common";
import { StatValueSkeleton } from "@/components/loading";
import { BellIcon, DownloadIcon, IndianRupeeIcon, PlusIcon, UsersIcon, WalletIcon, WrenchIcon } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { MaintenanceSummaryDTO } from "@/contracts";
import { Button } from "@/components/ui/button";
import { NewYear2027 } from "@/components/new-year-2027";
import { api } from "@/lib/api";
import { useAuth, RequireAuth } from "@/lib/auth";
import { usePortfolio, useReceivedEnquiries, useRentSummary } from "@/lib/queries";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { isUpcoming } from "@/lib/leases";

// Time-based text is read on the client only: the server prerender can't know the visitor's clock,
// and rendering it there causes a hydration mismatch (React #418).
const noop = () => () => {};
const useClientNow = () => useSyncExternalStore(noop, () => Math.floor(Date.now() / 60_000), () => null);
const greeting = (min: number | null) => {
  if (min === null) return "Welcome back";
  const h = new Date(min * 60_000).getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

function PortfolioView() {
  const { user } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const { rows, isLoading, leases, listings } = usePortfolio();
  const enquiries = useReceivedEnquiries();
  const summary = useRentSummary();
  const maint = useQuery({ queryKey: ["tickets", "summary"], queryFn: () => api<MaintenanceSummaryDTO>("/tickets/summary") });
  const decline = useMutation({
    mutationFn: (id: string) => api(`/enquiries/${id}`, { method: "PATCH", json: { status: "REJECTED" } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["enquiries"] }),
  });

  const occupied = rows.filter((r) => r.occupied);
  const rentRoll = (leases.data?.items ?? []).filter((l) => (l.status === "ACTIVE" || l.status === "NOTICE") && !isUpcoming(l)).reduce((s, l) => s + l.rentPaise + l.maintenancePaise, 0);
  const fresh = (enquiries.data?.items ?? []).filter((e) => e.status === "NEW");
  const applicant = (enquiries.data?.items ?? []).find((e) => e.listing.kind === "RENT" && (e.status === "NEW" || e.status === "SHORTLISTED" || e.status === "RESPONDED"));
  const applicantListing = applicant && listings.data?.items.find((l) => l.id === applicant.listingId);
  const cities = [...new Set(rows.map((r) => r.property.city))];
  const nowMin = useClientNow();
  const today = nowMin === null ? "\u00a0" : new Date(nowMin * 60_000).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  type Todo = { tag: string; tone: Tone; title: string; meta: string; action: { label: string; href: string }; alt?: { label: string; href: string } };
  const todo: Todo[] = [
    ...fresh.map((e) => ({
      tag: "Enquiry", tone: "warn" as Tone, title: `${e.fromUser.name} on ${e.listing.title}`,
      meta: e.message.slice(0, 120) + (e.message.length > 120 ? "…" : ""),
      action: { label: "Review", href: `/listings/${e.listingId}` },
      alt: e.listing.kind === "RENT" ? { label: "Create lease", href: `/leases/new?listingId=${e.listingId}&enquiryId=${e.id}&tenantEmail=${encodeURIComponent(e.fromUser.email)}` } : undefined,
    })),
    ...(leases.data?.items ?? []).filter((l) => l.status === "NOTICE").map((l) => ({
      tag: "Notice", tone: "bad" as Tone, title: `Notice given on ${l.property.title}`, meta: `${l.tenant.name} moves out ${l.moveOutDate ? new Date(l.moveOutDate).toLocaleDateString("en-IN") : ""}. Relist it before then.`,
      action: { label: "View lease", href: `/leases/${l.id}` },
    })),
    ...(leases.data?.items ?? []).filter((l) => l.status === "PENDING_TENANT").map((l) => ({
      tag: "Lease sent", tone: "info" as Tone, title: `Waiting for ${l.tenant.name} to accept`, meta: `${l.property.title} · ${formatINR(l.rentPaise)}/month`,
      action: { label: "View lease", href: `/leases/${l.id}` },
    })),
    ...(listings.data?.items ?? []).filter((l) => l.status === "DRAFT").map((l) => ({
      tag: "Draft", tone: "muted" as Tone, title: `${l.title} isn't published`, meta: "Tenants can't see it until you publish it.",
      action: { label: "Open listing", href: `/listings/${l.id}` },
    })),
  ];

  return (
    <Page>
      <PageTitle
        eyebrow={today}
        title={`${greeting(nowMin)}, ${user?.name.split(" ")[0] ?? ""}`}
        sub={
          rows.length
            ? `${rows.length} ${rows.length === 1 ? "property" : "properties"}${cities.length ? ` in ${cities.slice(0, 3).join(", ")}` : ""} · ${occupied.length} let, ${rows.length - occupied.length} vacant`
            : isLoading ? " " : "Add your first property to get started."
        }
        action={
          <>
            <ButtonLink href="/reports" variant="outline"><DownloadIcon /> Download report</ButtonLink>
            <ButtonLink href="/properties/new"><PlusIcon /> Add property</ButtonLink>
          </>
        }
      />
      <NewYear2027 message="Here’s to a smooth year for you, your homes and your tenants." />

      <RatingPrompts />

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-5">
        <Stat tone="hl" icon={<IndianRupeeIcon />} label="Monthly rent roll" value={isLoading ? <StatValueSkeleton /> : formatINR(rentRoll)} sub={isLoading ? " " : `From ${occupied.length} active ${occupied.length === 1 ? "lease" : "leases"}`} />
        <Stat
          icon={<WalletIcon />}
          label={`Collected in ${new Date().toLocaleDateString("en-IN", { month: "long" })}`}
          value={summary.data ? formatINR(summary.data.collectedPaise) : summary.isLoading ? <StatValueSkeleton /> : "–"}
          sub={summary.data ? `of ${formatINR(summary.data.billedPaise)} billed${summary.data.pendingConfirmationCount ? ` · ${summary.data.pendingConfirmationCount} to confirm` : ""}` : " "}
        />
        <Stat
          tone={summary.data?.overdueCount ? "bad" : undefined}
          icon={<BellIcon />}
          label="Overdue"
          value={summary.data ? formatINR(summary.data.overduePaise) : summary.isLoading ? <StatValueSkeleton /> : "–"}
          sub={summary.data ? (summary.data.overdueCount ? `${summary.data.overdueCount} ${summary.data.overdueCount === 1 ? "invoice" : "invoices"}` : "Nothing overdue") : " "}
        />
        <Stat icon={<UsersIcon />} label="New enquiries" value={enquiries.data ? fresh.length : enquiries.isLoading ? <StatValueSkeleton /> : "–"} sub={isLoading ? " " : `Occupancy ${occupied.length} of ${rows.length}`} />
        <Link href="/maintenance" className="rounded-2xl focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
          <Stat
            className="h-full"
            tone={maint.data?.breached ? "bad" : undefined}
            icon={<WrenchIcon />}
            label="Open tickets"
            value={maint.data ? maint.data.openTickets : maint.isLoading ? <StatValueSkeleton /> : "–"}
            sub={maint.data ? [maint.data.breached ? `${maint.data.breached} past response time` : maint.data.urgentOpen ? `${maint.data.urgentOpen} urgent` : "All on time", maint.data.expensesAwaitingReview ? `${maint.data.expensesAwaitingReview} bill${maint.data.expensesAwaitingReview > 1 ? "s" : ""} to review` : ""].filter(Boolean).join(" · ") : " "}
          />
        </Link>
      </div>

      <div className="flex flex-wrap items-stretch gap-6">
        <Panel className="flex-[1.6_1_620px]">
          <PanelTitle action={<Link href="/properties" className="text-[14.5px] font-semibold text-primary">All properties</Link>}>Your properties</PanelTitle>
          {rows.length ? (
            <Table className="w-full min-w-[560px]">
                <TableHeader>
                  <TableRow className="text-xs uppercase tracking-[.08em] hover:bg-transparent [&>th]:text-muted-foreground">
                    <TableHead className="font-semibold">Property</TableHead><TableHead className="font-semibold">Tenant</TableHead>
                    <TableHead className="text-right font-semibold">Rent</TableHead><TableHead className="text-right font-semibold">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map(({ property: p, lease, listing, occupied: occ }) => {
                    const status: [string, Tone] = occ
                      ? lease!.status === "NOTICE" ? ["Notice period", "warn"] : ["Let", "good"]
                      : lease?.status === "PENDING_TENANT" ? ["Lease sent", "info"]
                      : listing?.status === "ACTIVE" ? ["Vacant, listed", "warn"]
                      : listing?.status === "DRAFT" ? ["Draft listing", "muted"]
                      : ["Vacant", "muted"];
                    const rent = lease?.rentPaise ?? listing?.rentPaise;
                    return (
                      <TableRow key={p.id}>
                        <TableCell className="whitespace-normal"><Link href={`/properties/${p.id}`} className="font-semibold hover:text-accent-foreground">{p.title}</Link><div className="text-[13px] text-muted-foreground">{p.locality}, {p.city}</div></TableCell>
                        <TableCell className="whitespace-normal">{lease ? lease.tenant.name : listing ? <span className="text-muted-foreground">{(listing as { enquiryCount?: number }).enquiryCount ?? 0} enquiries</span> : <span className="text-muted-foreground">—</span>}</TableCell>
                        <TableCell className="tabular whitespace-nowrap text-right">{rent ? `${formatINR(rent)}${lease ? "" : " listed"}` : listing?.salePricePaise ? `${formatINR(listing.salePricePaise)} sale` : "—"}</TableCell>
                        <TableCell className="whitespace-nowrap text-right"><Pill tone={status[1]}>{status[0]}</Pill></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
          ) : (
            isLoading ? <LoadingRows /> : <Empty>{<>No properties yet. <Link href="/properties/new" className="font-semibold text-accent-foreground">Add your first property</Link>.</>}</Empty>
          )}
        </Panel>

        <Panel className="flex-[1_1_380px]">
          <PanelTitle sub="Share of rent billed, last 6 months" action={<Link href="/rent" className="text-[14.5px] font-semibold text-primary">Rent</Link>}>Rent collected</PanelTitle>
          {summary.data && summary.data.collection.some((c) => c.pct !== null) ? (
            <>
              <div className="flex h-[190px] items-end gap-3.5 pt-2">
                {summary.data.collection.map((c, i, all) => (
                  <div key={c.month} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5" title={`${formatINR(c.collectedPaise)} of ${formatINR(c.billedPaise)}`}>
                    <span className="tabular text-xs text-muted-foreground">{c.pct === null ? "—" : `${c.pct}%`}</span>
                    <div className={`w-full rounded-t-lg rounded-b-[3px] ${i === all.length - 1 && (c.pct ?? 0) < 90 ? "bg-chart-3" : "bar-grad"}`} style={{ height: Math.max(2, Math.round((c.pct ?? 0) * 1.3)) }} />
                  </div>
                ))}
              </div>
              <div className="flex gap-3.5">{summary.data.collection.map((c) => <div key={c.month} className="min-w-0 flex-1 text-center text-[13px] text-muted-foreground">{new Date(`${c.month}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" })}</div>)}</div>
              <Callout tone="muted">
                {summary.data.overdueCount
                  ? `${formatINR(summary.data.overduePaise)} overdue on ${summary.data.overdueCount} ${summary.data.overdueCount === 1 ? "invoice" : "invoices"}.`
                  : "Nothing overdue."}{" "}
                This month so far: {formatINR(summary.data.collectedPaise)} of {formatINR(summary.data.billedPaise)}.
              </Callout>
            </>
          ) : (
            summary.isLoading ? <LoadingRows /> : <Empty>{`Collection shows here once invoices go out. Your rent roll is ${formatINR(rentRoll)} a month.`}</Empty>
          )}
        </Panel>
      </div>

      <div className="flex flex-wrap items-stretch gap-6">
        <Panel className="flex-[1.1_1_560px] gap-1.5">
          <h2 className="mb-2.5 font-display text-[16.5px] font-bold tracking-[-.02em]">Needs your attention</h2>
          {todo.length ? (
            todo.slice(0, 6).map((t, i) => (
              <div key={i} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 border-t py-3.5">
                <div className="min-w-0 flex-[1_1_260px]">
                  <div className="flex flex-wrap items-center gap-2"><Pill tone={t.tone} className="text-xs">{t.tag}</Pill><span className="font-semibold">{t.title}</span></div>
                  <div className="mt-0.5 text-sm text-muted-foreground">{t.meta}</div>
                </div>
                <div className="flex gap-2">
                  <ButtonLink href={t.action.href}>{t.action.label}</ButtonLink>
                  {t.alt && <ButtonLink href={t.alt.href} variant="outline">{t.alt.label}</ButtonLink>}
                </div>
              </div>
            ))
          ) : (
            enquiries.isLoading ? <LoadingRows /> : <Empty>You&apos;re all caught up.</Empty>
          )}
        </Panel>

        <Panel className="flex-[1_1_440px]">
          {applicant ? (
            <>
              <div>
                <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">Applicant for {applicant.listing.title}</h2>
                <div className="text-sm text-muted-foreground">
                  {applicantListing ? `${applicantListing.property.locality}, ${applicantListing.property.city} · ${formatINR(applicantListing.rentPaise ?? 0)} a month` : ""}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <Avatar name={applicant.fromUser.name} size={52} tone="tint" />
                <div className="flex-[1_1_140px]">
                  <div className="font-semibold">{applicant.fromUser.name}</div>
                  <div className="text-sm text-muted-foreground">Applied {new Date(applicant.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}{applicant.moveInDate ? ` · move-in ${new Date(applicant.moveInDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : ""}</div>
                </div>
              </div>
              <ApplicantScore e={applicant} />
              <Callout tone="muted">&ldquo;{applicant.message}&rdquo;<div className="mt-1 text-xs">{applicant.fromUser.email}{applicant.phone ? ` · ${applicant.phone}` : ""}</div></Callout>
              <div className="flex flex-wrap gap-2.5">
                <Button onClick={() => router.push(`/leases/new?listingId=${applicant.listingId}&enquiryId=${applicant.id}&tenantEmail=${encodeURIComponent(applicant.fromUser.email)}`)}>Approve and draft lease</Button>
                <Button variant="outline" disabled={decline.isPending} onClick={() => decline.mutate(applicant.id)}>Decline</Button>
              </div>
            </>
          ) : (
            <>
              <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">Applicants</h2>
              <Empty>No open rent applications. When a tenant applies to one of your listings, you can review them here.</Empty>
            </>
          )}
        </Panel>
      </div>

      <OwnerScoreCard />
    </Page>
  );
}

// Signed-in only. The gate sits in the page (not the layout) so Next can render and validate this segment.
export default function Portfolio() {
  return (
    <RequireAuth>
      <PortfolioView />
    </RequireAuth>
  );
}
