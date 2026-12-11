"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellIcon, CheckCircle2Icon, LockIcon, MailIcon, ShieldCheckIcon, UserIcon } from "lucide-react";
import { EMAIL_CHANGE_TTL_MINUTES, PASSWORD_MIN_LENGTH, type EmailChangeStatusDTO, type UserDTO } from "@/contracts";
import { ApiError, api, updateSessionUser } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { APP_NAME } from "@/lib/app-name";
import { OWNER_APP_URL, TENANT_APP_URL } from "@/lib/links";
import { Callout, ErrorText, Field, Panel, PanelTitle } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Settings sections. */
export const SETTINGS_SECTIONS = [
  { href: "/settings/profile", label: "Profile", icon: <UserIcon /> },
  { href: "/settings/security", label: "Security", icon: <ShieldCheckIcon /> },
  { href: "/settings/notifications", label: "Notifications", icon: <BellIcon /> },
  { href: "/settings/privacy", label: "Privacy", icon: <LockIcon /> },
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
  return <div className="h-11 rounded-xl bg-muted sm:w-[480px]" />;
}

function Saved({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm text-accent-foreground">
      <CheckCircle2Icon className="size-4 shrink-0" /> {children}
    </p>
  );
}

/** Settings → Profile: name and mobile number, then the sign-in email (changed only through a confirmed link). */
export function ProfileSection() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <>
      <ProfileForm user={user} />
      <EmailPanel email={user.email} />
      <OtherAccountPanel email={user.email} />
    </>
  );
}

function ProfileForm({ user }: { user: UserDTO }) {
  const [err, setErr] = useState<unknown>(null);
  const [fe, setFe] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setErr(null);
    setFe({});
    setDone(false);
    const phone = f.phone.replace(/[\s-]/g, "");
    setBusy(true);
    try {
      const r = await api<{ user: UserDTO }>("/auth/me", { method: "PATCH", json: { name: f.name, phone: phone || null } });
      updateSessionUser(r.user);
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
      <PanelTitle sub="Shown to owners and tenants you deal with on HomeLedger.">Profile</PanelTitle>
      <form onSubmit={submit} onChange={() => setDone(false)} className="flex max-w-[460px] flex-col gap-3.5">
        <Field label="Full name" error={fe.name?.[0]}>
          <Input name="name" defaultValue={user.name} required minLength={2} maxLength={80} autoComplete="name" />
        </Field>
        <Field label="Mobile number" error={fe.phone?.[0]} hint="10-digit Indian mobile number. Leave empty to remove it.">
          <Input name="phone" type="tel" defaultValue={user.phone ?? ""} inputMode="tel" maxLength={16} autoComplete="tel" placeholder="98765 43210" />
        </Field>
        <ErrorText error={err} />
        {done && <Saved>Profile saved.</Saved>}
        <div>
          <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</Button>
        </div>
      </form>
    </Panel>
  );
}

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

/**
 * Sign-in email. A new address gets a confirmation link; the email only changes when that link is opened.
 * The current address is told once it has changed.
 */
/**
 * One person can have a tenant account and an owner account with the same email (email is unique per role).
 * They are separate accounts, each signed in from its own app, so this only links to the other app.
 */
function OtherAccountPanel({ email }: { email: string }) {
  const isOwner = APP_NAME === "owner";
  const base = isOwner ? TENANT_APP_URL : OWNER_APP_URL;
  const q = `?email=${encodeURIComponent(email)}`;
  return (
    <Panel>
      <PanelTitle sub={isOwner ? "Renting a home yourself, in any city? Use the same email for a tenant account." : "Own a home you rent out, anywhere? Use the same email for an owner account."}>
        {isOwner ? "Your tenant account" : "Your owner account"}
      </PanelTitle>
      <p className="text-sm text-muted-foreground">
        It&apos;s a separate account with its own password, ID check and HomeTrust score, signed in from the {isOwner ? "tenant" : "owner"} app.
        {" "}{isOwner ? "Your tenant account can't enquire on or lease your own listings." : "Your owner account can't lease your own listings to you."}
      </p>
      <div className="mt-3.5 flex flex-wrap gap-2.5">
        <Button asChild variant="outline" size="sm">
          <a href={`${base}/register${q}`}>{isOwner ? "Create a tenant account" : "Create an owner account"}</a>
        </Button>
        <Button asChild variant="ghost" size="sm">
          <a href={`${base}/login${q}`}>I already have one, sign in</a>
        </Button>
      </div>
    </Panel>
  );
}

function EmailPanel({ email }: { email: string }) {
  const qc = useQueryClient();
  const status = useQuery({ queryKey: ["email-change"], queryFn: () => api<EmailChangeStatusDTO>("/auth/email/change") });
  const [editing, setEditing] = useState(false);
  const [err, setErr] = useState<unknown>(null);
  const [fe, setFe] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const cancel = useMutation({
    mutationFn: () => api("/auth/email/change", { method: "DELETE" }),
    onSuccess: () => qc.setQueryData<EmailChangeStatusDTO>(["email-change"], (s) => s && { ...s, pending: null }),
  });

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setErr(null);
    setFe({});
    setBusy(true);
    try {
      const r = await api<EmailChangeStatusDTO>("/auth/email/change", { method: "POST", json: { newEmail: f.newEmail, currentPassword: f.currentPassword } });
      qc.setQueryData(["email-change"], r);
      setEditing(false);
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fieldErrors).length) setFe(e.fieldErrors);
      else setErr(e);
    } finally {
      setBusy(false);
    }
  }

  const pending = status.data?.pending;
  const off = status.data && !status.data.emailEnabled;

  return (
    <Panel>
      <PanelTitle sub="You sign in with this email, and we send your receipts and notices to it.">Email</PanelTitle>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <MailIcon className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate font-semibold">{email}</span>
        </div>
        {!editing && !off && (
          <Button variant="outline" size="sm" onClick={() => setEditing(true)} disabled={status.isPending}>
            Change email
          </Button>
        )}
      </div>

      {pending && !editing && (
        <Callout>
          <p>
            We sent a confirmation link to <strong>{pending.newEmail}</strong>. Open it by {timeOf(pending.expiresAt)} to switch. Until then,
            keep signing in with {email}.
          </p>
          <div className="mt-2.5 flex flex-wrap gap-4 text-[13px] font-semibold">
            <button type="button" className="text-primary" onClick={() => setEditing(true)}>Send a new link</button>
            <button type="button" className="text-primary" onClick={() => cancel.mutate()} disabled={cancel.isPending}>
              {cancel.isPending ? "Cancelling…" : "Cancel change"}
            </button>
          </div>
        </Callout>
      )}
      <ErrorText error={cancel.error} />

      {off && <Callout tone="muted">Changing your email needs email sending, which isn&apos;t set up on HomeLedger yet. Contact support if you need it changed.</Callout>}

      {editing && (
        <form onSubmit={submit} className="flex max-w-[460px] flex-col gap-3.5">
          <Field label="New email" error={fe.newEmail?.[0]} hint={`We'll email a link to this address. It works for ${EMAIL_CHANGE_TTL_MINUTES} minutes.`}>
            <Input name="newEmail" type="email" required maxLength={254} autoComplete="email" defaultValue={pending?.newEmail} autoFocus />
          </Field>
          <Field label="Current password" error={fe.currentPassword?.[0]}>
            <Input name="currentPassword" type="password" required autoComplete="current-password" />
          </Field>
          <ErrorText error={err} />
          <div className="flex flex-wrap gap-2.5">
            <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Send confirmation link"}</Button>
            <Button type="button" variant="ghost" onClick={() => { setEditing(false); setErr(null); setFe({}); }}>Cancel</Button>
          </div>
        </form>
      )}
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
        {done && <Saved>Password changed. We&apos;ve emailed you a confirmation.</Saved>}
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Change password"}</Button>
          <Link href="/forgot-password" className="text-[13px] font-semibold text-primary">Forgot your current password?</Link>
        </div>
      </form>
    </Panel>
  );
}
