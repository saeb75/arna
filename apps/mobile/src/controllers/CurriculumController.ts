import { curriculumResponseSchema, isFreeLesson } from "@glotmate/contracts";
import { router } from "expo-router";
import { api, errorCode } from "../api";
import { useCurriculumStore } from "../stores/useCurriculumStore";
import { useMeStore } from "../stores/useMeStore";
import { useProStore } from "../stores/useProStore";
import { JourneyController } from "./JourneyController";
import { PaywallController } from "./PaywallController";

/**
 * İLK GERÇEK DİLİM — CLAUDE.md desenin kanıtı:
 * Screen → Controller → axios → validate(@glotmate/contracts) → store → Screen.
 * Şema ELLE YAZILMADI; web'in kullandığı curriculumResponseSchema'nın aynısı.
 */
export class CurriculumController {
  /** GET /v1/curriculum/current — doğrular, store'a yazar. */
  static async getCurriculum(): Promise<void> {
    const store = useCurriculumStore.getState();
    store.setLoading(true);
    try {
      const res = await api.get("/v1/curriculum/current");
      // Şemadan geçmeyen veri EKRANA ULAŞMAZ — sözleşme tek yerde yaşar.
      store.setCurriculum(curriculumResponseSchema.parse(res.data));
    } catch (err) {
      store.setError(errorCode(err));
    } finally {
      store.setLoading(false);
    }
  }

  /**
   * Derse GİRİŞİN TEK KAPISI (26 Kas 2026): seviyenin ilk dersi herkese açık, geri
   * kalanı Pro (contracts `isFreeLesson`; kilit YALNIZ istemcide — sunucu denetlemez).
   * Kilitli ders ekranda İŞARETLENMEZ (kullanıcı kararı: "Pro" yazısı yok); dokununca
   * paywall açılır. Ders müfredatta bulunamazsa (eski önbellek) sunucuya bırakılır.
   */
  static openLesson(catalogLessonId: string, opts: { replace?: boolean } = {}): void {
    const position = this.positionOf(catalogLessonId);
    const pro = useMeStore.getState().me?.entitlement.isPro || useProStore.getState().storeActive;
    if (position !== null && !isFreeLesson(position) && !pro) {
      JourneyController.track("lesson_locked", { lesson: catalogLessonId });
      PaywallController.open("lesson");
      return;
    }
    if (opts.replace) router.replace(`/lesson/${catalogLessonId}`);
    else router.push(`/lesson/${catalogLessonId}`);
  }

  /** Seviyenin İLK dersi (ücretsiz olan) — ilk giriş turu kullanıcıyı buraya götürür */
  static firstLessonOf(level: string): string | null {
    const lv = useCurriculumStore.getState().curriculum?.levels.find((l) => l.level === level);
    for (const unit of lv?.units ?? []) for (const lesson of unit.lessons) if (isFreeLesson(lesson.position)) return lesson.id;
    return null;
  }

  private static positionOf(catalogLessonId: string): number | null {
    for (const lv of useCurriculumStore.getState().curriculum?.levels ?? [])
      for (const unit of lv.units) for (const lesson of unit.lessons) if (lesson.id === catalogLessonId) return lesson.position;
    return null;
  }
}
