"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { LogOutIcon } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { logout } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ThemeToggle } from "./theme";
import { Avatar, Logo } from "@/components/common";
import { cn } from "@/lib/utils";

export interface NavItem { href: string; label: string; match?: string[] }

/** The app's top bar: logo, main nav, role chip, theme toggle and account menu. */
export function TopBar({ nav, role, logoHref, right }: { nav: NavItem[]; role: string; logoHref: string; right?: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const active = (n: NavItem) => [n.href, ...(n.match ?? [])].some((m) => path === m || path.startsWith(m + "/"));

  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-8 gap-y-3 px-4 py-3.5 sm:px-8">
        <Logo href={logoHref} />
        <nav aria-label="Main" className="flex flex-auto flex-wrap gap-1.5">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active(n) ? "page" : undefined}
              className={cn("rounded-lg px-3.5 py-2", active(n) ? "bg-accent font-semibold text-accent-foreground" : "font-medium text-muted-foreground hover:text-foreground")}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3.5">
          <span className="rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground">{role}</span>
          <ThemeToggle />
          {right}
          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" aria-label="Account menu" className="rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
                  <Avatar name={user.name} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-xl p-2">
                <DropdownMenuLabel className="px-3 py-2 font-normal">
                  <div className="font-semibold">{user.name}</div>
                  <div className="truncate text-sm text-muted-foreground">{user.email}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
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
      </div>
    </header>
  );
}

/**
 * Static stand-in for <TopBar> while it waits for the URL on dynamic routes.
 * With cacheComponents on, usePathname() must sit inside <Suspense>; this is its fallback.
 */
export function TopBarFallback({ role, logoHref }: { role: string; logoHref: string }) {
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex min-h-[69px] max-w-[1280px] flex-wrap items-center gap-x-8 gap-y-3 px-4 py-3.5 sm:px-8">
        <Logo href={logoHref} />
        <div className="flex-auto" />
        <span className="rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground">{role}</span>
      </div>
    </header>
  );
}
