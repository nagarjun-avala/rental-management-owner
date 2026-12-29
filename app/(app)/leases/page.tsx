"use client";
import { RequireAuth } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CalendarIcon, FileTextIcon, PlusIcon, ShieldCheckIcon } from "lucide-react";
import { formatINR, label, type LeaseDTO } from "@/contracts";
import { Avatar, ButtonLink, Empty, Loading, Page, PageTitle, Panel, Pill, Stat, toneFor } from "@/components/common";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useLeases } from "@/lib/queries";
import { isUpcoming } from "@/lib/leases";
import { Invites } from "@/components/Invites";
import { cn } from "@/lib/utils";

const fmt = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const GROUPS = {
  ALL: { label: "All", has: () => true },
  ACTIVE: { label: "Active", has: (l: LeaseDTO) => l.status === "ACTIVE" || l.status === "NOTICE" },
  OFFER: { label: "Offer sent", has: (l: LeaseDTO) => l.status === "PENDING_TENANT" || l.status === "DRAFT" },
  ENDED: { label: "Ended", has: (l: LeaseDTO) => l.status === "ENDED" || l.status === "CANCELLED" },
} as const;
type Group = keyof typeof GROUPS;

/** Every lease across the portfolio (Midnight "Leases"). */
function LeasesView() {
  const router = useRouter();
  const leases = useLeases();
  const [group, setGroup] = useState<Group>("ALL");
  const all = leases.data?.items ?? [];
  // Money and renewal dates count the running lease, not its renewal that starts later.
  const active = all.filter((l) => GROUPS.ACTIVE.has(l) && !isUpcoming(l));
  const offers = all.filter(GROUPS.OFFER.has);
  const ended = all.filter(GROUPS.ENDED.has);
  const next = [...active].sort((a, b) => a.endDate.localeCompare(b.endDate))[0];
  const shown = all.filter(GROUPS[group].has);

  return (
    <Page>
      <PageTitle
        eyebrow="Leases"
        title="Leases"
        sub={leases.isLoading ? " " : `${active.length} active · ${offers.length} ${offers.length === 1 ? "offer" : "offers"} · ${ended.length} ended`}
        action={<ButtonLink href="/listings" title="Open a rent listing to draft a lease"><PlusIcon /> New lease</ButtonLink>}
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-5">
        <Stat label="Active leases" icon={<FileTextIcon />} value={active.length} sub={`${formatINR(active.reduce((s, l) => s + l.rentPaise, 0))} base rent / month`} />
        <Stat label="Next renewal" icon={<CalendarIcon />} value={next ? fmt(next.endDate) : "—"} sub={next ? `${next.tenant.name} · ${next.property.title}` : "No active leases"} />
        <Stat label="Deposits held" icon={<ShieldCheckIcon />} value={formatINR(active.reduce((s, l) => s + l.depositPaise, 0))} sub={`Across ${active.length} ${active.length === 1 ? "lease" : "leases"}`} />
      </div>
      <Invites />
      <Panel>
        <div role="tablist" aria-label="Filter leases" className="inline-flex w-fit flex-wrap gap-0.5 rounded-[10px] bg-muted p-1">
          {(Object.keys(GROUPS) as Group[]).map((g) => (
            <button
              key={g}
              role="tab"
              aria-selected={group === g}
              onClick={() => setGroup(g)}
              className={cn("rounded-[7px] px-3.5 py-1.5 text-sm font-semibold", group === g ? "bg-card text-foreground shadow-[0_1px_3px_rgba(13,18,48,.1)] dark:bg-[#2a3170]" : "text-muted-foreground hover:text-foreground")}
            >
              {GROUPS[g].label} {all.filter(GROUPS[g].has).length}
            </button>
          ))}
        </div>
        {leases.isLoading ? (
          <Loading />
        ) : shown.length ? (
          <Table className="min-w-[760px]">
            <TableHeader>
              <TableRow>
                <TableHead>Property</TableHead><TableHead>Tenant</TableHead><TableHead>Term</TableHead>
                <TableHead className="text-right">Rent</TableHead><TableHead className="text-right">Deposit</TableHead><TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((l) => (
                <TableRow key={l.id} className="cursor-pointer" onClick={() => router.push(`/leases/${l.id}`)}>
                  <TableCell className="whitespace-normal font-medium">{l.property.title}</TableCell>
                  <TableCell><span className="flex items-center gap-2.5"><Avatar name={l.tenant.name} size={34} />{l.tenant.name}</span></TableCell>
                  <TableCell className="tabular">{fmt(l.startDate)} – {fmt(l.endDate)}</TableCell>
                  <TableCell className="tabular text-right">{formatINR(l.rentPaise)}</TableCell>
                  <TableCell className="tabular text-right">{formatINR(l.depositPaise)}</TableCell>
                  <TableCell><Pill tone={toneFor(l.status)}>{l.status === "PENDING_TENANT" ? "Offer sent · awaiting tenant" : l.status === "ACTIVE" && isUpcoming(l) ? "Renewal signed" : label(l.status)}</Pill></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <Empty>{all.length ? "No leases in this group." : "No leases yet. Approve an applicant on one of your listings to draft one."}</Empty>
        )}
      </Panel>
    </Page>
  );
}

// Signed-in only. The gate sits in the page (not the layout) so Next can render and validate this segment.
export default function Leases() {
  return (
    <RequireAuth>
      <LeasesView />
    </RequireAuth>
  );
}
