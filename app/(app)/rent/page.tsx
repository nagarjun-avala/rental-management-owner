"use client";
import { useState } from "react";
import { formatINR } from "@/contracts";
import { Button, Card, Page, PageTitle, Pill, SampleTag, cx } from "@/components/ui";
import { DEMO_INVOICES, DEMO_RENT_RULES } from "@/lib/demo";
import { useLeases } from "@/lib/queries";

export default function Rent() {
  const leases = useLeases();
  const active = (leases.data?.items ?? []).filter((l) => l.status === "ACTIVE" || l.status === "NOTICE");
  const roll = active.reduce((s, l) => s + l.rentPaise + l.maintenancePaise, 0);
  const [tab, setTab] = useState("All");
  const tabs = [["All", DEMO_INVOICES.length], ["Paid", 3], ["Due", 1], ["Overdue", 1]] as const;
  const rows = DEMO_INVOICES.filter((r) => tab === "All" || (tab === "Paid" ? r.tone === "good" : tab === "Due" ? r.tone === "info" : r.tone === "bad"));
  const month = new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  return (
    <Page>
      <PageTitle
        title="Rent collection"
        sub={`${month} · Invoices, reminders and payouts arrive in Phase 2`}
        action={<><SampleTag phase={2} /><Button variant="secondary" disabled title="Arrives in Phase 2">Export statement</Button></>}
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-4">
        <div className="min-w-0 rounded-[14px] border border-line bg-surface px-5 py-[18px]">
          <div className="text-xs font-semibold uppercase tracking-[.1em] text-muted">Rent roll from your leases</div>
          <div className="tabular mt-1.5 font-display text-[30px] font-bold leading-tight">{formatINR(roll)}</div>
          <div className="text-sm text-muted">{active.length} active {active.length === 1 ? "lease" : "leases"} · real</div>
        </div>
        {[["Collected", "₹93,000", "3 paid", "text-tintfg"], ["Still to come", "₹28,500", "Due 5 Dec", "text-bluefg"], ["Overdue", "₹48,000", "Sunrise Villas 7, 2 days late", "text-redfg"]].map(([l, v, s, c]) => (
          <div key={l} className="min-w-0 rounded-[14px] border border-line bg-surface px-5 py-[18px]">
            <div className="text-xs font-semibold uppercase tracking-[.1em] text-muted">{l}</div>
            <div className={cx("tabular mt-1.5 font-display text-[30px] font-bold leading-tight", c)}>{v}</div>
            <div className="text-sm text-muted">{s} · sample</div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-start gap-6">
        <Card className="flex-[1.6_1_640px]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold">Invoices</h2>
            <div role="group" aria-label="Filter invoices" className="flex flex-wrap gap-1.5">
              {tabs.map(([t, n]) => (
                <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={cx("min-h-11 rounded-[10px] border px-3.5 font-semibold", tab === t ? "border-primary bg-tint text-tintfg" : "border-line bg-surface")}>
                  {t} {n}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-[.08em] text-muted">
                  <th className="py-2 font-semibold">Invoice</th><th className="px-2 py-2 font-semibold">Tenant</th><th className="px-2 py-2 font-semibold">Due</th>
                  <th className="px-2 py-2 text-right font-semibold">Amount</th><th className="py-2 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.no} className="border-t border-line">
                    <td className="py-3.5"><div className="font-semibold">{r.no}</div><div className="text-[13px] text-muted">{r.prop}</div></td>
                    <td className="px-2 py-3.5">{r.tenant}</td>
                    <td className="whitespace-nowrap px-2 py-3.5">{r.due}</td>
                    <td className="tabular whitespace-nowrap px-2 py-3.5 text-right">{r.amount}<div className="text-xs text-muted">{r.note}</div></td>
                    <td className="whitespace-nowrap py-3.5 text-right"><Pill tone={r.tone}>{r.status}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-6">
          <Card className="gap-1.5">
            <h2 className="mb-2 font-display text-xl font-bold">Rules for all properties</h2>
            {DEMO_RENT_RULES.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-t border-line py-3"><span className="text-muted">{k}</span><span className="text-right font-semibold">{v}</span></div>
            ))}
            <Button variant="secondary" className="mt-2" disabled title="Arrives in Phase 2">Edit rules</Button>
          </Card>
          <section className="flex flex-col gap-1.5 rounded-2xl bg-tint px-7 py-6 text-tintfg">
            <h2 className="font-display text-lg font-bold">Next payout</h2>
            <div className="tabular font-display text-[32px] font-bold">₹93,000</div>
            <div className="text-sm">Sample. Collected rent will go to your verified bank account.</div>
          </section>
        </div>
      </div>
    </Page>
  );
}
