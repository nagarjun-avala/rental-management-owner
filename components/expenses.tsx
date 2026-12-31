"use client";
/** Owner expenses: what the owner spends on each home (property tax, society fees, repairs...), for the profit report. */
import { useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  OWNER_EXPENSE_CATEGORIES,
  OWNER_EXPENSE_HINTS,
  OWNER_EXPENSE_LABELS,
  paiseToRupees,
  rupeesToPaise,
  type OwnerExpenseCategory,
  type OwnerExpenseDTO,
  type OwnerExpenseListDTO,
} from "@/contracts";
import { ErrorText, Field } from "@/components/common";
import { ConfirmButton } from "@/components/confirm-button";
import { FormSelect } from "@/components/form-select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";

export const todayIST = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
export const categoryOptions = OWNER_EXPENSE_CATEGORIES.map((c) => ({ value: c, label: OWNER_EXPENSE_LABELS[c] }));

export function useProperties() {
  return useQuery({ queryKey: ["properties"], queryFn: () => api<{ items: { id: string; title: string }[] }>("/properties") });
}

export function useOwnerExpenses(fy: number, propertyId?: string, category?: string) {
  const qs = new URLSearchParams({ fy: String(fy), ...(propertyId ? { propertyId } : {}), ...(category ? { category } : {}) });
  return useQuery({ queryKey: ["owner-expenses", fy, propertyId ?? "", category ?? ""], queryFn: () => api<OwnerExpenseListDTO>(`/owner-expenses?${qs}`) });
}

function useRefresh() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["owner-expenses"] });
    qc.invalidateQueries({ queryKey: ["profit-report"] });
  };
}

/** Add an expense, or edit `expense` when given. */
export function ExpenseDialog({ properties, expense, defaultPropertyId, trigger }: { properties: { id: string; title: string }[]; expense?: OwnerExpenseDTO; defaultPropertyId?: string; trigger?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [propertyId, setPropertyId] = useState(expense?.propertyId ?? defaultPropertyId ?? properties[0]?.id ?? "");
  const [category, setCategory] = useState<OwnerExpenseCategory>(expense?.category ?? "PROPERTY_TAX");
  const refresh = useRefresh();
  const m = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      expense ? api<OwnerExpenseDTO>(`/owner-expenses/${expense.id}`, { method: "PATCH", json: body }) : api<OwnerExpenseDTO>("/owner-expenses", { method: "POST", json: body }),
    onSuccess: () => {
      refresh();
      setOpen(false);
    },
  });
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = { category, amountPaise: rupeesToPaise(Number(f.get("amount"))), spentOn: String(f.get("spentOn")), note: String(f.get("note") ?? "") || null };
    m.mutate(expense ? body : { ...body, propertyId });
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) m.reset();
      }}
    >
      <DialogTrigger asChild>{trigger ?? <Button disabled={!properties.length}>Add expense</Button>}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{expense ? "Edit expense" : "Add an expense"}</DialogTitle>
          <DialogDescription>{expense ? expense.propertyTitle : "Money you spent on a home. Only you see it; it goes into your profit report."}</DialogDescription>
        </DialogHeader>
        <form id="expense-form" onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          {!expense && (
            <Field label="Home" className="sm:col-span-2">
              <FormSelect value={propertyId} onValueChange={setPropertyId} aria-label="Home" options={properties.map((p) => ({ value: p.id, label: p.title }))} />
            </Field>
          )}
          <Field label="Type" className="sm:col-span-2" hint={OWNER_EXPENSE_HINTS[category]}>
            <FormSelect value={category} onValueChange={(v) => setCategory(v as OwnerExpenseCategory)} aria-label="Expense type" options={categoryOptions} />
          </Field>
          <Field label="Amount (₹)">
            <Input name="amount" type="number" min={1} step="0.01" required defaultValue={expense ? paiseToRupees(expense.amountPaise) : undefined} />
          </Field>
          <Field label="Paid on">
            <Input name="spentOn" type="date" max={todayIST()} required defaultValue={expense?.spentOn ?? todayIST()} />
          </Field>
          <Field label={category === "OTHER" ? "What it was for" : "Note (optional)"} className="sm:col-span-2">
            <Input name="note" maxLength={200} required={category === "OTHER"} defaultValue={expense?.note ?? ""} placeholder={category === "OTHER" ? "e.g. Pest control" : "e.g. Half-year 2, receipt no. 4417"} />
          </Field>
        </form>
        <ErrorText error={m.error} />
        <DialogFooter>
          <Button type="submit" form="expense-form" disabled={m.isPending || (!expense && !propertyId)}>
            {m.isPending ? "Saving…" : expense ? "Save" : "Add expense"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteExpenseButton({ expense }: { expense: OwnerExpenseDTO }) {
  const refresh = useRefresh();
  const m = useMutation({ mutationFn: () => api(`/owner-expenses/${expense.id}`, { method: "DELETE" }), onSuccess: refresh });
  return (
    <span className="inline-flex flex-col items-end">
      <ConfirmButton variant="link" size="sm" className="h-auto p-0 text-xs text-muted-foreground" disabled={m.isPending} title="Delete this expense?" description={`${expense.label} · ${expense.propertyTitle}`} confirmLabel="Delete" onConfirm={() => m.mutate()}>
        {m.isPending ? "Deleting…" : "Delete"}
      </ConfirmButton>
      <ErrorText error={m.error} />
    </span>
  );
}
