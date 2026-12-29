"use client";

import type { AnalyticsGroup } from "@glotmate/contracts";
import { FunnelTable } from "@/components/analytics/FunnelTable";
import { Panel } from "@/components/analytics/Panel";
import { AnalyticsController } from "@/controllers/AnalyticsController";
import { biggestDrop, type FunnelRow } from "@/lib/analytics";
import { FunnelInsight } from "@/screens/funnel/FunnelInsight";

/** Cümle + huni: üç sekme (ana yol, onboarding, ilk ders) bunu paylaşır */
export function FunnelSection({
  title,
  hint,
  group,
  rows,
  total,
  timeLabel,
}: {
  title: string;
  hint: string;
  group: Extract<AnalyticsGroup, "journey" | "onboarding" | "lesson">;
  rows: FunnelRow[];
  total: number;
  timeLabel?: string;
}) {
  const worst = biggestDrop(rows);
  const show = (row: FunnelRow) => AnalyticsController.showPeople({ group, step: row.step, title: `Stopped at: ${row.label}` });
  return (
    <Panel title={title} hint={hint}>
      <FunnelInsight worst={worst} onShow={show} />
      <FunnelTable rows={rows} total={total} worst={worst?.step ?? null} timeLabel={timeLabel} onStopped={show} />
    </Panel>
  );
}
