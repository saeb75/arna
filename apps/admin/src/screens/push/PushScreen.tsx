"use client";

import { RefreshCw } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { PushController } from "@/controllers/PushController";
import { usePushStore } from "@/stores/usePushStore";
import { PushComposeCard } from "@/screens/push/PushComposeCard";
import { PushResultCard } from "@/screens/push/PushResultCard";
import { PushStatsRow } from "@/screens/push/PushStatsRow";

/** Elle push duyurusu — tek kullanıcıya (test) ya da tüm cihazlara. */
export function PushScreen() {
  const { stats, loading, error } = usePushStore();

  useEffect(() => {
    void PushController.load();
  }, []);

  return (
    <>
      <PageHeader
        title="Push"
        description="Send a push notification through Expo. Devices register when the app opens with notification permission."
        actions={
          <Button variant="outline" size="sm" onClick={() => void PushController.load()} disabled={loading}>
            <RefreshCw data-icon="inline-start" className={loading ? "animate-spin" : undefined} />
            Refresh
          </Button>
        }
      />
      {error && !stats ? (
        <ErrorState code={error} onRetry={() => void PushController.load()} />
      ) : (
        <div className="flex flex-col gap-4">
          <PushStatsRow />
          <PushComposeCard />
          <PushResultCard />
        </div>
      )}
    </>
  );
}
