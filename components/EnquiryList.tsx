"use client";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { label, type EnquiryDTO } from "@/contracts";
import { api } from "@/lib/api";
import { Avatar, ButtonLink, Empty, Pill, toneFor } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Badges, RatingLine } from "@/components/trust";
import { ApplicantScore } from "@/components/OwnerScore";

/** showScore: show each applicant's HomeTrust score (if they shared it) under their message, for pages without a separate applicant panel. */
export function EnquiryList({ items, showListing = false, canLease = false, showScore = false }: { items: EnquiryDTO[]; showListing?: boolean; canLease?: boolean; showScore?: boolean }) {
  const qc = useQueryClient();
  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api(`/enquiries/${id}`, { method: "PATCH", json: { status } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["enquiries"] }),
  });
  if (!items.length) return <Empty>No enquiries yet.</Empty>;
  return (
    <ul className="flex flex-col">
      {items.map((e) => (
        <li key={e.id} className="flex flex-col gap-2 border-t border-line-soft py-4 first:border-t-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Avatar name={e.fromUser.name} size={40} tone="tint" />
              <div>
                <div className="font-semibold">{e.fromUser.name}</div>
                <div className="text-[13px] text-muted-foreground">{e.fromUser.email}{e.phone ? ` · ${e.phone}` : ""}</div>
                {e.applicantTrust && (
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    {e.applicantTrust.rating && <RatingLine average={e.applicantTrust.rating.average} count={e.applicantTrust.rating.count} />}
                    <Badges badges={e.applicantTrust.badges} />
                  </div>
                )}
              </div>
            </div>
            <Pill tone={toneFor(e.status)}>{label(e.status)}</Pill>
          </div>
          {showListing && <Link href={`/listings/${e.listingId}`} className="text-sm font-semibold text-accent-foreground">{e.listing.title}</Link>}
          <p className="whitespace-pre-line">{e.message}</p>
          {showScore && e.listing.kind === "RENT" && <ApplicantScore e={e} />}
          <p className="text-[13px] text-muted-foreground">
            {new Date(e.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
            {e.moveInDate && ` · wants to move in ${new Date(e.moveInDate).toLocaleDateString("en-IN")}`}
          </p>
          <div className="flex flex-wrap gap-2 text-sm">
            {canLease && e.listing.kind === "RENT" && e.status !== "REJECTED" && e.status !== "CLOSED" && (
              <ButtonLink size="sm" href={`/leases/new?listingId=${e.listingId}&enquiryId=${e.id}&tenantEmail=${encodeURIComponent(e.fromUser.email)}`}>Approve and draft lease</ButtonLink>
            )}
            {(["RESPONDED", "SHORTLISTED", "REJECTED"] as const).filter((s) => s !== e.status).map((s) => (
              <Button key={s} size="sm" variant={s === "REJECTED" ? "destructive-outline" : "outline"} className="bg-card px-3.5" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: e.id, status: s })}>
                {s === "RESPONDED" ? "Mark responded" : s === "SHORTLISTED" ? "Shortlist" : "Decline"}
              </Button>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
