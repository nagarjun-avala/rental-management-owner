"use client";
/** Phase 2 building blocks for the owner screens: invoice pills and breakdown, record/confirm/reject/void, payout account. */
import { useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { billingLabel, formatINR, OFFLINE_METHODS, rupeesToPaise, UPI_ID_RE, type InvoiceDTO, type PaymentDTO, type RentUpiDTO } from "@/contracts";
import { ErrorText, Field, Pill, Row, toneFor } from "@/components/common";
import { FormSelect } from "@/components/form-select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { usePayoutAccount, useRentUpi } from "@/lib/queries";

export const fmtShort = (s: string) => new Date(s.length === 10 ? `${s}T00:00:00Z` : s).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: s.length === 10 ? "UTC" : undefined });
export const fmtDate = (s: string) => new Date(s.length === 10 ? `${s}T00:00:00Z` : s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: s.length === 10 ? "UTC" : undefined });
export const periodLabel = (i: Pick<InvoiceDTO, "kind" | "periodStart">) =>
  i.kind === "DEPOSIT" ? "Security deposit" : `Rent, ${new Date(`${i.periodStart}T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" })}`;
const todayISO = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);

export function InvoicePill({ i }: { i: InvoiceDTO }) {
  const late = i.status === "PAID" && i.paidOnTime === false;
  const text = i.displayStatus === "OVERDUE" ? `Overdue ${i.daysLate} ${i.daysLate === 1 ? "day" : "days"}` : late ? "Paid late" : billingLabel(i.displayStatus);
  return <Pill tone={late ? "warn" : toneFor(i.displayStatus)}>{text}</Pill>;
}

export function paymentNote(p: PaymentDTO) {
  const how = p.channel === "ONLINE" ? `online${p.method ? ` (${billingLabel(p.method)})` : ""}` : `to you${p.method ? ` by ${billingLabel(p.method)}` : ""}`;
  return `${formatINR(p.amountPaise)} ${how}${p.paidAt ? `, ${fmtShort(p.paidAt)}` : ""}`;
}

/** "Late fee", plus the lease's cap for this invoice when there is one. */
export function lateFeeLabel(i: InvoiceDTO) {
  if (i.lateFeeCapPaise == null) return "Late fee";
  return i.lateFeePaise >= i.lateFeeCapPaise ? `Late fee (capped at ${formatINR(i.lateFeeCapPaise)})` : `Late fee (max ${formatINR(i.lateFeeCapPaise)})`;
}

export function InvoiceBreakdown({ i }: { i: InvoiceDTO }) {
  const prorated = i.kind === "RENT" && i.billedDays < i.monthDays;
  return (
    <div className="flex flex-col gap-1.5">
      {i.rentPaise > 0 && <Row k={prorated ? `Rent, ${i.billedDays} of ${i.monthDays} days` : "Rent"} v={formatINR(i.rentPaise)} />}
      {i.maintenancePaise > 0 && <Row k="Maintenance" v={formatINR(i.maintenancePaise)} />}
      {i.depositPaise > 0 && <Row k="Security deposit" v={formatINR(i.depositPaise)} />}
      {i.utilities.map((b) => <Row key={b.id} k={b.label} v={formatINR(b.amountPaise)} />)}
      {i.lateFeePaise > 0 && <Row k={lateFeeLabel(i)} v={formatINR(i.lateFeePaise)} />}
      {i.paidPaise > 0 && <Row k="Paid" v={`−${formatINR(i.paidPaise)}`} />}
      <Row k="Left to pay" v={formatINR(i.outstandingPaise)} strong />
      {i.backdated && <p className="text-xs text-muted-foreground">Due before the tenant accepted the lease, so no late fee and no HomeTrust impact. If it was already paid to you, record the payment; if it isn&apos;t owed, void it.</p>}
    </div>
  );
}

function useRefresh() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["invoices"] });
    qc.invalidateQueries({ queryKey: ["payout-account"] });
  };
}

/** Owner records money they received directly (cash, UPI, bank). It counts at once. */
export function RecordPaymentDialog({ invoice, trigger }: { invoice: InvoiceDTO; trigger?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const refresh = useRefresh();
  const m = useMutation({
    mutationFn: (body: unknown) => api(`/invoices/${invoice.id}/offline`, { method: "POST", json: body }),
    onSuccess: () => {
      refresh();
      setOpen(false);
    },
  });
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    m.mutate({ amountPaise: rupeesToPaise(Number(f.get("amount"))), method: f.get("method"), reference: String(f.get("reference") ?? ""), paidOn: f.get("paidOn") });
  }
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) m.reset(); }}>
      <DialogTrigger asChild>{trigger ?? <Button variant="outline" size="sm">Record payment</Button>}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Record a payment you received</DialogTitle>
          <DialogDescription>{invoice.tenant.name} · {periodLabel(invoice)} · {formatINR(invoice.outstandingPaise)} left to pay</DialogDescription>
        </DialogHeader>
        <form id={`rec-${invoice.id}`} onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <Field label="Amount (₹)"><Input name="amount" type="number" min={1} step="1" max={invoice.outstandingPaise / 100} defaultValue={invoice.outstandingPaise / 100} required /></Field>
          <Field label="Received by"><FormSelect name="method" defaultValue="UPI" options={OFFLINE_METHODS.map((v) => ({ value: v, label: billingLabel(v) }))} /></Field>
          <Field label="Reference (optional)"><Input name="reference" maxLength={80} placeholder="UPI ref, UTR or cheque no." /></Field>
          <Field label="Date received"><Input name="paidOn" type="date" max={todayISO()} defaultValue={todayISO()} required /></Field>
        </form>
        <ErrorText error={m.error} />
        <DialogFooter>
          <Button type="submit" form={`rec-${invoice.id}`} disabled={m.isPending}>{m.isPending ? "Saving…" : "Record payment"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** A dialog that asks for a reason, then posts it. Used for rejecting a reported payment and voiding an invoice. */
export function ReasonDialog({ title, description, path, confirmLabel, trigger, placeholder }: { title: string; description: ReactNode; path: string; confirmLabel: string; trigger: ReactNode; placeholder: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const refresh = useRefresh();
  const m = useMutation({
    mutationFn: () => api(path, { method: "POST", json: { reason } }),
    onSuccess: () => {
      refresh();
      setOpen(false);
      setReason("");
    },
  });
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) m.reset(); }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <Field label="Reason (the tenant sees this)"><Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder={placeholder} maxLength={300} rows={3} /></Field>
        <ErrorText error={m.error} />
        <DialogFooter>
          <Button variant="destructive" disabled={reason.trim().length < 3 || m.isPending} onClick={() => m.mutate()}>{m.isPending ? "Saving…" : confirmLabel}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ConfirmPaymentButton({ payment }: { payment: PaymentDTO }) {
  const refresh = useRefresh();
  const m = useMutation({ mutationFn: () => api(`/payments/${payment.id}/confirm`, { method: "POST" }), onSuccess: refresh });
  return (
    <>
      <Button size="sm" onClick={() => m.mutate()} disabled={m.isPending}>{m.isPending ? "Confirming…" : "Confirm received"}</Button>
      {m.error && <span className="text-xs text-bad-fg">{(m.error as Error).message}</span>}
    </>
  );
}

/** Opens the tenant's receipt (screenshot or PDF) in a new tab through a short-lived link. */
export function ViewProofButton({ payment }: { payment: PaymentDTO }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!payment.hasProof) return <span className="text-xs text-muted-foreground">No receipt attached</span>;
  async function open() {
    setError(null);
    setBusy(true);
    // Open the tab first (popup blockers allow it inside the click), then point it at the signed link.
    const tab = window.open("", "_blank");
    try {
      const r = await api<{ url: string }>(`/payments/${payment.id}/proof`);
      if (tab) tab.location.href = r.url;
      else window.location.href = r.url;
    } catch (e) {
      tab?.close();
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Button size="sm" variant="outline" onClick={open} disabled={busy}>{busy ? "Opening…" : "View receipt"}</Button>
      {error && <span className="text-xs text-bad-fg">{error}</span>}
    </>
  );
}

/** The UPI ID tenants pay rent to directly. Tenants get a QR / UPI link with the amount filled in, then send the UTR and receipt. */
export function RentUpiPanel() {
  const qc = useQueryClient();
  const q = useRentUpi();
  const [editing, setEditing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const m = useMutation({
    mutationFn: (upiId: string | null) => api<RentUpiDTO>("/payout-account/upi", { method: "PUT", json: { upiId } }),
    onSuccess: (d) => {
      qc.setQueryData(["rent-upi"], d);
      qc.invalidateQueries({ queryKey: ["invoices"] });
      setEditing(false);
    },
  });
  const upiId = q.data?.upiId ?? null;
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const v = String(new FormData(e.currentTarget).get("upiId") ?? "").trim().toLowerCase();
    if (!UPI_ID_RE.test(v)) return setFormError("UPI IDs look like name@okhdfcbank. Find yours in your UPI app's profile.");
    m.mutate(v);
  }
  return (
    <section className="flex flex-col gap-2 rounded-2xl bg-accent px-7 py-6 text-accent-foreground">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Rent by UPI</h2>
        {upiId && <Pill tone="good">On</Pill>}
      </div>
      {q.isLoading ? null : upiId && !editing ? (
        <>
          <div className="font-mono text-sm">{upiId}</div>
          <div className="text-sm">Tenants see a UPI QR code and pay link with the rent filled in. The money comes straight to you. They send the UTR and a receipt, and you confirm it here.</div>
          <div className="mt-1 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="bg-card" onClick={() => setEditing(true)}>Change UPI ID</Button>
            <Button variant="ghost" size="sm" onClick={() => m.mutate(null)} disabled={m.isPending}>Turn off</Button>
          </div>
          {m.error && <ErrorText error={m.error} />}
        </>
      ) : (
        <>
          <div className="text-sm">Add the UPI ID rent should be paid to. Tenants then get a QR code and pay link with the amount filled in.</div>
          <form onSubmit={submit} className="mt-1 grid gap-2.5 text-foreground">
            <Field label={<span className="text-accent-foreground">Your UPI ID</span>} error={formError ?? undefined}>
              <Input name="upiId" defaultValue={upiId ?? ""} autoComplete="off" autoCapitalize="none" spellCheck={false} required className="bg-card font-mono" placeholder="yourname@okhdfcbank" />
            </Field>
            {m.error && <ErrorText error={m.error} />}
            <div className="flex gap-2">
              <Button type="submit" disabled={m.isPending}>{m.isPending ? "Saving…" : "Save UPI ID"}</Button>
              {editing && <Button type="button" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>}
            </div>
            <span className="text-xs text-accent-foreground">Double-check it: rent goes to whatever UPI ID you enter. Most banks cap UPI to a person at ₹1 lakh a day, so bigger amounts need a bank transfer.</span>
          </form>
        </>
      )}
    </section>
  );
}

/** Where online rent is paid out: a Razorpay Route linked account. Hidden when the server has no online gateway. */
export function PayoutAccountPanel() {
  const q = usePayoutAccount();
  const refresh = useRefresh();
  const [editing, setEditing] = useState(false);
  const m = useMutation({
    mutationFn: (body: unknown) => api("/payout-account", { method: "PUT", json: body }),
    onSuccess: () => {
      refresh();
      setEditing(false);
    },
  });
  const a = q.data?.account;
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    m.mutate(Object.fromEntries(["beneficiaryName", "accountNumber", "confirmAccountNumber", "ifsc"].map((k) => [k, String(f.get(k) ?? "")])));
  }
  const fe = (m.error as { fieldErrors?: Record<string, string[]> } | null)?.fieldErrors ?? {};
  if (q.data?.gateway === "NONE") return null;
  return (
    <section className="flex flex-col gap-2 rounded-2xl bg-accent px-7 py-6 text-accent-foreground">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Online rent payouts</h2>
        {a && <Pill tone={a.status === "ACTIVE" ? "good" : a.status === "PENDING" ? "warn" : "bad"}>{a.status === "ACTIVE" ? "Active" : a.status === "PENDING" ? "Being set up" : "Suspended"}</Pill>}
      </div>
      {q.isLoading ? null : a && !editing ? (
        <>
          <div className="text-sm">{a.beneficiaryName} · A/c ending {a.bankAccountLast4} · {a.ifsc}</div>
          <div className="text-sm">
            {a.status === "ACTIVE"
              ? "Tenants can pay you online. Each payment is settled to this account through Razorpay Route, usually the next working day."
              : a.status === "PENDING"
                ? "HomeLedger is linking this account with Razorpay. Tenants can pay you online once it's active."
                : `Online payouts are suspended: ${a.suspendedReason ?? "contact support"}.`}
          </div>
          {a.status !== "SUSPENDED" && <div><Button variant="outline" size="sm" className="mt-1 bg-card" onClick={() => setEditing(true)}>Change bank account</Button></div>}
        </>
      ) : (
        <>
          <div className="text-sm">Add the bank account rent should go to. Until then tenants pay you directly and you confirm it here.</div>
          <form onSubmit={submit} className="mt-1 grid gap-2.5 text-foreground">
            <Field label={<span className="text-accent-foreground">Account holder name</span>} error={fe.beneficiaryName?.[0]}><Input name="beneficiaryName" defaultValue={a?.beneficiaryName} required className="bg-card" /></Field>
            <Field label={<span className="text-accent-foreground">Account number</span>} error={fe.accountNumber?.[0]}><Input name="accountNumber" inputMode="numeric" autoComplete="off" required className="bg-card" /></Field>
            <Field label={<span className="text-accent-foreground">Confirm account number</span>} error={fe.confirmAccountNumber?.[0]}><Input name="confirmAccountNumber" inputMode="numeric" autoComplete="off" required className="bg-card" /></Field>
            <Field label={<span className="text-accent-foreground">IFSC</span>} error={fe.ifsc?.[0]}><Input name="ifsc" defaultValue={a?.ifsc} required className="bg-card uppercase" placeholder="HDFC0001234" /></Field>
            {m.error && !Object.keys(fe).length && <ErrorText error={m.error} />}
            <div className="flex gap-2">
              <Button type="submit" disabled={m.isPending}>{m.isPending ? "Saving…" : "Save bank account"}</Button>
              {editing && <Button type="button" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>}
            </div>
            <span className="text-xs text-accent-foreground">HomeLedger keeps only the last 4 digits.{q.data?.gateway === "MOCK" ? " Test server: the account activates at once." : ""}</span>
          </form>
        </>
      )}
    </section>
  );
}

