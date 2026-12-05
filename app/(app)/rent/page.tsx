"use client";
import { useState } from "react";
import { formatINR } from "@/contracts";
import { Panel, Page, PageTitle, Pill, SampleTag } from "@/components/common";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DEMO_INVOICES, DEMO_RENT_RULES } from "@/lib/demo";
import { useLeases } from "@/lib/queries";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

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
        action={<><SampleTag phase={2} /><Button variant="outline" disabled title="Arrives in Phase 2">Export statement</Button></>}
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-4">
        <div className="min-w-0 rounded-[14px] border bg-card px-5 py-[18px]">
          <div className="text-xs font-semibold uppercase tracking-[.1em] text-muted-foreground">Rent roll from your leases</div>
          <div className="tabular mt-1.5 font-display text-[30px] font-bold leading-tight">{formatINR(roll)}</div>
          <div className="text-sm text-muted-foreground">{active.length} active {active.length === 1 ? "lease" : "leases"} · real</div>
        </div>
        {[["Collected", "₹93,000", "3 paid", "text-accent-foreground"], ["Still to come", "₹28,500", "Due 5 Dec", "text-info-fg"], ["Overdue", "₹48,000", "Sunrise Villas 7, 2 days late", "text-bad-fg"]].map(([l, v, s, c]) => (
          <div key={l} className="min-w-0 rounded-[14px] border bg-card px-5 py-[18px]">
            <div className="text-xs font-semibold uppercase tracking-[.1em] text-muted-foreground">{l}</div>
            <div className={cn("tabular mt-1.5 font-display text-[30px] font-bold leading-tight", c)}>{v}</div>
            <div className="text-sm text-muted-foreground">{s} · sample</div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-start gap-6">
        <Panel className="flex-[1.6_1_640px]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold">Invoices</h2>
            <ToggleGroup type="single" value={tab} onValueChange={(v) => v && setTab(v as typeof tab)} spacing={1.5} aria-label="Filter invoices" className="flex-wrap">
              {tabs.map(([t, n]) => (
                <ToggleGroupItem key={t} value={t} variant="outline" className="h-11 rounded-[10px] bg-card px-3.5 text-[15px] font-semibold shadow-none hover:bg-muted hover:text-foreground data-[state=on]:border-primary data-[state=on]:bg-accent data-[state=on]:text-accent-foreground">
                  {t} {n}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          <Table className="w-full min-w-[600px]">
              <TableHeader>
                <TableRow className="text-xs uppercase tracking-[.08em] hover:bg-transparent [&>th]:text-muted-foreground">
                  <TableHead className="py-2 font-semibold px-0">Invoice</TableHead><TableHead className="px-2 py-2 font-semibold">Tenant</TableHead><TableHead className="px-2 py-2 font-semibold">Due</TableHead>
                  <TableHead className="px-2 py-2 text-right font-semibold">Amount</TableHead><TableHead className="py-2 text-right font-semibold px-0">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.no}>
                    <TableCell className="py-3.5 px-0 whitespace-normal"><div className="font-semibold">{r.no}</div><div className="text-[13px] text-muted-foreground">{r.prop}</div></TableCell>
                    <TableCell className="px-2 py-3.5 whitespace-normal">{r.tenant}</TableCell>
                    <TableCell className="whitespace-nowrap px-2 py-3.5">{r.due}</TableCell>
                    <TableCell className="tabular whitespace-nowrap px-2 py-3.5 text-right">{r.amount}<div className="text-xs text-muted-foreground">{r.note}</div></TableCell>
                    <TableCell className="whitespace-nowrap py-3.5 text-right px-0"><Pill tone={r.tone}>{r.status}</Pill></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
        </Panel>
        <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-6">
          <Panel className="gap-1.5">
            <h2 className="mb-2 font-display text-xl font-bold">Rules for all properties</h2>
            {DEMO_RENT_RULES.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-t py-3"><span className="text-muted-foreground">{k}</span><span className="text-right font-semibold">{v}</span></div>
            ))}
            <Button variant="outline" className="mt-2" disabled title="Arrives in Phase 2">Edit rules</Button>
          </Panel>
          <section className="flex flex-col gap-1.5 rounded-2xl bg-accent px-7 py-6 text-accent-foreground">
            <h2 className="font-display text-lg font-bold">Next payout</h2>
            <div className="tabular font-display text-[32px] font-bold">₹93,000</div>
            <div className="text-sm">Sample. Collected rent will go to your verified bank account.</div>
          </section>
        </div>
      </div>
    </Page>
  );
}
