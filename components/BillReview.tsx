"use client";
/** Owner: review a tenant-paid repair bill (approve, approve part, dispute, reject). */
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangleIcon, FileTextIcon } from "lucide-react";
import { formatINR, type ExpenseDTO } from "@/contracts";
import { ErrorText, Field } from "@/components/common";
import { DisputeLink, ExpenseStatusPill } from "@/components/maintenance";
import { fmtDate } from "@/components/billing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { toPaise } from "@/lib/maintenance";

type Mode = null | "partly" | "dispute" | "reject";

export function BillReview({ e }: { e: ExpenseDTO }) {
  const qc = useQueryClient();
  const [mode, setMode] = useState<Mode>(null);
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");
  const review = useMutation({
    mutationFn: (body: Record<string, unknown>) => api<ExpenseDTO>(`/expenses/${e.id}/review`, { method: "POST", json: body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] });
      qc.invalidateQueries({ queryKey: ["tickets", "summary"] });
      setMode(null);
    },
  });
  const pdf = e.billContentType === "application/pdf";
  const [now] = useState(() => Date.now());
  const daysLeft = Math.ceil((new Date(e.reviewDueAt).getTime() - now) / 86_400_000);
  return (
    <article className="flex flex-col gap-3.5 border-t py-4 first:border-t-0">
      <div className="flex flex-wrap gap-5">
        <a href={e.billUrl} target="_blank" rel="noreferrer" className="flex h-[130px] min-w-0 flex-[0_1_200px] items-center justify-center overflow-hidden rounded-xl bg-muted text-sm text-muted-foreground">
          {pdf ? <span className="flex flex-col items-center gap-1"><FileTextIcon className="size-6" />Open PDF bill</span> : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={e.billUrl} alt={`Bill for ${e.description}`} className="size-full object-cover" />
          )}
        </a>
        <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{e.description}</span><ExpenseStatusPill s={e.status} /></div>
          <div className="text-sm text-muted-foreground">{e.tenant.name} · {e.property.title} · paid {fmtDate(e.paidOn)}{e.vendorName && ` to ${e.vendorName}`} · {e.number}</div>
          <div className="tabular font-display text-[28px] font-bold">{formatINR(e.amountPaise)}</div>
          {e.ticketNumber ? <div className="text-sm text-muted-foreground">For ticket {e.ticketNumber}</div> : e.noTicketWarning && e.status === "PENDING" && (
            <div className="flex items-center gap-1.5 text-sm text-warn-fg"><AlertTriangleIcon className="size-4" /> No ticket was raised for this repair first.</div>
          )}
          {e.status === "PENDING" && <div className="text-[13px] text-muted-foreground">{daysLeft > 0 ? `Reply within ${daysLeft} day${daysLeft > 1 ? "s" : ""}` : "Reply today"}, or it&apos;s approved automatically. Late replies count against your Expense reimbursement score.</div>}
          {e.status !== "PENDING" && <div className="text-sm text-muted-foreground">{e.approvedPaise ? `${formatINR(e.approvedPaise)} credited to the tenant's rent` : "Nothing credited"}{e.autoApproved ? " (approved automatically)" : ""}{e.reviewNote ? ` · “${e.reviewNote}”` : ""}</div>}
          {e.disputeId && <DisputeLink id={e.disputeId} />}
        </div>
      </div>
      {e.status === "PENDING" && (
        <>
          {mode === null ? (
            <div className="flex flex-wrap gap-2.5">
              <Button disabled={review.isPending} onClick={() => review.mutate({ decision: "approve" })}>Approve {formatINR(e.amountPaise)}</Button>
              <Button variant="outline" onClick={() => setMode("partly")}>Approve a different amount</Button>
              <Button variant="outline" onClick={() => setMode("dispute")}>Dispute</Button>
              <Button variant="ghost" onClick={() => setMode("reject")}>Reject</Button>
            </div>
          ) : (
            <form
              className="flex flex-col gap-3 rounded-xl bg-muted/60 p-4"
              onSubmit={(ev) => {
                ev.preventDefault();
                review.mutate(mode === "partly" ? { decision: "partly", amountPaise: toPaise(amount), note } : { decision: mode, note });
              }}
            >
              {mode === "partly" && <Field label="Amount you'll credit (₹)"><Input value={amount} onChange={(x) => setAmount(x.target.value)} required inputMode="decimal" placeholder="e.g. 600" /></Field>}
              <Field label={mode === "dispute" ? "Why you dispute it (HomeLedger will decide)" : "Reason (the tenant sees this)"}>
                <Textarea rows={2} value={note} onChange={(x) => setNote(x.target.value)} required minLength={mode === "dispute" ? 10 : 3} />
              </Field>
              <div className="flex flex-wrap gap-2.5">
                <Button type="submit" variant={mode === "reject" ? "destructive-outline" : "default"} disabled={review.isPending}>
                  {mode === "partly" ? "Approve this amount" : mode === "dispute" ? "Send to HomeLedger" : "Reject bill"}
                </Button>
                <Button type="button" variant="ghost" onClick={() => setMode(null)}>Back</Button>
              </div>
            </form>
          )}
          <ErrorText error={review.error} />
        </>
      )}
    </article>
  );
}
