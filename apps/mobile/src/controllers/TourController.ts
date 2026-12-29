import type { CoachEnd } from "../components/shared/coach/types";
import { useCurriculumStore } from "../stores/useCurriculumStore";
import { useSettingsStore } from "../stores/useSettingsStore";
import { JourneyController } from "./JourneyController";

/**
 * İLK GİRİŞ TURU (26 Kas 2026, GlotCast'in ana sayfa turu): onboarding'den sonra ana
 * ekranda bugünkü ders kartı aydınlanır, kart kullanıcıyı seçtiği seviyenin İLK
 * (ücretsiz) dersine davet eder. Kurulum başına bir kez; hiç ders başlatmış biri
 * (eski kurulum, başka cihazdan gelen hesap) turu görmez.
 */
export class TourController {
  /** Tur gösterilmeli mi — müfredat yüklü ve hiçbir derse başlanmamış */
  static journeyDue(): boolean {
    if (useSettingsStore.getState().journeyTourSeen) return false;
    const curriculum = useCurriculumStore.getState().curriculum;
    if (!curriculum) return false;
    const started = curriculum.levels.some((lv) => lv.units.some((u) => u.lessons.some((l) => l.status !== "not_started")));
    if (started) {
      this.finished();
      return false;
    }
    return true;
  }

  /** Henüz görülmedi (açılış bildirim sorusu bu oturumda turun önüne geçmesin) */
  static get journeyPending(): boolean {
    return !useSettingsStore.getState().journeyTourSeen;
  }

  /** Tur bitti (eylemle, geçilerek ya da sonla) — bir daha gösterilmez */
  static finished(how?: CoachEnd): void {
    if (how) JourneyController.track("tour_done", { how });
    useSettingsStore.getState().set({ journeyTourSeen: true });
  }
}
