"use client";

import { RefreshCw } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { TablePagination } from "@/components/shared/TablePagination";
import { AudioCacheController } from "@/controllers/AudioCacheController";
import { formatDateTime } from "@/lib/labels";
import { pagedFromServer } from "@/lib/paginate";
import { useAudioCacheStore } from "@/stores/useAudioCacheStore";
import { AudioCacheDisabled } from "@/screens/audio-cache/AudioCacheDisabled";
import { AudioCacheSkeleton } from "@/screens/audio-cache/AudioCacheSkeleton";
import { AudioCacheSkipped } from "@/screens/audio-cache/AudioCacheSkipped";
import { AudioCacheSummary } from "@/screens/audio-cache/AudioCacheSummary";
import { AudioCacheTable } from "@/screens/audio-cache/AudioCacheTable";
import { AudioCacheToolbar } from "@/screens/audio-cache/AudioCacheToolbar";
import { AudioCacheVoices } from "@/screens/audio-cache/AudioCacheVoices";
import { AudioUrlPlayer } from "@/screens/audio-cache/AudioUrlPlayer";

/**
 * Kayıtlı ses — paylaşımlı metnin (ders anlatımı, görev, yönerge) bir kez üretilmiş sesi.
 * Dinle, aynı sesle yeniden üret, sil; kullanılmayan bir sesin kayıtlarını toplu temizle.
 * Liste SUNUCU sayfalı; tablo veri eldeyken yerinde kalır.
 */
export function AudioCacheScreen() {
  const { data, loading, error } = useAudioCacheStore();

  useEffect(() => {
    void AudioCacheController.load();
    return () => AudioCacheController.stopPlaying();
  }, []);

  const paged = useMemo(() => (data ? pagedFromServer(data.clips, data.page, data.pageSize, data.total) : null), [data]);

  return (
    <>
      <AudioUrlPlayer />
      <PageHeader
        title="Audio cache"
        description={
          data
            ? `Shared lines are synthesized once and replayed from storage · updated ${formatDateTime(data.generatedAt)}`
            : "Shared lesson audio stored after its first play"
        }
        actions={
          <Button variant="outline" size="sm" onClick={() => void AudioCacheController.load()} disabled={loading}>
            <RefreshCw data-icon="inline-start" className={loading ? "animate-spin" : undefined} />
            Refresh
          </Button>
        }
      />

      {error && !data ? (
        <ErrorState code={error} onRetry={() => void AudioCacheController.load()} />
      ) : !data || !paged ? (
        <AudioCacheSkeleton />
      ) : (
        <div className="flex flex-col gap-5">
          {!data.enabled && <AudioCacheDisabled />}
          <AudioCacheSummary data={data} />
          <AudioCacheVoices voices={data.voices} />
          <AudioCacheSkipped items={data.runtime.recentSkipped} />
          <AudioCacheToolbar total={data.total} voices={data.voices} />
          <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
            <AudioCacheTable key={`${data.page}-${data.pageSize}`} clips={paged.items} />
          </div>
          <TablePagination
            paged={paged}
            onPage={(p) => AudioCacheController.setPage(p)}
            onPageSize={(pageSize) => AudioCacheController.setQuery({ pageSize })}
            noun="clips"
          />
        </div>
      )}
    </>
  );
}
