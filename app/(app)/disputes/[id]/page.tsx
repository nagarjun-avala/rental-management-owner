"use client";
import Link from "next/link";
import { use } from "react";
import { ArrowLeftIcon } from "lucide-react";
import { formatINR, maintenanceLabel } from "@/contracts";
import { ErrorText, Page, PageTitle, Panel, PanelTitle, Row, PageLoading } from "@/components/common";
import { DisputeStatusPill, DisputeThread } from "@/components/maintenance";
import { RequireAuth } from "@/lib/auth";
import { fmtWhen, useDispute } from "@/lib/maintenance";

function DisputeView({ id }: { id: string }) {
  const q = useDispute(id);
  if (q.isLoading) return <PageLoading />;
  if (q.error || !q.data) return <Page><ErrorText error={q.error} /></Page>;
  const d = q.data;
  return (
    <Page>
      <Link href="/maintenance" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeftIcon className="size-4" /> Maintenance</Link>
      <PageTitle eyebrow={`${d.number} · ${maintenanceLabel(d.kind)}`} title={d.subjectLabel} sub={`Raised by ${d.raisedBy.name} on ${fmtWhen(d.createdAt)}`} action={<DisputeStatusPill s={d.status} />} />
      <div className="flex flex-wrap items-start gap-6">
        <Panel className="min-w-0 flex-[2_1_520px] gap-4">
          <PanelTitle sub="Both of you and HomeLedger can read this">Timeline</PanelTitle>
          <DisputeThread d={d} />
        </Panel>
        <Panel className="min-w-0 flex-[1_1_300px] gap-1">
          <PanelTitle>Details</PanelTitle>
          <Row k="Home" v={d.property.title} />
          <Row k="Raised by" v={`${d.raisedBy.name} (${d.raisedBy.role.toLowerCase()})`} />
          <Row k="Against" v={`${d.against.name} (${d.against.role.toLowerCase()})`} />
          {d.amountPaise !== null && <Row k="Amount in question" v={formatINR(d.amountPaise)} />}
          <Row k="HomeLedger reviewer" v={d.assignedAdmin?.name ?? "Not assigned yet"} />
        </Panel>
      </div>
    </Page>
  );
}

export default function Page_({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <DisputeView id={id} />
    </RequireAuth>
  );
}
