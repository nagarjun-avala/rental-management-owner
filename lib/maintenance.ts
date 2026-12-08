"use client";
/**
 * Phase 3 data hooks shared by the tenant and owner apps (same file in both repos):
 * tickets, repair bills, repair credit, inspections, deposit, disputes and notifications.
 */
import { useQuery } from "@tanstack/react-query";
import type {
  DepositSettlementDTO,
  DisputeDTO,
  ExpenseDTO,
  InspectionDTO,
  InspectionKind,
  LeaseCreditDTO,
  NotificationListDTO,
  TicketDTO,
  VendorDTO,
} from "@/contracts";
import { api } from "./api";

type Items<T> = { items: T[] };

export const useTickets = (q: { leaseId?: string; open?: boolean } = {}) => {
  const qs = new URLSearchParams({ ...(q.leaseId ? { leaseId: q.leaseId } : {}), ...(q.open ? { open: "true" } : {}) }).toString();
  return useQuery({ queryKey: ["tickets", q], queryFn: () => api<Items<TicketDTO>>(`/tickets${qs ? `?${qs}` : ""}`) });
};
export const useTicket = (id: string) => useQuery({ queryKey: ["ticket", id], queryFn: () => api<TicketDTO>(`/tickets/${id}`), enabled: !!id });
export const useExpenses = (leaseId?: string) =>
  useQuery({ queryKey: ["expenses", leaseId ?? "all"], queryFn: () => api<Items<ExpenseDTO>>(`/expenses${leaseId ? `?leaseId=${leaseId}` : ""}`) });
export const useCredit = (leaseId?: string) =>
  useQuery({ queryKey: ["credit", leaseId], queryFn: () => api<LeaseCreditDTO>(`/leases/${leaseId}/credit`), enabled: !!leaseId });
export const useInspection = (leaseId: string, kind: InspectionKind) =>
  useQuery({ queryKey: ["inspection", leaseId, kind], queryFn: () => api<InspectionDTO>(`/leases/${leaseId}/inspections/${kind === "MOVE_IN" ? "move-in" : "move-out"}`) });
export const useDeposit = (leaseId: string, enabled = true) =>
  useQuery({ queryKey: ["deposit", leaseId], queryFn: () => api<DepositSettlementDTO>(`/leases/${leaseId}/deposit`), enabled });
export const useDisputes = () => useQuery({ queryKey: ["disputes"], queryFn: () => api<Items<DisputeDTO>>("/disputes") });
export const useDispute = (id: string) => useQuery({ queryKey: ["dispute", id], queryFn: () => api<DisputeDTO>(`/disputes/${id}`), enabled: !!id });
export const useVendors = (archived = false) =>
  useQuery({ queryKey: ["vendors", archived], queryFn: () => api<Items<VendorDTO>>(`/vendors${archived ? "?archived=true" : ""}`) });
export const useNotifications = (enabled: boolean) =>
  useQuery({ queryKey: ["notifications"], queryFn: () => api<NotificationListDTO>("/notifications"), enabled, refetchInterval: 60_000 });

/** Presigned upload: PUT the file straight to storage. */
export async function putFile(upload: { url: string; method: string; headers: Record<string, string> }, file: File) {
  const res = await fetch(upload.url, { method: upload.method, headers: upload.headers, body: file });
  if (!res.ok) throw new Error(`${file.name}: upload failed (${res.status})`);
}

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** e.g. "8 Dec, 4:30 pm" in the viewer's time zone. */
export const fmtWhen = (s: string) => new Date(s).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** "in 3 hours", "2 days ago". */
export function relTime(s: string, now = Date.now()) {
  const ms = new Date(s).getTime() - now;
  const abs = Math.abs(ms);
  const [n, unit] = abs < 3_600_000 ? [Math.max(1, Math.round(abs / 60_000)), "minute"] : abs < 86_400_000 ? [Math.round(abs / 3_600_000), "hour"] : [Math.round(abs / 86_400_000), "day"];
  const u = `${n} ${unit}${n === 1 ? "" : "s"}`;
  return ms >= 0 ? `in ${u}` : `${u} ago`;
}

/** Rupees typed in a form -> paise. Accepts "1,500" and "1500.50". */
export const toPaise = (v: FormDataEntryValue | null) => Math.round(Number(String(v ?? "").replace(/[,₹\s]/g, "")) * 100);
export const pct = (bps: number) => `${Math.round(bps) / 100}%`;
