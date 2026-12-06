"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { formatINR, label } from "@/contracts";
import { OwnerScoreCard } from "@/components/OwnerScore";
import { Avatar, ButtonLink, Callout, Panel, PanelTitle, Empty, Page, Pill, SampleTag, type Tone } from "@/components/common";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { usePortfolio, useReceivedEnquiries, useRentSummary } from "@/lib/queries";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

function Kpi({ label: l, value, sub, href }: { label: string; value: React.ReactNode; sub: React.ReactNode; href?: string }) {
  const inner = (
    <>
      <div className="text-xs font-semibold uppercase tracking-[.1em] text-muted-foreground">{l}</div>
      <div className="tabular mt-1.5 font-display text-[30px] font-bold leading-tight">{value}</div>
      <div className="text-sm text-muted-foreground">{sub}</div>
    </>
  );
  const cls = "min-w-0 rounded-[14px] border bg-card px-5 py-[18px]";
  return href ? <Link href={href} className={`${cls} hover:border-primary`}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

export default function Portfolio() {
  const { user } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const { rows, isLoading, leases, listings } = usePortfolio();
  const enquiries = useReceivedEnquiries();
  const summary = useRentSummary();
  const decline = useMutation({
    mutationFn: (id: string) => api(`/enquiries/${id}`, { method: "PATCH", json: { status: "REJECTED" } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["enquiries"] }),
  });

  const occupied = rows.filter((r) => r.occupied);
  const rentRoll = (leases.data?.items ?? []).filter((l) => l.status === "ACTIVE" || l.status === "NOTICE").reduce((s, l) => s + l.rentPaise + l.maintenancePaise, 0);
  const fresh = (enquiries.data?.items ?? []).filter((e) => e.status === "NEW");
  const applicant = (enquiries.data?.items ?? []).find((e) => e.listing.kind === "RENT" && (e.status === "NEW" || e.status === "SHORTLISTED" || e.status === "RESPONDED"));
  const applicantListing = applicant && listings.data?.items.find((l) => l.id === applicant.listingId);
  const cities = [...new Set(rows.map((r) => r.property.city))];
  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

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
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-sm text-muted-foreground">{today}</div>
          <h1 className="mb-1 mt-0.5 font-display text-[34px] font-bold leading-tight">{greeting()}, {user?.name.split(" ")[0]}</h1>
          <div className="text-muted-foreground">
            {rows.length
              ? `${rows.length} ${rows.length === 1 ? "property" : "properties"}${cities.length ? ` in ${cities.slice(0, 3).join(", ")}` : ""} · ${occupied.length} let, ${rows.length - occupied.length} vacant`
              : isLoading ? " " : "Add your first property to get started."}
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="outline" disabled title="Reports arrive in Phase 5">Download report</Button>
          <ButtonLink href="/properties/new">Add property</ButtonLink>
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,250px),1fr))] gap-4">
        <Kpi label="Monthly rent roll" value={formatINR(rentRoll)} sub={`From ${occupied.length} active ${occupied.length === 1 ? "lease" : "leases"}${summary.data?.overdueCount ? ` · ${summary.data.overdueCount} overdue` : ""}`} href="/rent" />
        <Kpi label="Occupancy" value={`${occupied.length} of ${rows.length}`} sub={rows.length - occupied.length ? `${rows.length - occupied.length} vacant` : rows.length ? "Fully let" : "No properties yet"} />
        <Kpi label="New enquiries" value={enquiries.data ? fresh.length : "–"} sub="Across all your listings" href="/tenants" />
        <Kpi label="Open tickets" value="3" sub={<>Sample · maintenance arrives in Phase 3</>} href="/maintenance" />
      </div>

      <div className="flex flex-wrap items-stretch gap-6">
        <Panel className="flex-[1.6_1_620px]">
          <PanelTitle action={<Link href="/properties/new" className="text-sm font-semibold text-accent-foreground">Add property</Link>}>Your properties</PanelTitle>
          {rows.length ? (
            <Table className="w-full min-w-[560px]">
                <TableHeader>
                  <TableRow className="text-xs uppercase tracking-[.08em] hover:bg-transparent [&>th]:text-muted-foreground">
                    <TableHead className="py-2 font-semibold px-0">Property</TableHead><TableHead className="px-2 py-2 font-semibold">Tenant</TableHead>
                    <TableHead className="px-2 py-2 text-right font-semibold">Rent</TableHead><TableHead className="py-2 text-right font-semibold px-0">Status</TableHead>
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
                        <TableCell className="py-3.5 px-0 whitespace-normal"><Link href={`/properties/${p.id}`} className="font-semibold hover:text-accent-foreground">{p.title}</Link><div className="text-[13px] text-muted-foreground">{p.locality}, {p.city}</div></TableCell>
                        <TableCell className="px-2 py-3.5 whitespace-normal">{lease ? lease.tenant.name : listing ? <span className="text-muted-foreground">{(listing as { enquiryCount?: number }).enquiryCount ?? 0} enquiries</span> : <span className="text-muted-foreground">—</span>}</TableCell>
                        <TableCell className="tabular whitespace-nowrap px-2 py-3.5 text-right">{rent ? `${formatINR(rent)}${lease ? "" : " listed"}` : listing?.salePricePaise ? `${formatINR(listing.salePricePaise)} sale` : "—"}</TableCell>
                        <TableCell className="whitespace-nowrap py-3.5 text-right px-0"><Pill tone={status[1]}>{status[0]}</Pill></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
          ) : (
            <Empty>{isLoading ? "Loading…" : <>No properties yet. <Link href="/properties/new" className="font-semibold text-accent-foreground">Add your first property</Link>.</>}</Empty>
          )}
        </Panel>

        <Panel className="flex-[1_1_380px]">
          <PanelTitle action={<ButtonLink href="/rent" variant="outline" size="sm">Rent</ButtonLink>}>Rent collected, share of rent billed</PanelTitle>
          {summary.data && summary.data.collection.some((c) => c.pct !== null) ? (
            <>
              <div className="flex h-[190px] items-end gap-3.5 border-b pt-2">
                {summary.data.collection.map((c, i, all) => (
                  <div key={c.month} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5" title={`${formatINR(c.collectedPaise)} of ${formatINR(c.billedPaise)}`}>
                    <span className="tabular text-xs text-muted-foreground">{c.pct === null ? "—" : `${c.pct}%`}</span>
                    <div className={`w-full rounded-t-md ${i === all.length - 1 ? "bg-info-fg" : "bg-primary"}`} style={{ height: Math.max(2, Math.round((c.pct ?? 0) * 1.3)) }} />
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
            <Empty>{summary.isLoading ? "Loading…" : `Collection shows here once invoices go out. Your rent roll is ${formatINR(rentRoll)} a month.`}</Empty>
          )}
        </Panel>
      </div>

      <div className="flex flex-wrap items-stretch gap-6">
        <Panel className="flex-[1.1_1_560px] gap-1.5">
          <h2 className="mb-2.5 font-display text-xl font-bold">Needs your attention</h2>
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
            <Empty>{enquiries.isLoading ? "Loading…" : "You're all caught up."}</Empty>
          )}
        </Panel>

        <Panel className="flex-[1_1_440px]">
          {applicant ? (
            <>
              <div>
                <h2 className="font-display text-xl font-bold">Applicant for {applicant.listing.title}</h2>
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
                <div className="text-right"><div className="font-display text-[34px] font-bold leading-none text-muted-foreground">—</div><div className="text-[13px] font-semibold text-muted-foreground">Score in Phase 4</div></div>
              </div>
              <Callout tone="muted">&ldquo;{applicant.message}&rdquo;<div className="mt-1 text-xs">{applicant.fromUser.email}{applicant.phone ? ` · ${applicant.phone}` : ""}</div></Callout>
              <div className="flex flex-wrap gap-2.5">
                <Button onClick={() => router.push(`/leases/new?listingId=${applicant.listingId}&enquiryId=${applicant.id}&tenantEmail=${encodeURIComponent(applicant.fromUser.email)}`)}>Approve and draft lease</Button>
                <Button variant="outline" disabled title="Arrives with HomeTrust in Phase 4">Ask for a guarantor</Button>
                <Button variant="outline" disabled={decline.isPending} onClick={() => decline.mutate(applicant.id)}>Decline</Button>
              </div>
            </>
          ) : (
            <>
              <h2 className="font-display text-xl font-bold">Applicants</h2>
              <Empty>No open rent applications. When a tenant applies to one of your listings, you can review them here.</Empty>
            </>
          )}
        </Panel>
      </div>

      <OwnerScoreCard />
    </Page>
  );
}
