"use client";
import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ConsentPurpose, ConsentStatusDTO } from "@/contracts";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ErrorText } from "@/components/common";
import { api, logout } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const TEXT: Record<ConsentPurpose, { label: React.ReactNode }> = {
  TERMS: { label: <>I accept the <Link href="/terms" target="_blank" className="font-semibold text-primary">Terms of use</Link>.</> },
  PRIVACY: {
    label: <>I have read the <Link href="/privacy" target="_blank" className="font-semibold text-primary">Privacy notice</Link> and consent to HomeLedger using my personal data for the purposes it lists.</>,
  },
  HOMETRUST: {
    label: <>I agree to HomeLedger calculating my <Link href="/privacy#hometrust" target="_blank" className="font-semibold text-primary">HomeTrust score</Link> from my activity on HomeLedger.</>,
  },
};

export const CONSENTS_KEY = ["auth", "consents"] as const;

/**
 * Asks a signed-in user for any consent they haven't given to the current text: accounts made before the consent
 * log, or after a Terms/Privacy/HomeTrust text changed (contracts/legal.ts CONSENT_VERSIONS). Can't be dismissed;
 * the only other way out is signing out.
 */
export function ConsentGate() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const status = useQuery({ queryKey: [...CONSENTS_KEY, user?.id], queryFn: () => api<ConsentStatusDTO>("/auth/consents"), enabled: !!user, staleTime: 5 * 60_000 });
  const [ticked, setTicked] = useState<Partial<Record<ConsentPurpose, boolean>>>({});
  const give = useMutation({
    mutationFn: (purposes: ConsentPurpose[]) => api<ConsentStatusDTO>("/auth/consents", { method: "POST", json: { purposes } }),
    onSuccess: (s) => qc.setQueryData([...CONSENTS_KEY, user?.id], s),
  });
  const missing = status.data?.missing ?? [];
  if (!user || missing.length === 0) return null;
  const allTicked = missing.every((p) => ticked[p]);
  const renewal = (status.data?.records.length ?? 0) > 0;

  return (
    <Dialog open>
      <DialogContent showCloseButton={false} onEscapeKeyDown={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()} className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>{renewal ? "We've updated our terms" : "Before you continue"}</DialogTitle>
          <DialogDescription>
            {renewal
              ? "Some of the texts you agreed to have changed. Please read them and tick each box to keep using HomeLedger."
              : "We need your consent to keep running your account. Please read each text and tick its box."}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          {missing.map((p) => (
            <Label key={p} className="items-start gap-2.5 text-sm font-normal leading-normal text-muted-foreground">
              <Checkbox checked={!!ticked[p]} onCheckedChange={(v) => setTicked((t) => ({ ...t, [p]: v === true }))} className="mt-0.5 size-[18px]" />
              <span>{TEXT[p].label}</span>
            </Label>
          ))}
        </div>
        <ErrorText error={give.error} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={() => logout()}>Sign out</Button>
          <Button disabled={!allTicked || give.isPending} onClick={() => give.mutate(missing)}>
            {give.isPending ? "Saving…" : "Agree and continue"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
