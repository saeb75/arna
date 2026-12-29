import { router } from "expo-router";
import { LEGAL } from "../config/legal";
import { VoiceService } from "../lib/voice";
import { JourneyController } from "./JourneyController";
import { BrowserService } from "../services/BrowserService";
import { HapticsService } from "../services/HapticsService";
import { useSettingsStore } from "../stores/useSettingsStore";

/** Sheet kapanma animasyonu bitmeden ders ekranı yeni sesle başlamasın */
const DISMISS_MS = 350;

/**
 * Yapay zekâ veri paylaşımı onayı (App Store 5.1.2(i), Kasım 2025): öğrencinin sesi
 * ve yazdıkları üçüncü taraf yapay zekâya gitmeden ÖNCE, açık bir dokunuşla izin.
 * İlk ders ya da rol yapma "Başla"sında BİR KEZ sorulur; mikrofon izni aynı
 * dokunuşta istenir. Onay cihazda kalıcıdır (settings store).
 */
export class AiConsentController {
  /** Onay varsa eylemi hemen çalıştır; yoksa sheet'i aç, kabul edilince çalıştır. */
  static ensure(action: () => void): void {
    const s = useSettingsStore.getState();
    if (s.aiConsentAt) {
      action();
      return;
    }
    s.set({ afterConsent: action });
    router.push("/ai-consent");
  }

  static async accept(): Promise<void> {
    HapticsService.selection();
    const s = useSettingsStore.getState();
    const action = s.afterConsent;
    s.set({ aiConsentAt: new Date().toISOString(), afterConsent: null });
    JourneyController.track("ai_consent", { accepted: true });
    await VoiceService.requestMicPermission();
    if (router.canGoBack()) router.back();
    if (action) setTimeout(action, DISMISS_MS);
  }

  /** "Şimdi değil" ya da sheet aşağı kaydırıldı: bekleyen eylem düşer, onay yazılmaz. */
  static decline(): void {
    // Sheet sökülürken de çağrılır: bekleyen eylem yoksa bu bir ret değildir
    if (useSettingsStore.getState().afterConsent) JourneyController.track("ai_consent", { accepted: false });
    useSettingsStore.getState().set({ afterConsent: null });
  }

  static openPrivacy(): void {
    void BrowserService.open(LEGAL.privacy);
  }
}
