import type { AnalyticsEventsQuery } from "@glotmate/contracts";
import { errorCode } from "@/api";
import { AdminAnalyticsService } from "@/services/AdminAnalyticsService";
import { useEventsStore } from "@/stores/useEventsStore";

const SEARCH_DEBOUNCE_MS = 300;
let searchTimer: ReturnType<typeof setTimeout> | null = null;
let requestSeq = 0;

/** Olay günlüğü (SessionsController deseni): sorgu değişimi = yeniden çekim, bayat cevap elenir */
export class EventsController {
  static async load(): Promise<void> {
    const { set, query } = useEventsStore.getState();
    const seq = ++requestSeq;
    set({ loading: true });
    try {
      const data = await AdminAnalyticsService.events(query);
      if (seq === requestSeq) set({ data, error: null });
    } catch (err) {
      if (seq === requestSeq) set({ error: errorCode(err) });
    } finally {
      if (seq === requestSeq) set({ loading: false });
    }
  }

  static setQuery(patch: Partial<Omit<AnalyticsEventsQuery, "page" | "q">>): void {
    const { set, query } = useEventsStore.getState();
    set({ query: { ...query, ...patch, page: 1 } });
    void this.load();
  }

  static setPage(page: number): void {
    const { set, query } = useEventsStore.getState();
    set({ query: { ...query, page } });
    void this.load();
  }

  static setSearch(q: string): void {
    const { set, query } = useEventsStore.getState();
    set({ query: { ...query, q, page: 1 } });
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(() => void this.load(), SEARCH_DEBOUNCE_MS);
  }
}
