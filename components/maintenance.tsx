"use client";
/**
 * Phase 3 building blocks shared by the tenant and owner apps (same file in both repos):
 * status pills, the ticket timeline and photos, comments, inspections, the dispute thread and the escalate dialog.
 */
import Link from "next/link";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangleIcon, CameraIcon, CheckCircle2Icon, ClockIcon, PlusIcon, Trash2Icon } from "lucide-react";
import {
  formatINR,
  ITEM_CONDITIONS,
  maintenanceLabel,
  MAX_TICKET_PHOTOS,
  type DisputeDTO,
  type DisputeKind,
  type ExpenseStatus,
  type InspectionDTO,
  type InspectionItem,
  type InspectionKind,
  type TicketDTO,
  type TicketStatus,
  type TicketUrgency,
} from "@/contracts";
import { ErrorText, Pill, type Tone } from "@/components/common";
import { FormSelect } from "@/components/form-select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fmtWhen, IMAGE_TYPES, putFile, relTime, useInspection } from "@/lib/maintenance";
import { cn } from "@/lib/utils";
import { LinesSkeleton } from "@/components/loading";

// ---------- Pills ----------
const TICKET_TONE: Record<TicketStatus, Tone> = { OPEN: "warn", ACKNOWLEDGED: "info", SCHEDULED: "info", FIXED: "good", CONFIRMED: "muted", REOPENED: "bad", CANCELLED: "muted" };
const URGENCY_TONE: Record<TicketUrgency, Tone> = { URGENT: "bad", HIGH: "warn", NORMAL: "info", LOW: "muted" };
const EXPENSE_TONE: Record<ExpenseStatus, Tone> = { PENDING: "warn", APPROVED: "good", PARTLY_APPROVED: "info", DISPUTED: "bad", REJECTED: "bad", WITHDRAWN: "muted" };
const DISPUTE_TONE: Record<string, Tone> = { OPEN: "warn", UNDER_REVIEW: "info", RESOLVED: "good", WITHDRAWN: "muted" };

export const TicketStatusPill = ({ s }: { s: TicketStatus }) => <Pill tone={TICKET_TONE[s]}>{maintenanceLabel(s)}</Pill>;
export const UrgencyPill = ({ u }: { u: TicketUrgency }) => <Pill tone={URGENCY_TONE[u]}>{maintenanceLabel(u)}</Pill>;
export const ExpenseStatusPill = ({ s }: { s: ExpenseStatus }) => <Pill tone={EXPENSE_TONE[s]}>{maintenanceLabel(s)}</Pill>;
export const DisputeStatusPill = ({ s }: { s: string }) => <Pill tone={DISPUTE_TONE[s] ?? "muted"}>{maintenanceLabel(s)}</Pill>;

const OPEN_STATES: TicketStatus[] = ["OPEN", "ACKNOWLEDGED", "SCHEDULED", "REOPENED"];
export const isOpenTicket = (t: Pick<TicketDTO, "status">) => OPEN_STATES.includes(t.status);

/** What the clock says about a ticket right now. */
export function SlaLine({ t, className }: { t: TicketDTO; className?: string }) {
  let text: string;
  let bad = false;
  if (!isOpenTicket(t)) text = t.status === "FIXED" ? `Fixed ${relTime(t.fixedAt!)}` : t.status === "CONFIRMED" ? `Closed ${relTime(t.confirmedAt ?? t.updatedAt)}` : `Cancelled ${relTime(t.cancelledAt ?? t.updatedAt)}`;
  else if (!t.acknowledgedAt) {
    bad = t.ackBreached;
    text = bad ? `Response overdue since ${fmtWhen(t.ackDueAt)}` : `Owner to respond ${relTime(t.ackDueAt)}`;
  } else {
    bad = t.resolveBreached;
    text = bad ? `Fix overdue since ${fmtWhen(t.resolveDueAt)}` : t.scheduledAt ? `Visit ${fmtWhen(t.scheduledAt)}` : `Fix due ${relTime(t.resolveDueAt)}`;
  }
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[13px]", bad ? "font-semibold text-bad-fg" : "text-muted-foreground", className)}>
      {bad ? <AlertTriangleIcon className="size-3.5" /> : <ClockIcon className="size-3.5" />}
      {text}
    </span>
  );
}

// ---------- Ticket timeline ----------
const STEPS: { key: string; label: string; at: (t: TicketDTO) => string | null }[] = [
  { key: "raised", label: "Raised", at: (t) => t.createdAt },
  { key: "ack", label: "Acknowledged", at: (t) => t.acknowledgedAt },
  { key: "sched", label: "Visit scheduled", at: (t) => t.scheduledAt },
  { key: "fixed", label: "Fixed", at: (t) => t.fixedAt },
  { key: "done", label: "Confirmed", at: (t) => t.confirmedAt },
];

export function TicketSteps({ t }: { t: TicketDTO }) {
  return (
    <ol className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,150px),1fr))] gap-4">
      {STEPS.map((s) => {
        const at = s.at(t);
        return (
          <li key={s.key} className="flex min-w-0 flex-col gap-1.5">
            <div className={cn("h-1.5 rounded-[3px]", at ? "bg-primary" : "bg-muted")} />
            <div className={cn("font-semibold", !at && "text-muted-foreground")}>{s.label}</div>
            <div className="text-[13px] text-muted-foreground">{at ? fmtWhen(at) : s.key === "ack" ? `Due ${fmtWhen(t.ackDueAt)}` : s.key === "fixed" ? `Due ${fmtWhen(t.resolveDueAt)}` : "–"}</div>
          </li>
        );
      })}
    </ol>
  );
}

const EVENT_TEXT: Record<string, string> = {
  RAISED: "raised the ticket",
  ACKNOWLEDGED: "acknowledged it",
  SCHEDULED: "scheduled a visit",
  FIXED: "marked it fixed",
  CONFIRMED: "confirmed it's fixed",
  REOPENED: "reopened it",
  CANCELLED: "cancelled it",
  SLA_BREACHED: "",
};

export function TicketThread({ t }: { t: TicketDTO }) {
  const { user } = useAuth();
  return (
    <ul className="flex flex-col gap-3">
      {t.events.map((e) => {
        const mine = e.actor?.id === user?.id;
        if (e.kind === "COMMENT")
          return (
            <li key={e.id} className={cn("flex max-w-[85%] flex-col gap-1 rounded-2xl px-4 py-3", mine ? "self-end bg-accent text-accent-foreground" : "self-start bg-muted")}>
              <span className="text-xs font-semibold opacity-75">{mine ? "You" : e.actor?.name} · {fmtWhen(e.createdAt)}</span>
              <span className="whitespace-pre-wrap">{e.body}</span>
            </li>
          );
        if (e.kind === "SLA_BREACHED")
          return (
            <li key={e.id} className="flex items-center gap-2 self-center rounded-full bg-bad-bg px-3 py-1 text-xs font-semibold text-bad-fg">
              <AlertTriangleIcon className="size-3.5" /> {e.body} · {fmtWhen(e.createdAt)}
            </li>
          );
        return (
          <li key={e.id} className="self-center text-center text-[13px] text-muted-foreground">
            <b className="font-semibold text-foreground">{mine ? "You" : (e.actor?.name ?? "HomeLedger")}</b> {EVENT_TEXT[e.kind] ?? e.kind.toLowerCase()} · {fmtWhen(e.createdAt)}
            {e.body && e.kind !== "RAISED" && <div className="mt-0.5 italic">“{e.body}”</div>}
          </li>
        );
      })}
    </ul>
  );
}

export function CommentBox({ ticketId, disabled }: { ticketId: string; disabled?: boolean }) {
  const qc = useQueryClient();
  const [body, setBody] = useState("");
  const send = useMutation({
    mutationFn: () => api<TicketDTO>(`/tickets/${ticketId}/comments`, { method: "POST", json: { body } }),
    onSuccess: (t) => {
      qc.setQueryData(["ticket", ticketId], t);
      setBody("");
    },
  });
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (body.trim()) send.mutate();
      }}
    >
      <Textarea rows={2} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a message…" aria-label="Message" disabled={disabled} />
      <ErrorText error={send.error} />
      <div><Button type="submit" variant="outline" disabled={disabled || send.isPending || !body.trim()}>Send message</Button></div>
    </form>
  );
}

// ---------- Ticket photos ----------
export function TicketPhotos({ t, canAdd }: { t: TicketDTO; canAdd: boolean }) {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<unknown>(null);
  async function upload(files: FileList) {
    setErr(null);
    setBusy(true);
    try {
      for (const file of Array.from(files)) {
        if (!IMAGE_TYPES.includes(file.type)) throw new Error(`${file.name}: only JPEG, PNG or WebP`);
        const r = await api<{ photoId: string; upload: { url: string; method: string; headers: Record<string, string> } }>(`/tickets/${t.id}/photos/upload-url`, {
          method: "POST",
          json: { contentType: file.type, sizeBytes: file.size },
        });
        await putFile(r.upload, file);
        qc.setQueryData(["ticket", t.id], await api<TicketDTO>(`/tickets/${t.id}/photos/${r.photoId}/confirm`, { method: "POST" }));
      }
    } catch (e) {
      setErr(e);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap gap-2.5">
        {t.photos.map((p) => (
          <a key={p.id} href={p.url} target="_blank" rel="noreferrer" className="block size-24 overflow-hidden rounded-xl border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt="Ticket photo" className="size-full object-cover" />
          </a>
        ))}
        {canAdd && t.photos.length < MAX_TICKET_PHOTOS && (
          <button type="button" onClick={() => input.current?.click()} disabled={busy} className="grid size-24 place-items-center rounded-xl border border-dashed text-muted-foreground hover:bg-muted">
            <span className="flex flex-col items-center gap-1 text-xs"><CameraIcon className="size-5" />{busy ? "Uploading…" : "Add photo"}</span>
          </button>
        )}
      </div>
      <input ref={input} type="file" accept={IMAGE_TYPES.join(",")} multiple hidden onChange={(e) => e.target.files?.length && upload(e.target.files)} />
      <ErrorText error={err} />
    </div>
  );
}

// ---------- Escalate to HomeLedger ----------
export function EscalateButton({ kind, subjectId, children, variant = "outline", onDone }: { kind: DisputeKind; subjectId: string; children: ReactNode; variant?: "outline" | "default" | "destructive-outline"; onDone?: (d: DisputeDTO) => void }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const go = useMutation({
    mutationFn: (statement: string) => api<DisputeDTO>("/disputes", { method: "POST", json: { kind, subjectId, statement } }),
    onSuccess: (d) => {
      setOpen(false);
      qc.invalidateQueries();
      onDone?.(d);
    },
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant={variant}>{children}</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ask HomeLedger to decide</DialogTitle>
          <DialogDescription>A HomeLedger admin reads both sides and decides. Their decision updates your rent credit or deposit automatically. Explain what happened and what you think is fair.</DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e: FormEvent<HTMLFormElement>) => {
            e.preventDefault();
            go.mutate(String(new FormData(e.currentTarget).get("statement") ?? ""));
          }}
        >
          <Textarea name="statement" rows={5} required minLength={10} placeholder="At least 10 characters" aria-label="Your statement" />
          <ErrorText error={go.error} />
          <DialogFooter><Button type="submit" disabled={go.isPending}>Send to HomeLedger</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Dispute thread ----------
export function DisputeThread({ d }: { d: DisputeDTO }) {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [body, setBody] = useState("");
  const open = d.status === "OPEN" || d.status === "UNDER_REVIEW";
  const set = (x: DisputeDTO) => {
    qc.setQueryData(["dispute", d.id], x);
    qc.invalidateQueries({ queryKey: ["disputes"] });
  };
  const send = useMutation({ mutationFn: () => api<DisputeDTO>(`/disputes/${d.id}/events`, { method: "POST", json: { body } }), onSuccess: (x) => { set(x); setBody(""); } });
  const withdraw = useMutation({ mutationFn: () => api<DisputeDTO>(`/disputes/${d.id}/withdraw`, { method: "POST" }), onSuccess: (x) => { set(x); qc.invalidateQueries(); } });
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-3">
        {d.events.map((e) => (
          <li key={e.id} className={cn("flex flex-col gap-1 rounded-2xl px-4 py-3", e.actorType === "ADMIN" ? "border border-primary bg-accent/40" : e.actorType === "SYSTEM" ? "bg-transparent text-center text-[13px] text-muted-foreground" : "bg-muted")}>
            <span className="text-xs font-semibold opacity-75">{e.actorName} · {fmtWhen(e.createdAt)}</span>
            <span className="whitespace-pre-wrap">{e.body}</span>
          </li>
        ))}
      </ul>
      {d.status === "RESOLVED" && (
        <div className="flex items-start gap-3 rounded-xl bg-good-bg px-4 py-3 text-good-fg">
          <CheckCircle2Icon className="mt-0.5 size-5 shrink-0" />
          <div>
            <b>Decided: {maintenanceLabel(d.outcome!)}</b>
            {d.outcomeAmountPaise !== null && d.kind !== "TICKET" && <> · {formatINR(d.outcomeAmountPaise)}</>}
            {d.outcomeNote && <div className="text-sm">{d.outcomeNote}</div>}
          </div>
        </div>
      )}
      {open && (
        <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (body.trim()) send.mutate(); }}>
          <Textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Add details or evidence for HomeLedger…" aria-label="Message" />
          <ErrorText error={send.error ?? withdraw.error} />
          <div className="flex flex-wrap gap-2.5">
            <Button type="submit" disabled={send.isPending || !body.trim()}>Send</Button>
            {d.raisedBy.id === user?.id && <Button type="button" variant="destructive-outline" disabled={withdraw.isPending} onClick={() => withdraw.mutate()}>Withdraw dispute</Button>}
          </div>
        </form>
      )}
    </div>
  );
}

export function DisputeLink({ id, label = "View dispute" }: { id: string; label?: string }) {
  return <Link href={`/disputes/${id}`} className="text-sm font-semibold text-primary hover:underline">{label}</Link>;
}

// ---------- Inspections ----------
const ROOM_PRESET: Pick<InspectionItem, "room" | "item">[] = [
  { room: "Living room", item: "Walls and paint" },
  { room: "Living room", item: "Floor" },
  { room: "Kitchen", item: "Sink and taps" },
  { room: "Kitchen", item: "Cabinets" },
  { room: "Bedroom", item: "Wardrobe" },
  { room: "Bathroom", item: "Fittings and geyser" },
  { room: "Whole home", item: "Keys (number of sets)" },
];

/** Room-by-room checklist both sides edit and sign. Any change clears both signatures. */
export function InspectionPanel({ leaseId, kind, editable }: { leaseId: string; kind: InspectionKind; editable: boolean }) {
  const qc = useQueryClient();
  const { user } = useAuth();
  const q = useInspection(leaseId, kind);
  const [draft, setDraft] = useState<InspectionItem[] | null>(null);
  const [uploading, setUploading] = useState<number | null>(null);
  const [err, setErr] = useState<unknown>(null);
  const path = `/leases/${leaseId}/inspections/${kind === "MOVE_IN" ? "move-in" : "move-out"}`;
  const set = (i: InspectionDTO) => qc.setQueryData(["inspection", leaseId, kind], i);
  const save = useMutation({ mutationFn: (items: InspectionItem[]) => api<InspectionDTO>(path, { method: "PUT", json: { items } }), onSuccess: (i) => { set(i); setDraft(null); } });
  const sign = useMutation({ mutationFn: () => api<InspectionDTO>(`${path}/sign`, { method: "POST" }), onSuccess: set });

  if (q.isLoading || !q.data) return <LinesSkeleton lines={3} />;
  const i = q.data;
  const both = !!(i.ownerSignedAt && i.tenantSignedAt);
  const isOwner = user?.role === "OWNER";
  const iSigned = isOwner ? !!i.ownerSignedAt : !!i.tenantSignedAt;
  const items: InspectionItem[] = draft ?? i.items.map((x) => ({ room: x.room, item: x.item, condition: x.condition, note: x.note, photoKeys: x.photoKeys }));
  const photoUrl = (key: string) => i.items.flatMap((x) => x.photos).find((p) => p.key === key)?.url;
  const edit = (n: number, patch: Partial<InspectionItem>) => setDraft(items.map((it, k) => (k === n ? { ...it, ...patch } : it)));

  async function addPhoto(n: number, file: File) {
    setErr(null);
    setUploading(n);
    try {
      if (!IMAGE_TYPES.includes(file.type)) throw new Error("Only JPEG, PNG or WebP");
      const r = await api<{ key: string; upload: { url: string; method: string; headers: Record<string, string> } }>(`${path}/photo-url`, { method: "POST", json: { contentType: file.type, sizeBytes: file.size } });
      await putFile(r.upload, file);
      const next = items.map((it, k) => (k === n ? { ...it, photoKeys: [...it.photoKeys, r.key] } : it));
      save.mutate(next);
    } catch (e) {
      setErr(e);
    } finally {
      setUploading(null);
    }
  }

  const canEdit = editable && !both;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Pill tone={i.ownerSignedAt ? "good" : "muted"}>Owner {i.ownerSignedAt ? `signed ${fmtWhen(i.ownerSignedAt)}` : "not signed"}</Pill>
        <Pill tone={i.tenantSignedAt ? "good" : "muted"}>Tenant {i.tenantSignedAt ? `signed ${fmtWhen(i.tenantSignedAt)}` : "not signed"}</Pill>
      </div>
      {!items.length && !canEdit && <div className="text-sm text-muted-foreground">Nothing recorded yet.</div>}
      {items.map((it, n) => (
        <div key={n} className="flex flex-col gap-2 rounded-xl border p-3">
          <div className="flex flex-wrap items-center gap-2">
            {canEdit ? (
              <>
                <Input aria-label="Room" value={it.room} onChange={(e) => edit(n, { room: e.target.value })} className="h-9 min-w-0 flex-[1_1_120px]" />
                <Input aria-label="Item" value={it.item} onChange={(e) => edit(n, { item: e.target.value })} className="h-9 min-w-0 flex-[2_1_160px]" />
                <FormSelect aria-label="Condition" value={it.condition} onValueChange={(v) => edit(n, { condition: v as InspectionItem["condition"] })} options={ITEM_CONDITIONS.map((c) => ({ value: c, label: maintenanceLabel(c) }))} className="h-9 w-[170px]" />
                <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove item" onClick={() => setDraft(items.filter((_, k) => k !== n))}><Trash2Icon /></Button>
              </>
            ) : (
              <>
                <b className="font-semibold">{it.room}</b><span className="text-muted-foreground">· {it.item}</span>
                <Pill tone={it.condition === "GOOD" ? "good" : it.condition === "FAIR" ? "info" : "bad"} className="ml-auto">{maintenanceLabel(it.condition)}</Pill>
              </>
            )}
          </div>
          {canEdit ? <Input aria-label="Note" placeholder="Note (optional)" value={it.note} onChange={(e) => edit(n, { note: e.target.value })} className="h-9" /> : it.note && <div className="text-sm text-muted-foreground">{it.note}</div>}
          <div className="flex flex-wrap items-center gap-2">
            {it.photoKeys.map((k) => photoUrl(k) ? (
              <a key={k} href={photoUrl(k)} target="_blank" rel="noreferrer" className="block size-16 overflow-hidden rounded-lg border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoUrl(k)} alt="" className="size-full object-cover" />
              </a>
            ) : null)}
            {canEdit && !draft && (
              <label className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-dashed px-3 text-xs text-muted-foreground hover:bg-muted">
                <CameraIcon className="size-4" /> {uploading === n ? "Uploading…" : "Photo"}
                <input type="file" accept={IMAGE_TYPES.join(",")} hidden onChange={(e) => e.target.files?.[0] && addPhoto(n, e.target.files[0])} />
              </label>
            )}
          </div>
        </div>
      ))}
      <ErrorText error={err ?? save.error ?? sign.error} />
      {canEdit && (
        <div className="flex flex-wrap gap-2.5">
          <Button type="button" variant="outline" onClick={() => setDraft([...items, { room: "", item: "", condition: "GOOD", note: "", photoKeys: [] }])}><PlusIcon /> Add item</Button>
          {!items.length && <Button type="button" variant="outline" onClick={() => setDraft(ROOM_PRESET.map((p) => ({ ...p, condition: "GOOD" as const, note: "", photoKeys: [] })))}>Start from a standard list</Button>}
          {draft && <Button type="button" disabled={save.isPending || draft.some((d) => !d.room.trim() || !d.item.trim())} onClick={() => save.mutate(draft)}>Save changes</Button>}
          {draft && <Button type="button" variant="ghost" onClick={() => setDraft(null)}>Discard</Button>}
          {!draft && i.exists && items.length > 0 && !iSigned && <Button type="button" disabled={sign.isPending} onClick={() => sign.mutate()}>Sign {maintenanceLabel(kind).toLowerCase()} inspection</Button>}
        </div>
      )}
      {canEdit && !draft && items.length > 0 && <div className="text-xs text-muted-foreground">Add photos after saving. Any change clears both signatures, so you both sign the same version.</div>}
    </div>
  );
}
