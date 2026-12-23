"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, login, register } from "@/lib/api";
import { APP_NAME } from "@/lib/app-name";
import { OWNER_APP_URL, TENANT_APP_URL } from "@/lib/links";
import { safeNext } from "@/lib/safe-next";
import { AuthLayout } from "./AuthLayout";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Callout, ErrorText, Field } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Sign-up / sign-in screen (Midnight split layout: navy art panel + form). Each app signs up its own role; the other role links to the other app. */
export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"), "/dashboard");
  const justReset = mode === "login" && params.get("reset") === "1";
  const justClosed = mode === "login" && params.get("closed") === "1";
  const [err, setErr] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [fe, setFe] = useState<Record<string, string[]>>({});
  const isOwner = APP_NAME === "owner";
  const other = isOwner ? `${TENANT_APP_URL}/${mode}` : `${OWNER_APP_URL}/${mode}`;
  // Settings → Profile in the other app links here with ?email= (same email, separate account per role).
  const prefillEmail = params.get("email") ?? undefined;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    setErr(null);
    setFe({});
    try {
      if (mode === "login") await login(f.email, f.password);
      else
        await register({
          name: f.name,
          email: f.email,
          phone: f.phone ? f.phone.replace(/[\s-]/g, "") : undefined,
          password: f.password,
          role: isOwner ? "OWNER" : "TENANT",
          // Three separate consents, each its own unticked box (DPDP-style: specific, not bundled). The server logs each.
          acceptTerms: f.acceptTerms === "on",
          acceptPrivacy: f.acceptPrivacy === "on",
          acceptHomeTrust: f.acceptHomeTrust === "on",
        });
      router.replace(next);
    } catch (e) {
      setErr(e);
      if (e instanceof ApiError) setFe(e.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  const input = "h-[46px] bg-card";

  return (
    <AuthLayout>
      <form onSubmit={submit} className="flex flex-col gap-3.5">
        <div className="mb-3.5">
          <h1 className="font-display text-[34px] font-extrabold leading-tight tracking-[-.025em]">
            {mode === "register" ? (isOwner ? "List and manage your homes" : "Create your tenant account") : isOwner ? "Welcome back, owner" : "Welcome back"}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {mode === "register"
              ? isOwner ? "Track rent, run repairs and find tenants you can trust." : "Start building a HomeTrust score that travels with you."
              : isOwner ? "Sign in to your owner workspace." : "Sign in to pay rent, raise tickets and see your score."}
          </p>
        </div>
        {justReset && <Callout>Your password was changed. Sign in with your new password.</Callout>}
        {justClosed && <Callout>Your account was closed and your personal data erased. You can create a new account at any time.</Callout>}
        {mode === "register" && (
          <Field label="Full name, as on your ID" error={fe.name?.[0]}>
            <Input name="name" required minLength={2} autoComplete="name" className={input} />
          </Field>
        )}
        <div className={cn(mode === "register" && "grid gap-3.5 sm:grid-cols-2")}>
          <Field label="Email" error={fe.email?.[0]}>
            <Input name="email" type="email" required autoComplete="email" defaultValue={prefillEmail} className={input} />
          </Field>
          {mode === "register" && (
            <Field label="Mobile number" error={fe.phone?.[0]} hint="Optional">
              <Input name="phone" type="tel" inputMode="tel" placeholder="+91 98450 00000" autoComplete="tel" className={input} />
            </Field>
          )}
        </div>
        <Field label="Password" error={fe.password?.[0]} hint={mode === "register" ? "At least 8 characters" : undefined}>
          <Input
            name="password"
            type="password"
            required
            minLength={mode === "register" ? 8 : 1}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            className={input}
          />
        </Field>
        {mode === "login" && (
          <Link href="/forgot-password" className="-mt-1.5 self-end text-[13px] font-semibold text-primary">
            Forgot password?
          </Link>
        )}
        {mode === "register" && <SignupConsents errors={fe} />}
        <ErrorText error={err} />
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Please wait…" : mode === "register" ? "Create account" : "Sign in"}
        </Button>
        {mode === "register" && (
          <p className="text-center text-[12.5px] text-muted-foreground">Next you verify your ID and add an income proof or references. Both are optional, and both raise your starting score.</p>
        )}
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        {mode === "register" ? (
          <>Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-primary">Sign in</Link></>
        ) : (
          <>New to HomeLedger? <Link href={`/register?next=${encodeURIComponent(next)}`} className="font-semibold text-primary">Create an account</Link></>
        )}
      </p>
      <p className="mt-2 text-center text-[13px] text-muted-foreground">
        {isOwner ? "Renting a home?" : "Own a home you rent out?"} <a href={other} className="font-semibold text-primary">{isOwner ? "Go to the tenant app" : "Go to the owner app"}</a>
      </p>
      {mode === "register" && (
        <p className="mt-2 text-center text-[12.5px] text-muted-foreground">
          Already {isOwner ? "a tenant" : "an owner"} on HomeLedger? Use the same email here. Your {isOwner ? "owner" : "tenant"} account is separate, with its own password.
        </p>
      )}
    </AuthLayout>
  );
}

/** Sign-up consents: three separate boxes, none pre-ticked, each linking to the text it accepts. */
function SignupConsents({ errors }: { errors: Record<string, string[]> }) {
  const link = "font-semibold text-primary underline-offset-2 hover:underline";
  const items = [
    {
      name: "acceptTerms",
      label: <>I accept the <Link href="/terms" target="_blank" className={link}>Terms of use</Link>.</>,
    },
    {
      name: "acceptPrivacy",
      label: (
        <>
          I have read the <Link href="/privacy" target="_blank" className={link}>Privacy notice</Link> and consent to HomeLedger using my personal data for the purposes it lists.
        </>
      ),
    },
    {
      name: "acceptHomeTrust",
      label: (
        <>
          I agree to HomeLedger calculating my <Link href="/privacy#hometrust" target="_blank" className={link}>HomeTrust score</Link> from my activity on HomeLedger (rent, repairs, disputes, verification and ratings).
        </>
      ),
    },
  ];
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="mb-1 text-sm font-semibold">Your consent</legend>
      {items.map((i) => (
        <div key={i.name}>
          <Label className="items-start gap-2.5 text-sm font-normal leading-normal text-muted-foreground">
            <Checkbox name={i.name} required aria-invalid={!!errors[i.name]} className="mt-0.5 size-[18px]" />
            <span>{i.label}</span>
          </Label>
          {errors[i.name]?.[0] && <p className="ml-7 mt-1 text-[13px] text-destructive">{errors[i.name]![0]}</p>}
        </div>
      ))}
      <p className="text-[12.5px] text-muted-foreground">
        You can withdraw consent or ask for a copy of your data at any time. We record which version of each text you accepted, and when.
      </p>
    </fieldset>
  );
}
