import Constants from "expo-constants";
import * as Notifications from "expo-notifications";

/**
 * Bildirimler: günlük YEREL hatırlatıcı (zamanlamayı cihaz yapar) + Expo push
 * token'ı (sunucunun gönderdiği duyurular — PushController kaydeder). İzin ve
 * zamanlama burada; metin ve saat çağırandan gelir (NotificationController).
 * Hiçbir yöntem fırlatmaz: izin reddi ya da modül eksikliği akışı bozmaz.
 */
const REMINDER_ID = "daily-reminder";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export class NotificationsService {
  /** İzin var mı (sormadan) */
  static async granted(): Promise<boolean> {
    try {
      const s = await Notifications.getPermissionsAsync();
      return s.granted || s.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
    } catch {
      return false;
    }
  }

  /** İzin durumu (sormadan): verildi, reddedildi (yalnız Ayarlar'dan döner) ya da hiç sorulmadı */
  static async permission(): Promise<"granted" | "denied" | "undetermined"> {
    try {
      if (await this.granted()) return "granted";
      const s = await Notifications.getPermissionsAsync();
      return s.canAskAgain ? "undetermined" : "denied";
    } catch {
      return "undetermined";
    }
  }

  /** Sistemin izin sorusu — bir kez sorulabilir; sonrası Ayarlar'dan */
  static async request(): Promise<boolean> {
    try {
      if (await this.granted()) return true;
      const s = await Notifications.requestPermissionsAsync({
        ios: { allowAlert: true, allowSound: true, allowBadge: false },
      });
      return s.granted;
    } catch {
      return false;
    }
  }

  /** Her gün aynı saatte — önceki hatırlatıcı değiştirilir */
  static async scheduleDaily(time: string, title: string, body: string): Promise<boolean> {
    const [hour, minute] = time.split(":").map(Number);
    if (!Number.isInteger(hour) || !Number.isInteger(minute)) return false;
    try {
      await this.cancel();
      await Notifications.scheduleNotificationAsync({
        identifier: REMINDER_ID,
        content: { title, body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: hour!, minute: minute! },
      });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Expo push token'ı — izin yoksa, dev ortamında kimlik yoksa ya da APNs/FCM kaydı
   * düşerse null. İzin SORMAZ (soru hatırlatıcı adımında).
   */
  static async expoPushToken(): Promise<string | null> {
    try {
      if (!(await this.granted())) return null;
      const projectId =
        (Constants.expoConfig?.extra?.eas as { projectId?: string } | undefined)?.projectId ??
        Constants.easConfig?.projectId;
      if (!projectId) return null;
      const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
      return data || null;
    } catch {
      return null;
    }
  }

  static async cancel(): Promise<void> {
    await Notifications.cancelScheduledNotificationAsync(REMINDER_ID).catch(() => undefined);
  }
}
