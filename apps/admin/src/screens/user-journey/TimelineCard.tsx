"use client";

import type { AnalyticsEvent } from "@glotmate/contracts";
import { useMemo } from "react";
import { EventLine } from "@/components/analytics/EventLine";
import { Panel } from "@/components/analytics/Panel";
import { Button } from "@/components/ui/button";
import { spanText } from "@/lib/analytics";
import { visitsOf } from "@/lib/eventCopy";
import { errorLabel, formatDateTime } from "@/lib/labels";

const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

/** Olaylar ZİYARETLERE bölünmüş: her ziyaret bir başlık, içinde en yeniden eskiye satırlar */
export function TimelineCard({
  events,
  hasMore,
  loading,
  error,
  onMore,
}: {
  events: AnalyticsEvent[];
  hasMore: boolean;
  loading: boolean;
  error: string | null;
  onMore: () => void;
}) {
  const visits = useMemo(() => visitsOf(events), [events]);
  return (
    <Panel title="Timeline" hint="Newest visit first. A new visit starts after 30 minutes away.">
      {visits.length === 0 ? (
        <p className="text-sm text-muted-foreground">No events. This person used an app version without tracking; their lessons are in the Overview tab.</p>
      ) : (
        <div className="flex flex-col gap-6">
          {visits.map((v) => (
            <section key={v.sessionId}>
              <h3 className="flex items-baseline gap-2 border-b border-border/60 pb-2 text-sm font-medium">
                {formatDateTime(v.startedAt)}
                <span className="text-xs font-normal text-muted-foreground">
                  {v.seconds >= 1 ? `${spanText(v.seconds)} · ` : ""}
                  {v.events.length} {v.events.length === 1 ? "event" : "events"}
                </span>
              </h3>
              <ol className="pt-1 text-sm">
                {v.events.map((e) => (
                  <li key={e.id} className="flex items-baseline gap-4 py-1">
                    <time dateTime={e.at} className="w-16 shrink-0 text-xs tabular-nums text-muted-foreground">
                      {time.format(new Date(e.at))}
                    </time>
                    <EventLine name={e.name} props={e.props} />
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
      {error && <p className="text-xs text-destructive">{errorLabel(error)}</p>}
      {hasMore && (
        <Button variant="outline" size="sm" className="self-center" onClick={onMore} disabled={loading}>
          {loading ? "Loading…" : "Load older events"}
        </Button>
      )}
    </Panel>
  );
}
