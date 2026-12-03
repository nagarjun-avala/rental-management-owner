"use client";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { label, type EnquiryDTO } from "@/contracts";
import { api } from "@/lib/api";
import { Avatar, ButtonLink, Empty, Pill, toneFor } from "./ui";

export function EnquiryList({ items, showListing = false, canLease = false }: { items: EnquiryDTO[]; showListing?: boolean; canLease?: boolean }) {
  const qc = useQueryClient();
  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api(`/enquiries/${id}`, { method: "PATCH", json: { status } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["enquiries"] }),
  });
  if (!items.length) return <Empty>No enquiries yet.</Empty>;
  return (
    <ul className="flex flex-col">
      {items.map((e) => (
        <li key={e.id} className="flex flex-col gap-2 border-t border-line py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Avatar name={e.fromUser.name} size={40} tone="tint" />
              <div>
                <div className="font-semibold">{e.fromUser.name}</div>
                <div className="text-[13px] text-muted">{e.fromUser.email}{e.phone ? ` · ${e.phone}` : ""}</div>
              </div>
            </div>
            <Pill tone={toneFor(e.status)}>{label(e.status)}</Pill>
          </div>
          {showListing && <Link href={`/listings/${e.listingId}`} className="text-sm font-semibold text-tintfg">{e.listing.title}</Link>}
          <p className="whitespace-pre-line">{e.message}</p>
          <p className="text-[13px] text-muted">
            {new Date(e.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
            {e.moveInDate && ` · wants to move in ${new Date(e.moveInDate).toLocaleDateString("en-IN")}`}
          </p>
          <div className="flex flex-wrap gap-2 text-sm">
            {canLease && e.listing.kind === "RENT" && e.status !== "REJECTED" && e.status !== "CLOSED" && (
              <ButtonLink href={`/leases/new?listingId=${e.listingId}&enquiryId=${e.id}&tenantEmail=${encodeURIComponent(e.fromUser.email)}`}>Approve and draft lease</ButtonLink>
            )}
            {(["RESPONDED", "SHORTLISTED", "REJECTED"] as const).filter((s) => s !== e.status).map((s) => (
              <button key={s} type="button" className="min-h-11 rounded-[10px] border border-line bg-surface px-3.5 font-semibold hover:bg-surface2" onClick={() => setStatus.mutate({ id: e.id, status: s })}>
                {s === "RESPONDED" ? "Mark responded" : s === "SHORTLISTED" ? "Shortlist" : "Decline"}
              </button>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
