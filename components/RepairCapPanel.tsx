"use client";
/** Owner: per-property override of the repair credit cap (HomeLedger's default applies when unset). */
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { creditCapPaise, formatINR, type PropertyCapDTO } from "@/contracts";
import { ErrorText, Field, Panel, PanelTitle, Pill, Row } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { pct } from "@/lib/maintenance";

export function RepairCapPanel({ propertyId, rentPaise }: { propertyId: string; rentPaise?: number }) {
  const qc = useQueryClient();
  const key = ["repair-cap", propertyId];
  const q = useQuery({ queryKey: key, queryFn: () => api<PropertyCapDTO>(`/properties/${propertyId}/repair-credit-cap`) });
  const [edit, setEdit] = useState(false);
  const [value, setValue] = useState("");
  const save = useMutation({
    mutationFn: (bps: number | null) => api<PropertyCapDTO>(`/properties/${propertyId}/repair-credit-cap`, { method: "PUT", json: { repairCreditCapBps: bps } }),
    onSuccess: (c) => {
      qc.setQueryData(key, c);
      qc.invalidateQueries({ queryKey: ["credit"] });
      setEdit(false);
    },
  });
  const c = q.data;
  return (
    <Panel className="gap-2">
      <PanelTitle
        sub="The most of one month's rent that a tenant's approved repair bills can take off a single invoice. Anything over the limit carries to the next invoice."
        action={c && <Pill tone={c.overrideBps == null ? "muted" : "info"}>{c.overrideBps == null ? "HomeLedger default" : "Your setting"}</Pill>}
      >
        Repair credit limit
      </PanelTitle>
      <ErrorText error={q.error} />
      {c && (
        <>
          <Row k="Limit for this property" v={<b>{pct(c.effectiveBps)} of monthly rent</b>} />
          {rentPaise != null && <Row k="At the current rent" v={`up to ${formatINR(creditCapPaise(rentPaise, c.effectiveBps))} per invoice`} />}
          <Row k="HomeLedger default" v={pct(c.platformBps)} />
          {!edit ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => { setValue(String((c.overrideBps ?? c.platformBps) / 100)); setEdit(true); }}>Set my own limit</Button>
              {c.overrideBps != null && <Button variant="ghost" size="sm" disabled={save.isPending} onClick={() => save.mutate(null)}>Use HomeLedger default</Button>}
            </div>
          ) : (
            <form
              className="flex flex-wrap items-end gap-3 rounded-xl bg-muted/60 p-3"
              onSubmit={(e) => { e.preventDefault(); save.mutate(Math.round(Number(value) * 100)); }}
            >
              <Field label="Limit (% of monthly rent)" hint="Applies to rent invoices issued from now on."><Input type="number" min={0} max={100} step="0.5" value={value} onChange={(e) => setValue(e.target.value)} required className="w-32" /></Field>
              <Button type="submit" size="sm" disabled={save.isPending}>Save</Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setEdit(false)}>Cancel</Button>
            </form>
          )}
          <ErrorText error={save.error} />
        </>
      )}
    </Panel>
  );
}
