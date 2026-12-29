"use client";
import { RequireAuth } from "@/lib/auth";
import { use } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import type { LeaseDTO } from "@/contracts";
import { LeaseForm } from "@/components/LeaseForm";
import { Callout, ErrorText, Page, PageLoading, PageTitle, Panel } from "@/components/common";
import { api } from "@/lib/api";
import { canRenew, renewalDefaults } from "@/lib/leases";
import { useLease } from "@/lib/queries";

function Renew({ id }: { id: string }) {
  const q = useLease(id);
  const router = useRouter();
  const qc = useQueryClient();
  if (q.isLoading) return <PageLoading />;
  if (q.error) return <Page><ErrorText error={q.error} /></Page>;
  const l = q.data!;
  if (!canRenew(l)) return <Page narrow><Callout>This lease can&apos;t be renewed right now. You can renew in its last 90 days, or after it ends.</Callout></Page>;
  return (
    <Page narrow>
      <PageTitle eyebrow="Leases / Renew" title="Renew this lease" sub={`${l.property.title} · ${l.tenant.name}. Change any terms, save the draft, then send it for them to accept.`} />
      <Callout tone="muted">The rent is filled in with your yearly increase. A deposit already held carries over: only an increase is billed.</Callout>
      <Panel>
        <LeaseForm
          renewal
          initial={renewalDefaults(l)}
          submitLabel="Save draft renewal"
          onSubmit={async (body) => {
            const lease = await api<LeaseDTO>(`/leases/${id}/renew`, { method: "POST", json: body });
            qc.invalidateQueries({ queryKey: ["leases"] });
            qc.invalidateQueries({ queryKey: ["lease", id] });
            router.push(`/leases/${lease.id}`);
          }}
        />
      </Panel>
    </Page>
  );
}

// Signed-in only. The gate sits in the page (not the layout) so Next can render and validate this segment.
export default function RenewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <Renew id={id} />
    </RequireAuth>
  );
}
