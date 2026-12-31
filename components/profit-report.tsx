"use client";
/** Profit report: rent received against the owner's recorded expenses, per home, per month, with a rough tax view. */
import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { formatINR, fyLabel, OWNER_EXPENSE_CATEGORIES, OWNER_EXPENSE_LABELS, type OwnerProfitReportDTO } from "@/contracts";
import { IndianRupeeIcon, TrendingDownIcon, TrendingUpIcon, WalletIcon } from "lucide-react";
import { ButtonLink, Callout, ErrorText, Loading, Page, PageTitle, Panel, PanelTitle, Row, Stat } from "@/components/common";
import { useProperties } from "@/components/expenses";
import { DownloadButton } from "@/components/trust";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { currentFy } from "@/lib/trust";
import { cn } from "@/lib/utils";

const signed = (p: number) => (p < 0 ? `−${formatINR(-p)}` : formatINR(p));
const monthLabel = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" });

export function ProfitReport({ switcher }: { switcher: ReactNode }) {
  const [fy, setFy] = useState(currentFy());
  const [propertyId, setPropertyId] = useState("");
  const props = useProperties();
  const qs = new URLSearchParams({ fy: String(fy), ...(propertyId ? { propertyId } : {}) }).toString();
  const q = useQuery({ queryKey: ["profit-report", fy, propertyId], queryFn: () => api<OwnerProfitReportDTO>(`/reports/profit?${qs}`) });
  const r = q.data;
  const years = [currentFy(), currentFy() - 1, currentFy() - 2];
  const peak = r ? Math.max(1, ...r.months.map((m) => Math.max(m.incomePaise, m.expensesPaise))) : 1;
  const cats = r ? OWNER_EXPENSE_CATEGORIES.filter((c) => r.totals.byCategory[c]) : [];
  return (
    <Page>
      <PageTitle
        eyebrow="Reports"
        title="Profit report"
        sub="Rent you received against what you spent on your homes, for a financial year (April to March). Income comes from payments recorded in HomeLedger; expenses are the ones you added on the Expenses page."
        action={
          <>
            {switcher}
            <select aria-label="Financial year" value={fy} onChange={(e) => setFy(Number(e.target.value))} className="h-10 rounded-[10px] border bg-card px-3 text-sm">
              {years.map((y) => <option key={y} value={y}>{fyLabel(y)}</option>)}
            </select>
            <select aria-label="Property" value={propertyId} onChange={(e) => setPropertyId(e.target.value)} className="h-10 max-w-[220px] rounded-[10px] border bg-card px-3 text-sm">
              <option value="">All properties</option>
              {props.data?.items.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
            <DownloadButton path={`/reports/profit?${qs}&format=csv`} name={`profit-FY${fy}.csv`}>CSV</DownloadButton>
            <DownloadButton variant="default" path={`/reports/profit?${qs}&format=pdf`} name={`profit-report-FY${fy}.pdf`}>PDF</DownloadButton>
          </>
        }
      />
      <ErrorText error={q.error} />
      {q.isLoading || !r ? (
        <Loading />
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-5">
            <Stat tone={r.totals.profitPaise < 0 ? "bad" : "hl"} icon={r.totals.profitPaise < 0 ? <TrendingDownIcon /> : <TrendingUpIcon />} label={r.totals.profitPaise < 0 ? "Loss" : "Profit"} value={signed(r.totals.profitPaise)} sub={r.fyLabel} />
            <Stat icon={<IndianRupeeIcon />} label="Income" value={formatINR(r.totals.incomePaise)} sub={r.totals.depositDeductionsPaise ? `Incl. ${formatINR(r.totals.depositDeductionsPaise)} deposit kept` : "Rent received"} />
            <Stat icon={<WalletIcon />} label="Expenses" value={formatINR(r.totals.expensesPaise)} sub={<ButtonLink href="/expenses" variant="link" className="h-auto p-0 text-[13px]">Add or edit expenses</ButtonLink>} />
          </div>

          <Panel>
            <PanelTitle sub="Income and expenses each month. Months still to come are left out.">By month</PanelTitle>
            <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-primary" />Income</span>
              <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-amber-500" />Expenses</span>
            </div>
            <div className="grid gap-2">
              {r.months.map((m) => (
                <div key={m.month} className="grid grid-cols-[44px_1fr_110px] items-center gap-3 text-sm" title={`${m.month}: income ${formatINR(m.incomePaise)}, expenses ${formatINR(m.expensesPaise)}`}>
                  <span className="text-muted-foreground">{monthLabel(m.month)}</span>
                  <span className="grid gap-1">
                    <span className="h-2 rounded-full bg-primary" style={{ width: `${(m.incomePaise / peak) * 100}%`, minWidth: m.incomePaise ? 3 : 0 }} />
                    <span className="h-2 rounded-full bg-amber-500" style={{ width: `${(m.expensesPaise / peak) * 100}%`, minWidth: m.expensesPaise ? 3 : 0 }} />
                  </span>
                  <span className={cn("tabular text-right font-semibold", m.profitPaise < 0 && "text-destructive")}>{signed(m.profitPaise)}</span>
                </div>
              ))}
            </div>
          </Panel>

          <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            <Panel>
              <PanelTitle sub={`${r.from} to ${r.to}`}>By property</PanelTitle>
              {r.rows.length ? (
                <Table className="min-w-[560px]">
                  <TableHeader>
                    <TableRow className="text-xs uppercase tracking-[.06em] hover:bg-transparent [&>th]:font-semibold [&>th]:text-muted-foreground">
                      <TableHead>Property</TableHead><TableHead className="text-right">Income</TableHead><TableHead className="text-right">Expenses</TableHead><TableHead className="text-right">Profit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {r.rows.map((x) => (
                      <TableRow key={x.propertyId}>
                        <TableCell className="font-semibold">{x.title}</TableCell>
                        <TableCell className="tabular text-right">{formatINR(x.incomePaise)}</TableCell>
                        <TableCell className="tabular text-right">{formatINR(x.expensesPaise)}</TableCell>
                        <TableCell className={cn("tabular text-right font-semibold", x.profitPaise < 0 && "text-destructive")}>{signed(x.profitPaise)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow>
                      <TableCell className="font-semibold">Total</TableCell>
                      <TableCell className="tabular text-right">{formatINR(r.totals.incomePaise)}</TableCell>
                      <TableCell className="tabular text-right">{formatINR(r.totals.expensesPaise)}</TableCell>
                      <TableCell className={cn("tabular text-right font-semibold", r.totals.profitPaise < 0 && "text-destructive")}>{signed(r.totals.profitPaise)}</TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              ) : (
                <Callout tone="muted">No properties yet.</Callout>
              )}
              {cats.length > 0 && (
                <div className="mt-2 border-t pt-3">
                  <div className="mb-1 text-sm font-semibold">Expenses by type</div>
                  {cats.map((c) => <Row key={c} k={OWNER_EXPENSE_LABELS[c]} v={formatINR(r.totals.byCategory[c] ?? 0)} />)}
                </div>
              )}
            </Panel>
            <Panel>
              <PanelTitle sub="A rough guide for a let-out home in your ITR. Check with your CA.">Income from house property</PanelTitle>
              <Row k="Rent received" v={formatINR(r.taxView.rentReceivedPaise)} />
              <Row k="Less property tax paid" v={`−${formatINR(r.taxView.propertyTaxPaise)}`} />
              <Row k="Net annual value" v={formatINR(r.taxView.netAnnualValuePaise)} strong />
              <Row k="Less 30% standard deduction" v={`−${formatINR(r.taxView.standardDeductionPaise)}`} />
              <Row k="Less home loan interest" v={`−${formatINR(r.taxView.loanInterestPaise)}`} />
              <Row k="Income from house property" v={signed(r.taxView.incomeFromHousePropertyPaise)} strong />
              <p className="text-xs text-muted-foreground">The 30% deduction covers repairs and upkeep, so other costs don&apos;t lower this figure. Loss set-off limits and co-ownership shares are not applied. Not tax advice.</p>
            </Panel>
          </div>
        </>
      )}
    </Page>
  );
}
