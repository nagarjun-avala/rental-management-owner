"use client";
import { Button, Callout, Card, Page, PageTitle, Pill, SampleTag } from "@/components/ui";
import { DEMO_BOARD, DEMO_VENDORS } from "@/lib/demo";

export default function Maintenance() {
  return (
    <Page>
      <PageTitle
        title="Maintenance"
        sub="3 open tickets · 1 repair bill waiting for you · Average first reply 6 hours"
        action={<><SampleTag phase={3} /><Button disabled title="Arrives in Phase 3">Create a ticket</Button></>}
      />
      <Callout tone="muted">Tickets, vendors and tenant-paid repair approvals arrive in Phase 3. This board shows sample data.</Callout>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,270px),1fr))] items-start gap-4">
        {DEMO_BOARD.map((c) => (
          <section key={c.title} aria-label={c.title} className="flex min-w-0 flex-col gap-3 rounded-2xl bg-surface2 p-4">
            <div className="flex items-center justify-between px-1"><h2 className="font-display text-[17px] font-bold">{c.title}</h2><span className="text-[13px] font-semibold text-muted">{c.cards.length}</span></div>
            {c.cards.map((k) => (
              <article key={k.title} className="flex flex-col gap-1.5 rounded-xl border border-line bg-surface px-4 py-3.5">
                <div><Pill tone={k.tone} className="text-xs">{k.tag}</Pill></div>
                <div className="font-semibold">{k.title}</div>
                <div className="text-sm text-muted">{k.meta}</div>
                <div className="text-[13px] text-muted">{k.foot}</div>
                <Button variant={k.primary ? "primary" : "secondary"} className="mt-1.5" disabled>{k.action}</Button>
              </article>
            ))}
          </section>
        ))}
      </div>
      <div className="flex flex-wrap items-stretch gap-6">
        <Card className="flex-[1.2_1_560px] gap-3.5">
          <h2 className="font-display text-xl font-bold">Review a tenant&apos;s repair bill</h2>
          <div className="flex flex-wrap gap-5">
            <div className="flex h-[150px] min-w-0 flex-[1_1_220px] items-center justify-center rounded-xl bg-surface2 p-3 text-center text-sm text-muted">Bill photo<br />drain-pipe-bill.jpg</div>
            <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-1.5">
              <div className="font-semibold">Washing machine drain pipe</div>
              <div className="text-sm text-muted">Karthik S · Green Arcade 2C · Paid 30 Nov to Anand Hardware</div>
              <div className="tabular font-display text-[30px] font-bold">₹850</div>
              <div className="text-sm text-muted">If approved, it comes off the next rent. Credit used so far on this lease: ₹0 of ₹6,750.</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button disabled>Approve ₹850</Button>
            <Button variant="secondary" disabled>Approve a different amount</Button>
            <Button variant="secondary" disabled>Dispute</Button>
          </div>
          <div className="text-[13px] text-muted">Reply within 7 days. Late replies count against your Expense reimbursement score.</div>
        </Card>
        <Card className="flex-[1_1_360px] gap-1.5">
          <h2 className="mb-2 font-display text-xl font-bold">Your vendors</h2>
          {DEMO_VENDORS.map((v) => (
            <div key={v.name} className="flex items-center justify-between gap-3 border-t border-line py-3">
              <div className="min-w-0"><div className="font-semibold">{v.name}</div><div className="text-sm text-muted">{v.trade} · {v.jobs}</div></div>
              <Button variant="secondary" disabled>Assign</Button>
            </div>
          ))}
        </Card>
      </div>
    </Page>
  );
}
