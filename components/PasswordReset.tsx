"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { MailCheckIcon } from "lucide-react";
import { PASSWORD_MIN_LENGTH, PASSWORD_RESET_TTL_MINUTES } from "@/contracts";
import { ApiError, api } from "@/lib/api";
import { AuthLayout } from "./AuthLayout";
import { Callout, ErrorText, Field } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormSkeleton } from "@/components/loading";

const input = "h-[46px] bg-card";

function Heading({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mb-3.5">
      <h1 className="font-display text-[34px] font-extrabold leading-tight tracking-[-.025em]">{title}</h1>
      <p className="mt-2 text-muted-foreground">{sub}</p>
    </div>
  );
}

const BackToSignIn = () => (
  <p className="mt-6 text-center text-sm text-muted-foreground">
    Remembered it? <Link href="/login" className="font-semibold text-primary">Back to sign in</Link>
  </p>
);

/** /forgot-password: asks for the email. The server answers the same way whether or not the email has an account. */
export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [err, setErr] = useState<unknown>(null);
  const [fe, setFe] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    setBusy(true);
    setErr(null);
    setFe({});
    try {
      await api("/auth/password/forgot", { method: "POST", json: { email } });
      setSentTo(email);
    } catch (e) {
      setErr(e);
      if (e instanceof ApiError) setFe(e.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  if (sentTo) {
    return (
      <AuthLayout>
        <div className="flex flex-col gap-3.5">
          <div className="grid size-12 place-items-center rounded-2xl bg-accent text-accent-foreground">
            <MailCheckIcon className="size-6" />
          </div>
          <Heading title="Check your email" sub={`If ${sentTo} has a HomeLedger account, we've sent it a link to reset the password.`} />
          <Callout tone="muted">
            The link works once, for {PASSWORD_RESET_TTL_MINUTES} minutes. Nothing there? Check spam, or wait a minute and ask again.
          </Callout>
          <Button variant="outline" className="w-full" onClick={() => setSentTo(null)}>
            Use a different email
          </Button>
        </div>
        <BackToSignIn />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <form onSubmit={submit} className="flex flex-col gap-3.5">
        <Heading title="Forgot your password?" sub="Enter the email you sign in with and we'll send you a link to set a new one." />
        <Field label="Email" error={fe.email?.[0]}>
          <Input name="email" type="email" required autoComplete="email" autoFocus className={input} />
        </Field>
        <ErrorText error={err} />
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Please wait…" : "Send reset link"}
        </Button>
      </form>
      <BackToSignIn />
    </AuthLayout>
  );
}

/**
 * /reset-password#token=...: the token arrives in the URL fragment (never sent to any server by the browser).
 * It is read once, then removed from the address bar so it doesn't linger in history or get shared.
 */
export function ResetPasswordForm() {
  const router = useRouter();
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [err, setErr] = useState<unknown>(null);
  const [fe, setFe] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (t) window.history.replaceState(null, "", window.location.pathname);
    // Reading the fragment is only possible after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToken(t || null);
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setErr(null);
    setFe({});
    if (f.password !== f.confirm) {
      setFe({ confirm: ["The passwords don't match"] });
      return;
    }
    setBusy(true);
    try {
      await api("/auth/password/reset", { method: "POST", json: { token, password: f.password } });
      router.replace("/login?reset=1");
    } catch (e) {
      setErr(e);
      if (e instanceof ApiError) setFe(e.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  if (token === undefined) return <AuthLayout><FormSkeleton fields={2} /></AuthLayout>;

  if (token === null) {
    return (
      <AuthLayout>
        <div className="flex flex-col gap-3.5">
          <Heading title="This link isn't complete" sub="Open the reset link from your email again, or ask for a new one." />
          <Button asChild className="w-full">
            <Link href="/forgot-password">Ask for a new link</Link>
          </Button>
        </div>
        <BackToSignIn />
      </AuthLayout>
    );
  }

  const expired = err instanceof ApiError && /expired or was already used/.test(err.message);

  return (
    <AuthLayout>
      <form onSubmit={submit} className="flex flex-col gap-3.5">
        <Heading title="Set a new password" sub="Choose a password you don't use anywhere else. You'll be signed out on all your devices." />
        <Field label="New password" error={fe.password?.[0]} hint={`At least ${PASSWORD_MIN_LENGTH} characters`}>
          <Input name="password" type="password" required minLength={PASSWORD_MIN_LENGTH} maxLength={128} autoComplete="new-password" autoFocus className={input} />
        </Field>
        <Field label="Confirm new password" error={fe.confirm?.[0]}>
          <Input name="confirm" type="password" required minLength={PASSWORD_MIN_LENGTH} maxLength={128} autoComplete="new-password" className={input} />
        </Field>
        <ErrorText error={err} />
        {expired ? (
          <Button asChild className="w-full">
            <Link href="/forgot-password">Ask for a new link</Link>
          </Button>
        ) : (
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Please wait…" : "Set new password"}
          </Button>
        )}
      </form>
      <BackToSignIn />
    </AuthLayout>
  );
}
