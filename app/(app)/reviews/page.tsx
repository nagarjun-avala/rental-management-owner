"use client";
import { Empty, Loading, Page, PageTitle, Panel, PanelTitle } from "@/components/common";
import { PendingReviewRow, RatingLine, ReviewCard } from "@/components/trust";
import { VisibilityNote } from "@/components/reviews";
import { RequireAuth } from "@/lib/auth";
import { useMyReviews } from "@/lib/trust";

/** Phase 5: two-way ratings. Double-blind: a rating opens once both sides rate, or the window closes. */
function Reviews() {
  const q = useMyReviews();
  const d = q.data;
  return (
    <Page narrow>
      <PageTitle
        eyebrow="Reviews"
        title="Ratings"
        sub="After a tenancy ends, and after each repair, you and the other side rate each other. Ratings stay sealed until you both rate, or the window closes, so nobody rates in reply."
        action={d ? <RatingLine average={d.summary.average} count={d.summary.count} empty="No ratings received yet" /> : undefined}
      />
      {q.isLoading || !d ? (
        <Loading />
      ) : (
        <>
          <Panel>
            <PanelTitle sub="Rate within the window: 30 days after a lease ends, 14 days after a repair is confirmed">To rate</PanelTitle>
            {d.pending.length ? d.pending.map((p) => <PendingReviewRow key={`${p.kind}-${p.ticketId ?? p.leaseId}`} item={p} />) : <Empty>Nothing to rate right now.</Empty>}
          </Panel>
          <VisibilityNote kind="public" title="Your ratings and comments from tenants are visible to every tenant">
            They show on your owner profile, and each home&apos;s own rating shows on its search card. Ratings you give a tenant are seen only by owners that tenant leases from or enquires with.
          </VisibilityNote>
          <Panel>
            <PanelTitle sub="Ratings count toward your HomeTrust score. Ratings from people with a higher score count more.">Ratings you received</PanelTitle>
            {d.received.length ? d.received.map((r) => <ReviewCard key={r.id} review={r} perspective="received" canReport />) : <Empty>No ratings yet. They show here once they open.</Empty>}
          </Panel>
          <Panel>
            <PanelTitle>Ratings you gave</PanelTitle>
            {d.given.length ? d.given.map((r) => <ReviewCard key={r.id} review={r} perspective="given" />) : <Empty>You haven&apos;t rated anyone yet.</Empty>}
          </Panel>
        </>
      )}
    </Page>
  );
}

export default function Page_() {
  return (
    <RequireAuth>
      <Reviews />
    </RequireAuth>
  );
}
