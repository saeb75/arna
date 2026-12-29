import { Platform } from "react-native";

type AirbridgeSdk = typeof import("airbridge-react-native-sdk").Airbridge;

let sdk: AirbridgeSdk | null | undefined;

/**
 * Native modül bu derlemede yoksa (Airbridge'den önce alınmış build'e OTA ile gelen kod)
 * SDK yüklenirken fırlatabilir — bu yüzden import tembel ve korumalıdır.
 */
function load(): AirbridgeSdk | null {
  if (sdk !== undefined) return sdk;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    sdk = (require("airbridge-react-native-sdk") as typeof import("airbridge-react-native-sdk")).Airbridge ?? null;
  } catch {
    sdk = null;
  }
  return sdk;
}

/** Geliştirme derlemesi JS olayı bildirmez (gerçek panoya düşerdi); EXPO_PUBLIC_ATTRIBUTION_IN_DEV=1 ile açılır */
const quiet = () => Platform.OS === "web" || (__DEV__ && process.env.EXPO_PUBLIC_ATTRIBUTION_IN_DEV !== "1");

/**
 * Airbridge: kurulum ölçümü (hangi reklam/kanal getirdi) + birkaç hazır huni olayı.
 * Atıf ayrıca bizim sunucuya bir kez yazılır (AttributionController → `/v1/me/attribution`): admin huni kaynağa göre süzülür.
 * SDK açılışta NATIVE başlar (Expo eklentisi: app.json'daki appName/appToken + `airbridge.json`);
 * burası yalnız dinler ve bildirir. RevenueCat her deneme/satın alma/yenilemeyi Airbridge'e
 * sunucudan sunucuya yollar; paywall'ın kendi satın alması ayrıca telefondan loglanır (Meta için).
 * Uygulamanın ekranlarını bilmez; AttributionController kullanır. Asla fırlatmaz.
 * (GlotCast'teki servisin aynısı — derin bağlantı yönlendirmesi GlotMate'te yok.)
 */
export class AttributionService {
  /** Kullanıcı = RevenueCat müşterisi (Supabase kimliği, misafir dahil): RevenueCat'in satın almaları aynı kullanıcıya düşer */
  static setUserId(id: string | null): void {
    const airbridge = Platform.OS === "web" ? null : load();
    if (!airbridge) return;
    try {
      if (id) airbridge.setUserID(id);
      else airbridge.clearUserID();
    } catch {
      // yoksay
    }
  }

  /** Kurulumun kaynağı (reklam/kanal) — Airbridge her açılışta bildirir; ilk cevap izleme sorusunu bekleyebilir */
  static onAttribution(listener: (data: Record<string, unknown>) => void): void {
    if (quiet()) return;
    const airbridge = load();
    if (!airbridge) return;
    try {
      airbridge.setOnAttributionReceived(listener);
    } catch {
      // yoksay
    }
  }

  /** Airbridge cihaz kimliği (RevenueCat denemeleri/satın almaları Airbridge'e bununla yollar); bilinmiyorsa null */
  static deviceId(): Promise<string | null> {
    const airbridge = Platform.OS === "web" ? null : load();
    if (!airbridge) return Promise.resolve(null);
    return new Promise((resolve) => {
      try {
        void airbridge
          .fetchDeviceUUID(
            (uuid) => resolve(uuid || null),
            () => resolve(null),
          )
          .then((accepted) => {
            if (!accepted) resolve(null);
          })
          .catch(() => resolve(null));
      } catch {
        resolve(null);
      }
    });
  }

  /** Airbridge'in HAZIR olayı (Core plan özel olay saymaz) */
  static log(category: string, semanticAttributes?: Record<string, unknown>): void {
    if (quiet()) return;
    const airbridge = load();
    if (!airbridge) return;
    try {
      airbridge.trackEvent(category, semanticAttributes);
    } catch (err) {
      if (__DEV__) console.warn(`[airbridge] ${category} failed`, err);
    }
  }
}
