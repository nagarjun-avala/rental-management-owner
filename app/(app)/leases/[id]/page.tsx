"use client";
import { RequireAuth } from "@/lib/auth";
import { use, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { LeaseDTO } from "@/contracts";
import { LeaseDetails, NoticeForm } from "@/components/LeaseDetails";
import { LeaseForm } from "@/components/LeaseForm";
import { Panel, ErrorText, Page, PageLoading } from "@/components/common";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useLease } from "@/lib/queries";
import { ConfirmButton } from "@/components/confirm-button";
import { LeaseMaintenance } from "@/components/LeaseMaintenance";
import { AgreementButton, ReceiptsPanel } from "@/components/trust";

function LeasePageView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const q = useLease(id);
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const act = useMutation({
    mutationFn: ({ action, body }: { action: string; body?: unknown }) => api<LeaseDTO>(`/leases/${id}/${action}`, { method: "POST", json: body }),
    onSuccess: (l) => {
      qc.setQueryData(["lease", id], l);
      qc.invalidateQueries({ queryKey: ["leases"] });
      qc.invalidateQueries({ queryKey: ["listings"] });
    },
  });

  if (q.isLoading) return <PageLoading />;
  if (q.error) return <Page><ErrorText error={q.error} /></Page>;
  const l = q.data!;
  const go = (action: string) => act.mutate({ action });

  return (
    <Page>
      <LeaseDetails lease={l} />
      <ErrorText error={act.error} />
      {l.status === "DRAFT" && (
        <Panel>
          <p className="text-muted-foreground">This lease is a draft. The tenant can&apos;t see it until you send it.</p>
          <div className="flex flex-wrap gap-2">
            <Button disabled={act.isPending} onClick={() => go("send")}>Send to {l.tenant.name}</Button>
            <Button variant="outline" onClick={() => setEditing((e) => !e)}>{editing ? "Close editor" : "Edit terms"}</Button>
            <ConfirmButton variant="destructive-outline" disabled={act.isPending} title="Cancel this draft lease?" description="The draft is closed and can't be sent. You can draft a new lease later." confirmLabel="Cancel lease" onConfirm={() => go("cancel")}>Cancel lease</ConfirmButton>
          </div>
          {editing && (
            <LeaseForm
              initial={l}
              submitLabel="Save changes"
              onSubmit={async (body) => {
                const updated = await api<LeaseDTO>(`/leases/${id}`, { method: "PATCH", json: body });
                qc.setQueryData(["lease", id], updated);
                setEditing(false);
              }}
            />
          )}
        </Panel>
      )}
      {l.status === "PENDING_TENANT" && (
        <Panel className="flex-row flex-wrap items-center gap-2.5">
          <p className="mr-auto text-muted-foreground">Waiting for {l.tenant.name} to accept.</p>
          <Button variant="outline" disabled={act.isPending} onClick={() => go("withdraw")}>Withdraw to edit</Button>
          <ConfirmButton variant="destructive-outline" disabled={act.isPending} title="Cancel this lease offer?" description={`${l.tenant.name} will no longer be able to accept it.`} confirmLabel="Cancel offer" onConfirm={() => go("cancel")}>Cancel</ConfirmButton>
        </Panel>
      )}
      {l.status === "ACTIVE" && (
        <Panel>
          <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">Give notice to the tenant</h2>
          <p className="text-muted-foreground">At least {l.noticePeriodDays} days, per the lease.</p>
          <NoticeForm lease={l} pending={act.isPending} onSubmit={(body) => act.mutate({ action: "notice", body })} />
        </Panel>
      )}
      {["ACTIVE", "NOTICE", "ENDED"].includes(l.status) && (
        <Panel>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">Documents</h2>
              <p className="text-[13.5px] text-muted-foreground">The rental agreement {l.tenant.name} accepted, and the rent receipts HomeLedger issues on your behalf.</p>
            </div>
            <AgreementButton leaseId={l.id} />
          </div>
          <ReceiptsPanel leaseId={l.id} title="Rent receipts issued" />
        </Panel>
      )}
      <LeaseMaintenance lease={l} />
      {(l.status === "ACTIVE" || l.status === "NOTICE") && (
        <ConfirmButton variant="destructive-outline" className="self-start" disabled={act.isPending} title="End this tenancy now?" description="The listing will be archived so you can relist." confirmLabel="End tenancy" onConfirm={() => go("end")}>
          End tenancy
        </ConfirmButton>
      )}
    </Page>
  );
}

// Signed-in only. The gate sits in the page (not the layout) so Next can render and validate this segment.
export default function LeasePage(props: { params: Promise<{ id: string }> }) {
  return (
    <RequireAuth>
      <LeasePageView {...props} />
    </RequireAuth>
  );
}
