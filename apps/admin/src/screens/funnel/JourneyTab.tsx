"use client";

import type { AnalyticsFunnel } from "@glotmate/contracts";
import { StatCard } from "@/components/shared/StatCard";
import { percentText, share, STAGE_LABEL } from "@/lib/analytics";
import { ExitsPanel } from "@/screens/funnel/ExitsPanel";
import { FunnelSection } from "@/screens/funnel/FunnelSection";

export function JourneyTab({ data }: { data: AnalyticsFunnel }) {
  const of = (n: number) => `${percentText(share(n, data.users))} of everyone`;
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Came back another day" value={data.side.returned} hint={of(data.side.returned)} />
        <StatCard label="Signed in" value={data.side.signedIn} hint={of(data.side.signedIn)} />
        <StatCard label="Saw the paywall" value={data.side.paywallSeen} hint={of(data.side.paywallSeen)} />
        <StatCard label="Bought Pro" value={data.side.purchased} hint={of(data.side.purchased)} />
      </div>
      <FunnelSection
        title="From install to first finished lesson"
        hint="Each person is counted at the furthest step they reached."
        group="journey"
        rows={data.journey.map((s) => ({ ...s, label: STAGE_LABEL[s.step] }))}
        total={data.users}
        timeLabel="Time to get here"
      />
      <ExitsPanel exits={data.exits} />
    </div>
  );
}
