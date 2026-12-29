"use client";
import { useState, type FormEvent } from "react";
import { paiseToRupees, rupeesToPaise, type LateFeeCapType, type LeaseDTO } from "@/contracts";
import { ApiError } from "@/lib/api";
import { ErrorText, Field } from "@/components/common";
import { FormSelect } from "@/components/form-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export interface LeaseDefaults {
  tenantEmail?: string;
  rentPaise?: number | null;
  depositPaise?: number | null;
  maintenancePaise?: number | null;
  startDate?: string;
  months?: number | null;
}

const CAP_OPTIONS = [
  { value: "NONE", label: "No cap" },
  { value: "PERCENT_OF_RENT", label: "Share of the month's rent (%)" },
  { value: "FIXED", label: "Fixed amount (₹)" },
] as const;

const addMonths = (iso: string, m: number) => {
  const d = new Date(iso);
  d.setMonth(d.getMonth() + m);
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
};

/**
 * Create a lease (tenant by email, or an invite for someone with no account), edit a draft, or draft a renewal
 * (`renewal` with `initial` as the starting terms). Money in rupees on screen, paise on the wire.
 */
export function LeaseForm({ initial, defaults, onSubmit, submitLabel, renewal }: { initial?: LeaseDTO; defaults?: LeaseDefaults; onSubmit: (b: Record<string, unknown>, invite: boolean) => Promise<unknown>; submitLabel: string; renewal?: boolean }) {
  const creating = !initial && !renewal;
  const [invite, setInvite] = useState(false);
  const [email, setEmail] = useState(defaults?.tenantEmail ?? "");
  const [err, setErr] = useState<unknown>(null);
  const [fe, setFe] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [capType, setCapType] = useState<LateFeeCapType>(initial?.lateFeeCapType ?? "NONE");
  const r = (p: number | null | undefined) => (p == null ? "" : String(paiseToRupees(p)));
  const start = initial?.startDate ?? defaults?.startDate ?? new Date().toISOString().slice(0, 10);
  const end = initial?.endDate ?? addMonths(start, defaults?.months ?? 11);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const n = (k: string) => Number(f.get(k) || 0);
    const body: Record<string, unknown> = {
      startDate: f.get("startDate"),
      endDate: f.get("endDate"),
      rentPaise: rupeesToPaise(n("rent")),
      depositPaise: rupeesToPaise(n("deposit")),
      maintenancePaise: rupeesToPaise(n("maintenance")),
      rentDueDay: n("rentDueDay"),
      noticePeriodDays: n("noticePeriodDays"),
      lockInMonths: n("lockInMonths"),
      escalationBps: Math.round(n("escalation") * 100),
      lateFeeGraceDays: n("lateFeeGraceDays"),
      lateFeePerDayPaise: rupeesToPaise(n("lateFee")),
      lateFeeCapType: capType,
      lateFeeCapBps: capType === "PERCENT_OF_RENT" ? Math.round(n("lateFeeCapPct") * 100) : 0,
      lateFeeCapPaise: capType === "FIXED" ? rupeesToPaise(n("lateFeeCapRupees")) : 0,
      ackHoursUrgent: n("ackHoursUrgent"),
      ackHoursNormal: n("ackHoursNormal"),
      terms: f.get("terms"),
    };
    if (creating && invite) {
      const text = (k: string) => String(f.get(k) ?? "").trim() || undefined;
      body.name = text("name");
      body.email = email.trim() || undefined;
      body.phone = String(f.get("phone") ?? "").replace(/[\s-]/g, "") || undefined;
    } else if (creating) body.tenantEmail = email;
    setBusy(true);
    setErr(null);
    setFe({});
    try {
      await onSubmit(body, creating && invite);
    } catch (e) {
      setErr(e);
      if (e instanceof ApiError) setFe(e.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  const v = initial;
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      {creating && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label="How to add the tenant">
            <Button type="button" size="sm" variant={invite ? "outline" : "default"} aria-pressed={!invite} onClick={() => { setInvite(false); setErr(null); setFe({}); }}>They have a tenant account</Button>
            <Button type="button" size="sm" variant={invite ? "default" : "outline"} aria-pressed={invite} onClick={() => { setInvite(true); setErr(null); setFe({}); }}>Invite them to sign up</Button>
          </div>
          {invite ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Their name" hint="Optional" error={fe.name?.[0]}><Input name="name" maxLength={80} /></Field>
              <Field label="Email" error={fe.email?.[0]}><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
              <Field label="Mobile number" hint="Give an email, a mobile number, or both" error={fe.phone?.[0]}><Input name="phone" type="tel" inputMode="tel" placeholder="98450 00000" /></Field>
            </div>
          ) : (
            <Field label="Tenant email" hint="The email on their HomeLedger tenant account" error={fe.tenantEmail?.[0]}>
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="max-w-md" />
            </Field>
          )}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Start date" error={fe.startDate?.[0]}><Input name="startDate" type="date" required defaultValue={start} /></Field>
        <Field label="End date" error={fe.endDate?.[0]}><Input name="endDate" type="date" required defaultValue={end} /></Field>
        <Field label="Rent due day" hint="1 to 28" error={fe.rentDueDay?.[0]}><Input name="rentDueDay" type="number" min={1} max={28} defaultValue={v?.rentDueDay ?? 5} /></Field>
        <Field label="Monthly rent (₹)" error={fe.rentPaise?.[0]}><Input name="rent" type="number" min={1} required defaultValue={r(v?.rentPaise ?? defaults?.rentPaise)} /></Field>
        <Field label="Security deposit (₹)" error={fe.depositPaise?.[0]}><Input name="deposit" type="number" min={0} required defaultValue={r(v?.depositPaise ?? defaults?.depositPaise)} /></Field>
        <Field label="Maintenance (₹/month)" error={fe.maintenancePaise?.[0]}><Input name="maintenance" type="number" min={0} defaultValue={r(v?.maintenancePaise ?? defaults?.maintenancePaise) || "0"} /></Field>
        <Field label="Notice period (days)" error={fe.noticePeriodDays?.[0]}><Input name="noticePeriodDays" type="number" min={0} max={180} defaultValue={v?.noticePeriodDays ?? 30} /></Field>
        <Field label="Lock-in (months)" error={fe.lockInMonths?.[0]}><Input name="lockInMonths" type="number" min={0} max={36} defaultValue={v?.lockInMonths ?? 0} /></Field>
        <Field label="Annual escalation (%)" error={fe.escalationBps?.[0]}><Input name="escalation" type="number" step="0.01" min={0} max={50} defaultValue={(v?.escalationBps ?? 500) / 100} /></Field>
        <Field label="Late fee (₹/day)" error={fe.lateFeePerDayPaise?.[0]}><Input name="lateFee" type="number" min={0} defaultValue={r(v?.lateFeePerDayPaise) || "0"} /></Field>
        <Field label="Late fee grace (days)" error={fe.lateFeeGraceDays?.[0]}><Input name="lateFeeGraceDays" type="number" min={0} max={30} defaultValue={v?.lateFeeGraceDays ?? 3} /></Field>
        <Field label="Late fee cap" hint="Most late fee one month's invoice can carry" error={fe.lateFeeCapType?.[0]}>
          <FormSelect aria-label="Late fee cap" value={capType} onValueChange={(x) => setCapType(x as LateFeeCapType)} options={CAP_OPTIONS} />
        </Field>
        {capType === "PERCENT_OF_RENT" && (
          <Field label="Cap (% of the month's rent)" error={fe.lateFeeCapBps?.[0]}><Input name="lateFeeCapPct" type="number" step="0.01" min={0.01} max={100} required defaultValue={v?.lateFeeCapBps ? v.lateFeeCapBps / 100 : 10} /></Field>
        )}
        {capType === "FIXED" && (
          <Field label="Cap (₹ per invoice)" error={fe.lateFeeCapPaise?.[0]}><Input name="lateFeeCapRupees" type="number" min={1} required defaultValue={v?.lateFeeCapPaise ? r(v.lateFeeCapPaise) : "1000"} /></Field>
        )}
        <Field label="Reply to urgent tickets within (hours)" error={fe.ackHoursUrgent?.[0]}><Input name="ackHoursUrgent" type="number" min={1} max={72} defaultValue={v?.ackHoursUrgent ?? 4} /></Field>
        <Field label="Reply to other tickets within (hours)" hint="The repair credit limit is set on the property page" error={fe.ackHoursNormal?.[0]}><Input name="ackHoursNormal" type="number" min={1} max={168} defaultValue={v?.ackHoursNormal ?? 48} /></Field>
      </div>
      <Field label="Additional terms" error={fe.terms?.[0]}>
        <Textarea name="terms" rows={5} defaultValue={v?.terms} placeholder="Anything else both sides agree to" />
      </Field>
      <ErrorText error={err} />
      <Button type="submit" disabled={busy}>{busy ? "Saving…" : submitLabel}</Button>
    </form>
  );
}
