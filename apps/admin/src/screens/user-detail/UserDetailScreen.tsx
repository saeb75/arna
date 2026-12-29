"use client";

import { useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ErrorState } from "@/components/shared/ErrorState";
import { UserDetailController } from "@/controllers/UserDetailController";
import { JourneyPanel } from "@/screens/user-journey/JourneyPanel";
import { useUserDetailStore } from "@/stores/useUserDetailStore";
import { CheckpointsCard } from "@/screens/user-detail/CheckpointsCard";
import { CostCard } from "@/screens/user-detail/CostCard";
import { MemoriesCard } from "@/screens/user-detail/MemoriesCard";
import { ProfileCard } from "@/screens/user-detail/ProfileCard";
import { ProgressCard } from "@/screens/user-detail/ProgressCard";
import { SubscriptionCard } from "@/screens/user-detail/SubscriptionCard";
import { UserDetailHeader } from "@/screens/user-detail/UserDetailHeader";
import { UserDetailSkeleton } from "@/screens/user-detail/UserDetailSkeleton";
import { UserSessionsCard } from "@/screens/user-detail/UserSessionsCard";

/**
 * Kullanıcı detayı: hesap, profil, maliyet, abonelik (tek yazma: Pro tanıma), bugünkü
 * kota, ilerleme, oturumlar + hafıza (sunucu sayfalı), ünite testleri. "Journey" sekmesi: huniden gelen yolculuk (`?tab=journey`).
 */
export function UserDetailScreen({ userId, initialTab = "overview" }: { userId: string; initialTab?: "overview" | "journey" }) {
  const { detail, error, proBusy } = useUserDetailStore();

  useEffect(() => {
    void UserDetailController.load(userId);
  }, [userId]);

  if (error && !detail) return <ErrorState code={error} onRetry={() => void UserDetailController.load(userId)} />;
  if (!detail || detail.user.id !== userId) return <UserDetailSkeleton />;

  return (
    <div className="flex flex-col gap-6">
      <UserDetailHeader user={detail.user} />
      <Tabs defaultValue={initialTab} className="gap-5">
        <TabsList>
          <TabsTrigger value="overview" className="px-3">Overview</TabsTrigger>
          <TabsTrigger value="journey" className="px-3">Journey</TabsTrigger>
        </TabsList>
        <TabsContent value="journey">
          <JourneyPanel userId={userId} />
        </TabsContent>
        <TabsContent value="overview" className="flex flex-col gap-6">
          <div className="grid gap-4 lg:grid-cols-2">
            <ProfileCard user={detail.user} profile={detail.profile} />
            <CostCard cost={detail.cost} />
          </div>
          <SubscriptionCard userId={userId} entitlement={detail.entitlement} busy={proBusy} />
          <ProgressCard progress={detail.progress} />
          <UserSessionsCard userId={userId} />
          <div className="grid gap-4 lg:grid-cols-2">
            <MemoriesCard userId={userId} />
            <CheckpointsCard checkpoints={detail.checkpoints} />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
