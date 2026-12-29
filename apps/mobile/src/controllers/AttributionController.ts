import { api } from "../api";
import { toAttribution } from "../domain/journey";
import { AB_EVENTS, type PaywallPurchase, purchaseEvent } from "../domain/attribution";
import { AttributionService } from "../services/AttributionService";
import { PurchasesService } from "../services/PurchasesService";
import { TrackingService } from "../services/TrackingService";
import { useAttributionStore } from "../stores/useAttributionStore";
import { useAuthStore } from "../stores/useAuthStore";
import { useMeStore } from "../stores/useMeStore";
import { JourneyController } from "./JourneyController";

/** Çalışma başına bir kez: izleme sorusu (sürerken aynı söz döner) */
let trackingAsk: Promise<void> | null = null;
/** Dersler ekranı göründükten bir an sonra — soru onboarding'in son karesinin değil uygulamanın üstünde çıksın */
const TRACKING_ASK_DELAY_MS = 800;
let watching = false;
let sendingSource = false;

/**
 * KURULUM ÖLÇÜMÜ + İZLEME İZNİ — Airbridge (14 Ara 2026, GlotCast deseni; AppsFlyer emekli).
 * SDK açılışta native başlar; kullanıcıyı RevenueCat'in müşteri kimliğiyle tanır (= Supabase kimliği,
 * misafir dahil) — RevenueCat'in sunucudan gelen satın almaları Airbridge'de AYNI kullanıcıya düşer.
 * RevenueCat de Airbridge cihaz kimliğini alır (`$airbridgeDeviceId`). Paywall satın alması ayrıca
 * telefondan loglanır (Meta). iOS izleme sorusu onboarding'den SONRA, sekme kabuğu ilk kez ekrandayken;
 * Airbridge kurulum olayını cevaba kadar (≤300 sn, `airbridge.json`) bekletir. Hiçbir akış kararı bu
 * sınıfa bağlı değildir; her çağrı sessizce düşebilir.
 */
export class AttributionController {
  /** Açılışta bir kez (AppRoot) */
  static start(): void {
    if (watching) return;
    watching = true;
    AttributionService.onAttribution((data) => {
      if (!useAttributionStore.getState().sent) useAttributionStore.getState().set({ attribution: toAttribution(data) });
    });
    useAttributionStore.subscribe(() => void this.sendSource());
    useAuthStore.subscribe(() => void this.sendSource());
    let begun = false;
    const begin = (userId: string | null) => {
      begun = true;
      AttributionService.setUserId(userId);
      // RevenueCat bu ana kadar kurulu (ProController aynı oturum değişiminde önce başlar)
      void this.linkDevice();
    };
    useAuthStore.subscribe((now, before) => {
      const id = now.session?.user.id ?? null;
      if (!begun) {
        if (now.ready) begin(id);
      } else if (id !== (before.session?.user.id ?? null)) {
        // Yeni RevenueCat müşterisi cihaz kimliklerini `PurchasesService.logIn`'de alır
        AttributionService.setUserId(id);
      }
    });
    const auth = useAuthStore.getState();
    if (auth.ready) begin(auth.session?.user.id ?? null);
  }

  /**
   * Kurulumun kaynağını sunucuya yaz — KURULUM başına bir kez, ilk kullanıcıya. Düşerse sonraki
   * oturum değişiminde/açılışta yeniden denenir; sunucu ilk yazılanı korur.
   */
  private static async sendSource(): Promise<void> {
    const { attribution, sent, hydrated } = useAttributionStore.getState();
    if (!attribution || sent || !hydrated || sendingSource || !useAuthStore.getState().session) return;
    sendingSource = true;
    try {
      await api.post("/v1/me/attribution", attribution);
      useAttributionStore.getState().set({ sent: true });
    } catch {
      // yoksay — sonra yeniden
    } finally {
      sendingSource = false;
    }
  }

  /**
   * iOS'un izleme sorusu — profil varken (onboarding bitti) sekme kabuğu ilk göründüğünde.
   * Cevaplandıysa ya da iOS değilse hiçbir şey yapmaz.
   */
  static askTrackingOnce(): Promise<void> {
    if (!useMeStore.getState().me?.profile) return Promise.resolve();
    trackingAsk ??= this.askTracking();
    return trackingAsk;
  }

  private static async askTracking(): Promise<void> {
    if (!(await TrackingService.canAsk())) return;
    await new Promise((resolve) => setTimeout(resolve, TRACKING_ASK_DELAY_MS));
    JourneyController.track("tracking_prompt", { granted: await TrackingService.request() });
    // İzin varsa RevenueCat reklam kimliğini de okur (satın almalar Airbridge'de eşleşir)
    await this.linkDevice();
  }

  /** Cihaz kimlikleri + Airbridge cihaz kimliği RevenueCat müşterisine (denemeler/satın almalar onlarla gider) */
  private static async linkDevice(): Promise<void> {
    await PurchasesService.linkDevice(await AttributionService.deviceId());
  }

  static signedIn(provider: "apple" | "google", fresh: boolean): void {
    AttributionService.log(fresh ? AB_EVENTS.signUp : AB_EVENTS.signIn, { action: provider });
  }

  static onboardingCompleted(): void {
    AttributionService.log(AB_EVENTS.tutorialCompleted);
  }

  /** Bitirilen ders → hazır "içerik görüntülendi" olayı (Meta ViewContent) */
  static lessonCompleted(lessonId: string): void {
    AttributionService.log(AB_EVENTS.contentViewed, { products: [{ productID: lessonId, name: "lesson" }] });
  }

  static roleplayCompleted(slug: string): void {
    AttributionService.log(AB_EVENTS.contentViewed, { products: [{ productID: slug, name: "roleplay" }] });
  }

  static paywallShown(source: string): void {
    AttributionService.log(AB_EVENTS.checkoutStarted, { label: source });
  }

  /**
   * Paywall satın alması, TELEFONDAN: Airbridge bunu Meta'ya Purchase olarak bu cihazın kurulumuyla yollar —
   * RevenueCat'in sunucudan gelen Subscribe'ı (yenilemeler dahil) iOS 14+ atfında bunu veremez.
   */
  static purchased(purchase: PaywallPurchase): void {
    const { category, attributes } = purchaseEvent(purchase);
    AttributionService.log(category, attributes);
  }
}
