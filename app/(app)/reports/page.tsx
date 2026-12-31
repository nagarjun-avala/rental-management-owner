"use client";
import { useState, type ReactNode } from "react";
import { ProfitReport } from "@/components/profit-report";
import { useQuery } from "@tanstack/react-query";
import { formatINR, fyLabel, type OwnerIncomeReportDTO } from "@/contracts";
import { Callout, ErrorText, Segmented, Loading, Page, PageTitle, Panel, PanelTitle, Stat } from "@/components/common";
import { DownloadButton } from "@/components/trust";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { RequireAuth } from "@/lib/auth";
import { currentFy } from "@/lib/trust";
import { CalendarIcon, IndianRupeeIcon, ReceiptIcon, WalletIcon } from "lucide-react";

/** Phase 5: the owner's income statement per property and financial year, as a table, CSV or PDF. */
function IncomeStatement({ switcher }: { switcher: ReactNode }) {
  const [fy, setFy] = useState(currentFy());
  const [propertyId, setPropertyId] = useState("");
  const props = useQuery({ queryKey: ["properties"], queryFn: () => api<{ items: { id: string; title: string }[] }>("/properties") });
  const qs = new URLSearchParams({ fy: String(fy), ...(propertyId ? { propertyId } : {}) }).toString();
  const q = useQuery({ queryKey: ["income-report", fy, propertyId], queryFn: () => api<OwnerIncomeReportDTO>(`/reports/income?${qs}`) });
  const r = q.data;
  const years = [currentFy(), currentFy() - 1, currentFy() - 2];
  return (
    <Page>
      <PageTitle
        eyebrow="Reports"
        title="Income statement"
        sub="Rent billed and received per property for a financial year (April to March), with repair credits, late fees, deposit deductions and vacant days (counted from the day you added each home). Handy for your ITR and your CA."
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
            <DownloadButton path={`/reports/income?${qs}&format=csv`} name={`income-FY${fy}.csv`}>CSV</DownloadButton>
            <DownloadButton variant="default" path={`/reports/income?${qs}&format=pdf`} name={`income-statement-FY${fy}.pdf`}>PDF</DownloadButton>
          </>
        }
      />
      <ErrorText error={q.error} />
      {q.isLoading || !r ? (
        <Loading />
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-5">
            <Stat tone="hl" icon={<IndianRupeeIcon />} label="Received" value={formatINR(r.totals.receivedPaise)} sub={r.fyLabel} />
            <Stat icon={<ReceiptIcon />} label="Billed" value={formatINR(r.totals.rentBilledPaise + r.totals.maintenanceBilledPaise + r.totals.utilitiesBilledPaise + r.totals.lateFeesPaise)} sub={`Rent ${formatINR(r.totals.rentBilledPaise)}`} />
            <Stat tone={r.totals.outstandingPaise ? "bad" : undefined} icon={<WalletIcon />} label="Outstanding" value={formatINR(r.totals.outstandingPaise)} sub="Unpaid invoices this year" />
            <Stat icon={<CalendarIcon />} label="Vacant days" value={String(r.totals.vacantDays)} sub={`${r.totals.occupiedDays} let days so far`} />
          </div>
          <Panel>
            <PanelTitle sub={`${r.from} to ${r.to}. Deposits are not income and are left out.`}>By property</PanelTitle>
            {r.rows.length ? (
              <Table className="min-w-[960px]">
                <TableHeader>
                  <TableRow className="text-xs uppercase tracking-[.06em] hover:bg-transparent [&>th]:font-semibold [&>th]:text-muted-foreground">
                    <TableHead>Property</TableHead><TableHead className="text-right">Rent billed</TableHead><TableHead className="text-right">Maintenance</TableHead><TableHead className="text-right">Utility bills</TableHead><TableHead className="text-right">Late fees</TableHead>
                    <TableHead className="text-right">Received</TableHead><TableHead className="text-right">Repair credits</TableHead><TableHead className="text-right">Deposit kept</TableHead><TableHead className="text-right">Outstanding</TableHead><TableHead className="text-right">Let / vacant days</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {r.rows.map((x) => (
                    <TableRow key={x.propertyId}>
                      <TableCell className="font-semibold">{x.title}</TableCell>
                      <TableCell className="tabular text-right">{formatINR(x.rentBilledPaise)}</TableCell>
                      <TableCell className="tabular text-right">{formatINR(x.maintenanceBilledPaise)}</TableCell>
                      <TableCell className="tabular text-right">{formatINR(x.utilitiesBilledPaise)}</TableCell>
                      <TableCell className="tabular text-right">{formatINR(x.lateFeesPaise)}</TableCell>
                      <TableCell className="tabular text-right font-semibold">{formatINR(x.receivedPaise)}</TableCell>
                      <TableCell className="tabular text-right">{formatINR(x.creditsPaise)}</TableCell>
                      <TableCell className="tabular text-right">{formatINR(x.depositDeductionsPaise)}</TableCell>
                      <TableCell className="tabular text-right">{formatINR(x.outstandingPaise)}</TableCell>
                      <TableCell className="tabular text-right">{x.occupiedDays} / {x.vacantDays}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell className="font-semibold">Total</TableCell>
                    <TableCell className="tabular text-right">{formatINR(r.totals.rentBilledPaise)}</TableCell>
                    <TableCell className="tabular text-right">{formatINR(r.totals.maintenanceBilledPaise)}</TableCell>
                    <TableCell className="tabular text-right">{formatINR(r.totals.utilitiesBilledPaise)}</TableCell>
                    <TableCell className="tabular text-right">{formatINR(r.totals.lateFeesPaise)}</TableCell>
                    <TableCell className="tabular text-right font-semibold">{formatINR(r.totals.receivedPaise)}</TableCell>
                    <TableCell className="tabular text-right">{formatINR(r.totals.creditsPaise)}</TableCell>
                    <TableCell className="tabular text-right">{formatINR(r.totals.depositDeductionsPaise)}</TableCell>
                    <TableCell className="tabular text-right">{formatINR(r.totals.outstandingPaise)}</TableCell>
                    <TableCell className="tabular text-right">{r.totals.occupiedDays} / {r.totals.vacantDays}</TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            ) : (
              <Callout tone="muted">No properties yet.</Callout>
            )}
          </Panel>
          <Callout tone="muted">Your tenants download monthly rent receipts and an annual rent statement for HRA from their app. Your verified PAN prints on them when the yearly rent is over ₹1 lakh. Not tax advice.</Callout>
        </>
      )}
    </Page>
  );
}

type View = "profit" | "income";
function Reports() {
  const [view, setView] = useState<View>("profit");
  const switcher = (
    <Segmented<View> label="Report" value={view} onChange={setView} className="h-10" options={[{ value: "profit", label: "Profit" }, { value: "income", label: "Income statement" }]} />
  );
  return view === "profit" ? <ProfitReport switcher={switcher} /> : <IncomeStatement switcher={switcher} />;
}

export default function Page_() {
  return (
    <RequireAuth>
      <Reports />
    </RequireAuth>
  );
}
