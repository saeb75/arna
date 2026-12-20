import { deviceNativeLanguage } from "./device";
import { de } from "./de";
import { en } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { it } from "./it";
import { pt } from "./pt";
import { tr, type UiStrings } from "./tr";

/**
 * ARAYÜZ DİLİ = ÖĞRENCİNİN ANA DİLİ (30 Kas 2026, kullanıcı kararı): tek seçim vardır. Ana dilin arayüz
 * çevirisi varsa arayüz o dilde, yoksa İngilizce. Ana dil sırasıyla profilden (`me.profile.nativeLanguage`),
 * onboarding taslağından ya da telefondan (`defaultNativeLanguage`) gelir; kök (`AppRoot`) her render'da
 * `applyUiLanguage`'i çağırır ve dil değişince ekran ağacını yeniden kurar. Dile ÖZEL kod yazılmaz —
 * yeni arayüz dili = `BUNDLES`'a bir paket.
 */
const BUNDLES: Record<string, UiStrings> = { tr, en, es, pt, fr, it, de };
const FALLBACK = "en";

/** Ana dil için arayüz dili: çevirisi varsa kendisi, yoksa İngilizce */
export function uiLanguageFor(nativeLanguage: string): string {
  const code = nativeLanguage.toLowerCase().split("-")[0]!;
  return code in BUNDLES ? code : FALLBACK;
}

let current = FALLBACK;

/** Ekranların TEK metin kaynağı — dil değişince YERİNDE güncellenir (referans sabit) */
export const strings: UiStrings = { ...en };

/** Ana dile göre arayüz dilini uygula; arayüz dilini döner. Değişmediyse dokunmaz. */
export function applyUiLanguage(nativeLanguage: string): string {
  const ui = uiLanguageFor(nativeLanguage);
  if (ui !== current) {
    Object.assign(strings, BUNDLES[ui]);
    current = ui;
  }
  return ui;
}

/** Şu anki arayüz dili (büyük harf dönüşümü gibi yerele bağlı işler için) */
export function uiLanguage(): string {
  return current;
}

// İlk değer telefondan: profil/taslak okununca kök gerekirse değiştirir
applyUiLanguage(deviceNativeLanguage());
