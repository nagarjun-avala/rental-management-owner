import { Suspense, type ReactNode } from "react";
import { Page, PageTitle } from "@/components/common";
import { SettingsNav, SettingsNavFallback } from "@/components/Settings";
import { RequireAuth } from "@/lib/auth";

/** /settings: Profile, Security and Notifications sections under one page title and tab bar. */
export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <Page narrow>
      <PageTitle title="Settings" sub="Your account, sign-in and the emails we send you." />
      <Suspense fallback={<SettingsNavFallback />}>
        <SettingsNav />
      </Suspense>
      <RequireAuth>
        <div className="flex flex-col gap-5">{children}</div>
      </RequireAuth>
    </Page>
  );
}
