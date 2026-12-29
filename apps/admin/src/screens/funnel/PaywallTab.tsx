"use client";

import type { AnalyticsFunnel } from "@glotmate/contracts";
import { ChevronRight } from "lucide-react";
import { Panel } from "@/components/analytics/Panel";
import { EmptyState } from "@/components/shared/EmptyState";
import { RatioBar } from "@/components/shared/RatioBar";
import { AnalyticsController } from "@/controllers/AnalyticsController";
import { paywallSourceLabel, percentText, share, spanText } from "@/lib/analytics";

/** Paywall'ın açıldığı yer başına: gören → satın al'a basan → alan. Hepsi kişi sayısı. */
export function PaywallTab({ rows }: { rows: AnalyticsFunnel["paywall"] }) {
  if (rows.length === 0) return <EmptyState title="Nobody has seen the paywall yet" hint="Views are recorded from the app update that added tracking." />;
  return (
    <Panel title="Where the paywall sells" hint="People, by the place that opened the paywall. Someone who saw it in two places is in both rows.">
      <div className="overflow-x-auto">
        <table className="w-full min-w-3xl text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th className="pb-2 text-left font-medium">Opened from</th>
              <th className="pb-2 text-right font-medium">Saw it</th>
              <th className="pb-2 text-right font-medium">Tapped buy</th>
              <th className="pb-2 text-right font-medium">Bought</th>
              <th className="w-44 pb-2 pl-6 text-left font-medium">Conversion</th>
              <th className="pb-2 text-right font-medium">Cancelled</th>
              <th className="pb-2 text-right font-medium">Failed</th>
              <th className="pb-2 text-right font-medium">Time on it</th>
              <th className="w-36 pb-2 text-right font-medium">Did not buy</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const notBought = r.shown - r.purchased;
              return (
                <tr key={r.source} className="border-t border-border/60 tabular-nums">
                  <td className="py-2.5 font-medium">{paywallSourceLabel(r.source)}</td>
                  <td className="py-2.5 text-right">{r.shown}</td>
                  <td className="py-2.5 text-right">
                    {r.started} <span className="inline-block w-9 text-xs text-muted-foreground">{percentText(share(r.started, r.shown))}</span>
                  </td>
                  <td className="py-2.5 text-right">
                    {r.purchased}
                    {r.trials > 0 && <span className="block text-xs text-muted-foreground">{r.trials} on trial</span>}
                  </td>
                  <td className="py-2.5 pl-6">
                    <RatioBar ratio={share(r.purchased, r.shown)} label={percentText(share(r.purchased, r.shown))} />
                  </td>
                  <td className="py-2.5 text-right text-muted-foreground">{r.cancelled || "—"}</td>
                  <td className="py-2.5 text-right">{r.failed ? <span className="font-medium text-destructive">{r.failed}</span> : <span className="text-muted-foreground">—</span>}</td>
                  <td className="py-2.5 text-right text-muted-foreground">{spanText(r.medianSec)}</td>
                  <td className="py-2.5 text-right">
                    {notBought > 0 ? (
                      <button
                        type="button"
                        onClick={() => AnalyticsController.showPeople({ group: "paywall", step: r.source, title: `Saw the paywall and did not buy: ${paywallSourceLabel(r.source)}` })}
                        className="inline-flex items-center gap-1 rounded-md py-0.5 pl-1.5 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                      >
                        {notBought}
                        <ChevronRight className="size-3.5 text-muted-foreground" />
                      </button>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
