import { Suspense, type ReactNode } from "react";
import { TopBar, TopBarFallback, type NavItem } from "@/components/TopBar";
import { RequireAuth } from "@/lib/auth";

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Portfolio", match: ["/properties"] },
  { href: "/listings", label: "Listings" },
  { href: "/rent", label: "Rent" },
  { href: "/maintenance", label: "Maintenance" },
  { href: "/tenants", label: "Tenants", match: ["/enquiries", "/leases"] },
];

const FOOTER =
  "HomeLedger · Scores use payment, care, stability, conduct, affordability, verification and ratings. No age, gender, religion or caste inputs.";

// cacheComponents is on: RequireAuth and TopBar read the URL (usePathname), and pages like
// /leases/[id] read params at request time, so they sit inside <Suspense>. The fallback is the
// prerendered static shell; the signed-in app streams in after.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <>
          <TopBarFallback role="Owner" logoHref="/dashboard" />
          <div className="p-10 text-center text-muted-foreground">Loading…</div>
        </>
      }
    >
      <RequireAuth>
        <TopBar nav={NAV} role="Owner" logoHref="/dashboard" />
        <main>{children}</main>
        <footer className="mx-auto max-w-[1280px] px-8 pb-10 text-center text-[13px] text-muted-foreground">{FOOTER}</footer>
      </RequireAuth>
    </Suspense>
  );
}
