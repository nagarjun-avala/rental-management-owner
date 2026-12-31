"use client";
import { useState } from "react";
import { formatINR, fyLabel, OWNER_EXPENSE_CATEGORIES, OWNER_EXPENSE_LABELS } from "@/contracts";
import { BarChart3Icon, PencilIcon, ReceiptIcon, WalletIcon } from "lucide-react";
import { ButtonLink, Callout, Empty, ErrorText, Loading, Page, PageTitle, Panel, PanelTitle, Stat } from "@/components/common";
import { DeleteExpenseButton, ExpenseDialog, useOwnerExpenses, useProperties } from "@/components/expenses";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RequireAuth } from "@/lib/auth";
import { currentFy } from "@/lib/trust";

const day = (s: string) => new Date(`${s}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const selectCls = "h-10 max-w-[220px] rounded-[10px] border bg-card px-3 text-sm";

/** The owner's own costs per home: property tax, society fees, repairs, insurance, loan interest... */
function Expenses() {
  const [fy, setFy] = useState(currentFy());
  const [propertyId, setPropertyId] = useState("");
  const [category, setCategory] = useState("");
  const props = useProperties();
  const q = useOwnerExpenses(fy, propertyId || undefined, category || undefined);
  const r = q.data;
  const properties = props.data?.items ?? [];
  const years = [currentFy(), currentFy() - 1, currentFy() - 2];
  const top = r ? OWNER_EXPENSE_CATEGORIES.filter((c) => r.byCategory[c]).sort((a, b) => (r.byCategory[b] ?? 0) - (r.byCategory[a] ?? 0)) : [];
  return (
    <Page>
      <PageTitle
        eyebrow="Expenses"
        title="Home expenses"
        sub="Record what you spend on each home: property tax, society fees, repairs, insurance, home loan interest and more. Only you see these. They go into your profit report."
        action={
          <>
            <select aria-label="Financial year" value={fy} onChange={(e) => setFy(Number(e.target.value))} className={selectCls}>
              {years.map((y) => <option key={y} value={y}>{fyLabel(y)}</option>)}
            </select>
            <select aria-label="Property" value={propertyId} onChange={(e) => setPropertyId(e.target.value)} className={selectCls}>
              <option value="">All properties</option>
              {properties.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
            <select aria-label="Type" value={category} onChange={(e) => setCategory(e.target.value)} className={selectCls}>
              <option value="">All types</option>
              {OWNER_EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{OWNER_EXPENSE_LABELS[c]}</option>)}
            </select>
            {props.data && <ExpenseDialog key={propertyId} properties={properties} defaultPropertyId={propertyId || undefined} />}
          </>
        }
      />
      <ErrorText error={q.error ?? props.error} />
      {q.isLoading || !r ? (
        <Loading />
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-5">
            <Stat tone="hl" icon={<WalletIcon />} label="Spent" value={formatINR(r.totalPaise)} sub={r.fyLabel} />
            <Stat icon={<ReceiptIcon />} label="Biggest cost" value={top[0] ? OWNER_EXPENSE_LABELS[top[0]] : "None yet"} sub={top[0] ? formatINR(r.byCategory[top[0]] ?? 0) : "Add your first expense"} />
            <Stat icon={<BarChart3Icon />} label="Entries" value={String(r.items.length)} sub={<ButtonLink href="/reports" variant="link" className="h-auto p-0 text-[13px]">See profit report</ButtonLink>} />
          </div>
          {top.length > 1 && (
            <Panel>
              <PanelTitle sub="Where the money went this year">By type</PanelTitle>
              <div className="grid gap-2">
                {top.map((c) => {
                  const v = r.byCategory[c] ?? 0;
                  return (
                    <div key={c} className="grid grid-cols-[minmax(120px,180px)_1fr_auto] items-center gap-3 text-sm">
                      <span className="text-muted-foreground">{OWNER_EXPENSE_LABELS[c]}</span>
                      <span className="h-2 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: `${Math.max(2, (v / r.totalPaise) * 100)}%` }} /></span>
                      <span className="tabular font-semibold">{formatINR(v)}</span>
                    </div>
                  );
                })}
              </div>
            </Panel>
          )}
          <Panel>
            <PanelTitle sub={`${fyLabel(fy)}, newest first`}>All expenses</PanelTitle>
            {!properties.length ? (
              <Empty>Add a property first, then record its expenses here.</Empty>
            ) : r.items.length ? (
              <Table className="min-w-[720px]">
                <TableHeader>
                  <TableRow className="text-xs uppercase tracking-[.06em] hover:bg-transparent [&>th]:font-semibold [&>th]:text-muted-foreground">
                    <TableHead>Paid on</TableHead><TableHead>Expense</TableHead><TableHead>Property</TableHead><TableHead className="text-right">Amount</TableHead><TableHead className="w-[120px]" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {r.items.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell className="tabular whitespace-nowrap">{day(e.spentOn)}</TableCell>
                      <TableCell className="font-semibold">{e.label}</TableCell>
                      <TableCell className="text-muted-foreground">{e.propertyTitle}</TableCell>
                      <TableCell className="tabular text-right font-semibold">{formatINR(e.amountPaise)}</TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-3">
                          <ExpenseDialog properties={properties} expense={e} trigger={<Button variant="link" size="sm" className="h-auto gap-1 p-0 text-xs"><PencilIcon className="size-3" />Edit</Button>} />
                          <DeleteExpenseButton expense={e} />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <Empty>No expenses for {fyLabel(fy)}{propertyId || category ? " with these filters" : ""} yet.</Empty>
            )}
          </Panel>
          <Callout tone="muted">Tip: for home loan interest, record only the interest part of your EMIs (your bank&apos;s interest certificate shows it). Not tax advice.</Callout>
        </>
      )}
    </Page>
  );
}

export default function Page_() {
  return (
    <RequireAuth>
      <Expenses />
    </RequireAuth>
  );
}
