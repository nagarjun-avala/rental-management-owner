"use client";
import { RequireAuth } from "@/lib/auth";
import { Callout, Panel, Page, PageTitle, Pill, SampleTag } from "@/components/common";
import { Button } from "@/components/ui/button";
import { DEMO_BOARD, DEMO_VENDORS } from "@/lib/demo";

function MaintenanceView() {
  return (
    <Page>
      <PageTitle
        eyebrow="Maintenance"
        title="Maintenance"
        sub="3 open tickets · 1 repair bill waiting for you · Average first reply 6 hours"
        action={<><SampleTag phase={3} /><Button disabled title="Arrives in Phase 3">Create a ticket</Button></>}
      />
      <Callout tone="muted">Tickets, vendors and tenant-paid repair approvals arrive in Phase 3. This board shows sample data.</Callout>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,270px),1fr))] items-start gap-4">
        {DEMO_BOARD.map((c) => (
          <section key={c.title} aria-label={c.title} className="flex min-w-0 flex-col gap-3 rounded-2xl bg-muted p-4">
            <div className="flex items-center justify-between px-1"><h2 className="font-display text-[17px] font-bold">{c.title}</h2><span className="text-[13px] font-semibold text-muted-foreground">{c.cards.length}</span></div>
            {c.cards.map((k) => (
              <article key={k.title} className="flex flex-col gap-1.5 rounded-xl border bg-card px-4 py-3.5">
                <div><Pill tone={k.tone} className="text-xs">{k.tag}</Pill></div>
                <div className="font-semibold">{k.title}</div>
                <div className="text-sm text-muted-foreground">{k.meta}</div>
                <div className="text-[13px] text-muted-foreground">{k.foot}</div>
                <Button variant={k.primary ? "default" : "outline"} className="mt-1.5" disabled>{k.action}</Button>
              </article>
            ))}
          </section>
        ))}
      </div>
      <div className="flex flex-wrap items-stretch gap-6">
        <Panel className="flex-[1.2_1_560px] gap-3.5">
          <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">Review a tenant&apos;s repair bill</h2>
          <div className="flex flex-wrap gap-5">
            <div className="flex h-[150px] min-w-0 flex-[1_1_220px] items-center justify-center rounded-xl bg-muted p-3 text-center text-sm text-muted-foreground">Bill photo<br />drain-pipe-bill.jpg</div>
            <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-1.5">
              <div className="font-semibold">Washing machine drain pipe</div>
              <div className="text-sm text-muted-foreground">Karthik S · Green Arcade 2C · Paid 30 Nov to Anand Hardware</div>
              <div className="tabular font-display text-[30px] font-bold">₹850</div>
              <div className="text-sm text-muted-foreground">If approved, it comes off the next rent. Credit used so far on this lease: ₹0 of ₹6,750.</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button disabled>Approve ₹850</Button>
            <Button variant="outline" disabled>Approve a different amount</Button>
            <Button variant="outline" disabled>Dispute</Button>
          </div>
          <div className="text-[13px] text-muted-foreground">Reply within 7 days. Late replies count against your Expense reimbursement score.</div>
        </Panel>
        <Panel className="flex-[1_1_360px] gap-1.5">
          <h2 className="mb-2 font-display text-[16.5px] font-bold tracking-[-.02em]">Your vendors</h2>
          {DEMO_VENDORS.map((v) => (
            <div key={v.name} className="flex items-center justify-between gap-3 border-t py-3">
              <div className="min-w-0"><div className="font-semibold">{v.name}</div><div className="text-sm text-muted-foreground">{v.trade} · {v.jobs}</div></div>
              <Button variant="outline" disabled>Assign</Button>
            </div>
          ))}
        </Panel>
      </div>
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
