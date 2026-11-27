import type { AdminPushSendResponse, AdminPushStats } from "@glotmate/contracts";
import { create } from "zustand";

export interface PushDraft {
  title: string;
  body: string;
  target: "all" | "user";
  userId: string;
}

export interface PushSendResult extends AdminPushSendResponse {
  /** Gönderimin hedef özeti — kart "who" satırında gösterir */
  audience: string;
  at: string;
}

/** Push duyuru ekranı. Yalnız PushController yazar. */
interface PushState {
  stats: AdminPushStats | null;
  draft: PushDraft;
  loading: boolean;
  sending: boolean;
  lastResult: PushSendResult | null;
  error: string | null;
  setStats: (s: AdminPushStats) => void;
  setDraft: (d: Partial<PushDraft>) => void;
  resetMessage: () => void;
  setLoading: (v: boolean) => void;
  setSending: (v: boolean) => void;
  setLastResult: (r: PushSendResult) => void;
  setError: (e: string | null) => void;
}

const EMPTY_DRAFT: PushDraft = { title: "", body: "", target: "user", userId: "" };

export const usePushStore = create<PushState>((set) => ({
  stats: null,
  draft: EMPTY_DRAFT,
  loading: false,
  sending: false,
  lastResult: null,
  error: null,
  setStats: (stats) => set({ stats, error: null }),
  setDraft: (d) => set((s) => ({ draft: { ...s.draft, ...d } })),
  resetMessage: () => set((s) => ({ draft: { ...s.draft, title: "", body: "" } })),
  setLoading: (loading) => set({ loading }),
  setSending: (sending) => set({ sending }),
  setLastResult: (lastResult) => set({ lastResult }),
  setError: (error) => set({ error }),
}));
