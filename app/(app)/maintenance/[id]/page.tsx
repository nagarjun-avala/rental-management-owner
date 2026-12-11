"use client";
import { RatingPrompts } from "@/components/trust";
import Link from "next/link";
import { use, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeftIcon } from "lucide-react";
import { maintenanceLabel, type TicketDTO } from "@/contracts";
import { ErrorText, Field, Page, PageTitle, Panel, PanelTitle, Row, PageLoading } from "@/components/common";
import { FormSelect } from "@/components/form-select";
import { CommentBox, EscalateButton, SlaLine, TicketPhotos, TicketStatusPill, TicketSteps, TicketThread, UrgencyPill, isOpenTicket } from "@/components/maintenance";
import { VendorDialog } from "@/components/Vendors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { RequireAuth } from "@/lib/auth";
import { fmtWhen, useTicket, useVendors } from "@/lib/maintenance";

/** Value for <input type="datetime-local"> in the viewer's time zone. */
const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

function ScheduleForm({ t, onDone }: { t: TicketDTO; onDone: (t: TicketDTO) => void }) {
  const vendors = useVendors();
  const [addOpen, setAddOpen] = useState(false);
  const [vendorId, setVendorId] = useState(t.vendor?.id ?? "");
  const [def] = useState(() => localInput(t.scheduledAt ? new Date(t.scheduledAt) : new Date(Date.now() + 24 * 3_600_000)));
  const go = useMutation({
    mutationFn: (body: Record<string, unknown>) => api<TicketDTO>(`/tickets/${t.id}/schedule`, { method: "POST", json: body }),
    onSuccess: onDone,
  });
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const at = new FormData(e.currentTarget).get("at");
    go.mutate({ vendorId: vendorId || null, scheduledAt: new Date(String(at)).toISOString() });
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Vendor" className="flex-[1_1_200px]">
          <FormSelect value={vendorId} onValueChange={setVendorId} options={[{ value: "", label: "No vendor / I'll fix it" }, ...(vendors.data?.items ?? []).map((v) => ({ value: v.id, label: `${v.name} (${v.trade})` }))]} />
        </Field>
        <Field label="Visit time" className="flex-[1_1_200px]"><Input name="at" type="datetime-local" required defaultValue={def} /></Field>
      </div>
      <div className="flex flex-wrap gap-2.5">
        <Button type="submit" disabled={go.isPending}>{t.status === "SCHEDULED" ? "Update visit" : "Schedule visit"}</Button>
        <Button type="button" variant="ghost" onClick={() => setAddOpen(true)}>Add a vendor</Button>
      </div>
      <ErrorText error={go.error} />
      <VendorDialog vendor={null} open={addOpen} onOpenChange={setAddOpen} />
    </form>
  );
}

function TicketView({ id }: { id: string }) {
  const qc = useQueryClient();
  const q = useTicket(id);
  const [note, setNote] = useState("");
  const set = (t: TicketDTO) => {
    qc.setQueryData(["ticket", id], t);
    qc.invalidateQueries({ queryKey: ["tickets"] });
  };
  const act = useMutation({ mutationFn: ({ action, body }: { action: string; body?: unknown }) => api<TicketDTO>(`/tickets/${id}/${action}`, { method: "POST", json: body ?? {} }), onSuccess: set });
  if (q.isLoading) return <PageLoading />;
  if (q.error || !q.data) return <Page><ErrorText error={q.error} /></Page>;
  const t = q.data;
  const open = isOpenTicket(t);
  const closed = t.status === "CONFIRMED" || t.status === "CANCELLED";
  return (
    <Page>
      <Link href="/maintenance" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeftIcon className="size-4" /> Maintenance</Link>
      <PageTitle eyebrow={`${t.number} · ${maintenanceLabel(t.category)} · ${t.property.title}`} title={t.title} sub={<SlaLine t={t} />} action={<><UrgencyPill u={t.urgency} /><TicketStatusPill s={t.status} /></>} />
      {t.status === "CONFIRMED" && <RatingPrompts ticketId={t.id} />}
      {open && (
        <Panel className="gap-4 border-primary">
          {(t.status === "OPEN" || t.status === "REOPENED") && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><b>{t.status === "REOPENED" ? `${t.tenant.name} reopened this ticket` : `${t.tenant.name} is waiting for a reply`}</b><div className="text-sm text-muted-foreground">Acknowledge by {fmtWhen(t.ackDueAt)} to stay within your response time.</div></div>
              <Button size="lg" disabled={act.isPending} onClick={() => act.mutate({ action: "acknowledge" })}>Acknowledge</Button>
            </div>
          )}
          <div className="border-t pt-4 first:border-t-0 first:pt-0">
            <PanelTitle sub="Tell the tenant who's coming and when">Assign a vendor and visit</PanelTitle>
            <div className="mt-3"><ScheduleForm t={t} onDone={set} /></div>
          </div>
          <div className="flex flex-col gap-2 border-t pt-4">
            <PanelTitle sub="The tenant confirms it, or reopens it within 7 days">Done?</PanelTitle>
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="What was done (optional)" aria-label="What was done" />
            <div><Button variant="outline" disabled={act.isPending} onClick={() => act.mutate({ action: "fixed", body: { note } })}>Mark fixed</Button></div>
          </div>
          <ErrorText error={act.error} />
        </Panel>
      )}
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[2_1_520px] flex-col gap-6">
          <Panel><TicketSteps t={t} /></Panel>
          <Panel className="gap-4">
            <PanelTitle sub="Messages between you and your tenant">Conversation</PanelTitle>
            <TicketThread t={t} />
            <CommentBox ticketId={t.id} disabled={closed} />
          </Panel>
        </div>
        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-6">
          <Panel className="gap-1">
            <PanelTitle>Details</PanelTitle>
            <Row k="Tenant" v={t.tenant.name} />
            <Row k="Home" v={t.property.title} />
            {t.vendor && <Row k="Vendor" v={`${t.vendor.name} (${t.vendor.trade})`} />}
            {t.scheduledAt && <Row k="Visit" v={fmtWhen(t.scheduledAt)} />}
            <Row k="Respond by" v={fmtWhen(t.ackDueAt)} />
            <Row k="Fix by" v={fmtWhen(t.resolveDueAt)} />
            {t.reopenedCount > 0 && <Row k="Reopened" v={`${t.reopenedCount}×`} />}
            {t.description && <p className="mt-2 whitespace-pre-wrap border-t pt-3 text-sm">{t.description}</p>}
          </Panel>
          <Panel className="gap-3">
            <PanelTitle>Photos</PanelTitle>
            <TicketPhotos t={t} canAdd={!closed} />
          </Panel>
          {!closed && (
            <Panel className="gap-3">
              <PanelTitle sub="If you and the tenant can't agree">Need HomeLedger?</PanelTitle>
              <div><EscalateButton kind="TICKET" subjectId={t.id}>Ask HomeLedger</EscalateButton></div>
            </Panel>
          )}
        </div>
      </div>
    </Page>
  );
}

export default function Page_({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <TicketView id={id} />
    </RequireAuth>
  );
}
