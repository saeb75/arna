"use client";

import type { AnalyticsFunnel } from "@glotmate/contracts";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Panel } from "@/components/analytics/Panel";
import { EmptyState } from "@/components/shared/EmptyState";
import { AnalyticsController } from "@/controllers/AnalyticsController";
import { sourceLabel } from "@/lib/analytics";
import { OutcomeCells } from "@/screens/funnel/OutcomeCells";

/** Hangi kaynak/kampanya ders bitiren ve satın alan kullanıcı getiriyor. Kaynağa tıkla → pano ona süzülür. */
export function SourcesTab({ sources }: { sources: AnalyticsFunnel["sources"] }) {
  const [open, setOpen] = useState<string | null>(null);
  if (sources.length === 0) return <EmptyState title="No users in this range" hint="Try a longer range or fewer filters." />;
  return (
    <Panel title="Where people come from" hint="Click a source to filter the whole page by it. “Not reported” is an app version without tracking, or no answer from the ad network yet.">
      <div className="overflow-x-auto">
        <table className="w-full min-w-3xl text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th className="pb-2 text-left font-medium">Source / campaign</th>
              <th className="w-20 pb-2 text-right font-medium">People</th>
              <th className="w-32 pb-2 text-right font-medium">Answered questions</th>
              <th className="w-32 pb-2 text-right font-medium">Finished a lesson</th>
              <th className="w-28 pb-2 text-right font-medium">Came back</th>
              <th className="w-28 pb-2 text-right font-medium">Bought Pro</th>
            </tr>
          </thead>
          {sources.map((s) => {
            const expanded = open === s.source;
            const Chevron = expanded ? ChevronDown : ChevronRight;
            return (
              <tbody key={s.source}>
                <tr className="border-t border-border/60">
                  <td className="py-2.5">
                    <span className="flex items-center gap-1">
                      {s.campaigns.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => setOpen(expanded ? null : s.source)}
                          aria-expanded={expanded}
                          aria-label={`${expanded ? "Hide" : "Show"} campaigns of ${sourceLabel(s.source)}`}
                          className="rounded-sm p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <Chevron className="size-4" />
                        </button>
                      ) : (
                        <span className="w-5" />
                      )}
                      <button type="button" onClick={() => AnalyticsController.focusSource(s.source)} className="font-medium hover:underline">
                        {sourceLabel(s.source)}
                      </button>
                    </span>
                  </td>
                  <OutcomeCells row={s} />
                </tr>
                {expanded &&
                  s.campaigns.map((c) => (
                    <tr key={c.campaign} className="text-muted-foreground">
                      <td className="max-w-xs truncate py-1.5 pl-8 text-xs" title={c.campaign}>
                        {c.campaign}
                      </td>
                      <OutcomeCells row={c} />
                    </tr>
                  ))}
              </tbody>
            );
          })}
        </table>
      </div>
    </Panel>
  );
}
