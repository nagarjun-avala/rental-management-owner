"use client";
/** Owner's vendor contacts: add, edit, archive. HomeLedger doesn't pay vendors; they're for assigning tickets. */
import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PhoneIcon, PlusIcon } from "lucide-react";
import type { VendorDTO } from "@/contracts";
import { Empty, ErrorText, Field, LoadingRows } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useVendors } from "@/lib/maintenance";

export function VendorDialog({ vendor, open, onOpenChange }: { vendor: VendorDTO | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: (body: Record<string, unknown>) => (vendor ? api<VendorDTO>(`/vendors/${vendor.id}`, { method: "PATCH", json: body }) : api<VendorDTO>("/vendors", { method: "POST", json: body })),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vendors"] });
      onOpenChange(false);
    },
  });
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    save.mutate({ name: f.get("name"), trade: f.get("trade"), phone: f.get("phone") || undefined, notes: f.get("notes") ?? "" });
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{vendor ? "Edit vendor" : "Add a vendor"}</DialogTitle>
          <DialogDescription>People you call for repairs. You can assign them to tickets; tenants see their name and phone.</DialogDescription>
        </DialogHeader>
        <form key={vendor?.id ?? "new"} onSubmit={submit} className="flex flex-col gap-3">
          <Field label="Name"><Input name="name" required minLength={2} defaultValue={vendor?.name} placeholder="Ravi Plumbing Works" /></Field>
          <div className="flex flex-wrap gap-3">
            <Field label="Trade" className="flex-[1_1_160px]"><Input name="trade" required minLength={2} defaultValue={vendor?.trade} placeholder="Plumber" /></Field>
            <Field label="Phone" className="flex-[1_1_160px]"><Input name="phone" type="tel" defaultValue={vendor?.phone ?? ""} placeholder="98450 12345" /></Field>
          </div>
          <Field label="Notes"><Input name="notes" defaultValue={vendor?.notes} placeholder="Optional" /></Field>
          <ErrorText error={save.error} />
          <DialogFooter><Button type="submit" disabled={save.isPending}>{vendor ? "Save" : "Add vendor"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function VendorList() {
  const qc = useQueryClient();
  const q = useVendors();
  const [edit, setEdit] = useState<VendorDTO | null>(null);
  const [open, setOpen] = useState(false);
  const archive = useMutation({ mutationFn: (v: VendorDTO) => api(`/vendors/${v.id}`, { method: "PATCH", json: { archived: true } }), onSuccess: () => qc.invalidateQueries({ queryKey: ["vendors"] }) });
  return (
    <div className="flex flex-col gap-1.5">
      {!q.data?.items.length && (q.isLoading ? <LoadingRows /> : <Empty>Add the plumbers, electricians and others you call, then assign them to tickets.</Empty>)}
      {q.data?.items.map((v) => (
        <div key={v.id} className="flex items-center justify-between gap-3 border-t py-3 first:border-t-0">
          <div className="min-w-0">
            <div className="font-semibold">{v.name}</div>
            <div className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
              <span>{v.trade}</span>
              {v.phone && <a href={`tel:${v.phone}`} className="inline-flex items-center gap-1 hover:text-foreground"><PhoneIcon className="size-3" />{v.phone}</a>}
              <span>· {v.openJobs ? `${v.openJobs} open job${v.openJobs > 1 ? "s" : ""}` : "No open jobs"}</span>
            </div>
          </div>
          <div className="flex gap-1">
            <Button size="sm" variant="ghost" onClick={() => { setEdit(v); setOpen(true); }}>Edit</Button>
            <Button size="sm" variant="ghost" disabled={archive.isPending} onClick={() => archive.mutate(v)}>Archive</Button>
          </div>
        </div>
      ))}
      <ErrorText error={archive.error} />
      <div className="pt-2"><Button variant="outline" onClick={() => { setEdit(null); setOpen(true); }}><PlusIcon /> Add vendor</Button></div>
      <VendorDialog vendor={edit} open={open} onOpenChange={setOpen} />
    </div>
  );
}
