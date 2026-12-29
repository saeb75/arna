import type { AnalyticsFilter } from "@glotmate/contracts";
import { errorCode } from "@/api";
import { FIRST_PAGE, nextPageState, type PageState } from "@/lib/paginate";
import { AdminAnalyticsService } from "@/services/AdminAnalyticsService";
import { DEFAULT_FILTER, type PeopleTarget, useAnalyticsStore } from "@/stores/useAnalyticsStore";

type Key = "funnel" | "retention" | "people";
/** Hızlı süzgeç değişiminde geç gelen eski cevap yenisini ezmesin */
const seq: Record<Key, number> = { funnel: 0, retention: 0, people: 0 };
const store = () => useAnalyticsStore.getState();

/** Ekrandaki sayfa — süzgeç değişince yalnız o yenilenir */
let page: "funnel" | "retention" = "funnel";

/** Funnel + Retention: Screen → AnalyticsController → AdminAnalyticsService → useAnalyticsStore */
export class AnalyticsController {
  static open(which: typeof page): void {
    page = which;
    void this.loadFacets();
    this.reload();
  }

  static reload(): void {
    if (page === "funnel") void this.run("funnel", () => AdminAnalyticsService.funnel(store().filter));
    else void this.run("retention", () => AdminAnalyticsService.retention({ ...store().filter, by: store().by }));
  }

  static setFilter(p: Partial<AnalyticsFilter>): void {
    store().set({ filter: { ...store().filter, ...p }, retentionPage: FIRST_PAGE });
    this.reload();
  }

  static resetFilter(): void {
    this.setFilter({ ...DEFAULT_FILTER, days: store().filter.days });
  }

  /** Kaynak satırından: o kaynağa süz ve ana yola dön */
  static focusSource(source: string): void {
    store().set({ tab: "journey" });
    this.setFilter({ source });
  }

  static setBy(by: "day" | "week"): void {
    store().set({ by, retentionPage: FIRST_PAGE });
    this.reload();
  }

  static showPeople(target: PeopleTarget): void {
    store().set({ target, peoplePage: FIRST_PAGE, people: { data: null, loading: true, error: null } });
    void this.loadPeople();
  }

  static closePeople(): void {
    seq.people++; // yoldaki cevap kapanan pencereye yazmasın
    store().set({ target: null });
  }

  static setPeoplePage(p: Partial<PageState>): void {
    store().set({ peoplePage: nextPageState(store().peoplePage, p) });
    void this.loadPeople();
  }

  static async loadPeople(): Promise<void> {
    const { target, filter, peoplePage } = store();
    if (!target) return;
    await this.run("people", () => AdminAnalyticsService.people({ ...filter, ...peoplePage, group: target.group, step: target.step }));
  }

  /** Süzgeç seçenekleri — düşerse süzgeçler "All" ile kalır, pano çalışır */
  private static async loadFacets(): Promise<void> {
    try {
      store().set({ facets: await AdminAnalyticsService.facets() });
    } catch {
      // pano kendi hatasını gösterir
    }
  }

  private static async run<K extends Key>(key: K, fetch: () => Promise<unknown>): Promise<void> {
    const mine = ++seq[key];
    store().patch(key, { loading: true, error: null } as never);
    try {
      const data = await fetch();
      if (mine === seq[key]) store().patch(key, { data } as never);
    } catch (err) {
      if (mine === seq[key]) store().patch(key, { error: errorCode(err) } as never);
    } finally {
      if (mine === seq[key]) store().patch(key, { loading: false } as never);
    }
  }
}
