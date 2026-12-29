"use client";

import { useEffect } from "react";
import { AnalyticsToolbar } from "@/components/analytics/AnalyticsToolbar";
import { Panel } from "@/components/analytics/Panel";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AnalyticsController } from "@/controllers/AnalyticsController";
import { cn } from "@/lib/utils";
import { RetentionTable } from "@/screens/retention/RetentionTable";
import { useAnalyticsStore } from "@/stores/useAnalyticsStore";

/** GERİ DÖNÜYORLAR MI — geldikleri haftaya/güne göre, 1/3/7/14/30. günde yeniden açanlar */
export function RetentionScreen() {
  const { data, loading, error } = useAnalyticsStore((s) => s.retention);
  const by = useAnalyticsStore((s) => s.by);

  useEffect(() => AnalyticsController.open("retention"), []);

  return (
    <>
      <PageHeader title="Retention" description="Do people come back after the day they installed?" />
      <div className="flex flex-col gap-5">
        <AnalyticsToolbar>
          <Tabs value={by} onValueChange={(v) => AnalyticsController.setBy(v as "day" | "week")}>
            <TabsList>
              <TabsTrigger value="week" className="px-3">By week</TabsTrigger>
              <TabsTrigger value="day" className="px-3">By day</TabsTrigger>
            </TabsList>
          </Tabs>
        </AnalyticsToolbar>
        {error ? (
          <ErrorState code={error} onRetry={() => AnalyticsController.reload()} />
        ) : !data ? (
          <Skeleton className="h-96 rounded-xl" />
        ) : data.cohorts.length === 0 ? (
          <EmptyState title="Nobody matches these filters" hint="Try a longer range or clear a filter." />
        ) : (
          <div className={cn("transition-opacity", loading && "opacity-60")}>
            <Panel
              title="Opened the app again"
              hint="Share of people who used the app exactly that many days after installing (UTC days). Only people who have already lived that day are counted; a dash means it has not happened yet."
            >
              <RetentionTable data={data} by={by} />
            </Panel>
          </div>
        )}
      </div>
    </>
  );
}
