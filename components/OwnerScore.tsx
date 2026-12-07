import { DEMO_OWNER_SCORE, OWNER_CATEGORIES } from "@/lib/demo";
import { Bar, Panel, PanelTitle, Gauge, SampleTag, scoreBand } from "@/components/common";

export function OwnerScoreCard() {
  return (
    <Panel id="hometrust" className="scroll-mt-24 gap-5">
      <PanelTitle action={<SampleTag phase={4} />}>Your HomeTrust score as an owner</PanelTitle>
      <div className="flex flex-wrap items-center gap-8">
        <div className="flex flex-[0_0_220px] flex-col items-center gap-1">
          <Gauge score={DEMO_OWNER_SCORE} />
          <div className="rounded-full bg-good-bg px-3 py-1 text-xs font-semibold text-good-fg">{scoreBand(DEMO_OWNER_SCORE)}</div>
          <div className="text-sm text-muted-foreground">+6 in the last 3 months</div>
        </div>
        <div className="grid min-w-0 flex-[1_1_480px] grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-x-8 gap-y-3">
          {OWNER_CATEGORIES.map((c) => <Bar key={c.name} name={c.name} weight={c.weight} value={c.val} tone={c.val < 65 ? "warn" : "primary"} />)}
        </div>
      </div>
      <div className="border-t pt-3.5 text-sm text-muted-foreground">Fastest way up: acknowledge urgent tickets within 4 hours and review tenant-logged expenses within 7 days. Tenants see this score before they apply.</div>
    </Panel>
  );
}
