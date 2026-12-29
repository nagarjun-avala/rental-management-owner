"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatINR, type InviteDTO } from "@/contracts";
import { ErrorText, Panel, PanelTitle, Pill } from "@/components/common";
import { ConfirmButton } from "@/components/confirm-button";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

const day = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const shareText = (i: InviteDTO) => `${i.name ? `Hi ${i.name}, ` : ""}here is the lease for ${i.propertyTitle} on HomeLedger. Create your tenant account to see it: ${i.url}`;

function InviteRow({ invite: i }: { invite: InviteDTO }) {
  const qc = useQueryClient();
  const [copied, setCopied] = useState(false);
  const act = useMutation({
    mutationFn: (action: "resend" | "cancel") => api<InviteDTO>(`/invites/${i.id}/${action}`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["invites"] }),
  });
  const wa = `https://wa.me/${i.phone ? `91${i.phone}` : ""}?text=${encodeURIComponent(shareText(i))}`;
  return (
    <div className="flex flex-col gap-2.5 border-t border-line-soft py-3.5 first:border-t-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="font-semibold">{i.name || i.email || `+91 ${i.phone}`}</div>
          <div className="text-sm text-muted-foreground">
            {i.propertyTitle} · {formatINR(i.rentPaise)}/month from {day(i.startDate)}
          </div>
        </div>
        <Pill tone={i.status === "EXPIRED" ? "muted" : "warn"}>{i.status === "EXPIRED" ? "Expired" : `Invited · open until ${day(i.expiresAt)}`}</Pill>
      </div>
      <div className="flex flex-wrap gap-2">
        {i.url && (
          <>
            <Button size="sm" onClick={() => navigator.clipboard.writeText(i.url!).then(() => setCopied(true))}>{copied ? "Link copied" : "Copy link"}</Button>
            <Button size="sm" variant="outline" asChild><a href={wa} target="_blank" rel="noreferrer">Share on WhatsApp</a></Button>
          </>
        )}
        <Button size="sm" variant="outline" disabled={act.isPending} onClick={() => act.mutate("resend")}>{i.status === "EXPIRED" ? "Reopen" : i.email ? "Email again" : "Extend 30 days"}</Button>
        <ConfirmButton size="sm" variant="destructive-outline" disabled={act.isPending} title="Cancel this invite?" description="The link stops working. You can invite them again later." confirmLabel="Cancel invite" onConfirm={() => act.mutate("cancel")}>Cancel</ConfirmButton>
      </div>
      <ErrorText error={act.error} />
    </div>
  );
}

/** Waiting invites: people who don't have a tenant account yet. Hidden when there are none. */
export function Invites() {
  const q = useQuery({ queryKey: ["invites"], queryFn: () => api<{ items: InviteDTO[] }>("/invites") });
  if (!q.data?.items.length) return <ErrorText error={q.error} />;
  return (
    <Panel className="gap-1">
      <PanelTitle sub="The lease reaches them once they sign up from the link. SMS isn't sent, so share it yourself unless you gave an email.">Waiting to join</PanelTitle>
      {q.data.items.map((i) => <InviteRow key={i.id} invite={i} />)}
    </Panel>
  );
}
