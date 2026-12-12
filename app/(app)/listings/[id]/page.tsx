"use client";
import { RequireAuth } from "@/lib/auth";
import Link from "next/link";
import { Suspense, use, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { formatINR, label, moderationLabel, type ListingDTO, type ListingStatus } from "@/contracts";
import { EnquiryList } from "@/components/EnquiryList";
import { ListingEditor } from "@/components/ListingEditor";
import { ArrowRightIcon } from "lucide-react";
import { BuildingArt, ButtonLink, Panel, PanelTitle, ErrorText, Loading, Page, PageTitle, Pill, Row, toneFor, PageLoading } from "@/components/common";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { TENANT_APP_URL } from "@/lib/links";
import { useListing, useListingEnquiries, useProperty } from "@/lib/queries";

const ACTIONS: Partial<Record<ListingStatus, { to: ListingStatus; label: string; variant?: "outline" | "destructive-outline" }[]>> = {
  DRAFT: [{ to: "ACTIVE", label: "Publish listing" }, { to: "ARCHIVED", label: "Archive", variant: "destructive-outline" }],
  ACTIVE: [{ to: "PAUSED", label: "Pause", variant: "outline" }, { to: "ARCHIVED", label: "Archive", variant: "destructive-outline" }],
  PAUSED: [{ to: "ACTIVE", label: "Resume" }, { to: "ARCHIVED", label: "Archive", variant: "destructive-outline" }],
  LET: [{ to: "ARCHIVED", label: "Archive", variant: "outline" }],
  SOLD: [{ to: "ARCHIVED", label: "Archive", variant: "outline" }],
};

function ListingPage({ id }: { id: string }) {
  const q = useListing(id);
  const property = useProperty(q.data?.property.id ?? "");
  const enquiries = useListingEnquiries(id);
  const publishError = useSearchParams().get("publishError");
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const status = useMutation({
    mutationFn: (s: ListingStatus) => api<ListingDTO>(`/listings/${id}/status`, { method: "POST", json: { status: s } }),
    onSuccess: (l) => {
      qc.setQueryData(["listing", id], l);
      qc.invalidateQueries({ queryKey: ["listings"] });
    },
  });

  if (q.isLoading) return <PageLoading />;
  if (q.error) return <Page><ErrorText error={q.error} /></Page>;
  const l = q.data!;
  const actions = [...(ACTIONS[l.status] ?? [])];
  if (l.kind === "SALE" && (l.status === "ACTIVE" || l.status === "PAUSED")) actions.unshift({ to: "SOLD", label: "Mark sold", variant: "outline" });
  const editable = ["DRAFT", "ACTIVE", "PAUSED"].includes(l.status);

  return (
    <Page>
      <PageTitle
        eyebrow={<><Link href="/listings" className="hover:text-foreground">Listings</Link> / <span className="text-accent-foreground">{l.property.locality}</span></>}
        title={<span className="flex flex-wrap items-center gap-3">{l.title} {l.takedown ? <Pill tone="bad">Taken down</Pill> : <Pill tone={toneFor(l.status)}>{label(l.status)}</Pill>}</span>}
        sub={
          <>
            <Link href={`/properties/${l.property.id}`} className="hover:underline">{l.property.locality}, {l.property.city}</Link> ·{" "}
            {l.kind === "RENT" ? `${formatINR(l.rentPaise ?? 0)}/month, deposit ${formatINR(l.depositPaise ?? 0)}` : formatINR(l.salePricePaise ?? 0)}
          </>
        }
        action={
          <>
            {l.status === "ACTIVE" && <ButtonLink href={`${TENANT_APP_URL}/listings/${l.id}`} external><ArrowRightIcon /> View as tenant</ButtonLink>}
            {actions.map((a) => (
              <Button key={a.to} variant={a.variant} disabled={status.isPending} onClick={() => status.mutate(a.to)}>{a.label}</Button>
            ))}
            {editable && <Button variant="outline" onClick={() => setEditing((e) => !e)}>{editing ? "Close editor" : "Edit listing"}</Button>}
          </>
        }
      />
      {l.takedown && (
        <div role="status" className="rounded-xl bg-bad-bg px-4 py-3.5 text-sm text-bad-fg">
          <b>HomeLedger took this listing down</b> on {new Date(l.takedown.at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} for{" "}
          <b>{moderationLabel(l.takedown.reason).toLowerCase()}</b>. It no longer shows in search. If you think this is a mistake, contact HomeLedger support.
        </div>
      )}
      {publishError && !status.isSuccess && <ErrorText error={new Error(`Saved as a draft, but it couldn't be published: ${publishError}`)} />}
      {(l.status === "DRAFT" && l.property.photos.length === 0) || l.status === "LET" || status.error ? (
        <div className="flex flex-col gap-2">
          {l.status === "DRAFT" && l.property.photos.length === 0 && (
            <span className="text-sm text-warn-fg">Tip: add photos first. <Link href={`/properties/${l.property.id}`} className="font-semibold underline">Add photos</Link></span>
          )}
          {l.status === "LET" && <span className="text-sm text-muted-foreground">This home is let. Archive the listing when you want to list it again.</span>}
          <ErrorText error={status.error} />
        </div>
      ) : null}
      {!editing && (
        <div className="grid items-stretch gap-5 lg:grid-cols-[1fr_1.4fr]">
          <Panel className="card-feature">
            <div className="grid gap-5 sm:grid-cols-[0.9fr_1.1fr]">
              {l.property.photos[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={l.property.photos[0].url} alt="" className="aspect-[4/3] w-full rounded-xl object-cover" />
              ) : (
                <BuildingArt seed={l.property.id} className="aspect-[4/3] rounded-xl" />
              )}
              <div>
                {(l.kind === "RENT"
                  ? [["Rent", `${formatINR(l.rentPaise ?? 0)} /month`], ["Deposit", formatINR(l.depositPaise ?? 0)], ["Available", new Date(l.availableFrom).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })], ["Preferred", label(l.preferredTenants ?? "ANY")], ["Min. lease", `${l.minLeaseMonths} months`], ["Min. score", l.minScore ? `${l.minScore}+` : "None"]]
                  : [["Asking", formatINR(l.salePricePaise ?? 0)], ["Negotiable", l.priceNegotiable ? "Yes" : "No"], ["Possession", new Date(l.availableFrom).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })]]
                ).map(([k, v]) => <Row key={k} k={k} v={v} />)}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[label(l.property.furnishing), `${l.property.bedrooms} BHK`, l.property.areaSqft ? `${l.property.areaSqft.toLocaleString("en-IN")} sq ft` : null].filter(Boolean).map((c) => (
                <span key={c as string} className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold">{c}</span>
              ))}
            </div>
          </Panel>
          <Panel>
            <PanelTitle sub="What tenants read on the listing">About this listing</PanelTitle>
            <p className="whitespace-pre-line">{l.description || <span className="text-muted-foreground">No description yet.</span>}</p>
            {l.houseRules.length > 0 && (
              <div>
                <div className="mb-1 text-[13px] font-semibold text-foreground/85">House rules</div>
                {l.houseRules.map((r) => <Row key={r} k={r} v="" />)}
              </div>
            )}
          </Panel>
        </div>
      )}
      {editing && property.data && (
        <ListingEditor
          mode="edit"
          property={property.data}
          initial={l}
          onSubmit={async (body) => {
            const updated = await api<ListingDTO>(`/listings/${id}`, { method: "PATCH", json: body });
            qc.setQueryData(["listing", id], updated);
            qc.invalidateQueries({ queryKey: ["listings"] });
            setEditing(false);
          }}
        />
      )}
      <Panel>
        <PanelTitle
          sub={l.kind === "RENT" ? "Approve an applicant to draft their lease" : "Buyers who contacted you"}
          action={l.kind === "RENT" && editable ? <Link href={`/leases/new?listingId=${l.id}`} className="text-sm font-semibold text-accent-foreground">Lease to someone else</Link> : undefined}
        >
          {l.kind === "RENT" ? "Applicants" : "Enquiries"}
        </PanelTitle>
        {enquiries.isLoading ? <Loading /> : <EnquiryList items={enquiries.data?.items ?? []} canLease={editable} showScore />}
      </Panel>
    </Page>
  );
}

function PageView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense>
      <ListingPage id={id} />
    </Suspense>
  );
}

// Signed-in only. The gate sits in the page (not the layout) so Next can render and validate this segment.
export default function Page_(props: { params: Promise<{ id: string }> }) {
  return (
    <RequireAuth>
      <PageView {...props} />
    </RequireAuth>
  );
}
