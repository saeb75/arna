import { Platform } from "react-native";
import Constants from "expo-constants";
import { api } from "../api";
import { NotificationsService } from "../services/NotificationsService";
import { useAuthStore } from "../stores/useAuthStore";

/** Bu çalışmada aynı (kullanıcı, token) çifti bir kez yazılır */
let lastSent: string | null = null;
let inFlight: Promise<void> | null = null;

/**
 * EXPO PUSH KAYDI (25 Kas 2026, kullanıcı kararı): bildirim izni VARSA her açılışta
 * token sunucuya yazılır (`PUT /v1/me/push-token`). İzni bu sınıf sormaz — soru
 * hatırlatıcı adımında (NotificationController.enable), izin gelince oradan da çağrılır.
 * Hesap değişince (giriş/çıkış) yeniden yazılır: token cihazındır, sunucu satırı yeni
 * kullanıcıya taşır. Hiçbir akış buna bağlı değildir; her hata sessizce yutulur.
 */
export class PushController {
  static register(): Promise<void> {
    if (Platform.OS === "web") return Promise.resolve();
    inFlight ??= this.run().finally(() => {
      inFlight = null;
    });
    return inFlight;
  }

  private static async run(): Promise<void> {
    const userId = useAuthStore.getState().session?.user.id;
    if (!userId) return;
    const token = await NotificationsService.expoPushToken();
    if (!token) return;
    const key = `${userId}|${token}`;
    if (key === lastSent) return;
    try {
      await api.put("/v1/me/push-token", {
        token,
        platform: Platform.OS === "android" ? "android" : "ios",
        appVersion: Constants.expoConfig?.version,
      });
      lastSent = key;
    } catch {
      // yoksay — bir sonraki açılışta tekrar denenir
    }
  }
}
