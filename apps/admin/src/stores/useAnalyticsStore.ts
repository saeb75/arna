import type { AnalyticsFacets, AnalyticsFilter, AnalyticsFunnel, AnalyticsGroup, AnalyticsPeople, AnalyticsRetention } from "@glotmate/contracts";
import { create } from "zustand";
import { FIRST_PAGE, type PageState } from "@/lib/paginate";

export type FunnelTab = "journey" | "onboarding" | "paywall" | "lesson" | "sources";

/** "Kim bunlar?" penceresi — tıklanan satır */
export interface PeopleTarget {
  group: AnalyticsGroup;
  step: string;
  title: string;
}

export interface Loadable<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}
const idle = { data: null, loading: false, error: null };

export const DEFAULT_FILTER: AnalyticsFilter = { days: 30, platform: "all", source: "all", country: "all", appVersion: "all" };

/**
 * Funnel ve Retention sayfaları — süzgeç ORTAKTIR (sayfa değişince seçim kaybolmaz). Yalnız
 * AnalyticsController yazar; sekme ekrandan yazılır.
 */
interface AnalyticsState {
  filter: AnalyticsFilter;
  tab: FunnelTab;
  by: "day" | "week";
  facets: AnalyticsFacets | null;
  funnel: Loadable<AnalyticsFunnel>;
  retention: Loadable<AnalyticsRetention>;
  retentionPage: PageState;
  target: PeopleTarget | null;
  people: Loadable<AnalyticsPeople>;
  peoplePage: PageState;
  set: (p: Partial<Omit<AnalyticsState, "set" | "patch">>) => void;
  patch: <K extends "funnel" | "retention" | "people">(key: K, p: Partial<AnalyticsState[K]>) => void;
}

export const useAnalyticsStore = create<AnalyticsState>((set) => ({
  filter: DEFAULT_FILTER,
  tab: "journey",
  by: "week",
  facets: null,
  funnel: idle,
  retention: idle,
  retentionPage: FIRST_PAGE,
  target: null,
  people: idle,
  peoplePage: FIRST_PAGE,
  set: (p) => set(p),
  patch: (key, p) => set((s) => ({ [key]: { ...s[key], ...p } }) as Partial<AnalyticsState>),
}));
