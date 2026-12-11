"use client";
import { RequireAuth } from "@/lib/auth";
import Link from "next/link";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { formatINR, label, type PropertyDTO } from "@/contracts";
import { PhotoManager } from "@/components/PhotoManager";
import { PropertyForm } from "@/components/PropertyForm";
import { BedDoubleIcon, Building2Icon, ListIcon, MapPinIcon, RulerIcon, SofaIcon } from "lucide-react";
import { Avatar, BuildingArt, ButtonLink, Panel, PanelTitle, Empty, ErrorText, Page, PageTitle, Pill, Row, toneFor, type Tone, PageLoading } from "@/components/common";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useLeases, useMyListings, useProperty } from "@/lib/queries";
import { RepairCapPanel } from "@/components/RepairCapPanel";

function PropertyPageView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const q = useProperty(id);
  const listings = useMyListings(id);
  const leases = useLeases();
  const qc = useQueryClient();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [delErr, setDelErr] = useState<unknown>(null);

  if (q.isLoading) return <PageLoading />;
  if (q.error) return <Page><ErrorText error={q.error} /></Page>;
  const p = q.data!;
  const facts: [React.ReactNode, string][] = [
    [<BedDoubleIcon key="b" />, `${p.bedrooms} BHK · ${p.bathrooms} bath`],
    [<RulerIcon key="r" />, p.areaSqft ? `${p.areaSqft.toLocaleString("en-IN")} sq ft` : "Area not set"],
    [<SofaIcon key="s" />, label(p.furnishing)],
    [<Building2Icon key="f" />, p.floor != null ? (p.totalFloors ? `${p.floor} of ${p.totalFloors} floors` : `Floor ${p.floor}`) : label(p.type)],
  ];
  const lease = leases.data?.items.find((l) => l.propertyId === p.id && ["ACTIVE", "NOTICE", "PENDING_TENANT"].includes(l.status));
  const live = (listings.data?.items ?? []).find((l) => l.status === "ACTIVE");
  const status: [string, Tone] = lease ? (lease.status === "PENDING_TENANT" ? ["Lease sent", "info"] : lease.status === "NOTICE" ? ["Notice period", "warn"] : ["Let", "good"]) : live ? [live.kind === "SALE" ? "For sale" : "Vacant, listed", "warn"] : ["Vacant", "muted"];
  const fmt = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  return (
    <Page>
      <PageTitle
        eyebrow={<><Link href="/properties" className="hover:text-foreground">Properties</Link> / <span className="text-accent-foreground">{p.city}</span></>}
        title={p.title}
        sub={<span className="inline-flex items-center gap-1.5"><MapPinIcon className="size-4 shrink-0" />{p.addressLine1}{p.addressLine2 ? `, ${p.addressLine2}` : ""}, {p.locality}, {p.city} {p.pincode}</span>}
        action={
          <>
            <Button variant="outline" onClick={() => setEditing((e) => !e)}>{editing ? "Close editor" : "Edit"}</Button>
            <ButtonLink href={`/listings/new?propertyId=${id}&kind=RENT`}><ListIcon /> Create listing</ButtonLink>
          </>
        }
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
        <div className="grid items-stretch gap-5 lg:grid-cols-[1fr_1.4fr]">
          <Panel className="card-feature">
            <div className="grid gap-5 sm:grid-cols-[1.1fr_1fr]">
              {p.photos[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.photos[0].url} alt="" className="aspect-[4/3] w-full rounded-xl object-cover" />
              ) : (
                <BuildingArt seed={p.id} className="aspect-[4/3] rounded-xl" />
              )}
              <div>
                <Pill tone={status[1]} className="bg-white/15 text-white">{status[0]}</Pill>
                <ul className="mt-2">
                  {facts.map(([icon, v]) => (
                    <li key={v} className="flex items-center gap-3 border-b border-white/14 py-3 font-semibold [&_svg]:size-4 [&_svg]:text-white/60">{icon}{v}</li>
                  ))}
                </ul>
              </div>
            </div>
          </Panel>
          <Panel>
            <PanelTitle>{lease ? (lease.status === "PENDING_TENANT" ? "Lease offer" : "Current tenancy") : "Tenancy"}</PanelTitle>
            {lease ? (
              <>
                <div className="flex items-center gap-3"><Avatar name={lease.tenant.name} size={52} /><div><b className="block">{lease.tenant.name}</b><span className="text-[13px] text-muted-foreground">{lease.tenant.email}</span></div></div>
                <div>
                  <Row k="Lease" v={`${fmt(lease.startDate)} – ${fmt(lease.endDate)}`} />
                  <Row k="Rent" v={`${formatINR(lease.rentPaise)}${lease.maintenancePaise ? ` + ${formatINR(lease.maintenancePaise)} maint.` : ""}`} />
                  <Row k="Deposit" v={formatINR(lease.depositPaise)} />
                  <Row k="Rent due" v={`Day ${lease.rentDueDay} of each month`} />
                </div>
                <div className="flex gap-2"><ButtonLink href={`/leases/${lease.id}`} variant="outline" size="sm">Open lease</ButtonLink><ButtonLink href="/rent" variant="ghost" size="sm">Rent</ButtonLink></div>
              </>
            ) : (
              <Empty>No tenant right now. {live ? "Your listing is live; enquiries show on the Tenants page." : "Create a listing to find one."}</Empty>
            )}
          </Panel>
        </div>
      )}
      <div className="grid items-start gap-5 lg:grid-cols-2">
      <Panel>
        <PanelTitle sub="The first photo is the cover on your listing">Photos</PanelTitle>
        <PhotoManager property={p} />
      </Panel>
      <Panel>
        <PanelTitle
          action={
            <div className="flex flex-wrap gap-2">
              <ButtonLink href={`/listings/new?propertyId=${id}&kind=RENT`} variant="outline" size="sm">List for rent</ButtonLink>
              {p.type !== "PG_ROOM" && <ButtonLink href={`/listings/new?propertyId=${id}&kind=SALE`} variant="outline" size="sm">List for sale</ButtonLink>}
            </div>
          }
        >
          Listings
        </PanelTitle>
        {listings.data?.items.length ? (
          <div className="flex flex-col">
            {listings.data.items.map((l) => (
              <Link key={l.id} href={`/listings/${l.id}`} className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft py-3 first:border-t-0 hover:text-accent-foreground">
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
      </div>
      <RepairCapPanel propertyId={id} rentPaise={lease?.rentPaise} />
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

// Signed-in only. The gate sits in the page (not the layout) so Next can render and validate this segment.
export default function PropertyPage(props: { params: Promise<{ id: string }> }) {
  return (
    <RequireAuth>
      <PropertyPageView {...props} />
    </RequireAuth>
  );
}
