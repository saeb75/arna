"use client";

import type { AdminAudioCacheResponse } from "@glotmate/contracts";
import { formatRelative } from "@/lib/labels";

/**
 * Son saklanmayan sözler (bu süreç): kişisel ya da uzun canlı model sözü. "Ders anlatımı
 * neden kaydedilmedi?" sorusunun cevabı burada görünür — burada ders içeriği varsa kural kaçırıyor.
 */
export function AudioCacheSkipped({ items }: { items: AdminAudioCacheResponse["runtime"]["recentSkipped"] }) {
  if (items.length === 0) return null;
  return (
    <details className="rounded-xl border border-border/60 bg-card px-4 py-3 shadow-xs">
      <summary className="cursor-pointer text-sm font-medium">
        Recently not cached <span className="font-normal text-muted-foreground">· {items.length} · personal or live replies</span>
      </summary>
      <ul className="mt-3 flex flex-col gap-1.5">
        {items.map((s, i) => (
          <li key={`${s.at}-${i}`} className="flex gap-3 text-xs">
            <span className="w-20 shrink-0 text-muted-foreground">{formatRelative(s.at)}</span>
            <span className="line-clamp-2">{s.text}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
