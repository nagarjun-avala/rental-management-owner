"use client";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2Icon, CircleDashedIcon, ClockIcon, CopyIcon, XCircleIcon } from "lucide-react";
import { KYC_DOC_INFO, KYC_DOC_TYPES, MAX_REFERENCES, type KycDocType, type KycStepDTO, type ReferenceDTO } from "@/contracts";
import { Callout, Empty, ErrorText, Field, Loading, Page, PageTitle, Panel, PanelTitle, Pill } from "@/components/common";
import { Badges, KycDocRow, KycUploadForm } from "@/components/trust";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { RequireAuth, useAuth } from "@/lib/auth";
import { useKyc } from "@/lib/trust";

const icon = (s: KycStepDTO["status"]) =>
  s === "DONE" ? <CheckCircle2Icon className="size-5 text-good-fg" /> : s === "PENDING" ? <ClockIcon className="size-5 text-warn-fg" /> : s === "REJECTED" ? <XCircleIcon className="size-5 text-bad-fg" /> : <CircleDashedIcon className="size-5 text-muted-foreground" />;

function References({ refs }: { refs: ReferenceDTO[] }) {
  const qc = useQueryClient();
  const [link, setLink] = useState<string | null>(null);
  const add = useMutation({
    mutationFn: (body: Record<string, string | undefined>) => api<ReferenceDTO>("/kyc/references", { method: "POST", json: body }),
    onSuccess: (r) => {
      setLink(r.confirmUrl ?? null);
      qc.invalidateQueries({ queryKey: ["kyc"] });
    },
  });
  const remove = useMutation({ mutationFn: (id: string) => api(`/kyc/references/${id}`, { method: "DELETE" }), onSuccess: () => qc.invalidateQueries({ queryKey: ["kyc"] }) });
  const live = refs.filter((r) => r.status !== "DECLINED").length;
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim() || undefined;
    add.mutate({ name: v("name"), relation: v("relation"), phone: v("phone"), email: v("email") });
    e.currentTarget.reset();
  }
  return (
    <Panel>
      <PanelTitle sub={`Up to ${MAX_REFERENCES}: a previous landlord, your employer or a colleague. Each confirmed reference adds to Verification.`}>References</PanelTitle>
      {refs.map((r) => (
        <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-t py-3 first:border-t-0">
          <div>
            <div className="font-semibold">{r.name} <span className="font-normal text-muted-foreground">· {r.relation}</span></div>
            <div className="text-[13px] text-muted-foreground">{[r.phone, r.email].filter(Boolean).join(" · ")}</div>
          </div>
          <div className="flex items-center gap-2">
            {r.status === "WAITING" && <Button variant="ghost" size="sm" onClick={() => remove.mutate(r.id)}>Remove</Button>}
            <Pill tone={r.status === "CONFIRMED" ? "good" : r.status === "DECLINED" ? "bad" : "warn"}>{r.status === "WAITING" ? "Waiting" : r.status === "CONFIRMED" ? "Confirmed" : "Declined"}</Pill>
          </div>
        </div>
      ))}
      {link && (
        <Callout>
          <div className="mb-2 font-semibold">Send this link to your reference</div>
          <div className="flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded bg-background px-2 py-1 text-[12.5px]">{link}</code>
            <Button size="sm" variant="outline" onClick={() => navigator.clipboard?.writeText(link)}><CopyIcon /> Copy</Button>
          </div>
          <div className="mt-2 text-[12.5px]">It works once. HomeLedger will text and email it for you when messaging is switched on.</div>
        </Callout>
      )}
      {live < MAX_REFERENCES ? (
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <Field label="Name"><Input name="name" required maxLength={80} /></Field>
          <Field label="How they know you"><Input name="relation" required maxLength={60} placeholder="Previous landlord" /></Field>
          <Field label="Phone"><Input name="phone" maxLength={16} placeholder="+91 98450 00000" /></Field>
          <Field label="Email"><Input name="email" type="email" maxLength={160} /></Field>
          <div className="sm:col-span-2"><ErrorText error={add.error} /></div>
          <div><Button type="submit" disabled={add.isPending}>Add reference</Button></div>
        </form>
      ) : (
        !refs.length && <Empty>No references yet.</Empty>
      )}
    </Panel>
  );
}

function Verification() {
  const { user } = useAuth();
  const q = useKyc();
  const role = user?.role ?? "TENANT";
  const props = useQuery({ queryKey: ["properties"], queryFn: () => api<{ items: { id: string; title: string }[] }>("/properties"), enabled: role === "OWNER" });
  const d = q.data;
  const types = KYC_DOC_TYPES.filter((t) => KYC_DOC_INFO[t].roles.includes(role));
  const taken = new Set((d?.documents ?? []).filter((x) => x.status === "PENDING" || x.status === "APPROVED").map((x) => x.type));
  const groups = role === "OWNER"
    ? [{ title: "PAN card", types: ["ID_PAN"] as KycDocType[] }, { title: "Ownership proof", types: ["OWNERSHIP_PROOF", "POWER_OF_ATTORNEY"] as KycDocType[] }, { title: "Other ID (optional)", types: ["ID_AADHAAR", "ID_PASSPORT"] as KycDocType[] }]
    : [{ title: "Government ID", types: ["ID_AADHAAR", "ID_PAN", "ID_PASSPORT"] as KycDocType[] }, { title: "Income proof", types: ["INCOME_PROOF", "EMPLOYER_LETTER"] as KycDocType[] }];

  return (
    <Page narrow>
      <PageTitle
        eyebrow="Verification"
        title={role === "OWNER" ? "Verify your identity and ownership" : "Verify your identity and income"}
        sub={role === "OWNER"
          ? "A verified PAN and ownership proof put “ID verified owner” and “Ownership verified” on your listings, print your PAN on tenants' rent receipts, and raise Compliance and KYC in your HomeTrust score."
          : "Verified ID, income and references show on your enquiries and raise the Verification and Affordability parts of your HomeTrust score. HomeLedger's team checks each document, usually within a working day."}
        action={d ? <Badges badges={d.badges} empty={<Pill>Not verified yet</Pill>} /> : undefined}
      />
      {q.isLoading || !d ? (
        <Loading />
      ) : (
        <>
          <Panel>
            <PanelTitle>Your checklist</PanelTitle>
            <div className="grid gap-3 sm:grid-cols-3">
              {d.steps.map((s) => (
                <div key={s.key} className="flex items-start gap-3 rounded-xl border px-4 py-3">
                  {icon(s.status)}
                  <div>
                    <div className="font-semibold">{s.label}</div>
                    <div className="text-[13px] text-muted-foreground">{s.note ?? (s.status === "DONE" ? "Verified" : s.status === "TODO" ? "Not started" : "")}</div>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
          {groups.map((g) => {
            const free = g.types.filter((t) => types.includes(t) && !taken.has(t));
            const docs = d.documents.filter((x) => g.types.includes(x.type));
            // One document per group at a time: once one is waiting or verified, the form goes away.
            const done = docs.some((x) => x.status === "APPROVED" || x.status === "PENDING");
            return (
              <Panel key={g.title}>
                <PanelTitle>{g.title}</PanelTitle>
                {docs.map((x) => <KycDocRow key={x.id} d={x} />)}
                {!done && free.length > 0 && <KycUploadForm types={free} properties={props.data?.items} />}
              </Panel>
            );
          })}
          {role === "TENANT" && <References refs={d.references} />}
          <Callout tone="muted">
            Your files are stored privately and encrypted at rest. Only you and HomeLedger&apos;s verification team can open them, through links that expire after 5 minutes. We never store your full Aadhaar number.
          </Callout>
        </>
      )}
    </Page>
  );
}

export default function Page_() {
  return (
    <RequireAuth>
      <Verification />
    </RequireAuth>
  );
}
