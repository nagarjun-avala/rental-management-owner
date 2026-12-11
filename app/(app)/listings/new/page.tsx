"use client";
import { RequireAuth } from "@/lib/auth";
import Link from "next/link";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import type { ListingDTO } from "@/contracts";
import { ListingEditor } from "@/components/ListingEditor";
import { ButtonLink, Panel, Empty, Loading, Page, PageTitle, PageLoading } from "@/components/common";
import { api } from "@/lib/api";
import { useProperties, useProperty } from "@/lib/queries";

function PickProperty() {
  const props = useProperties();
  return (
    <Page narrow>
      <PageTitle eyebrow="Listings" title="Add a listing" sub="Step 1 of 2: choose the home you want to list" />
      {props.isLoading ? <Loading /> : props.data?.items.length ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-4">
          {props.data.items.map((p) => (
            <Link key={p.id} href={`/listings/new?propertyId=${p.id}`}>
              <Panel className="gap-1 p-5 hover:border-primary">
                <div className="font-semibold">{p.title}</div>
                <div className="text-sm text-muted-foreground">{p.bedrooms} BHK · {p.locality}, {p.city}</div>
              </Panel>
            </Link>
          ))}
        </div>
      ) : (
        <Empty>You need a property first. <ButtonLink href="/properties/new" className="ml-2">Add property</ButtonLink></Empty>
      )}
    </Page>
  );
}

function NewListing() {
  const sp = useSearchParams();
  const propertyId = sp.get("propertyId") ?? "";
  const property = useProperty(propertyId);
  const router = useRouter();
  const qc = useQueryClient();
  if (!propertyId) return <PickProperty />;
  if (property.isLoading || !property.data) return <PageLoading />;
  const p = property.data;
  return (
    <Page>
      <PageTitle eyebrow="Listings / New listing" title={`List ${p.title}`} sub={`${p.locality}, ${p.city} · Step 2 of 2: price and tenant terms`} />
      <ListingEditor
        mode="create"
        property={p}
        initialKind={sp.get("kind") === "SALE" ? "SALE" : "RENT"}
        onSubmit={async (body, intent) => {
          const l = await api<ListingDTO>("/listings", { method: "POST", json: body });
          if (intent === "publish") {
            try {
              await api(`/listings/${l.id}/status`, { method: "POST", json: { status: "ACTIVE" } });
            } catch (e) {
              qc.invalidateQueries({ queryKey: ["listings"] });
              router.push(`/listings/${l.id}?publishError=${encodeURIComponent(e instanceof Error ? e.message : "Could not publish")}`);
              return;
            }
          }
          qc.invalidateQueries({ queryKey: ["listings"] });
          router.push(`/listings/${l.id}`);
        }}
      />
    </Page>
  );
}

function PageView() {
  return (
    <Suspense>
      <NewListing />
    </Suspense>
  );
}

// Signed-in only. The gate sits in the page (not the layout) so Next can render and validate this segment.
export default function Page_() {
  return (
    <RequireAuth>
      <PageView />
    </RequireAuth>
  );
}
