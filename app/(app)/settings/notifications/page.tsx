"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LockIcon, MailIcon } from "lucide-react";
import type { NotificationPreferencesDTO, NotificationPreferencesInput } from "@/contracts";
import { Callout, ErrorText, Loading, Page, PageTitle, Panel, PanelTitle } from "@/components/common";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { RequireAuth } from "@/lib/auth";

const KEY = ["notification-preferences"];

function EmailSettings() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: KEY, queryFn: () => api<NotificationPreferencesDTO>("/notifications/preferences") });
  const save = useMutation({
    mutationFn: (body: NotificationPreferencesInput) => api<NotificationPreferencesDTO>("/notifications/preferences", { method: "PUT", json: body }),
    onMutate: async (body) => {
      // Flip the switch at once; roll back if the save fails.
      await qc.cancelQueries({ queryKey: KEY });
      const before = qc.getQueryData<NotificationPreferencesDTO>(KEY);
      if (before) {
        qc.setQueryData<NotificationPreferencesDTO>(KEY, {
          ...before,
          categories: before.categories.map((c) => (c.category in body.email ? { ...c, email: !!body.email[c.category] } : c)),
        });
      }
      return { before };
    },
    onError: (_e, _b, ctx) => ctx?.before && qc.setQueryData(KEY, ctx.before),
    onSuccess: (d) => qc.setQueryData(KEY, d),
  });
  const d = q.data;

  return (
    <Page narrow>
      <PageTitle
        eyebrow="Settings"
        title="Email notifications"
        sub="Everything still shows under the bell in HomeLedger. Choose what also comes to your inbox."
      />
      {q.isLoading && <Loading />}
      <ErrorText error={q.error ?? save.error} />
      {d && (
        <>
          {!d.emailDelivery && (
            <Callout tone="muted">HomeLedger isn&apos;t sending emails yet. Your choices are saved and will apply once email is switched on.</Callout>
          )}
          <Panel>
            <PanelTitle sub={<span className="inline-flex items-center gap-1.5"><MailIcon className="size-3.5" /> Emails go to {d.emailAddress}</span>}>
              What we email you
            </PanelTitle>
            <div>
              {d.categories.map((c) => (
                <div key={c.category} className="flex items-start justify-between gap-4 border-t py-3.5 first:border-t-0">
                  <div className="min-w-0">
                    <label htmlFor={`email-${c.category}`} className="font-semibold">{c.label}</label>
                    <div className="text-[13.5px] text-muted-foreground">{c.description}</div>
                    {c.essential && (
                      <div className="mt-1 inline-flex items-center gap-1 text-[12.5px] text-muted-foreground">
                        <LockIcon className="size-3" /> Always on: these are about your money, lease or account.
                      </div>
                    )}
                  </div>
                  <Switch
                    id={`email-${c.category}`}
                    className="mt-1"
                    checked={c.email}
                    disabled={c.essential}
                    onCheckedChange={(on) => save.mutate({ email: { [c.category]: on } })}
                  />
                </div>
              ))}
            </div>
          </Panel>
        </>
      )}
    </Page>
  );
}

export default function EmailSettingsPage() {
  return (
    <RequireAuth>
      <EmailSettings />
    </RequireAuth>
  );
}
