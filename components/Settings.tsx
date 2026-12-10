"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type FormEvent } from "react";
import { BellIcon, CheckCircle2Icon, ShieldCheckIcon, UserIcon } from "lucide-react";
import { PASSWORD_MIN_LENGTH } from "@/contracts";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Callout, ErrorText, Field, Panel, PanelTitle, Row } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Settings sections. Profile editing (name, phone, verified email change) comes next; until then Profile is read-only. */
export const SETTINGS_SECTIONS = [
  { href: "/settings/profile", label: "Profile", icon: <UserIcon /> },
  { href: "/settings/security", label: "Security", icon: <ShieldCheckIcon /> },
  { href: "/settings/notifications", label: "Notifications", icon: <BellIcon /> },
] as const;

export function SettingsNav() {
  const path = usePathname();
  return (
    <nav aria-label="Settings" className="flex flex-wrap gap-1 rounded-xl bg-muted p-1 sm:w-fit">
      {SETTINGS_SECTIONS.map((s) => {
        const on = path === s.href || path.startsWith(`${s.href}/`);
        return (
          <Link
            key={s.href}
            href={s.href}
            aria-current={on ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors [&_svg]:size-4",
              on ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {s.icon}
            {s.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function SettingsNavFallback() {
  return <div className="h-11 rounded-xl bg-muted sm:w-[380px]" />;
}

/** Settings → Profile. Read-only for now. */
export function ProfileSection() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <Panel>
      <PanelTitle sub="The details on your HomeLedger account.">Profile</PanelTitle>
      <div>
        <Row k="Name" v={user.name} />
        <Row k="Email" v={user.email} />
        <Row k="Mobile number" v={user.phone ?? "Not added"} />
      </div>
      <Callout tone="muted">Editing your name, mobile number and email from here is coming soon.</Callout>
    </Panel>
  );
}

/** Settings → Security: change password. Other devices are signed out; this one stays signed in. */
export function ChangePasswordPanel() {
  const [err, setErr] = useState<unknown>(null);
  const [fe, setFe] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setErr(null);
    setFe({});
    setDone(false);
    if (f.newPassword !== f.confirm) {
      setFe({ confirm: ["The new passwords don't match"] });
      return;
    }
    setBusy(true);
    try {
      await api("/auth/password/change", { method: "POST", json: { currentPassword: f.currentPassword, newPassword: f.newPassword } });
      form.reset();
      setDone(true);
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fieldErrors).length) setFe(e.fieldErrors);
      else setErr(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel>
      <PanelTitle sub="You'll stay signed in here. Any other device signed in to your account is signed out.">Change password</PanelTitle>
      <form onSubmit={submit} className="flex max-w-[460px] flex-col gap-3.5">
        <Field label="Current password" error={fe.currentPassword?.[0]}>
          <Input name="currentPassword" type="password" required autoComplete="current-password" />
        </Field>
        <Field label="New password" error={fe.newPassword?.[0]} hint={`At least ${PASSWORD_MIN_LENGTH} characters`}>
          <Input name="newPassword" type="password" required minLength={PASSWORD_MIN_LENGTH} maxLength={128} autoComplete="new-password" />
        </Field>
        <Field label="Confirm new password" error={fe.confirm?.[0]}>
          <Input name="confirm" type="password" required minLength={PASSWORD_MIN_LENGTH} maxLength={128} autoComplete="new-password" />
        </Field>
        <ErrorText error={err} />
        {done && (
          <p role="status" className="flex items-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm text-accent-foreground">
            <CheckCircle2Icon className="size-4 shrink-0" /> Password changed. We&apos;ve emailed you a confirmation.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Change password"}</Button>
          <Link href="/forgot-password" className="text-[13px] font-semibold text-primary">Forgot your current password?</Link>
        </div>
      </form>
    </Panel>
  );
}
