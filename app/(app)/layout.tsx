import { Suspense, type ReactNode } from "react";
import { ShellFooter, ShellGrid, SidebarFallback, TopbarFallback } from "@/components/Shell";
import { OwnerSidebar, OwnerTopbar } from "@/components/OwnerShell";
import { ConsentGate } from "@/components/ConsentGate";
import { Page } from "@/components/common";
import { PageSkeleton } from "@/components/loading";

// cacheComponents is on: the shell reads the URL (usePathname), and pages like /leases/[id] read
// params at request time, so they sit inside <Suspense>. The fallback is the prerendered static shell.
// The sign-in gate (RequireAuth) lives in each page, not here: a layout that skips {children} makes Next
// drop the page segment and report "Could not validate that a segment in your UI has instant navigation".
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <ShellGrid>
          <SidebarFallback role="Owner" logoHref="/dashboard" />
          <div className="flex min-w-0 flex-col">
            <TopbarFallback />
            <Page>
              <PageSkeleton />
            </Page>
          </div>
        </ShellGrid>
      }
    >
      <ShellGrid>
        <OwnerSidebar />
        <div className="flex min-w-0 flex-col">
          <OwnerTopbar />
          <main className="flex-1">{children}</main>
          <ShellFooter />
        </div>
        <ConsentGate />
      </ShellGrid>
    </Suspense>
  );
}
