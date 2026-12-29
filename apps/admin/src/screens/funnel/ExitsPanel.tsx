"use client";

import type { AnalyticsFunnel } from "@glotmate/contracts";
import { ChevronRight } from "lucide-react";
import { Panel } from "@/components/analytics/Panel";
import { AnalyticsController } from "@/controllers/AnalyticsController";
import { screenLabel } from "@/lib/analytics";

const SHOWN = 8;

/** Ayrılanların gördüğü SON ekran — en çok kişiden aza, ilk 8 */
export function ExitsPanel({ exits }: { exits: AnalyticsFunnel["exits"] }) {
  if (exits.length === 0) return null;
  const max = exits[0]!.users;
  return (
    <Panel title="Last screen before leaving" hint="People who never finished a lesson and have not opened the app for 24 hours.">
      <ul className="flex flex-col">
        {exits.slice(0, SHOWN).map((e) => (
          <li key={e.screen} className="border-t border-border/60 first:border-t-0">
            <button
              type="button"
              onClick={() => AnalyticsController.showPeople({ group: "exit", step: e.screen, title: `Left from: ${screenLabel(e.screen)}` })}
              className="flex w-full items-center gap-4 rounded-md py-2 text-left text-sm hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <span className="w-52 shrink-0 truncate font-medium">{screenLabel(e.screen)}</span>
              <span className="flex-1">
                <span className="block h-3 rounded-[4px] bg-brand" style={{ width: `${(e.users / max) * 100}%` }} />
              </span>
              <span className="w-12 text-right tabular-nums">{e.users}</span>
              <ChevronRight className="size-3.5 text-muted-foreground" />
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
