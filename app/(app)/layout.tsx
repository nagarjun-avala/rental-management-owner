import { Suspense, type ReactNode } from "react";
import { ShellFooter, ShellGrid, SidebarFallback, TopbarFallback } from "@/components/Shell";
import { OwnerSidebar, OwnerTopbar } from "@/components/OwnerShell";
import { RequireAuth } from "@/lib/auth";

// cacheComponents is on: RequireAuth and the shell read the URL (usePathname), and pages like
// /leases/[id] read params at request time, so they sit inside <Suspense>. The fallback is the
// prerendered static shell; the signed-in app streams in after.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <ShellGrid>
          <SidebarFallback role="Owner" logoHref="/dashboard" />
          <div className="flex min-w-0 flex-col">
            <TopbarFallback />
            <div className="p-10 text-center text-muted-foreground">Loading…</div>
          </div>
        </ShellGrid>
      }
    >
      <RequireAuth>
        <ShellGrid>
          <OwnerSidebar />
          <div className="flex min-w-0 flex-col">
            <OwnerTopbar />
            <main className="flex-1">{children}</main>
            <ShellFooter />
          </div>
        </ShellGrid>
      </RequireAuth>
    </Suspense>
  );
}
