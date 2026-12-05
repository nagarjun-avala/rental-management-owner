import { formatINR, label, type LeaseDTO } from "@/contracts";
import { Field, Panel, Pill, Row, toneFor } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const d = (s: string | null) => (s ? new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");

export function LeaseDetails({ lease: l }: { lease: LeaseDTO }) {
  const rows: [string, string][] = [
    ["Monthly rent", formatINR(l.rentPaise)],
    ["Maintenance", l.maintenancePaise ? `${formatINR(l.maintenancePaise)}/month` : "Included"],
    ["Security deposit", formatINR(l.depositPaise)],
    ["Lease period", `${d(l.startDate)} to ${d(l.endDate)}`],
    ["Rent due", `Day ${l.rentDueDay} of each month`],
    ["Late fee", l.lateFeePerDayPaise ? `${formatINR(l.lateFeePerDayPaise)}/day after ${l.lateFeeGraceDays} grace days` : "None"],
    ["Notice period", `${l.noticePeriodDays} days`],
    ["Lock-in", l.lockInMonths ? `${l.lockInMonths} months` : "None"],
    ["Annual escalation", `${(l.escalationBps / 100).toFixed(2).replace(/\.00$/, "")}%`],
    ["Repair credit cap", `${l.repairCreditCapBps / 100}% of one month's rent`],
  ];
  const timeline = [
    ["Created", l.createdAt],
    ["Sent to tenant", l.sentAt],
    ["Accepted by tenant", l.tenantAcceptedAt],
    [`Notice given by ${l.noticeGivenById === l.ownerId ? "owner" : "tenant"}${l.moveOutDate ? `, move-out ${d(l.moveOutDate)}` : ""}`, l.noticeGivenAt],
    ["Ended", l.endedAt],
  ].filter(([, at]) => at) as [string, string][];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-sm text-muted-foreground">Lease</div>
          <h1 className="flex flex-wrap items-center gap-3 font-display text-[32px] font-bold leading-tight">
            {l.property.title} <Pill tone={toneFor(l.status)}>{label(l.status)}</Pill>
          </h1>
          <div className="mt-1 text-muted-foreground">{l.property.addressLine1}, {l.property.locality}, {l.property.city}</div>
        </div>
      </div>
      <div className="flex flex-wrap items-stretch gap-6">
        <Panel className="flex-[1.3_1_460px] gap-1.5">
          <h2 className="mb-2 font-display text-xl font-bold">Terms</h2>
          {rows.map(([k, v]) => <Row key={k} k={k} v={v} />)}
        </Panel>
        <Panel className="flex-[1_1_340px] gap-1.5">
          <h2 className="mb-2 font-display text-xl font-bold">Parties</h2>
          <Row k="Owner" v={<>{l.owner.name}<div className="text-sm text-muted-foreground">{l.owner.email}</div></>} />
          <Row k="Tenant" v={<>{l.tenant.name}<div className="text-sm text-muted-foreground">{l.tenant.email}</div></>} />
          <h2 className="mb-2 mt-5 font-display text-xl font-bold">Timeline</h2>
          <ol className="flex flex-col gap-3">
            {timeline.map(([t, at]) => (
              <li key={t} className="flex gap-3">
                <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-primary" />
                <span><span className="font-semibold">{t}</span><span className="block text-sm text-muted-foreground">{d(at)}</span></span>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
      {l.terms && (
        <Panel className="gap-2">
          <h2 className="font-display text-xl font-bold">Additional terms</h2>
          <p className="whitespace-pre-line">{l.terms}</p>
        </Panel>
      )}
    </div>
  );
}

export function NoticeForm({ lease, onSubmit, pending }: { lease: LeaseDTO; onSubmit: (b: { moveOutDate: string; reason?: string }) => void; pending: boolean }) {
  const earliest = new Date(Date.now() + lease.noticePeriodDays * 86_400_000).toISOString().slice(0, 10);
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        onSubmit({ moveOutDate: String(f.get("moveOutDate")), reason: String(f.get("reason") || "") || undefined });
      }}
    >
      <Field label="Move-out date">
        <Input type="date" name="moveOutDate" required min={earliest} max={lease.endDate} defaultValue={earliest} className="w-auto" />
      </Field>
      <Field label="Reason (optional)" className="min-w-[200px] flex-1">
        <Input name="reason" />
      </Field>
      <Button type="submit" variant="warn" disabled={pending} className="px-5">Give notice</Button>
    </form>
  );
}
