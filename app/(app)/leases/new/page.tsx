"use client";
import { RequireAuth } from "@/lib/auth";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import type { LeaseDTO } from "@/contracts";
import { LeaseForm } from "@/components/LeaseForm";
import { Panel, ErrorText, Page, PageTitle, PageLoading } from "@/components/common";
import { api } from "@/lib/api";
import { useListing } from "@/lib/queries";

function NewLease() {
  const sp = useSearchParams();
  const listingId = sp.get("listingId") ?? "";
  const enquiryId = sp.get("enquiryId") ?? undefined;
  const listing = useListing(listingId);
  const router = useRouter();
  const qc = useQueryClient();
  if (!listingId) return <ErrorText error={new Error("Open a rent listing to create a lease")} />;
  if (listing.isLoading) return <PageLoading />;
  if (listing.error) return <ErrorText error={listing.error} />;
  const l = listing.data!;
  const today = new Date().toISOString().slice(0, 10);
  return (
    <Page narrow>
      <PageTitle eyebrow="Leases / New lease" title="Draft a lease" sub={`${l.title} · A lease is saved as a draft for you to send. An invite goes out right away, and the lease reaches them once they join.`} />
      <Panel>
        <LeaseForm
          submitLabel="Save lease"
          defaults={{
            tenantEmail: sp.get("tenantEmail") ?? "",
            rentPaise: l.rentPaise,
            depositPaise: l.depositPaise,
            maintenancePaise: l.maintenancePaise,
            startDate: l.availableFrom > today ? l.availableFrom : today,
            months: l.minLeaseMonths,
          }}
          onSubmit={async (body, invite) => {
            if (invite) {
              await api("/invites", { method: "POST", json: { ...body, listingId } });
              qc.invalidateQueries({ queryKey: ["invites"] });
              router.push("/leases");
              return;
            }
            const lease = await api<LeaseDTO>("/leases", { method: "POST", json: { ...body, listingId, enquiryId } });
            qc.invalidateQueries({ queryKey: ["leases"] });
            router.push(`/leases/${lease.id}`);
          }}
        />
      </Panel>
    </Page>
  );
}

function NewLeasePageView() {
  return (
    <Suspense>
      <NewLease />
    </Suspense>
  );
}

// Signed-in only. The gate sits in the page (not the layout) so Next can render and validate this segment.
export default function NewLeasePage() {
  return (
    <RequireAuth>
      <NewLeasePageView />
    </RequireAuth>
  );
}
