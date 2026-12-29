"use client";

import { RefreshCw } from "lucide-react";
import { useEffect } from "react";
import { AnalyticsToolbar } from "@/components/analytics/AnalyticsToolbar";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AnalyticsController } from "@/controllers/AnalyticsController";
import { cn } from "@/lib/utils";
import { FunnelSkeleton } from "@/screens/funnel/FunnelSkeleton";
import { JourneyTab } from "@/screens/funnel/JourneyTab";
import { LessonTab } from "@/screens/funnel/LessonTab";
import { OnboardingTab } from "@/screens/funnel/OnboardingTab";
import { PaywallTab } from "@/screens/funnel/PaywallTab";
import { PeopleDialog } from "@/screens/funnel/PeopleDialog";
import { SourcesTab } from "@/screens/funnel/SourcesTab";
import { type FunnelTab, useAnalyticsStore } from "@/stores/useAnalyticsStore";

const TABS: { value: FunnelTab; label: string }[] = [
  { value: "journey", label: "Journey" },
  { value: "onboarding", label: "Onboarding" },
  { value: "paywall", label: "Paywall" },
  { value: "lesson", label: "First lesson" },
  { value: "sources", label: "Sources" },
];

/**
 * KULLANICIYI NEREDE KAYBEDİYORUZ — tek süzgeç satırı, beş sekme, sekme başına tek soru. Tek istek
 * bütün sekmeleri doldurur (sekme geçişi anlık); süzgeç değişince pano yerinde kalır, soluklaşır.
 */
export function FunnelScreen() {
  const { data, loading, error } = useAnalyticsStore((s) => s.funnel);
  const tab = useAnalyticsStore((s) => s.tab);
  const set = useAnalyticsStore((s) => s.set);

  useEffect(() => AnalyticsController.open("funnel"), []);

  return (
    <>
      <PageHeader
        title="Funnel"
        description={data ? `${data.users} ${data.users === 1 ? "person" : "people"} installed in this range. Admin accounts are left out.` : "Where people come from and where they stop"}
        actions={
          <Button variant="outline" size="sm" onClick={() => AnalyticsController.reload()} disabled={loading}>
            <RefreshCw data-icon="inline-start" className={loading ? "animate-spin" : undefined} />
            Refresh
          </Button>
        }
      />
      <div className="flex flex-col gap-5">
        <AnalyticsToolbar />
        {error ? (
          <ErrorState code={error} onRetry={() => AnalyticsController.reload()} />
        ) : !data ? (
          <FunnelSkeleton />
        ) : data.users === 0 ? (
          <EmptyState title="Nobody matches these filters" hint="Try a longer range or clear a filter." />
        ) : (
          <Tabs value={tab} onValueChange={(v) => set({ tab: v as FunnelTab })} className="gap-4">
            <TabsList>
              {TABS.map((t) => (
                <TabsTrigger key={t.value} value={t.value} className="px-3">
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>
            <div className={cn("transition-opacity", loading && "opacity-60")}>
              <TabsContent value="journey">
                <JourneyTab data={data} />
              </TabsContent>
              <TabsContent value="onboarding">
                <OnboardingTab data={data.onboarding} />
              </TabsContent>
              <TabsContent value="paywall">
                <PaywallTab rows={data.paywall} />
              </TabsContent>
              <TabsContent value="lesson">
                <LessonTab steps={data.firstLesson} />
              </TabsContent>
              <TabsContent value="sources">
                <SourcesTab sources={data.sources} />
              </TabsContent>
            </div>
          </Tabs>
        )}
      </div>
      <PeopleDialog />
    </>
  );
}
