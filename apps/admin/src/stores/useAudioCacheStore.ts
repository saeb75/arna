import type { AdminAudioCacheQuery, AdminAudioCacheResponse } from "@glotmate/contracts";
import { create } from "zustand";

/** Satır üzerinde süren işlem — butonlar bu sırada kilitli */
export type ClipAction = "regenerate" | "delete";

/**
 * Kayıtlı ses listesi — SUNUCU TARAFI sayfalı (Sessions deseni). Yalnız AudioCacheController yazar.
 * `playing`: o an panelde çalan kayıt (görünmez `AudioUrlPlayer` okur); `nonce` aynı kaydı
 * yeniden çaldırır (yeniden üretimden sonra yeni sesi dinletmek için).
 */
interface AudioCacheState {
  data: AdminAudioCacheResponse | null;
  loading: boolean;
  error: string | null;
  query: AdminAudioCacheQuery;
  busy: Record<string, ClipAction>;
  /** Ses bazında toplu silme sürüyor (ses anahtarı) */
  deletingVoice: string | null;
  playing: { id: string; url: string; nonce: number } | null;
  setData: (d: AdminAudioCacheResponse) => void;
  setLoading: (v: boolean) => void;
  setError: (e: string | null) => void;
  setQuery: (p: Partial<AdminAudioCacheQuery>) => void;
  setBusy: (id: string, action: ClipAction | null) => void;
  setDeletingVoice: (key: string | null) => void;
  setPlaying: (p: { id: string; url: string } | null) => void;
}

export const DEFAULT_AUDIO_CACHE_QUERY: AdminAudioCacheQuery = {
  page: 1,
  pageSize: 25,
  sort: "newest",
  q: "",
  voice: "all",
  origin: "all",
};

export const useAudioCacheStore = create<AudioCacheState>((set) => ({
  data: null,
  loading: false,
  error: null,
  query: DEFAULT_AUDIO_CACHE_QUERY,
  busy: {},
  deletingVoice: null,
  playing: null,
  setData: (data) => set({ data, error: null }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setQuery: (p) => set((s) => ({ query: { ...s.query, ...p } })),
  setBusy: (id, action) =>
    set((s) => {
      const busy = { ...s.busy };
      if (action) busy[id] = action;
      else delete busy[id];
      return { busy };
    }),
  setDeletingVoice: (deletingVoice) => set({ deletingVoice }),
  setPlaying: (p) => set((s) => ({ playing: p ? { ...p, nonce: (s.playing?.nonce ?? 0) + 1 } : null })),
}));
