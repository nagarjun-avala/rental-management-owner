"use client";
import Link from "next/link";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { formatINR, label, type PropertyDTO } from "@/contracts";
import { PhotoManager } from "@/components/PhotoManager";
import { PropertyForm } from "@/components/PropertyForm";
import { ButtonLink, Panel, PanelTitle, Empty, ErrorText, Loading, Page, PageTitle, Pill, toneFor } from "@/components/common";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useMyListings, useProperty } from "@/lib/queries";

export default function PropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const q = useProperty(id);
  const listings = useMyListings(id);
  const qc = useQueryClient();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [delErr, setDelErr] = useState<unknown>(null);

  if (q.isLoading) return <Loading />;
  if (q.error) return <Page><ErrorText error={q.error} /></Page>;
  const p = q.data!;
  const facts: [string, string][] = [
    ["Type", label(p.type)], ["Bedrooms", String(p.bedrooms)], ["Bathrooms", String(p.bathrooms)],
    ["Area", p.areaSqft ? `${p.areaSqft.toLocaleString("en-IN")} sq ft` : "—"], ["Furnishing", label(p.furnishing)],
    ["Floor", p.floor != null ? (p.totalFloors ? `${p.floor} of ${p.totalFloors}` : String(p.floor)) : "—"],
  ];

  return (
    <Page>
      <PageTitle
        eyebrow={<Link href="/dashboard" className="font-semibold text-accent-foreground">Portfolio</Link>}
        title={p.title}
        sub={`${p.addressLine1}${p.addressLine2 ? `, ${p.addressLine2}` : ""}, ${p.locality}, ${p.city} ${p.pincode}`}
        action={<Button variant="outline" onClick={() => setEditing((e) => !e)}>{editing ? "Close editor" : "Edit details"}</Button>}
      />
      {editing ? (
        <Panel>
          <PropertyForm
            initial={p}
            submitLabel="Save changes"
            onSubmit={async (body) => {
              const updated = await api<PropertyDTO>(`/properties/${id}`, { method: "PATCH", json: body });
              qc.setQueryData(["property", id], updated);
              qc.invalidateQueries({ queryKey: ["properties"] });
              setEditing(false);
            }}
          />
        </Panel>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
          {facts.map(([k, v]) => (
            <div key={k} className="rounded-xl border bg-card px-3.5 py-3">
              <div className="text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground">{k}</div>
              <div className="font-semibold">{v}</div>
            </div>
          ))}
        </div>
      )}
      <Panel>
        <PanelTitle sub="The first photo is the cover on your listing">Photos</PanelTitle>
        <PhotoManager property={p} />
      </Panel>
      <Panel>
        <PanelTitle
          action={
            <div className="flex flex-wrap gap-2">
              <ButtonLink href={`/listings/new?propertyId=${id}&kind=RENT`}>List for rent</ButtonLink>
              {p.type !== "PG_ROOM" && <ButtonLink href={`/listings/new?propertyId=${id}&kind=SALE`} variant="outline">List for sale</ButtonLink>}
            </div>
          }
        >
          Listings
        </PanelTitle>
        {listings.data?.items.length ? (
          <div className="flex flex-col">
            {listings.data.items.map((l) => (
              <Link key={l.id} href={`/listings/${l.id}`} className="flex flex-wrap items-center justify-between gap-3 border-t py-3 hover:text-accent-foreground">
                <span>
                  <b>{l.title}</b>{" "}
                  <span className="text-sm text-muted-foreground">· {l.kind === "RENT" ? `${formatINR(l.rentPaise ?? 0)}/mo` : formatINR(l.salePricePaise ?? 0)} · {l.enquiryCount} enquiries</span>
                </span>
                <Pill tone={toneFor(l.status)}>{label(l.status)}</Pill>
              </Link>
            ))}
          </div>
        ) : (
          <Empty>No listings for this property yet.</Empty>
        )}
      </Panel>
      <div className="flex flex-col items-start gap-2">
        <Button
          variant="destructive-outline"
          onClick={async () => {
            if (!window.confirm("Delete this property? Its listings will be archived.")) return;
            try {
              await api(`/properties/${id}`, { method: "DELETE" });
              qc.invalidateQueries({ queryKey: ["properties"] });
              router.push("/dashboard");
            } catch (e) {
              setDelErr(e);
            }
          }}
        >
          Delete property
        </Button>
        <ErrorText error={delErr} />
      </div>
    </Page>
  );
}
