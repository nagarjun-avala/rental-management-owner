"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { logout } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ThemeToggle } from "./theme";
import { Avatar, cx, Logo } from "./ui";

export interface NavItem { href: string; label: string; match?: string[] }

/** The app's top bar: logo, main nav, role chip, theme toggle and account menu. */
export function TopBar({ nav, role, logoHref, right }: { nav: NavItem[]; role: string; logoHref: string; right?: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => menu.current && !menu.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);
  const active = (n: NavItem) => [n.href, ...(n.match ?? [])].some((m) => path === m || path.startsWith(m + "/"));

  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-8 gap-y-3 px-4 py-3.5 sm:px-8">
        <Logo href={logoHref} />
        <nav aria-label="Main" className="flex flex-auto flex-wrap gap-1.5">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active(n) ? "page" : undefined}
              className={cx("rounded-lg px-3.5 py-2", active(n) ? "bg-tint font-semibold text-tintfg" : "font-medium text-muted hover:text-fg")}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3.5">
          <span className="rounded-full border border-line px-2.5 py-1 text-xs font-semibold uppercase tracking-[.08em] text-muted">{role}</span>
          <ThemeToggle />
          {right}
          {user && (
            <div className="relative" ref={menu}>
              <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label="Account menu" onClick={() => setOpen((o) => !o)} className="rounded-full">
                <Avatar name={user.name} />
              </button>
              {open && (
                <div role="menu" className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-line bg-surface p-2 shadow-lg">
                  <div className="px-3 py-2">
                    <div className="font-semibold">{user.name}</div>
                    <div className="truncate text-sm text-muted">{user.email}</div>
                  </div>
                  <button
                    role="menuitem"
                    type="button"
                    className="w-full rounded-lg px-3 py-2 text-left hover:bg-surface2"
                    onClick={async () => {
                      await logout();
                      router.push("/login");
                    }}
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
