import type { AnalyticsEvents, AnalyticsEventsQuery } from "@glotmate/contracts";
import { create } from "zustand";

/** Olay günlüğü — sunucu sayfalı; yalnız EventsController yazar */
interface EventsState {
  data: AnalyticsEvents | null;
  loading: boolean;
  error: string | null;
  query: AnalyticsEventsQuery;
  set: (p: Partial<Omit<EventsState, "set">>) => void;
}

export const useEventsStore = create<EventsState>((set) => ({
  data: null,
  loading: false,
  error: null,
  query: { page: 1, pageSize: 50, days: 7, name: "all", q: "" },
  set: (p) => set(p),
}));
