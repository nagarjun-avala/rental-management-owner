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

/** Sign-up / sign-in screen (Midnight split layout: navy art panel + form). Each app signs up its own role; the other role links to the other app. */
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

  const art = isOwner
    ? { head: "Run your rentals like a finance team.", copy: "Razorpay payouts straight to your bank, tenant scoring and a ledger that always balances." }
    : { head: "Your rent history, finally working for you.", copy: "UPI rent payments, repair credits and a live HomeTrust score in one dashboard." };
  const input = "h-[46px] bg-card";

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Navy art panel with violet and teal glows */}
      <aside className="relative hidden overflow-hidden bg-[#0d1230] text-white lg:block">
        <div aria-hidden="true" className="glow-violet absolute -left-[200px] -top-[300px] size-[900px]" />
        <div aria-hidden="true" className="glow-teal absolute -bottom-[300px] -right-[300px] size-[700px]" />
        <div className="relative flex h-full flex-col px-[52px] py-11">
          <Logo href="/" className="text-white" />
          <h2 className="mt-auto max-w-[520px] font-display text-[44px] font-extrabold leading-[1.1] tracking-[-.03em]">{art.head}</h2>
          <p className="mb-7 mt-3.5 max-w-[470px] text-[17px] text-white/85">{art.copy}</p>
          <div className="flex max-w-[470px] items-center gap-6 rounded-2xl bg-card px-6 py-5 text-foreground shadow-[0_20px_50px_rgba(0,0,0,.18)]">
            <Gauge score={782} width={170} />
            <div className="text-sm text-muted-foreground">
              <b className="block text-foreground">An example HomeTrust score</b>
              Yours starts from a neutral value and moves as you pay, repair and renew.
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 items-center justify-center px-6 py-12">
        <div className="w-full max-w-[440px]">
          <div className="mb-14 flex items-center justify-between">
            <Logo href="/" />
            <div className="flex items-center gap-2.5">
              <span className="rounded-full border border-input px-2.5 py-1 text-[11.5px] font-bold uppercase tracking-[.08em] text-muted-foreground">{isOwner ? "For owners" : "For tenants"}</span>
              <ThemeToggle />
            </div>
          </div>
          <form onSubmit={submit} className="flex flex-col gap-3.5">
            <div className="mb-3.5">
              <h1 className="font-display text-[34px] font-extrabold leading-tight tracking-[-.025em]">
                {mode === "register" ? (isOwner ? "List and manage your homes" : "Create your tenant account") : isOwner ? "Welcome back, owner" : "Welcome back"}
              </h1>
              <p className="mt-2 text-muted-foreground">
                {mode === "register"
                  ? isOwner ? "Collect rent online, track repairs and find tenants you can trust." : "Start building a HomeTrust score that travels with you."
                  : isOwner ? "Sign in to your owner workspace." : "Sign in to pay rent, raise tickets and see your score."}
              </p>
            </div>
            {mode === "register" && (
              <Field label="Full name, as on your ID" error={fe.name?.[0]}>
                <Input name="name" required minLength={2} autoComplete="name" className={input} />
              </Field>
            )}
            <div className={cn(mode === "register" && "grid gap-3.5 sm:grid-cols-2")}>
              <Field label="Email" error={fe.email?.[0]}>
                <Input name="email" type="email" required autoComplete="email" className={input} />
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
            {mode === "register" && (
              <Label className="items-start gap-2.5 text-sm font-normal leading-normal text-muted-foreground">
                <Checkbox name="terms" required className="mt-0.5 size-[18px]" />
                I agree to the terms and to my rent and repair history being used to calculate my HomeTrust score.
              </Label>
            )}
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
        </div>
      </div>
    </div>
  );
}
