"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { DownloadIcon } from "lucide-react";
import {
  ACCOUNT_CLOSURE_ERASES,
  ACCOUNT_CLOSURE_KEEPS,
  CONSENT_LABELS,
  type AccountClosureCheckDTO,
  type ConsentStatusDTO,
} from "@/contracts";
import { ApiError, api, apiFile } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ErrorText, Field, Panel, PanelTitle } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CONSENTS_KEY } from "./ConsentGate";

const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

/** Settings → Privacy: what you consented to, download your data, withdraw consent and close the account. */
export function PrivacySettings() {
  return (
    <>
      <ConsentsPanel />
      <DownloadPanel />
      <ClosePanel />
    </>
  );
}

function ConsentsPanel() {
  const { user } = useAuth();
  const q = useQuery({ queryKey: [...CONSENTS_KEY, user?.id], queryFn: () => api<ConsentStatusDTO>("/auth/consents"), enabled: !!user });
  return (
    <Panel>
      <PanelTitle sub={<>What you agreed to, which version, and when. Read the <Link href="/terms" className="text-primary">Terms of use</Link> and the <Link href="/privacy" className="text-primary">Privacy notice</Link>.</>}>
        Your consents
      </PanelTitle>
      {q.error ? <ErrorText error={q.error} /> : null}
      {q.data && (
        <ul className="flex flex-col divide-y rounded-xl border text-sm">
          {q.data.records.length === 0 && <li className="px-4 py-3 text-muted-foreground">No consents recorded yet.</li>}
          {q.data.records.map((r) => (
            <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3">
              <span className="font-semibold">{CONSENT_LABELS[r.purpose]}</span>
              <span className="text-muted-foreground">
                Version {r.version} · given {when(r.givenAt)}
                {r.withdrawnAt ? ` · withdrawn ${when(r.withdrawnAt)}` : r.version !== q.data.current[r.purpose] ? " · older version" : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-[13px] text-muted-foreground">
        These consents are what HomeLedger needs to run your account, so withdrawing them closes it (below). Sharing your HomeTrust score with an owner is a separate choice per enquiry; stop it from your dashboard.
      </p>
    </Panel>
  );
}

function DownloadPanel() {
  const dl = useMutation({
    mutationFn: async () => {
      const res = await apiFile("/auth/me/export");
      const name = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? "homeledger-data.json";
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    },
  });
  return (
    <Panel>
      <PanelTitle sub="A copy of everything HomeLedger holds about this account (profile, consents, leases, invoices, payments, repairs, reviews, HomeTrust events and notifications), as a JSON file. Photos and documents are listed, not included.">
        Download your data
      </PanelTitle>
      <ErrorText error={dl.error} />
      <Button variant="outline" className="w-fit" disabled={dl.isPending} onClick={() => dl.mutate()}>
        <DownloadIcon /> {dl.isPending ? "Preparing…" : "Download my data"}
      </Button>
    </Panel>
  );
}

function ClosePanel() {
  const [open, setOpen] = useState(false);
  const check = useQuery({ queryKey: ["auth", "close-check"], queryFn: () => api<AccountClosureCheckDTO>("/auth/me/close"), enabled: open });
  const [fe, setFe] = useState<Record<string, string[]>>({});
  const close = useMutation({
    mutationFn: (body: { password: string; confirm: string }) => api("/auth/me/close", { method: "POST", json: body }),
    // A full page load: drops the in-memory session (the server already cleared the sign-in cookie) without the
    // signed-in pages first bouncing to /login?next=...
    onSuccess: () => window.location.replace("/login?closed=1"),
    onError: (e) => setFe(e instanceof ApiError ? e.fieldErrors : {}),
  });

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setFe({});
    close.mutate({ password: f.password ?? "", confirm: f.confirm ?? "" });
  }

  return (
    <Panel className="border-destructive/30">
      <PanelTitle sub="Withdraw your consent, close this account and erase your personal data. This can't be undone.">Withdraw consent and close account</PanelTitle>
      <Button variant="destructive" className="w-fit" onClick={() => setOpen(true)}>Close my account…</Button>
      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { close.reset(); setFe({}); } }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Close your account?</DialogTitle>
            <DialogDescription>Your consents are withdrawn and your personal data erased. Your other HomeLedger account with the same email, if any, is not affected.</DialogDescription>
          </DialogHeader>
          {check.isLoading && <p className="text-sm text-muted-foreground">Checking for anything still open…</p>}
          {check.error ? <ErrorText error={check.error} /> : null}
          {check.data && !check.data.canClose && (
            <div className="flex flex-col gap-2 rounded-xl bg-warn-bg px-4 py-3 text-sm text-warn-fg">
              <b>Settle these first</b>
              <span>The other party depends on them, so the account can be closed once they are finished.</span>
              <ul className="ml-5 list-disc">
                {check.data.blockers.map((b, i) => (
                  <li key={i}><Link href={b.link} className="underline" onClick={() => setOpen(false)}>{b.label}</Link></li>
                ))}
              </ul>
            </div>
          )}
          {check.data?.canClose && (
            <>
              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <b>Erased now</b>
                  <ul className="ml-5 mt-1 list-disc text-muted-foreground">{ACCOUNT_CLOSURE_ERASES.map((x) => <li key={x}>{x}</li>)}</ul>
                </div>
                <div>
                  <b>Kept, without your name</b>
                  <ul className="ml-5 mt-1 list-disc text-muted-foreground">{ACCOUNT_CLOSURE_KEEPS.map((x) => <li key={x}>{x}</li>)}</ul>
                </div>
              </div>
              <p className="text-[13px] text-muted-foreground">
                Want a copy first? Download your data before closing. See <Link href="/privacy#retention" className="text-primary">how long records are kept</Link>.
              </p>
              <form onSubmit={submit} className="flex flex-col gap-3">
                <Field label="Your password" error={fe.password?.[0]}>
                  <Input name="password" type="password" required autoComplete="current-password" />
                </Field>
                <Field label='Type DELETE to confirm' error={fe.confirm?.[0]}>
                  <Input name="confirm" required autoComplete="off" pattern="DELETE" title="Type DELETE in capitals" />
                </Field>
                {close.error && !Object.keys(fe).length ? <ErrorText error={close.error} /> : null}
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Keep my account</Button>
                  <Button type="submit" variant="destructive" disabled={close.isPending}>{close.isPending ? "Closing…" : "Close account and erase data"}</Button>
                </div>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Panel>
  );
}
