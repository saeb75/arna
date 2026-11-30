import { I18nManager, Platform, Settings } from "react-native";
import { defaultNativeLanguage } from "../domain/nativeLanguages";

/**
 * Telefonun tercih ettiği yerel ayarlar, öncelik sırasıyla ("en-TR", "tr-TR", …). Yeni native paket
 * GEREKMEZ: iOS'ta kullanıcı varsayılanları (`AppleLanguages` — uygulamaya özel dil ayarını da yansıtır
 * — ve bölge için `AppleLocale`), Android'de I18nManager, ikisi de yoksa Intl.
 */
export function deviceLocales(): string[] {
  const out: string[] = [];
  try {
    if (Platform.OS === "ios") {
      const langs: unknown = Settings.get("AppleLanguages");
      if (Array.isArray(langs)) out.push(...langs.filter((l): l is string => typeof l === "string"));
      const locale: unknown = Settings.get("AppleLocale");
      if (typeof locale === "string") out.push(locale);
    } else {
      const id = I18nManager.getConstants?.().localeIdentifier;
      if (id) out.push(id);
    }
  } catch {
    // okunamadı → Intl
  }
  if (!out.length) {
    try {
      out.push(Intl.DateTimeFormat().resolvedOptions().locale);
    } catch {
      // hiçbiri yok
    }
  }
  return out.map((l) => l.replace(/_/g, "-"));
}

/** Telefona göre varsayılan ana dil (kural `domain/nativeLanguages` → `defaultNativeLanguage`) */
export function deviceNativeLanguage(): string {
  return defaultNativeLanguage(deviceLocales());
}
