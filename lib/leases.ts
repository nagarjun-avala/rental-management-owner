import { RENEWAL_WINDOW_DAYS, type LeaseDTO } from "@/contracts";

export const today = () => new Date().toISOString().slice(0, 10);
const plusDays = (iso: string, days: number) => new Date(Date.parse(iso) + days * 86_400_000).toISOString().slice(0, 10);

/** A renewal that hasn't started yet: the lease it follows is still the current one. */
export const isUpcoming = (l: LeaseDTO) => !!l.renewedFromId && l.startDate > today() && ["DRAFT", "PENDING_TENANT", "ACTIVE"].includes(l.status);

/** Upcoming renewals go last, so "the lease for this home" finds the one running now. */
export const currentFirst = <T extends { items: LeaseDTO[] }>(data: T): T => ({ ...data, items: [...data.items].sort((a, b) => Number(isUpcoming(a)) - Number(isUpcoming(b))) });

export const canRenew = (l: LeaseDTO) => !l.renewal && (l.status === "ENDED" || (l.status === "ACTIVE" && l.endDate <= plusDays(today(), RENEWAL_WINDOW_DAYS)));

/** Where a renewal starts from: the day after the current lease, for 11 months, with the yearly increase applied. */
export function renewalDefaults(l: LeaseDTO): LeaseDTO {
  const lastDay = l.status === "ENDED" ? (l.moveOutDate ?? (l.endedAt && l.endedAt.slice(0, 10) < l.endDate ? l.endedAt.slice(0, 10) : l.endDate)) : l.endDate;
  const next = plusDays(lastDay, 1);
  const startDate = next > today() ? next : today();
  const end = new Date(startDate);
  end.setUTCMonth(end.getUTCMonth() + 11);
  end.setUTCDate(end.getUTCDate() - 1);
  return { ...l, startDate, endDate: end.toISOString().slice(0, 10), rentPaise: Math.round((l.rentPaise * (10_000 + l.escalationBps)) / 1_000_000) * 100 };
}
