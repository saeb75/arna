"use client";

import { audioVoiceKey, type AdminAudioCacheQuery, type AdminAudioVoice } from "@glotmate/contracts";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AudioCacheController } from "@/controllers/AudioCacheController";
import { useAudioCacheStore } from "@/stores/useAudioCacheStore";

const ORIGIN_ITEMS: { value: AdminAudioCacheQuery["origin"]; label: string }[] = [
  { value: "all", label: "Any source" },
  { value: "content", label: "Lesson content" },
  { value: "short", label: "Short phrase" },
  { value: "english", label: "English (no session)" },
];
const SORT_ITEMS: { value: AdminAudioCacheQuery["sort"]; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "most_played", label: "Most played" },
  { value: "recently_played", label: "Recently played" },
  { value: "longest", label: "Longest text" },
];

/** Her değişiklik sunucuya gider (controller sayfayı 1'e alır); arama debounce'lu */
export function AudioCacheToolbar({ total, voices }: { total: number; voices: AdminAudioVoice[] }) {
  const query = useAudioCacheStore((s) => s.query);
  const voiceItems = [{ value: "all", label: "All voices" }, ...voices.map((v) => ({ value: audioVoiceKey(v), label: `${v.voiceId} · ${v.provider}` }))];

  const select = <T extends string>(value: T, items: { value: T; label: string }[], onChange: (v: T) => void, width: string) => (
    <Select value={value} onValueChange={(v) => onChange(v as T)} items={items}>
      <SelectTrigger className={width}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((i) => (
          <SelectItem key={i.value} value={i.value}>
            {i.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative min-w-56 flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query.q}
          onChange={(e) => AudioCacheController.setSearch(e.target.value)}
          placeholder="Search spoken text or lesson id…"
          className="pl-8"
        />
      </div>
      {select(query.voice, voiceItems, (voice) => AudioCacheController.setQuery({ voice }), "w-52")}
      {select(query.origin, ORIGIN_ITEMS, (origin) => AudioCacheController.setQuery({ origin }), "w-44")}
      {select(query.sort, SORT_ITEMS, (sort) => AudioCacheController.setQuery({ sort }), "w-40")}
      <span className="ml-auto text-xs tabular-nums text-muted-foreground">{total} matching</span>
    </div>
  );
}
