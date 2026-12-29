"use client";
/** Utility bills (electricity, water, society...) the owner adds to a tenant's rent invoice, or to the next one. */
import { useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQueries, useQueryClient } from "@tanstack/react-query";
import { formatINR, rupeesToPaise, UTILITY_KINDS, UTILITY_LABELS, type InvoiceDTO, type LeaseDTO, type UtilityChargeDTO, type UtilityChargeListDTO, type UtilityKind } from "@/contracts";
import { Empty, ErrorText, Field, Panel } from "@/components/common";
import { FormSelect } from "@/components/form-select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useInvoices } from "@/lib/queries";
import { fmtShort, periodLabel } from "@/components/billing";

const NEXT = "next";
const todayISO = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);

/** Open rent invoices not yet past their due date: the ones a bill can still go on. */
export const takesBills = (i: InvoiceDTO) => i.kind === "RENT" && (i.status === "ISSUED" || i.status === "PARTLY_PAID") && i.dueDate >= todayISO();

function useRefreshBills() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["invoices"] });
    qc.invalidateQueries({ queryKey: ["utility-charges"] });
  };
}

/** "Add bill" dialog. With `invoice`, the bill goes on that invoice; otherwise the owner picks a lease and an invoice or "next invoice". */
export function AddBillDialog({ leases, invoice, trigger }: { leases: LeaseDTO[]; invoice?: InvoiceDTO; trigger?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [leaseId, setLeaseId] = useState(invoice?.leaseId ?? leases[0]?.id ?? "");
  const [kind, setKind] = useState<UtilityKind>("ELECTRICITY");
  const refresh = useRefreshBills();
  const openInvoices = useInvoices("OPEN", leaseId || undefined, { enabled: open && !invoice && !!leaseId });
  const targets = invoice ? [invoice] : (openInvoices.data?.items ?? []).filter(takesBills);
  const m = useMutation({
    mutationFn: (body: unknown) => api<UtilityChargeDTO>("/utility-charges", { method: "POST", json: body }),
    onSuccess: () => {
      refresh();
      setOpen(false);
    },
  });
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const target = String(f.get("target") ?? NEXT);
    m.mutate({ leaseId, invoiceId: target === NEXT ? null : target, kind, amountPaise: rupeesToPaise(Number(f.get("amount"))), note: String(f.get("note") ?? "") });
  }
  const lease = leases.find((l) => l.id === leaseId);
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) m.reset(); }}>
      <DialogTrigger asChild>{trigger ?? <Button size="sm" variant="outline">Add a bill</Button>}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add a utility bill</DialogTitle>
          <DialogDescription>
            {invoice
              ? `${invoice.tenant.name} · ${invoice.number} · ${periodLabel(invoice)}. The tenant pays it with the rent.`
              : "Electricity, water, society or other bills you pay and pass on. The tenant pays them with the rent."}
          </DialogDescription>
        </DialogHeader>
        <form id="add-bill" onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          {!invoice && (
            <Field label="Home and tenant" className="sm:col-span-2">
              <FormSelect value={leaseId} onValueChange={setLeaseId} aria-label="Lease" options={leases.map((l) => ({ value: l.id, label: `${l.property.title} · ${l.tenant.name}` }))} />
            </Field>
          )}
          {!invoice && (
            <Field label="Add to" className="sm:col-span-2" hint={targets.length ? undefined : "No unpaid invoice is open right now, so it goes on the next one."}>
              <FormSelect
                key={leaseId}
                name="target"
                defaultValue={NEXT}
                aria-label="Invoice"
                options={[
                  { value: NEXT, label: "Next rent invoice" },
                  ...targets.map((i) => ({ value: i.id, label: `${i.number} · ${periodLabel(i)} · due ${fmtShort(i.dueDate)}` })),
                ]}
              />
            </Field>
          )}
          {invoice && <input type="hidden" name="target" value={invoice.id} />}
          <Field label="Bill">
            <FormSelect value={kind} onValueChange={(v) => setKind(v as UtilityKind)} aria-label="Bill type" options={UTILITY_KINDS.map((k) => ({ value: k, label: UTILITY_LABELS[k] }))} />
          </Field>
          <Field label="Amount (₹)"><Input name="amount" type="number" min={1} step="0.01" required /></Field>
          <Field label={kind === "OTHER" ? "What it's for" : "Note (optional)"} className="sm:col-span-2" hint="The tenant sees this, e.g. 1 to 30 Nov, 212 units">
            <Input name="note" maxLength={120} required={kind === "OTHER"} placeholder={kind === "OTHER" ? "e.g. Internet, December" : "e.g. 1 to 30 Nov, 212 units"} />
          </Field>
        </form>
        {lease?.status === "NOTICE" && <p className="text-xs text-muted-foreground">This tenant is on notice. A bill for the next invoice only lands if another invoice is still to come.</p>}
        <ErrorText error={m.error} />
        <DialogFooter>
          <Button type="submit" form="add-bill" disabled={m.isPending || !leaseId}>{m.isPending ? "Adding…" : "Add bill"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function RemoveBillButton({ bill }: { bill: UtilityChargeDTO }) {
  const refresh = useRefreshBills();
  const m = useMutation({ mutationFn: () => api(`/utility-charges/${bill.id}`, { method: "DELETE" }), onSuccess: refresh });
  if (!bill.removable) return null;
  return (
    <span className="inline-flex flex-col items-end">
      <Button variant="link" size="sm" className="h-auto p-0 text-xs text-muted-foreground" disabled={m.isPending} onClick={() => m.mutate()}>
        {m.isPending ? "Removing…" : "Remove"}
      </Button>
      <ErrorText error={m.error} />
    </span>
  );
}

/** Rent page side panel: bills waiting for the next invoice and those on unpaid invoices, per running lease. */
export function UtilityBillsPanel({ leases }: { leases: LeaseDTO[] }) {
  const lists = useQueries({
    queries: leases.map((l) => ({ queryKey: ["utility-charges", l.id], queryFn: () => api<UtilityChargeListDTO>(`/utility-charges?leaseId=${l.id}`) })),
  });
  const rows = leases.flatMap((l, n) => (lists[n]?.data?.items ?? []).filter((b) => b.removable).map((b) => ({ b, l })));
  return (
    <Panel className="gap-2">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">Utility bills</h2>
        {leases.length > 0 && <AddBillDialog leases={leases} />}
      </div>
      <p className="text-sm text-muted-foreground">Pass on electricity, water, society or other bills. They go on an unpaid invoice before its due date, or on the next rent invoice.</p>
      {!leases.length ? (
        <Empty>No active leases.</Empty>
      ) : rows.length ? (
        rows.map(({ b, l }) => (
          <div key={b.id} className="flex items-start justify-between gap-3 border-t py-2.5 text-sm">
            <div className="min-w-0">
              <div className="font-semibold">{b.label}</div>
              <div className="text-[13px] text-muted-foreground">{l.tenant.name} · {b.invoiceNumber ?? "Next rent invoice"}</div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="tabular font-semibold">{formatINR(b.amountPaise)}</span>
              <RemoveBillButton bill={b} />
            </div>
          </div>
        ))
      ) : (
        <p className="border-t pt-2.5 text-sm text-muted-foreground">No bills waiting or on unpaid invoices.</p>
      )}
    </Panel>
  );
}
