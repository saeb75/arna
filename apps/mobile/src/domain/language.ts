import { uiLanguage } from "../i18n";
import { autonym } from "./nativeLanguages";

/**
 * Dilin adı: ana dil listesindeyse kendi dilindeki adı ("tr" → "Türkçe", `nativeLanguages`), değilse
 * `Intl.DisplayNames` (Hermes'te YOK — ölçüldü) → null döner, metin genel ifadeye düşer ("Kendi dilimde…").
 */
export function languageName(code: string): string | null {
  try {
    const own = autonym(code);
    if (own) return own;
    if (typeof Intl.DisplayNames !== "function") return null;
    const dn = new Intl.DisplayNames([uiLanguage()], { type: "language" });
    const name = dn.of(code);
    if (name && name.toLowerCase() !== code.toLowerCase()) {
      return name.charAt(0).toLocaleUpperCase(uiLanguage()) + name.slice(1);
    }
  } catch {
    // Intl.DisplayNames yok
  }
  return null;
}

/** Cihazın IANA saat dilimi — günlük kota ve seri bu güne göre sayılır */
export function deviceTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}
