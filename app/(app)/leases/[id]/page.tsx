"use client";
import { use, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { LeaseDTO } from "@/contracts";
import { LeaseDetails, NoticeForm } from "@/components/LeaseDetails";
import { LeaseForm } from "@/components/LeaseForm";
import { Button, Card, ErrorText, Loading, Page } from "@/components/ui";
import { api } from "@/lib/api";
import { useLease } from "@/lib/queries";

export default function LeasePage({ params }: { params: Promise<{ id: string }> }) {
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

  if (q.isLoading) return <Loading />;
  if (q.error) return <Page><ErrorText error={q.error} /></Page>;
  const l = q.data!;
  const go = (action: string, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    act.mutate({ action });
  };

  return (
    <Page>
      <LeaseDetails lease={l} />
      <ErrorText error={act.error} />
      {l.status === "DRAFT" && (
        <Card>
          <p className="text-muted">This lease is a draft. The tenant can&apos;t see it until you send it.</p>
          <div className="flex flex-wrap gap-2">
            <Button disabled={act.isPending} onClick={() => go("send")}>Send to {l.tenant.name}</Button>
            <Button variant="secondary" onClick={() => setEditing((e) => !e)}>{editing ? "Close editor" : "Edit terms"}</Button>
            <Button variant="danger" disabled={act.isPending} onClick={() => go("cancel", "Cancel this draft lease?")}>Cancel lease</Button>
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
        </Card>
      )}
      {l.status === "PENDING_TENANT" && (
        <Card className="flex-row flex-wrap items-center gap-2.5">
          <p className="mr-auto text-muted">Waiting for {l.tenant.name} to accept.</p>
          <Button variant="secondary" disabled={act.isPending} onClick={() => go("withdraw")}>Withdraw to edit</Button>
          <Button variant="danger" disabled={act.isPending} onClick={() => go("cancel", "Cancel this lease offer?")}>Cancel</Button>
        </Card>
      )}
      {l.status === "ACTIVE" && (
        <Card>
          <h2 className="font-display text-xl font-bold">Give notice to the tenant</h2>
          <p className="text-muted">At least {l.noticePeriodDays} days, per the lease.</p>
          <NoticeForm lease={l} pending={act.isPending} onSubmit={(body) => act.mutate({ action: "notice", body })} />
        </Card>
      )}
      {(l.status === "ACTIVE" || l.status === "NOTICE") && (
        <Button variant="danger" disabled={act.isPending} onClick={() => go("end", "End this tenancy now? The listing will be archived so you can relist.")}>
          End tenancy
        </Button>
      )}
    </Page>
  );
}
