import { Linking } from "react-native";
import { router } from "expo-router";
import { FALLBACK_TUTOR_NAME } from "../domain/tutors";
import { strings } from "../i18n";
import { useMeStore } from "../stores/useMeStore";
import { NotificationsService } from "../services/NotificationsService";
import { useSettingsStore } from "../stores/useSettingsStore";
import { JourneyController } from "./JourneyController";
import { PaywallController } from "./PaywallController";
import { PushController } from "./PushController";
import { ToastController } from "./ToastController";

/** Hatırlatma metni öğretmenin adıyla (zamanlama anındaki ad; açılışta `resync` tazeler) */
function reminderBody(): string {
  return strings.reminder.body(useMeStore.getState().me?.tutor?.name ?? FALLBACK_TUTOR_NAME);
}

/** Ön sorunun sebebi: ders bitti ya da uygulama açıldı */
export type NotifyAskReason = "lesson" | "launch";

/** Ön soru anından bu kadar sonra açılır (ders ekranı kapansın, sekme otursun) */
const ASK_DELAY_MS = 700;
/** Açılış sorusu bu süreçte soruldu mu (her SOĞUK açılışta bir kez) */
let launchAsked = false;

/**
 * Günlük YEREL hatırlatıcı — izin, zamanlama ve tercih tek yerde. Metin
 * arayüz sözlüğünden; saat cihazın yerel saati.
 *
 * BİLDİRİM İZNİ (26 Kas 2026, kullanıcı kararı): onboarding'de ayrı sayfa YOK.
 * İzin verilene kadar GlotCast'in ön soru sheet'i (`notify-prompt`) her ders
 * bitişinde ve her soğuk açılışta çıkar. iOS'un kendi sorusu bir kez sorulabilir;
 * reddedildiyse "Aç" uygulamanın Ayarlar sayfasını açar.
 */
export class NotificationController {
  /** İzni ister, verilirse hatırlatıcıyı kurar. Dönüş: açıldı mı */
  static async enable(time?: string): Promise<boolean> {
    const settings = useSettingsStore.getState();
    const at = time ?? settings.reminderTime;
    const granted = await NotificationsService.request();
    if (!granted) {
      settings.set({ reminderOn: false });
      return false;
    }
    // İzin yeni geldiyse push token'ı da şimdi yazılsın (sonraki açılışı beklemeden)
    void PushController.register();
    const ok = await NotificationsService.scheduleDaily(at, strings.reminder.title, reminderBody());
    settings.set({ reminderOn: ok, reminderTime: at });
    return ok;
  }

  static async disable(): Promise<void> {
    await NotificationsService.cancel();
    useSettingsStore.getState().set({ reminderOn: false });
  }

  /** Ayarlardan aç/kapa — izin reddedildiyse kullanıcıya Ayarlar'ı söyler */
  static async toggle(on: boolean): Promise<void> {
    if (!on) return this.disable();
    const ok = await this.enable();
    if (!ok) ToastController.info(strings.settings.reminderDenied);
  }

  static async setTime(time: string): Promise<void> {
    const settings = useSettingsStore.getState();
    settings.set({ reminderTime: time });
    if (settings.reminderOn) await NotificationsService.scheduleDaily(time, strings.reminder.title, reminderBody());
  }

  /** Açılışta: tercih açıksa ve izin hâlâ varsa zamanlamayı tazele (yeniden kurulumdan sonra kaybolmasın) */
  static async resync(): Promise<void> {
    const { reminderOn, reminderTime } = useSettingsStore.getState();
    if (!reminderOn) return;
    if (!(await NotificationsService.granted())) {
      useSettingsStore.getState().set({ reminderOn: false });
      return;
    }
    await NotificationsService.scheduleDaily(reminderTime, strings.reminder.title, reminderBody());
  }

  /**
   * Ön soru — izin yoksa ve uygulama müsaitse (onboarding bitti, paywall açık değil).
   * Ders bitince ve açılışta çağrılır; izin varsa hiçbir şey olmaz.
   */
  static async maybeAsk(reason: NotifyAskReason): Promise<void> {
    if (!useMeStore.getState().me?.profile) return;
    if ((await NotificationsService.permission()) === "granted") return;
    setTimeout(() => {
      if (PaywallController.showing) return;
      JourneyController.track("notifications_shown", { reason });
      router.push({ pathname: "/notify-prompt", params: { reason } });
    }, ASK_DELAY_MS);
  }

  /** Sekme kabuğu ilk göründüğünde — her soğuk açılışta bir kez (ilk giriş turu sürmüyorsa) */
  static askOnLaunch(): void {
    if (launchAsked) return;
    launchAsked = true;
    void this.maybeAsk("launch");
  }

  /**
   * Ön soru "Aç" dedi: sorulabiliyorsa iOS sorar ve hatırlatıcı kurulur; reddedilmişse
   * Ayarlar açılır — tercih açık işaretlenir ki izin orada verilirse sonraki açılışta
   * `resync` hatırlatıcıyı kursun (verilmezse `resync` tercihi geri kapatır).
   */
  static async accept(): Promise<void> {
    if ((await NotificationsService.permission()) === "denied") {
      useSettingsStore.getState().set({ reminderOn: true });
      JourneyController.track("notifications_answered", { result: "settings" });
      await Linking.openSettings().catch(() => undefined);
      return;
    }
    const granted = await this.enable();
    JourneyController.track("notifications_answered", { result: granted ? "granted" : "denied" });
  }
}
