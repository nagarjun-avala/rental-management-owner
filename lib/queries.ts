"use client";
import { useQuery } from "@tanstack/react-query";
import type { EnquiryDTO, InvoiceFilter, InvoiceListDTO, LeaseDTO, ListingDTO, OwnerRentSummaryDTO, PayoutAccountDTO, PropertyDTO, RentUpiDTO } from "@/contracts";
import { api } from "./api";
import { currentFirst } from "./leases";

export type OwnerListing = ListingDTO & { enquiryCount: number };

export const useProperties = () => useQuery({ queryKey: ["properties"], queryFn: () => api<{ items: PropertyDTO[] }>("/properties") });
export const useProperty = (id: string) => useQuery({ queryKey: ["property", id], queryFn: () => api<PropertyDTO>(`/properties/${id}`), enabled: !!id });
export const useMyListings = (propertyId?: string) =>
  useQuery({
    queryKey: ["listings", propertyId ?? "all"],
    queryFn: () => api<{ items: OwnerListing[] }>(`/listings/mine${propertyId ? `?propertyId=${propertyId}` : ""}`),
  });
export const useListing = (id: string) => useQuery({ queryKey: ["listing", id], queryFn: () => api<ListingDTO>(`/listings/${id}`), enabled: !!id });
export const useListingEnquiries = (id: string) =>
  useQuery({ queryKey: ["enquiries", id], queryFn: () => api<{ items: EnquiryDTO[] }>(`/listings/${id}/enquiries`) });
export const useReceivedEnquiries = () => useQuery({ queryKey: ["enquiries", "all"], queryFn: () => api<{ items: EnquiryDTO[] }>("/enquiries/received") });
export const useLeases = () => useQuery({ queryKey: ["leases"], queryFn: () => api<{ items: LeaseDTO[] }>("/leases"), select: currentFirst });
export const useLease = (id: string) => useQuery({ queryKey: ["lease", id], queryFn: () => api<LeaseDTO>(`/leases/${id}`) });

/** Joins properties with their live listing and open lease for portfolio views. */
export function usePortfolio() {
  const props = useProperties();
  const listings = useMyListings();
  const leases = useLeases();
  const rows = (props.data?.items ?? []).map((p) => {
    const lease = leases.data?.items.find((l) => l.propertyId === p.id && ["ACTIVE", "NOTICE", "PENDING_TENANT"].includes(l.status));
    const ls = (listings.data?.items ?? []).filter((l) => l.property.id === p.id);
    const live = ls.find((l) => l.status === "ACTIVE") ?? ls.find((l) => l.status === "PAUSED") ?? ls.find((l) => l.status === "DRAFT");
    const occupied = lease && lease.status !== "PENDING_TENANT";
    return { property: p, lease, listing: live, occupied: !!occupied };
  });
  return { rows, isLoading: props.isLoading || listings.isLoading || leases.isLoading, leases, listings, props };
}

// ---------- Phase 2: rent ----------
export const useInvoices = (filter: InvoiceFilter = "ALL", leaseId?: string, opts: { enabled?: boolean } = {}) =>
  useQuery({
    queryKey: ["invoices", filter, leaseId ?? "all"],
    queryFn: () => api<InvoiceListDTO>(`/invoices?filter=${filter}&pageSize=100${leaseId ? `&leaseId=${leaseId}` : ""}`),
    enabled: opts.enabled ?? true,
  });
export const useRentSummary = () => useQuery({ queryKey: ["invoices", "summary"], queryFn: () => api<OwnerRentSummaryDTO>("/invoices/summary") });
export const usePayoutAccount = () =>
  useQuery({ queryKey: ["payout-account"], queryFn: () => api<{ account: PayoutAccountDTO | null; gateway: "MOCK" | "RAZORPAY" | "NONE" }>("/payout-account") });
export const useRentUpi = () => useQuery({ queryKey: ["rent-upi"], queryFn: () => api<RentUpiDTO>("/payout-account/upi") });
