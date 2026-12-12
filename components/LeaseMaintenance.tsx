"use client";
/** Owner lease page, Phase 3: response promise, repair credit, inspections and the deposit settlement. */
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { DEDUCTION_CATEGORIES, formatINR, maintenanceLabel, type DeductionCategory, type DepositSettlementDTO, type LeaseDTO } from "@/contracts";
import { Callout, ErrorText, Field, Panel, PanelTitle, Pill, Row } from "@/components/common";
import { DisputeLink, InspectionPanel } from "@/components/maintenance";
import { FormSelect } from "@/components/form-select";
import { fmtDate } from "@/components/billing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { pct, toPaise, useCredit, useDeposit } from "@/lib/maintenance";
import { LinesSkeleton } from "@/components/loading";

function ResponsePromise({ lease }: { lease: LeaseDTO }) {
  const qc = useQueryClient();
  const [edit, setEdit] = useState(false);
  const [urgent, setUrgent] = useState(String(lease.ackHoursUrgent));
  const [normal, setNormal] = useState(String(lease.ackHoursNormal));
  const save = useMutation({
    mutationFn: () => api<LeaseDTO>(`/leases/${lease.id}/maintenance-settings`, { method: "PATCH", json: { ackHoursUrgent: Number(urgent), ackHoursNormal: Number(normal) } }),
    onSuccess: (l) => { qc.setQueryData(["lease", lease.id], l); setEdit(false); },
  });
  const canEdit = ["DRAFT", "PENDING_TENANT", "ACTIVE", "NOTICE"].includes(lease.status);
  return (
    <div className="flex flex-col gap-2">
      <Row k="You reply to tickets within" v={`${lease.ackHoursUrgent} h if urgent, ${lease.ackHoursNormal} h otherwise`} />
      {canEdit && !edit && <Button variant="ghost" size="sm" className="self-start" onClick={() => setEdit(true)}>Change response promise</Button>}
      {edit && (
        <form className="flex flex-wrap items-end gap-3 rounded-xl bg-muted/60 p-3" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
          <Field label="Urgent (hours)"><Input type="number" min={1} max={72} value={urgent} onChange={(e) => setUrgent(e.target.value)} className="w-28" /></Field>
          <Field label="Other (hours)"><Input type="number" min={1} max={168} value={normal} onChange={(e) => setNormal(e.target.value)} className="w-28" /></Field>
          <Button type="submit" size="sm" disabled={save.isPending}>Save</Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setEdit(false)}>Cancel</Button>
          <ErrorText error={save.error} />
        </form>
      )}
    </div>
  );
}

function CreditPanel({ lease }: { lease: LeaseDTO }) {
  const c = useCredit(lease.id).data;
  return (
    <Panel className="gap-1">
      <PanelTitle sub="Repairs the tenant paid for and you approved come off their rent">Repair credit and response promise</PanelTitle>
      {!c ? <LinesSkeleton lines={3} /> : (
        <>
          <Row k="Credit still owed to tenant" v={<b>{formatINR(c.remainingPaise)}</b>} />
          <Row k="Next rent reduced by" v={formatINR(c.nextInvoiceCreditPaise)} />
          <Row
            k="Limit per invoice"
            v={<span>{formatINR(c.capPaise)} ({pct(c.capBps)} of rent, {c.capSource === "PROPERTY" ? "your setting for this property" : "HomeLedger default"}) · <Link href={`/properties/${lease.propertyId}`} className="text-accent-foreground hover:underline">Change</Link></span>}
          />
          <Row k="Taken off rent so far" v={formatINR(c.appliedPaise)} />
          {c.pendingClaimsPaise > 0 && <Row k="Bills waiting for your review" v={<Link href="/maintenance" className="text-accent-foreground hover:underline">{formatINR(c.pendingClaimsPaise)}</Link>} />}
          {c.settledPaise > 0 && <Row k="Settled with deposit" v={formatINR(c.settledPaise)} />}
        </>
      )}
      <div className="mt-2 border-t pt-2"><ResponsePromise lease={lease} /></div>
    </Panel>
  );
}

type Draft = { category: DeductionCategory; label: string; amount: string; note: string };
const blank = (): Draft => ({ category: "DAMAGE", label: "", amount: "", note: "" });

function ProposeForm({ lease, d }: { lease: LeaseDTO; d: DepositSettlementDTO }) {
  const qc = useQueryClient();
  const [rows, setRows] = useState<Draft[]>(() => d.exists ? d.deductions.map((x) => ({ category: x.category, label: x.label, amount: String(x.amountPaise / 100), note: x.note ?? "" })) : []);
  const propose = useMutation({
    mutationFn: () => api<DepositSettlementDTO>(`/leases/${lease.id}/deposit/propose`, {
      method: "POST",
      json: { deductions: rows.map((r) => ({ category: r.category, label: r.label, amountPaise: toPaise(r.amount), note: r.note })) },
    }),
    onSuccess: (x) => qc.setQueryData(["deposit", lease.id], x),
  });
  const total = rows.reduce((s, r) => s + (toPaise(r.amount) || 0), 0);
  const set = (i: number, patch: Partial<Draft>) => setRows((rs) => rs.map((r, n) => (n === i ? { ...r, ...patch } : r)));
  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); propose.mutate(); }}>
      {rows.map((r, i) => (
        <div key={i} className="grid items-end gap-2 rounded-xl bg-muted/60 p-3 sm:grid-cols-[150px_1fr_120px_auto]">
          <Field label="Type"><FormSelect value={r.category} onValueChange={(v) => set(i, { category: v as DeductionCategory })} options={DEDUCTION_CATEGORIES.map((c) => ({ value: c, label: maintenanceLabel(c) }))} aria-label="Deduction type" /></Field>
          <Field label="What for"><Input value={r.label} onChange={(e) => set(i, { label: e.target.value })} required minLength={2} maxLength={120} placeholder="e.g. Broken bathroom mirror" /></Field>
          <Field label="Amount (₹)"><Input value={r.amount} onChange={(e) => set(i, { amount: e.target.value })} required inputMode="decimal" /></Field>
          <Button type="button" variant="ghost" size="icon" aria-label="Remove deduction" onClick={() => setRows((rs) => rs.filter((_, n) => n !== i))}><Trash2Icon /></Button>
        </div>
      ))}
      {d.unpaidRentPaise > 0 && (
        <Callout tone="muted">
          {lease.tenant.name} still owes {formatINR(d.unpaidRentPaise)} rent. To take it from the deposit, add an &quot;Unpaid rent&quot; deduction: it pays those rent invoices when agreed, so the rent isn&apos;t charged twice.
          {!rows.some((r) => r.category === "UNPAID_RENT") && (
            <Button type="button" variant="link" size="sm" className="h-auto px-1" disabled={rows.length >= 20} onClick={() => setRows((rs) => [...rs, { category: "UNPAID_RENT", label: "Unpaid rent", amount: String(d.unpaidRentPaise / 100), note: "" }])}>Add it</Button>
          )}
        </Callout>
      )}
      <Button type="button" variant="outline" size="sm" className="self-start" disabled={rows.length >= 20} onClick={() => setRows((rs) => [...rs, blank()])}><PlusIcon /> Add a deduction</Button>
      <div className="flex flex-col gap-1">
        <Row k="Deposit held" v={formatINR(d.depositPaise)} />
        <Row k="Deductions" v={<span className="text-bad-fg">−{formatINR(total)}</span>} />
        {d.creditsPaise > 0 && <Row k="Unused repair credit owed" v={`+${formatINR(d.creditsPaise)}`} />}
        <Row k="Refund to tenant" v={<b>{formatINR(Math.max(0, d.depositPaise - total + d.creditsPaise))}</b>} strong />
      </div>
      <p className="text-[13px] text-muted-foreground">Compare the move-out inspection with move-in before you deduct. The tenant can accept or dispute, and HomeLedger decides disputes.</p>
      <ErrorText error={propose.error} />
      <Button type="submit" className="self-start" disabled={propose.isPending}>{d.exists ? "Update proposal" : total ? "Send proposal" : "Propose full refund"}</Button>
    </form>
  );
}

const METHODS = [{ value: "UPI", label: "UPI" }, { value: "BANK_TRANSFER", label: "Bank transfer" }, { value: "CASH", label: "Cash" }, { value: "CHEQUE", label: "Cheque" }, { value: "OTHER", label: "Other" }];

function RefundedForm({ lease, d }: { lease: LeaseDTO; d: DepositSettlementDTO }) {
  const qc = useQueryClient();
  const [method, setMethod] = useState("UPI");
  const [reference, setReference] = useState("");
  const done = useMutation({
    mutationFn: () => api<DepositSettlementDTO>(`/leases/${lease.id}/deposit/refunded`, { method: "POST", json: { method, reference } }),
    onSuccess: (x) => qc.setQueryData(["deposit", lease.id], x),
  });
  return (
    <form className="flex flex-wrap items-end gap-3 rounded-xl bg-muted/60 p-3" onSubmit={(e) => { e.preventDefault(); done.mutate(); }}>
      <Field label="Paid by"><FormSelect value={method} onValueChange={setMethod} options={METHODS} aria-label="Refund method" /></Field>
      <Field label="Reference (optional)"><Input value={reference} onChange={(e) => setReference(e.target.value)} maxLength={80} placeholder="UTR or cheque no." /></Field>
      <Button type="submit" disabled={done.isPending}>I&apos;ve refunded {formatINR(d.refundPaise)}</Button>
      <ErrorText error={done.error} />
    </form>
  );
}

function DepositPanel({ lease }: { lease: LeaseDTO }) {
  const d = useDeposit(lease.id).data;
  if (!d) return null;
  return (
    <Panel className="gap-3">
      <PanelTitle sub={d.dueBy ? `Refund due by ${fmtDate(d.dueBy)}` : undefined} action={d.status && <Pill tone={d.status === "REFUNDED" ? "good" : d.status === "DISPUTED" ? "bad" : "warn"}>{maintenanceLabel(d.status)}</Pill>}>Deposit settlement</PanelTitle>
      {d.overdue && <Callout>The refund is past due. Late refunds count against your Deposit fairness score.</Callout>}
      {d.canPropose ? <ProposeForm lease={lease} d={d} /> : d.exists && (
        <div className="flex flex-col gap-1">
          <Row k="Deposit held" v={formatINR(d.depositPaise)} />
          {d.deductions.map((x, n) => <Row key={n} k={`${maintenanceLabel(x.category)}: ${x.label}`} v={<span className="text-bad-fg">−{formatINR(x.amountPaise)}</span>} />)}
          {d.deductionsPaise !== d.deductions.reduce((s, x) => s + x.amountPaise, 0) && <Row k="Deductions after HomeLedger's decision" v={<span className="text-bad-fg">−{formatINR(d.deductionsPaise)}</span>} />}
          {d.rentSettledPaise > 0 && <Row k="Of which paid unpaid rent invoices" v={formatINR(d.rentSettledPaise)} />}
          {d.creditsPaise > 0 && <Row k="Unused repair credit" v={`+${formatINR(d.creditsPaise)}`} />}
          <Row k="Refund to tenant" v={<b className="text-lg">{formatINR(d.refundPaise)}</b>} strong />
        </div>
      )}
      {d.status === "PROPOSED" && <Callout tone="muted">Waiting for {lease.tenant.name} to accept or dispute.</Callout>}
      {d.status === "DISPUTED" && <Callout tone="muted">{lease.tenant.name} disputed the deductions. HomeLedger will decide, then you refund the agreed amount.</Callout>}
      {d.status === "AGREED" && <RefundedForm lease={lease} d={d} />}
      {d.status === "REFUNDED" && <Callout>Refund recorded on {fmtDate(d.refundedAt!)}{d.refundReference ? ` (ref ${d.refundReference})` : ""}.</Callout>}
      {d.disputeId && <DisputeLink id={d.disputeId} />}
    </Panel>
  );
}

export function LeaseMaintenance({ lease }: { lease: LeaseDTO }) {
  if (["DRAFT", "PENDING_TENANT"].includes(lease.status)) {
    return (
      <Panel className="gap-1">
        <PanelTitle>Maintenance</PanelTitle>
        <ResponsePromise lease={lease} />
      </Panel>
    );
  }
  if (!["ACTIVE", "NOTICE", "ENDED"].includes(lease.status)) return null;
  const leaving = lease.status === "NOTICE" || lease.status === "ENDED";
  return (
    <>
      <CreditPanel lease={lease} />
      <Panel className="gap-3">
        <PanelTitle sub="Record the condition of each room with photos. You and the tenant both sign.">Move-in inspection</PanelTitle>
        <InspectionPanel leaseId={lease.id} kind="MOVE_IN" editable />
      </Panel>
      {leaving && (
        <Panel className="gap-3">
          <PanelTitle sub="Compare with move-in before you propose deductions">Move-out inspection</PanelTitle>
          <InspectionPanel leaseId={lease.id} kind="MOVE_OUT" editable />
        </Panel>
      )}
      {leaving && <DepositPanel lease={lease} />}
    </>
  );
}
