"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, login, register } from "@/lib/api";
import { APP_NAME } from "@/lib/app-name";
import { OWNER_APP_URL, TENANT_APP_URL } from "@/lib/links";
import { ThemeToggle } from "./theme";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ErrorText, Field, Gauge, Logo } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const STEPS = [
  { k: "Make your account", v: "Choose tenant or owner. You can add the other role later." },
  { k: "Verify who you are", v: "ID, plus income proof or references for tenants, or ownership papers for owners." },
  { k: "Start renting or listing", v: "Search homes with your score beside each minimum, or publish your first listing." },
];

/** Sign-up / sign-in screen from the design. Each app signs up its own role; the other role links to the other app. */
export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const next = useSearchParams().get("next") || "/dashboard";
  const [err, setErr] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [fe, setFe] = useState<Record<string, string[]>>({});
  const isOwner = APP_NAME === "owner";
  const other = isOwner ? `${TENANT_APP_URL}/${mode}` : `${OWNER_APP_URL}/${mode}`;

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
        });
      router.replace(next.startsWith("/") ? next : "/dashboard");
    } catch (e) {
      setErr(e);
      if (e instanceof ApiError) setFe(e.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  const roleBtn = (label: string, on: boolean, href?: string) =>
    on ? (
      <span aria-current="true" className="flex min-h-14 flex-1 items-center justify-center rounded-xl border-2 border-primary bg-accent font-semibold text-accent-foreground">{label}</span>
    ) : (
      <a href={href} className="flex min-h-14 flex-1 items-center justify-center rounded-xl border bg-card font-semibold text-foreground hover:bg-muted">{label}</a>
    );

  return (
    <div className="flex min-h-screen flex-wrap">
      <div className="flex min-w-0 flex-[1_1_520px] flex-col p-8">
        <div className="flex items-center justify-between">
          <Logo href="/" />
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center py-8">
          <form onSubmit={submit} className="flex w-full max-w-[440px] flex-col gap-[18px]">
            <div>
              <h1 className="mb-1 font-display text-[32px] font-bold leading-tight">{mode === "register" ? "Create your account" : "Welcome back"}</h1>
              <div className="text-muted-foreground">
                {mode === "register" ? (
                  <>Already have one? <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-accent-foreground">Sign in</Link></>
                ) : (
                  <>New to HomeLedger? <Link href={`/register?next=${encodeURIComponent(next)}`} className="font-semibold text-accent-foreground">Create an account</Link></>
                )}
              </div>
            </div>
            <div role="group" aria-label="I am a" className="flex gap-2.5">
              {roleBtn("I am a tenant", !isOwner, other)}
              {roleBtn("I am an owner", isOwner, other)}
            </div>
            {mode === "register" && (
              <>
                <Field label="Full name, as on your ID" error={fe.name?.[0]}>
                  <Input name="name" required minLength={2} autoComplete="name" className="min-h-12 bg-card" />
                </Field>
              </>
            )}
            <Field label="Email" error={fe.email?.[0]}>
              <Input name="email" type="email" required autoComplete="email" className="min-h-12 bg-card" />
            </Field>
            {mode === "register" && (
              <Field label="Mobile number" error={fe.phone?.[0]} hint="Optional. 10-digit Indian mobile.">
                <Input name="phone" type="tel" inputMode="tel" placeholder="+91 98450 00000" autoComplete="tel" className="min-h-12 bg-card" />
              </Field>
            )}
            <Field label="Password" error={fe.password?.[0]} hint={mode === "register" ? "At least 8 characters" : undefined}>
              <Input
                name="password"
                type="password"
                required
                minLength={mode === "register" ? 8 : 1}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                className="min-h-12 bg-card"
              />
            </Field>
            {mode === "register" && (
              <Label className="items-start gap-2.5 text-sm font-normal leading-normal text-muted-foreground">
                <Checkbox name="terms" required className="mt-0.5 size-[18px]" />
                I agree to the terms and to my rent and repair history being used to calculate my HomeTrust score.
              </Label>
            )}
            <ErrorText error={err} />
            <Button type="submit" disabled={busy} size="lg">
              {busy ? "Please wait…" : mode === "register" ? "Create account" : "Sign in"}
            </Button>
            {mode === "register" && (
              <div className="text-[13px] text-muted-foreground">Next you verify your ID and add an income proof or references. Both are optional, and both raise your starting score.</div>
            )}
          </form>
        </div>
      </div>
      <aside className={cn("flex min-w-0 flex-[1_1_420px] flex-col justify-center gap-6 bg-accent px-10 py-12 text-accent-foreground")}>
        <div className="max-w-[16ch] font-display text-[32px] font-bold leading-tight">Your first score is ready in minutes</div>
        <ol className="flex max-w-[44ch] flex-col gap-4">
          {STEPS.map((s, i) => (
            <li key={s.k} className="flex items-start gap-3.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">{i + 1}</span>
              <span>
                <b>{s.k}</b>
                <br />
                <span className="text-sm text-foreground">{s.v}</span>
              </span>
            </li>
          ))}
        </ol>
        <div className="flex max-w-[360px] items-center gap-4 rounded-2xl bg-card px-5 py-5 text-foreground">
          <Gauge score={782} width={120} scale={false} />
          <div className="text-sm text-muted-foreground">An example score. Yours starts from a neutral value and moves as you pay, repair and renew.</div>
        </div>
      </aside>
    </div>
  );
}
