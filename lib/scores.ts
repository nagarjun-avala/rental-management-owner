"use client";
import { useQuery } from "@tanstack/react-query";
import type { ApplicantScoreDTO, ScoreDTO, ScoreEventDTO } from "@/contracts";
import { api, ApiError } from "./api";
import { useAuth } from "./auth";

/** The signed-in owner's own HomeTrust score (Phase 4). */
export function useMyScore() {
  const { user } = useAuth();
  return useQuery({ queryKey: ["score", "me"], queryFn: () => api<ScoreDTO>("/scores/me"), enabled: !!user, staleTime: 60_000 });
}
export function useScoreEvents(limit = 8) {
  const { user } = useAuth();
  return useQuery({ queryKey: ["score", "events", limit], queryFn: () => api<{ items: ScoreEventDTO[] }>(`/scores/me/events?limit=${limit}`), enabled: !!user });
}

/** An applicant's score: only available while they share it for this enquiry (403 otherwise → null). */
export function useApplicantScore(enquiryId: string | undefined, shared: boolean) {
  return useQuery({
    queryKey: ["applicant-score", enquiryId, shared],
    enabled: !!enquiryId && shared,
    queryFn: async () => {
      try {
        return await api<ApplicantScoreDTO>(`/enquiries/${enquiryId}/applicant-score`);
      } catch (e) {
        if (e instanceof ApiError && e.status === 403) return null;
        throw e;
      }
    },
  });
}

/** The current tenant's score, through the lease (active or in notice). */
export function useTenantScore(leaseId: string | undefined, active: boolean) {
  return useQuery({
    queryKey: ["tenant-score", leaseId],
    enabled: !!leaseId && active,
    queryFn: () => api<ApplicantScoreDTO>(`/leases/${leaseId}/tenant-score`),
  });
}

export function impactLabel(v: number) {
  if (Math.abs(v) < 0.5) return v === 0 ? "0" : v > 0 ? "+<1" : "−<1";
  const r = Math.round(v);
  return r > 0 ? `+${r}` : `−${Math.abs(r)}`;
}
export const fmtScoreDate = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
