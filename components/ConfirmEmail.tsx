"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { MailCheckIcon } from "lucide-react";
import type { EmailChangedDTO, UserDTO } from "@/contracts";
import { ApiError, api, updateSessionUser } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { AuthLayout } from "./AuthLayout";
import { ErrorText } from "@/components/common";
import { Button } from "@/components/ui/button";
import { FormSkeleton } from "@/components/loading";

function Heading({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mb-3.5">
      <h1 className="font-display text-[34px] font-extrabold leading-tight tracking-[-.025em]">{title}</h1>
      <p className="mt-2 text-muted-foreground">{sub}</p>
    </div>
  );
}

/**
 * /confirm-email#token=...: the link emailed to a new address from Settings → Profile. The token is read from the
 * fragment once and removed from the address bar. The change applies only when the button is pressed, so a mail
 * scanner opening the link can't confirm it.
 */
export function ConfirmEmailChange() {
  const { user } = useAuth();
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<unknown>(null);
  const [changedTo, setChangedTo] = useState<string | null>(null);

  useEffect(() => {
    const t = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (t) window.history.replaceState(null, "", window.location.pathname);
    // Reading the fragment is only possible after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToken(t || null);
  }, []);

  async function confirm() {
    setBusy(true);
    setErr(null);
    try {
      const r = await api<EmailChangedDTO>("/auth/email/confirm", { method: "POST", json: { token } });
      setChangedTo(r.email);
      // Signed in here: show the new email straight away.
      if (user) {
        const me = await api<{ user: UserDTO }>("/auth/me").catch(() => null);
        if (me) updateSessionUser(me.user);
      }
    } catch (e) {
      setErr(e);
    } finally {
      setBusy(false);
    }
  }

  if (token === undefined) return <AuthLayout><FormSkeleton fields={2} /></AuthLayout>;

  const next = user ? (
    <Button asChild className="w-full"><Link href="/settings/profile">Back to Settings</Link></Button>
  ) : (
    <Button asChild className="w-full"><Link href="/login">Sign in</Link></Button>
  );

  if (changedTo) {
    return (
      <AuthLayout>
        <div className="flex flex-col gap-3.5">
          <div className="grid size-12 place-items-center rounded-2xl bg-accent text-accent-foreground">
            <MailCheckIcon className="size-6" />
          </div>
          <Heading title="Email changed" sub={`From now on, sign in with ${changedTo}. We've let your old address know.`} />
          {next}
        </div>
      </AuthLayout>
    );
  }

  if (token === null) {
    return (
      <AuthLayout>
        <div className="flex flex-col gap-3.5">
          <Heading title="This link isn't complete" sub="Open the confirmation link from your email again, or ask for a new one in Settings → Profile." />
          {next}
        </div>
      </AuthLayout>
    );
  }

  const dead = err instanceof ApiError && (err.status === 400 || err.status === 409);

  return (
    <AuthLayout>
      <div className="flex flex-col gap-3.5">
        <Heading title="Confirm your new email" sub="Press the button to start signing in to HomeLedger with this address." />
        <ErrorText error={err} />
        {dead ? (
          next
        ) : (
          <Button className="w-full" onClick={confirm} disabled={busy}>
            {busy ? "Confirming…" : "Confirm new email"}
          </Button>
        )}
      </div>
    </AuthLayout>
  );
}
