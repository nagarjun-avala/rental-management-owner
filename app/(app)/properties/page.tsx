"use client";
import { RequireAuth } from "@/lib/auth";
import Link from "next/link";
import { useState } from "react";
import { BellIcon, CheckIcon, MapPinIcon, PlusIcon, UsersIcon } from "lucide-react";
import { formatINR, label } from "@/contracts";
import { BuildingArt, ButtonLink, Empty, Eyebrow, Loading, Page, PageTitle, Panel, type Tone } from "@/components/common";
import { useInvoices, usePortfolio } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { isUpcoming } from "@/lib/leases";

type Filter = "ALL" | "LET" | "VACANT" | "SALE";
const fmtDate = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** Portfolio as cards (Midnight "Your properties"): one card per property with its lease or listing. */
function PropertiesView() {
  const { rows, isLoading, leases } = usePortfolio();
  const overdueInv = useInvoices("OVERDUE");
  const [filter, setFilter] = useState<Filter>("ALL");
  const rentRoll = (leases.data?.items ?? []).filter((l) => (l.status === "ACTIVE" || l.status === "NOTICE") && !isUpcoming(l)).reduce((s, l) => s + l.rentPaise + l.maintenancePaise, 0);
  const kindOf = (r: (typeof rows)[number]): Filter => (r.occupied ? "LET" : r.listing?.kind === "SALE" ? "SALE" : "VACANT");
  const count = (f: Filter) => (f === "ALL" ? rows.length : rows.filter((r) => kindOf(r) === f).length);
  const shown = rows.filter((r) => filter === "ALL" || kindOf(r) === filter);
  const overdueBy = new Map<string, number>();
  for (const i of overdueInv.data?.items ?? []) overdueBy.set(i.leaseId, (overdueBy.get(i.leaseId) ?? 0) + i.outstandingPaise);

  return (
    <Page>
      <PageTitle
        eyebrow="Properties"
        title="Your properties"
        sub={rows.length ? `${rows.length} ${rows.length === 1 ? "property" : "properties"} · ${formatINR(rentRoll)} monthly rent roll` : isLoading ? " " : "Add your first property to get started."}
        action={<ButtonLink href="/properties/new"><PlusIcon /> Add property</ButtonLink>}
      />
      {rows.length > 0 && (
        <div role="tablist" aria-label="Filter properties" className="inline-flex w-fit flex-wrap gap-0.5 rounded-[10px] bg-muted p-1">
          {([["ALL", "All"], ["LET", "Let"], ["VACANT", "Vacant"], ["SALE", "For sale"]] as const).map(([f, l]) => (
            <button
              key={f}
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={cn("rounded-[7px] px-3.5 py-1.5 text-sm font-semibold", filter === f ? "bg-card text-foreground shadow-[0_1px_3px_rgba(13,18,48,.1)] dark:bg-[#2a3170]" : "text-muted-foreground hover:text-foreground")}
            >
              {l} {count(f)}
            </button>
          ))}
        </div>
      )}
      {isLoading ? (
        <Loading />
      ) : !rows.length ? (
        <Panel><Empty>No properties yet. <Link href="/properties/new" className="font-semibold text-accent-foreground">Add your first property</Link>.</Empty></Panel>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,520px),1fr))] gap-5">
          {shown.map((r) => {
            const { property: p, lease, listing, occupied } = r;
            const photo = p.photos[0]?.url;
            const enq = (listing as { enquiryCount?: number } | undefined)?.enquiryCount ?? 0;
            const status: [string, Tone] = occupied
              ? lease!.status === "NOTICE" ? ["Notice period", "warn"] : ["Let", "good"]
              : lease?.status === "PENDING_TENANT" ? ["Lease sent", "info"]
              : listing?.kind === "SALE" && listing.status === "ACTIVE" ? ["For sale", "info"]
              : listing?.status === "ACTIVE" ? ["Vacant, listed", "warn"]
              : listing?.status === "DRAFT" ? ["Draft listing", "muted"]
              : ["Vacant", "muted"];
            const overdue = lease && overdueBy.get(lease.id);
            const stats: [string, string][] = occupied && lease
              ? [["Rent", formatINR(lease.rentPaise)], ["Tenant", lease.tenant.name], ["Lease ends", fmtDate(lease.endDate)]]
              : listing?.kind === "SALE"
              ? [["Asking", formatINR(listing.salePricePaise ?? 0)], ["Enquiries", String(enq)], ["Listed", listing.publishedAt ? fmtDate(listing.publishedAt) : "Not yet"]]
              : [["Rent", listing?.rentPaise ? formatINR(listing.rentPaise) : "—"], ["Enquiries", listing ? String(enq) : "—"], ["Listed", listing?.publishedAt ? fmtDate(listing.publishedAt) : "Not yet"]];
            return (
              <article key={p.id} className="grid min-w-0 overflow-hidden rounded-2xl border bg-card shadow-card sm:grid-cols-[240px_1fr]">
                <Link href={`/properties/${p.id}`} className="relative block min-h-[180px]" tabIndex={-1} aria-hidden="true">
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" />
                  ) : (
                    <BuildingArt seed={p.id} className="absolute inset-0 h-full" />
                  )}
                  <span className="absolute left-3 top-3 rounded-full bg-white/92 px-2.5 py-1 text-xs font-semibold text-[#0d1230] dark:bg-[#0d1230]/85 dark:text-[#e8eafb]">{status[0]}</span>
                </Link>
                <div className="flex min-w-0 flex-col gap-3.5 p-5 sm:px-[22px]">
                  <div>
                    <Link href={`/properties/${p.id}`} className="font-display text-lg font-bold tracking-[-.02em] hover:text-accent-foreground">{p.title}</Link>
                    <div className="mt-1 flex items-start gap-1 text-[13.5px] text-muted-foreground">
                      <MapPinIcon className="mt-0.5 size-3.5 shrink-0" />
                      <span>{p.locality}, {p.city} · {p.bedrooms ? `${p.bedrooms} BHK` : label(p.type)}{p.areaSqft ? ` · ${p.areaSqft.toLocaleString("en-IN")} sq ft` : ""}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {stats.map(([k, v]) => (
                      <div key={k} className="min-w-0"><Eyebrow>{k}</Eyebrow><b className="tabular mt-0.5 block text-[15px]">{v}</b></div>
                    ))}
                  </div>
                  {occupied ? (
                    overdue ? (
                      <Link href="/rent" className="flex items-center gap-2 rounded-[10px] bg-bad-bg px-3.5 py-3 text-[13.5px] text-bad-fg"><BellIcon className="size-4" /> {formatINR(overdue)} overdue</Link>
                    ) : (
                      <div className="flex items-center gap-2 rounded-[10px] bg-good-bg px-3.5 py-3 text-[13.5px] text-good-fg"><CheckIcon className="size-4" /> Rent up to date</div>
                    )
                  ) : listing ? (
                    <Link href={`/listings/${listing.id}`} className="flex items-center gap-2 rounded-[10px] bg-muted px-3.5 py-3 text-[13.5px] text-foreground/85"><UsersIcon className="size-4" /> {enq} {enq === 1 ? "enquiry" : "enquiries"} on this listing</Link>
                  ) : (
                    <Link href={`/listings/new?propertyId=${p.id}`} className="flex items-center gap-2 rounded-[10px] bg-muted px-3.5 py-3 text-[13.5px] text-foreground/85"><PlusIcon className="size-4" /> Create a listing</Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </Page>
  );
}

// Signed-in only. The gate sits in the page (not the layout) so Next can render and validate this segment.
export default function Properties() {
  return (
    <RequireAuth>
      <PropertiesView />
    </RequireAuth>
  );
}
