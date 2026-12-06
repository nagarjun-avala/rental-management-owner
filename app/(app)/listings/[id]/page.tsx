"use client";
import Link from "next/link";
import { Suspense, use, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { formatINR, label, moderationLabel, type ListingDTO, type ListingStatus } from "@/contracts";
import { EnquiryList } from "@/components/EnquiryList";
import { ListingEditor } from "@/components/ListingEditor";
import { ButtonLink, Panel, PanelTitle, ErrorText, Loading, Page, PageTitle, Pill, toneFor } from "@/components/common";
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

  if (q.isLoading) return <Loading />;
  if (q.error) return <Page><ErrorText error={q.error} /></Page>;
  const l = q.data!;
  const actions = [...(ACTIONS[l.status] ?? [])];
  if (l.kind === "SALE" && (l.status === "ACTIVE" || l.status === "PAUSED")) actions.unshift({ to: "SOLD", label: "Mark sold", variant: "outline" });
  const editable = ["DRAFT", "ACTIVE", "PAUSED"].includes(l.status);

  return (
    <Page>
      <PageTitle
        eyebrow={<Link href="/listings" className="font-semibold text-accent-foreground">Listings</Link>}
        title={<span className="flex flex-wrap items-center gap-3">{l.title} {l.takedown ? <Pill tone="bad">Taken down</Pill> : <Pill tone={toneFor(l.status)}>{label(l.status)}</Pill>}</span>}
        sub={
          <>
            <Link href={`/properties/${l.property.id}`} className="hover:underline">{l.property.locality}, {l.property.city}</Link> ·{" "}
            {l.kind === "RENT" ? `${formatINR(l.rentPaise ?? 0)}/month, deposit ${formatINR(l.depositPaise ?? 0)}` : formatINR(l.salePricePaise ?? 0)}
          </>
        }
        action={
          <>
            {l.status === "ACTIVE" && <ButtonLink href={`${TENANT_APP_URL}/listings/${l.id}`} external variant="outline">View as tenants see it</ButtonLink>}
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
      {(actions.length > 0 || !!status.error) && <Panel className="flex-row flex-wrap items-center gap-2.5 py-5">
        {actions.map((a) => (
          <Button key={a.to} variant={a.variant} disabled={status.isPending} onClick={() => status.mutate(a.to)}>{a.label}</Button>
        ))}
        {l.status === "DRAFT" && l.property.photos.length === 0 && (
          <span className="text-sm text-warn-fg">Tip: add photos first. <Link href={`/properties/${l.property.id}`} className="font-semibold underline">Add photos</Link></span>
        )}
        {l.status === "LET" && <span className="text-sm text-muted-foreground">This home is let. Archive the listing when you want to list it again.</span>}
        <div className="w-full empty:hidden"><ErrorText error={status.error} /></div>
      </Panel>}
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
        {enquiries.isLoading ? <Loading /> : <EnquiryList items={enquiries.data?.items ?? []} canLease={editable} />}
      </Panel>
    </Page>
  );
}

export default function Page_({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense>
      <ListingPage id={id} />
    </Suspense>
  );
}
