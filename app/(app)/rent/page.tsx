"use client";
import { RequireAuth } from "@/lib/auth";
import { useState } from "react";
import { billingLabel, formatINR, lateFeeTermsText, type InvoiceFilter, type LeaseDTO } from "@/contracts";
import { BellIcon, FileTextIcon, LandmarkIcon, WalletIcon } from "lucide-react";
import { Callout, Empty, Loading, Page, PageTitle, Panel, Pill, Stat } from "@/components/common";
import { ConfirmPaymentButton, fmtShort, InvoicePill, paymentNote, PayoutAccountPanel, periodLabel, ReasonDialog, RecordPaymentDialog, RentUpiPanel, ViewProofButton } from "@/components/billing";
import { Button } from "@/components/ui/button";
import { useInvoices, useLeases, useRentSummary } from "@/lib/queries";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { isUpcoming } from "@/lib/leases";
import { AddBillDialog, takesBills, UtilityBillsPanel } from "@/components/utility-bills";

const TABS: [InvoiceFilter, string][] = [["ALL", "All"], ["OPEN", "Unpaid"], ["OVERDUE", "Overdue"], ["PAID", "Paid"], ["VOID", "Void"]];
const bps = (n: number) => `${(n / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}%`;

function Rules({ l }: { l: LeaseDTO }) {
  return (
    <div className="border-t py-3">
      <div className="mb-1.5 font-semibold">{l.property.title}</div>
      {[
        ["Rent due", `Day ${l.rentDueDay} of each month`],
        ["Late fee", lateFeeTermsText(l)],
        ["Yearly increase", l.escalationBps ? bps(l.escalationBps) : "None"],
        ["Repair credit limit", `${bps(l.repairCreditCapBps)} of one month`],
      ].map(([k, v]) => (
        <div key={k} className="flex justify-between gap-3 py-1 text-sm"><span className="text-muted-foreground">{k}</span><span className="text-right font-semibold">{v}</span></div>
      ))}
    </div>
  );
}

function RentView() {
  const leases = useLeases();
  const active = (leases.data?.items ?? []).filter((l) => (l.status === "ACTIVE" || l.status === "NOTICE") && !isUpcoming(l));
  const roll = active.reduce((s, l) => s + l.rentPaise + l.maintenancePaise, 0);
  const [tab, setTab] = useState<InvoiceFilter>("ALL");
  const invoices = useInvoices(tab);
  const summary = useRentSummary();
  // Payments waiting for confirmation sit on open invoices. On the "All" tab the list
  // already holds every open invoice (unless it was cut at the page size), so reuse it
  // instead of firing a second /invoices request. On "Unpaid" the query key is the same
  // as the tab's, so React Query shares one request.
  const allLoaded = tab === "ALL" && (!invoices.data || invoices.data.total <= invoices.data.items.length);
  const pendingQ = useInvoices("OPEN", undefined, { enabled: !allLoaded });
  const openItems = allLoaded
    ? (invoices.data?.items ?? []).filter((i) => i.status === "ISSUED" || i.status === "PARTLY_PAID")
    : (pendingQ.data?.items ?? []);
  const toConfirm = openItems.flatMap((i) => i.payments.filter((p) => p.status === "PENDING_CONFIRMATION").map((p) => ({ p, i })));
  const month = new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  const s = summary.data;
  const counts = invoices.data?.counts;

  return (
    <Page>
      <PageTitle eyebrow="Rent" title="Rent collection" sub={`${month} · Invoices go out a week before rent is due`} />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-5">
        <Stat tone="hl" icon={<FileTextIcon />} label={`Billed for ${month.split(" ")[0]}`} value={s ? formatINR(s.billedPaise) : "—"} sub={`Rent roll ${formatINR(roll)} · ${active.length} active ${active.length === 1 ? "lease" : "leases"}`} />
        <Stat icon={<WalletIcon />} label="Collected" value={s ? formatINR(s.collectedPaise) : "—"} sub={s ? `Still to come ${formatINR(s.duePaise)}` : " "} />
        <Stat tone={s?.overduePaise ? "bad" : undefined} icon={<BellIcon />} label="Overdue" value={s ? formatINR(s.overduePaise) : "—"} sub={s ? `${s.overdueCount} ${s.overdueCount === 1 ? "invoice" : "invoices"} past due` : " "} />
        <Stat icon={<LandmarkIcon />} label="Received this month" value={s ? formatINR(s.receivedThisMonthPaise) : "—"} sub={s?.pendingConfirmationCount ? `${s.pendingConfirmationCount} waiting for your confirmation` : "Online and confirmed payments"} />
      </div>

      {toConfirm.length > 0 && (
        <Panel className="gap-2 border-primary shadow-[0_0_0_1px_var(--primary)]">
          <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">Waiting for you: did you receive these?</h2>
          <p className="text-sm text-muted-foreground">Your tenants say they paid you directly. Check the receipt and that the money (and UTR) shows in your bank or UPI app, then confirm so the invoice is marked paid.</p>
          {toConfirm.map(({ p, i }) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 border-t py-3">
              <div className="min-w-0">
                <div className="font-semibold">{i.tenant.name} · {formatINR(p.amountPaise)}{p.method ? ` by ${billingLabel(p.method)}` : ""}</div>
                <div className="text-sm text-muted-foreground">{periodLabel(i)} · {i.property.title} · paid {p.paidAt ? fmtShort(p.paidAt) : ""}{p.reference ? ` · ${p.method === "UPI" ? "UTR" : "ref"} ${p.reference}` : ""}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <ViewProofButton payment={p} />
                <ConfirmPaymentButton payment={p} />
                <ReasonDialog
                  title="Didn't receive it?"
                  description={`${i.tenant.name} will see your reason and can record it again.`}
                  path={`/payments/${p.id}/reject`}
                  confirmLabel="Mark as not received"
                  placeholder="e.g. No UPI credit with this reference on that date"
                  trigger={<Button size="sm" variant="outline">Not received</Button>}
                />
              </div>
            </div>
          ))}
        </Panel>
      )}

      <div className="flex flex-wrap items-start gap-6">
        <Panel className="flex-[1.6_1_640px]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">Invoices</h2>
            <ToggleGroup type="single" value={tab} onValueChange={(v) => v && setTab(v as InvoiceFilter)} spacing={0.5} aria-label="Filter invoices" className="flex-wrap rounded-[10px] bg-muted p-1">
              {TABS.map(([t, l]) => (
                <ToggleGroupItem key={t} value={t} className="h-8 rounded-[7px] border-0 bg-transparent px-3.5 text-sm font-semibold text-muted-foreground shadow-none hover:bg-transparent hover:text-foreground data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-[0_1px_3px_rgba(13,18,48,.1)] dark:data-[state=on]:bg-[#2a3170]">
                  {l} {counts ? counts[t] : ""}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          {invoices.isLoading ? (
            <Loading />
          ) : invoices.data?.items.length ? (
            <Table className="w-full min-w-[640px]">
              <TableHeader>
                <TableRow className="text-xs uppercase tracking-[.08em] hover:bg-transparent [&>th]:text-muted-foreground">
                  <TableHead className="font-semibold">Invoice</TableHead><TableHead className="font-semibold">Tenant</TableHead><TableHead className="font-semibold">Due</TableHead>
                  <TableHead className="text-right font-semibold">Amount</TableHead><TableHead className="text-right font-semibold">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.data.items.map((r) => {
                  const good = r.payments.filter((p) => p.status === "CAPTURED" || p.status === "CONFIRMED");
                  const open = r.status === "ISSUED" || r.status === "PARTLY_PAID";
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="whitespace-normal"><div className="font-semibold">{r.number}</div><div className="text-[13px] text-muted-foreground">{periodLabel(r)} · {r.property.title}</div></TableCell>
                      <TableCell className="whitespace-normal">{r.tenant.name}</TableCell>
                      <TableCell className="whitespace-nowrap">{fmtShort(r.dueDate)}</TableCell>
                      <TableCell className="tabular whitespace-nowrap text-right">
                        {formatINR(r.totalPaise)}
                        <div className="text-xs text-muted-foreground">
                          {r.status === "VOID" ? r.voidReason : good.length ? good.map(paymentNote).join("; ") : r.utilitiesPaise ? `incl. ${formatINR(r.utilitiesPaise)} bills` : r.lateFeePaise ? `incl. ${formatINR(r.lateFeePaise)} late fee` : r.billedDays < r.monthDays ? `${r.billedDays} of ${r.monthDays} days` : ""}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-col items-end gap-1.5">
                          <InvoicePill i={r} />
                          {open && (
                            <div className="flex max-w-[170px] flex-wrap justify-end gap-x-2 gap-y-1">
                              <RecordPaymentDialog invoice={r} trigger={<Button variant="link" size="sm" className="h-auto p-0 text-xs">Record payment</Button>} />
                              {takesBills(r) && <AddBillDialog leases={active} invoice={r} trigger={<Button variant="link" size="sm" className="h-auto p-0 text-xs">Add bill</Button>} />}
                              {r.status === "ISSUED" && r.paidPaise === 0 && r.pendingPaise === 0 && (
                                <ReasonDialog
                                  title={`Void ${r.number}?`}
                                  description={`${r.tenant.name} won't owe ${formatINR(r.totalPaise)} for ${periodLabel(r).toLowerCase()}. This can't be undone.`}
                                  path={`/invoices/${r.id}/void`}
                                  confirmLabel="Void invoice"
                                  placeholder="e.g. Rent waived for the month of repairs"
                                  trigger={<Button variant="link" size="sm" className="h-auto p-0 text-xs text-muted-foreground">Void</Button>}
                                />
                              )}
                            </div>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <Empty>{active.length ? "No invoices in this view." : "Invoices start once a tenant accepts a lease."}</Empty>
          )}
        </Panel>
        <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-6">
          <UtilityBillsPanel leases={active} />
          <RentUpiPanel />
          <PayoutAccountPanel />
          <Panel className="gap-0">
            <h2 className="mb-1 font-display text-[16.5px] font-bold tracking-[-.02em]">Rent rules</h2>
            <p className="pb-2 text-sm text-muted-foreground">From each lease. They change only with a new lease.</p>
            {active.length ? active.map((l) => <Rules key={l.id} l={l} />) : <Empty>No active leases.</Empty>}
          </Panel>
          {s && s.receivedThisMonthPaise > 0 && (
            <Callout>You received {formatINR(s.receivedThisMonthPaise)} this month, online and direct.</Callout>
          )}
          {s && s.pendingConfirmationCount > 0 && <Pill tone="warn">{s.pendingConfirmationCount} waiting for your confirmation</Pill>}
        </div>
      </div>
    </Page>
  );
}

// Signed-in only. The gate sits in the page (not the layout) so Next can render and validate this segment.
export default function Rent() {
  return (
    <RequireAuth>
      <RentView />
    </RequireAuth>
  );
}
