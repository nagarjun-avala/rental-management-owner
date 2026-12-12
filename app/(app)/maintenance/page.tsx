"use client";
import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatINR, type ExpenseDTO, type MaintenanceSummaryDTO, type TicketDTO } from "@/contracts";
import { Empty, ErrorText, Page, PageTitle, Panel, PanelTitle, Pill, PageLoading } from "@/components/common";
import { FormSelect } from "@/components/form-select";
import { BillReview } from "@/components/BillReview";
import { VendorList } from "@/components/Vendors";
import { SlaLine, UrgencyPill } from "@/components/maintenance";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { RequireAuth } from "@/lib/auth";
import { useExpenses, useTickets } from "@/lib/maintenance";
import { cn } from "@/lib/utils";

const DAY = 86_400_000;

function TicketCard({ t }: { t: TicketDTO }) {
  const qc = useQueryClient();
  const ack = useMutation({
    mutationFn: () => api<TicketDTO>(`/tickets/${t.id}/acknowledge`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tickets"] }),
  });
  const late = t.ackBreached || t.resolveBreached;
  return (
    <article className={cn("flex flex-col gap-1.5 rounded-xl border bg-card px-4 py-3.5", late && "border-bad-fg/50")}>
      <div className="flex flex-wrap items-center gap-1.5"><UrgencyPill u={t.urgency} />{t.status === "REOPENED" && <Pill tone="bad" className="text-xs">Reopened</Pill>}{t.status === "FIXED" && <Pill tone="good" className="text-xs">Waiting for tenant</Pill>}</div>
      <Link href={`/maintenance/${t.id}`} className="font-semibold hover:text-accent-foreground">{t.title}</Link>
      <div className="text-sm text-muted-foreground">{t.tenant.name} · {t.property.title}</div>
      <SlaLine t={t} />
      {t.vendor && <div className="text-[13px] text-muted-foreground">{t.vendor.name} ({t.vendor.trade})</div>}
      {(t.status === "OPEN" || t.status === "REOPENED") ? (
        <Button className="mt-1.5" disabled={ack.isPending} onClick={() => ack.mutate()}>Acknowledge</Button>
      ) : (
        <Button asChild variant="outline" className="mt-1.5"><Link href={`/maintenance/${t.id}`}>Open</Link></Button>
      )}
      <ErrorText error={ack.error} />
    </article>
  );
}

function BillCard({ e }: { e: ExpenseDTO }) {
  return (
    <a href={`#bill-${e.id}`} className="flex flex-col gap-1.5 rounded-xl border bg-card px-4 py-3.5 hover:bg-accent/40">
      <div><Pill tone="warn" className="text-xs">Repair bill</Pill></div>
      <div className="font-semibold">{e.description}</div>
      <div className="text-sm text-muted-foreground">{e.tenant.name} · {e.property.title}</div>
      <div className="tabular font-semibold">{formatINR(e.amountPaise)}</div>
      <div className="text-[13px] text-muted-foreground">Review by {new Date(e.reviewDueAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</div>
    </a>
  );
}

function Column({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex min-w-0 flex-col gap-3 rounded-2xl bg-muted p-4">
      <div className="flex items-center justify-between px-1"><h2 className="font-display text-[17px] font-bold">{title}</h2><span className="text-[13px] font-semibold text-muted-foreground">{count}</span></div>
      {count === 0 ? <div className="px-1 py-4 text-center text-sm text-muted-foreground">Nothing here</div> : children}
    </section>
  );
}

function MaintenanceView() {
  const tickets = useTickets();
  const expenses = useExpenses();
  const summary = useQuery({ queryKey: ["tickets", "summary"], queryFn: () => api<MaintenanceSummaryDTO>("/tickets/summary") });
  const [property, setProperty] = useState("");
  const [now] = useState(() => Date.now());
  if (tickets.isLoading) return <PageLoading />;
  const all = (tickets.data?.items ?? []).filter((t) => !property || t.property.id === property);
  const bills = (expenses.data?.items ?? []).filter((e) => !property || e.property.id === property);
  const pending = bills.filter((e) => e.status === "PENDING");
  const newOnes = all.filter((t) => t.status === "OPEN" || t.status === "REOPENED");
  const doing = all.filter((t) => t.status === "ACKNOWLEDGED" || t.status === "SCHEDULED");
  const done = all.filter((t) => t.status === "FIXED" || (t.status === "CONFIRMED" && now - new Date(t.updatedAt).getTime() < 30 * DAY));
  const properties = [...new Map((tickets.data?.items ?? []).map((t) => [t.property.id, t.property.title])).entries()];
  const s = summary.data;
  return (
    <Page>
      <PageTitle
        eyebrow="Maintenance"
        title="Maintenance"
        sub={s ? [`${s.openTickets} open ticket${s.openTickets === 1 ? "" : "s"}`, s.expensesAwaitingReview ? `${s.expensesAwaitingReview} repair bill${s.expensesAwaitingReview > 1 ? "s" : ""} waiting for you` : null, s.medianAckHours !== null ? `Typical first reply ${s.medianAckHours} hours` : null].filter(Boolean).join(" · ") : " "}
        action={properties.length > 1 ? <FormSelect aria-label="Filter by property" value={property} onValueChange={setProperty} options={[{ value: "", label: "All properties" }, ...properties.map(([id, title]) => ({ value: id, label: title }))]} className="w-[240px]" /> : undefined}
      />
      {s && s.breached > 0 && <div role="alert" className="rounded-xl bg-bad-bg px-4 py-3 text-sm font-semibold text-bad-fg">{s.breached} ticket{s.breached > 1 ? "s are" : " is"} past the response time you promised. Tenants can escalate these to HomeLedger.</div>}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] items-start gap-4">
        <Column title="New" count={newOnes.length}>{newOnes.map((t) => <TicketCard key={t.id} t={t} />)}</Column>
        <Column title="In progress" count={doing.length}>{doing.map((t) => <TicketCard key={t.id} t={t} />)}</Column>
        <Column title="Needs your approval" count={pending.length}>{pending.map((e) => <BillCard key={e.id} e={e} />)}</Column>
        <Column title="Done" count={done.length}>{done.map((t) => <TicketCard key={t.id} t={t} />)}</Column>
      </div>
      <div className="flex flex-wrap items-start gap-6">
        <Panel className="min-w-0 flex-[1.4_1_560px] gap-1">
          <PanelTitle sub="Repairs your tenants paid for. Approved amounts come off their next rent, up to the repair credit limit per invoice.">Repair bills</PanelTitle>
          {bills.length ? bills.map((e) => <div key={e.id} id={`bill-${e.id}`}><BillReview e={e} /></div>) : <Empty>No repair bills yet.</Empty>}
        </Panel>
        <Panel className="min-w-0 flex-[1_1_360px] gap-1.5">
          <PanelTitle>Your vendors</PanelTitle>
          <VendorList />
        </Panel>
      </div>
      <ErrorText error={tickets.error ?? expenses.error} />
    </Page>
  );
}

// Signed-in only. The gate sits in the page (not the layout) so Next can render and validate this segment.
export default function Maintenance() {
  return (
    <RequireAuth>
      <MaintenanceView />
    </RequireAuth>
  );
}
