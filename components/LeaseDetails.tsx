import { formatINR, label, lateFeeCapText, type LeaseDTO } from "@/contracts";
import { useState } from "react";
import { CheckIcon } from "lucide-react";
import { Avatar, BuildingArt, Field, PageTitle, Panel, PanelTitle, Pill, Row, toneFor } from "@/components/common";
import { APP_NAME } from "@/lib/app-name";
import { MessageButton } from "@/components/messages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const d = (s: string | null) => (s ? new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");

/** Lease overview (Midnight "Your lease"): term card with a timeline bar, money, terms, people and history. */
export function LeaseDetails({ lease: l }: { lease: LeaseDTO }) {
  const isOwnerApp = APP_NAME === "owner";
  const [now] = useState(() => Date.now());
  const money: [string, string][] = [
    ["Monthly rent", formatINR(l.rentPaise)],
    ["Maintenance", l.maintenancePaise ? `${formatINR(l.maintenancePaise)} /month` : "Included"],
    ["Rent due", `Day ${l.rentDueDay} of each month`],
    ["Grace period", `${l.lateFeeGraceDays} days`],
    ["Late fee", l.lateFeePerDayPaise ? `${formatINR(l.lateFeePerDayPaise)} per day after grace` : "None"],
    ...(l.lateFeePerDayPaise ? ([["Late fee cap", lateFeeCapText(l) ? `${lateFeeCapText(l)} per invoice` : "No cap"]] as [string, string][]) : []),
    ["Security deposit", formatINR(l.depositPaise)],
    ["Annual escalation", `${(l.escalationBps / 100).toFixed(2).replace(/\.00$/, "")}%`],
  ];
  const terms = [
    `Notice period: ${l.noticePeriodDays} days`,
    l.lockInMonths ? `Lock-in: ${l.lockInMonths} months` : "No lock-in",
    `Repair credit cap: ${l.repairCreditCapBps / 100}% of one month's rent`,
  ];
  const timeline = [
    ["Created", l.createdAt],
    ["Sent to tenant", l.sentAt],
    ["Accepted by tenant", l.tenantAcceptedAt],
    [`Notice given by ${l.noticeGivenById === l.ownerId ? "owner" : "tenant"}${l.moveOutDate ? `, move-out ${d(l.moveOutDate)}` : ""}`, l.noticeGivenAt],
    ["Ended", l.endedAt],
  ].filter(([, at]) => at) as [string, string][];

  const start = new Date(l.startDate).getTime();
  const end = new Date(l.endDate).getTime();
  const months = Math.max(1, Math.round((end - start) / (30.44 * 86_400_000)));
  const pct = Math.max(0, Math.min(100, ((now - start) / Math.max(1, end - start)) * 100));
  const live = l.status === "ACTIVE" || l.status === "NOTICE";

  return (
    <div className="flex flex-col gap-5">
      <PageTitle
        eyebrow="Lease"
        title={l.property.title}
        sub={`${l.property.addressLine1}, ${l.property.locality}, ${l.property.city} · with ${isOwnerApp ? l.tenant.name : l.owner.name}`}
        action={l.status !== "DRAFT" ? <MessageButton userId={isOwnerApp ? l.tenant.id : l.owner.id} label={isOwnerApp ? "Message tenant" : "Message owner"} /> : undefined}
      />
      <div className="grid items-stretch gap-5 lg:grid-cols-[1fr_1.4fr]">
        <Panel className="card-feature">
          <div className="flex gap-5">
            <div className="min-w-0 flex-1">
              <Pill tone={toneFor(l.status)} className="bg-white/15 text-white">{label(l.status)}</Pill>
              <h2 className="mb-1 mt-2.5 font-display text-[26px] font-bold leading-tight tracking-[-.025em]">{d(l.startDate)} – {d(l.endDate)}</h2>
              <div className="text-muted-foreground">{months}-month lease{l.lockInMonths ? ` · ${l.lockInMonths} months lock-in` : ""}</div>
            </div>
            <BuildingArt seed={l.propertyId} className="hidden aspect-[16/10] w-[180px] shrink-0 rounded-xl sm:block" />
          </div>
          <div className="relative mb-12 mt-9 h-2 rounded-full bg-white/16" role="img" aria-label={`${Math.round(pct)}% of the lease term has passed`}>
            <i className="absolute inset-y-0 left-0 rounded-full bg-teal" style={{ width: `${pct}%` }} />
            {live && pct > 0 && pct < 100 && (
              <span className="absolute -top-7 -translate-x-1/2 rounded-full bg-teal px-2 py-0.5 text-xs font-semibold text-[#0d1230]" style={{ left: `${pct}%` }}>Today</span>
            )}
            <span className="absolute left-0 top-[18px] text-xs leading-snug text-muted-foreground">Move-in<b className="block font-semibold text-white">{d(l.startDate)}</b></span>
            <span className="absolute right-0 top-[18px] text-right text-xs leading-snug text-muted-foreground">Ends<b className="block font-semibold text-white">{d(l.moveOutDate ?? l.endDate)}</b></span>
          </div>
        </Panel>
        <Panel className="gap-1">
          <PanelTitle>Money</PanelTitle>
          <div className="mt-2">{money.map(([k, v]) => <Row key={k} k={k} v={v} />)}</div>
        </Panel>
      </div>
      <div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Panel>
          <PanelTitle>Terms</PanelTitle>
          <ul className="flex flex-col gap-3">
            {terms.map((t) => <li key={t} className="flex gap-3"><CheckIcon className="mt-1 size-4 shrink-0 text-good-fg" />{t}</li>)}
          </ul>
          {l.terms && <p className="whitespace-pre-line border-t border-line-soft pt-3 text-sm text-muted-foreground">{l.terms}</p>}
        </Panel>
        <Panel>
          <PanelTitle>People</PanelTitle>
          {[[l.owner, "Owner"], [l.tenant, "Tenant"]].map(([p, role]) => {
            const person = p as LeaseDTO["owner"];
            const you = (role === "Owner") === isOwnerApp;
            return (
              <div key={role as string} className="flex items-center gap-3">
                <Avatar name={person.name} size={36} />
                <div className="min-w-0"><b className="block">{person.name}</b><span className="block truncate text-[13px] text-muted-foreground">{role as string}{you ? " · you" : ` · ${person.email}`}</span></div>
              </div>
            );
          })}
        </Panel>
        <Panel>
          <PanelTitle>History</PanelTitle>
          <ol className="flex flex-col gap-3">
            {timeline.map(([t, at]) => (
              <li key={t} className="flex gap-3.5">
                <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-primary shadow-[0_0_0_4px_var(--accent)]" />
                <span><b className="block font-semibold">{t}</b><span className="block text-[13px] text-muted-foreground">{d(at)}</span></span>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    </div>
  );
}

export function NoticeForm({ lease, onSubmit, pending }: { lease: LeaseDTO; onSubmit: (b: { moveOutDate: string; reason?: string }) => void; pending: boolean }) {
  const [earliest] = useState(() => new Date(Date.now() + lease.noticePeriodDays * 86_400_000).toISOString().slice(0, 10));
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
