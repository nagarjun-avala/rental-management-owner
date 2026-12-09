"use client";
/** Phase 5: reviews, KYC/verification, receipts and documents. */
import { useQuery } from "@tanstack/react-query";
import type { KycMeDTO, MyReviewsDTO, RatingSummaryDTO, ReceiptListDTO } from "@/contracts";
import { api, apiFile } from "./api";
import { useAuth } from "./auth";

export function useMyReviews() {
  const { user } = useAuth();
  return useQuery({ queryKey: ["reviews", "me"], queryFn: () => api<MyReviewsDTO>("/reviews/me"), enabled: !!user });
}
export function useUserReviews(userId?: string) {
  return useQuery({ queryKey: ["reviews", "user", userId], queryFn: () => api<RatingSummaryDTO>(`/users/${userId}/reviews`), enabled: !!userId });
}
export function useUserTrust(userId?: string, enabled = true) {
  return useQuery({
    queryKey: ["trust", "user", userId],
    queryFn: () => api<{ badges: string[]; rating: { average: number | null; count: number } | null }>(`/users/${userId}/trust`),
    enabled: !!userId && enabled,
  });
}
export function useKyc() {
  const { user } = useAuth();
  return useQuery({ queryKey: ["kyc"], queryFn: () => api<KycMeDTO>("/kyc/me"), enabled: !!user });
}
export function useReceipts(leaseId?: string, fy?: number) {
  return useQuery({ queryKey: ["receipts", leaseId, fy], queryFn: () => api<ReceiptListDTO>(`/receipts?${new URLSearchParams({ ...(leaseId ? { leaseId } : {}), ...(fy ? { fy: String(fy) } : {}) })}`), enabled: !!leaseId });
}

/** Current Indian financial year (Apr to Mar). */
export const currentFy = (d = new Date()) => (d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1);

/** Downloads a file the API streams (PDF/CSV) with the signed-in user's session, and saves it. */
export async function downloadFile(path: string, fallbackName: string) {
  const res = await apiFile(path);
  const name = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? fallbackName;
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Opens a short-lived signed link the API returns (agreement PDF). */
export async function openSignedFile(path: string) {
  // Open the tab inside the click, then point it at the link (popup blockers allow that).
  const w = window.open("about:blank", "_blank");
  try {
    const r = await api<{ url: string }>(path);
    if (w) {
      w.opener = null;
      w.location.href = r.url;
    } else window.location.href = r.url;
  } catch (err) {
    w?.close();
    throw err;
  }
}
