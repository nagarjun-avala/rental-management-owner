"use client";
import type { ReactNode } from "react";
import { TopBar, type NavItem } from "@/components/TopBar";
import { RequireAuth } from "@/lib/auth";

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Portfolio", match: ["/properties"] },
  { href: "/listings", label: "Listings" },
  { href: "/rent", label: "Rent" },
  { href: "/maintenance", label: "Maintenance" },
  { href: "/tenants", label: "Tenants", match: ["/enquiries", "/leases"] },
];

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <TopBar nav={NAV} role="Owner" logoHref="/dashboard" />
      <main>{children}</main>
      <footer className="mx-auto max-w-[1280px] px-8 pb-10 text-center text-[13px] text-muted-foreground">
        HomeLedger · Scores use payment, care, stability, conduct, affordability, verification and ratings. No age, gender, religion or caste inputs.
      </footer>
    </RequireAuth>
  );
}
