"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { BellIcon, LogOutIcon, MenuIcon, SettingsIcon } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { api, logout } from "@/lib/api";
import { fmtWhen, useNotifications } from "@/lib/maintenance";
import { useAuth } from "@/lib/auth";
import { ThemeToggle } from "./theme";
import { Avatar, Logo } from "@/components/common";
import { cn } from "@/lib/utils";
import { LinesSkeleton } from "@/components/loading";

/*
 * The Midnight app shell: a navy sidebar (logo, workspace label, nav, score card, sign out)
 * and a light top bar (search slot, theme toggle, account menu). On small screens the sidebar
 * moves into a sheet opened from the top bar.
 *
 * cacheComponents is on: Sidebar and Topbar read the URL (usePathname), so layouts render each
 * inside <Suspense> with SidebarFallback / TopbarFallback as the prerendered static shell.
 */

export interface NavItem { href: string; label: string; icon: ReactNode; match?: string[]; badge?: ReactNode }

function useActive() {
  const path = usePathname();
  return (n: NavItem) => [n.href, ...(n.match ?? [])].some((m) => path === m || path.startsWith(m + "/"));
}

const linkCls = "flex items-center gap-3 rounded-[10px] px-3 py-[11px] text-[14.5px] font-medium transition-colors [&_svg]:size-[18px] [&_svg]:shrink-0";

function SidebarBody({ nav, role, logoHref, card, onNavigate }: { nav: NavItem[]; role: string; logoHref: string; card?: ReactNode; onNavigate?: () => void }) {
  const active = useActive();
  const router = useRouter();
  const { user } = useAuth();
  return (
    <>
      <div className="px-2 pb-[18px]"><Logo href={logoHref} className="text-white" /></div>
      <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[.1em] text-white/55">{role} workspace</div>
      <nav aria-label="Main" className="flex flex-col gap-0.5">
        {nav.map((n) => {
          const on = active(n);
          return (
            <Link
              key={n.href}
              href={n.href}
              onClick={onNavigate}
              aria-current={on ? "page" : undefined}
              className={cn(linkCls, on ? "side-link-on" : "text-sidebar-muted hover:bg-white/5 hover:text-white")}
            >
              {n.icon}
              <span>{n.label}</span>
              {n.badge}
            </Link>
          );
        })}
      </nav>
      {card && <div className="mt-6">{card}</div>}
      {user && (
        <div className="mt-auto border-t border-sidebar-border pt-5">
          <button
            type="button"
            className={cn(linkCls, "w-full text-sidebar-muted hover:bg-white/5 hover:text-white")}
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
          >
            <LogOutIcon />
            <span>Sign out</span>
          </button>
        </div>
      )}
    </>
  );
}

// The outer column paints the navy full height; the inner aside sticks to the viewport.
const colCls = "hidden bg-sidebar lg:block";
const asideCls = "sticky top-0 flex h-screen flex-col gap-1.5 overflow-y-auto px-4 py-[22px] text-sidebar-foreground";

export function Sidebar(p: { nav: NavItem[]; role: string; logoHref: string; card?: ReactNode }) {
  return (
    <div className={colCls}>
      <aside className={asideCls}>
        <SidebarBody {...p} />
      </aside>
    </div>
  );
}

/** Static stand-in for <Sidebar> while it waits for the URL. */
export function SidebarFallback({ role, logoHref }: { role: string; logoHref: string }) {
  return (
    <div className={colCls}>
      <aside className={asideCls}>
        <div className="px-2 pb-[18px]"><Logo href={logoHref} className="text-white" /></div>
        <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[.1em] text-white/55">{role} workspace</div>
      </aside>
    </div>
  );
}

/** A card for the sidebar, e.g. the HomeTrust score. */
export function SideCard({ href, icon, title, sub }: { href: string; icon: ReactNode; title: ReactNode; sub: ReactNode }) {
  return (
    <Link href={href} className="flex flex-col gap-0.5 rounded-[14px] bg-sidebar-card p-4 text-white transition-colors hover:bg-white/10 [&_svg]:size-[18px]">
      <span className="mb-1.5 text-sidebar-primary">{icon}</span>
      <b className="font-bold">{title}</b>
      <span className="text-[12.5px] text-white/70">{sub}</span>
    </Link>
  );
}

/** In-app notifications (Phase 3). Opening the menu marks everything read. */
function NotificationBell() {
  const qc = useQueryClient();
  const router = useRouter();
  const q = useNotifications(true);
  const read = useMutation({ mutationFn: () => api("/notifications/read", { method: "POST", json: { all: true } }), onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }) });
  const unread = q.data?.unread ?? 0;
  return (
    <DropdownMenu onOpenChange={(o) => { if (!o && unread) read.mutate(); }}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-lg" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} className="relative rounded-[10px]">
          <BellIcon className="size-5" />
          {unread > 0 && <span className="absolute right-1 top-1 grid min-w-[18px] place-items-center rounded-full bg-destructive px-1 text-[10.5px] font-bold leading-[18px] text-white">{unread > 9 ? "9+" : unread}</span>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[360px] max-w-[calc(100vw-24px)] rounded-xl p-2">
        <DropdownMenuLabel className="px-3 py-2 font-semibold">Notifications</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <div className="max-h-[420px] overflow-y-auto">
          {!q.data?.items.length && (q.isLoading ? <div className="px-3 py-3"><LinesSkeleton lines={3} /></div> : <div className="px-3 py-6 text-center text-sm text-muted-foreground">You&apos;re all caught up.</div>)}
          {q.data?.items.map((n) => (
            <DropdownMenuItem key={n.id} className="flex flex-col items-start gap-0.5 rounded-lg px-3 py-2.5" onSelect={() => n.link && router.push(n.link)}>
              <span className="flex w-full items-start gap-2">
                {!n.readAt && <span aria-label="Unread" className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />}
                <span className="min-w-0 flex-1 text-[14px] font-semibold leading-snug">{n.title}</span>
              </span>
              {n.body && <span className="line-clamp-2 text-[13px] text-muted-foreground">{n.body}</span>}
              <span className="text-xs text-muted-foreground">{fmtWhen(n.createdAt)}</span>
            </DropdownMenuItem>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const barCls = "sticky top-0 z-30 flex h-[68px] items-center justify-between gap-4 border-b bg-topbar px-4 sm:px-9";

export function Topbar({ nav, role, logoHref, card, search, right }: { nav: NavItem[]; role: string; logoHref: string; card?: ReactNode; search?: ReactNode; right?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { user } = useAuth();
  return (
    <header className={barCls}>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon-lg" aria-label="Open menu" className="rounded-[10px] lg:hidden"><MenuIcon /></Button>
          </SheetTrigger>
          <SheetContent side="left" className="flex w-[264px] flex-col gap-1.5 border-0 bg-sidebar px-4 py-[22px] text-sidebar-foreground">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <SidebarBody nav={nav} role={role} logoHref={logoHref} card={card} onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
        {search}
      </div>
      <div className="flex items-center gap-2.5">
        <ThemeToggle />
        {user && <NotificationBell />}
        {right}
        {user && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" aria-label="Account menu" className="flex items-center gap-2.5 rounded-xl py-1 pl-2.5 pr-1 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
                <Avatar name={user.name} size={36} />
                <span className="hidden leading-tight sm:block">
                  <b className="block text-sm font-bold">{user.name}</b>
                  <span className="block text-xs text-muted-foreground">{role}</span>
                </span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60 rounded-xl p-2">
              <DropdownMenuLabel className="px-3 py-2 font-normal">
                <div className="font-semibold">{user.name}</div>
                <div className="truncate text-sm text-muted-foreground">{user.email}</div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="rounded-lg px-3 py-2 text-[15px]" onSelect={() => router.push("/settings")}>
                <SettingsIcon /> Settings
              </DropdownMenuItem>
              <DropdownMenuItem
                className="rounded-lg px-3 py-2 text-[15px]"
                onSelect={async () => {
                  await logout();
                  router.push("/login");
                }}
              >
                <LogOutIcon /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </header>
  );
}

/** Static stand-in for <Topbar> while it waits for the URL. */
export function TopbarFallback() {
  return (
    <header className={barCls}>
      <div className="lg:hidden"><Logo href="/" /></div>
      <div />
    </header>
  );
}

/** The shell's grid: sidebar column + main column. */
export function ShellGrid({ children }: { children: ReactNode }) {
  return <div className="grid min-h-screen lg:grid-cols-[264px_minmax(0,1fr)]">{children}</div>;
}

export const SHELL_FOOTER =
  "HomeLedger · Scores use payment, care, stability, conduct, affordability, verification and ratings. No age, gender, religion or caste inputs.";

export function ShellFooter() {
  return (
    <footer className="flex flex-col gap-1.5 px-4 pb-10 pt-2 text-[13px] text-muted-foreground sm:px-9">
      <span>{SHELL_FOOTER}</span>
      <LegalLinks />
    </footer>
  );
}

/** Footer links to the Terms of use and Privacy notice (public pages in both apps). */
export function LegalLinks({ className }: { className?: string }) {
  const a = "hover:text-foreground hover:underline";
  return (
    <nav aria-label="Legal" className={cn("flex flex-wrap gap-x-3 gap-y-1", className)}>
      <Link href="/terms" className={a}>Terms of use</Link>
      <Link href="/privacy" className={a}>Privacy notice</Link>
      <Link href="/privacy#hometrust" className={a}>How the HomeTrust score works</Link>
      <Link href="/privacy#grievance" className={a}>Grievance officer</Link>
    </nav>
  );
}
