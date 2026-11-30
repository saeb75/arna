import { tutorsResponseSchema } from "@glotmate/contracts";
import { api, errorCode } from "../api";
import { pickableTutors } from "../domain/tutors";
import { useTutorsStore } from "../stores/useTutorsStore";
import { MeController } from "./MeController";
import { NotificationController } from "./NotificationController";

/**
 * ÖĞRETMEN SEÇİMİ — onboarding'deki "öğretmenini seç" adımı ve ayarlardaki sheet.
 * Liste GET /v1/tutors (kartta ses örneği YOK — 30 Kas 2026, kullanıcı kararı). Seçim onboarding gövdesiyle ya da PATCH /v1/me/profile ile yazılır;
 * yüz/ses/ad dersler ve rol yapmada sunucudan çözülür (/v1/avatar, TTS) — istemci yalnız seçer.
 */
export class TutorController {
  private static store() {
    return useTutorsStore.getState();
  }

  /** GET /v1/tutors — yalnız bu derlemede portresi olanlar tutulur. Liste zaten varsa sessizce tazeler. */
  static async load(): Promise<void> {
    this.store().set({ error: null });
    try {
      const res = await api.get("/v1/tutors");
      const parsed = tutorsResponseSchema.parse(res.data);
      const tutors = pickableTutors(parsed.tutors);
      const defaultId = tutors.find((t) => t.id === parsed.defaultId)?.id ?? tutors[0]?.id ?? null;
      this.store().set({ tutors, defaultId });
    } catch (err) {
      this.store().set({ error: errorCode(err) });
    }
  }

  /**
   * Ayarlar: PATCH /v1/me/profile {tutorId} → /me tazelenir (sunucunun çözdüğü
   * `tutor` alanı ekranlardaki adı ve portreyi besler). Dönüş: kaydedildi mi.
   */
  static async save(tutorId: string): Promise<boolean> {
    if (!(await MeController.updateProfile({ tutorId }))) return false;
    await MeController.load();
    // Günlük hatırlatma metni öğretmenin adını taşır — yeni adla yeniden kur
    void NotificationController.resync();
    return true;
  }
}
