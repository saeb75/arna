"use client";

import { useEffect } from "react";
import { UserDetailController } from "@/controllers/UserDetailController";
import { CardListState } from "@/screens/user-detail/CardListState";
import { JourneySteps } from "@/screens/user-journey/JourneySteps";
import { OriginCard } from "@/screens/user-journey/OriginCard";
import { TimelineCard } from "@/screens/user-journey/TimelineCard";
import { useUserDetailStore } from "@/stores/useUserDetailStore";

/** Kullanıcı ayrıntısı → "Journey": nereye kadar geldi, nereden geldi, ne yaptı */
export function JourneyPanel({ userId }: { userId: string }) {
  const { data, error, loading } = useUserDetailStore((s) => s.journey);

  useEffect(() => {
    void UserDetailController.loadJourney(userId);
  }, [userId]);

  if (!data) return <CardListState error={error} onRetry={() => void UserDetailController.loadJourney(userId)} />;
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <JourneySteps journey={data} />
        <OriginCard journey={data} />
      </div>
      <TimelineCard
        events={data.events}
        hasMore={data.nextBefore !== null}
        loading={loading}
        error={error}
        onMore={() => void UserDetailController.loadOlderEvents(userId)}
      />
    </div>
  );
}
