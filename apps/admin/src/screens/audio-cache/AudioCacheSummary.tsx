"use client";

import type { AdminAudioCacheResponse } from "@glotmate/contracts";
import { StatCard } from "@/components/shared/StatCard";
import { formatBytes, formatRelative } from "@/lib/labels";

/** Özet kartları — SÜZÜLMEMİŞ tüm kayıtlar + bu sunucu sürecinin sayaçları */
export function AudioCacheSummary({ data }: { data: AdminAudioCacheResponse }) {
  const { stats, runtime } = data;
  const served = runtime.hits + runtime.misses + runtime.skipped;
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <StatCard label="Stored clips" value={stats.clips} hint={`${formatBytes(stats.bytes)} · ${stats.chars.toLocaleString("en-US")} chars`} />
      <StatCard label="Plays served from cache" value={stats.hits} hint="all time" />
      <StatCard
        label="Characters not re-generated"
        value={stats.savedChars}
        format={(v) => Math.round(v).toLocaleString("en-US")}
        hint="Σ plays × clip length"
      />
      <StatCard
        label="Cache hits (this process)"
        value={runtime.hits}
        total={served}
        hint={`${runtime.misses} generated · ${runtime.skipped} not cacheable · since ${formatRelative(runtime.since)}`}
      />
    </div>
  );
}
