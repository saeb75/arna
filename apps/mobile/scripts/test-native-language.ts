/**
 * Varsayılan ana dil (= ilk açılışta arayüz dili) doğruluk tablosu — saf, anlık.
 *   cd apps/mobile && npx tsx scripts/test-native-language.ts
 * Kural `domain/nativeLanguages.defaultNativeLanguage`: telefonun birinci dili listedeyse o; değilse
 * (İngilizce dahil) bölgede baskın dil; yoksa İngilizce. Kural değişmeden önce buraya vaka eklenir.
 */
import { defaultNativeLanguage, orderedNativeLanguages } from "../src/domain/nativeLanguages";

let fail = 0;
const cases: [string, string[], string][] = [
  ["Türkçe telefon", ["tr-TR"], "tr"],
  ["Türkçe telefon, başka bölge", ["tr-DE"], "tr"],
  ["İngilizce telefon + Türkiye bölgesi", ["en-TR", "tr-TR"], "tr"],
  ["İngilizce telefon, bölge yalnız AppleLocale'de", ["en", "en_TR"], "tr"],
  ["İngilizce telefon + ABD", ["en-US"], "en"],
  ["İngilizce telefon + ABD, ikinci dil İspanyolca (ikinci dil varsayılanı DEĞİŞTİRMEZ)", ["en-US", "es-US"], "en"],
  ["İspanyolca telefon", ["es-ES"], "es"],
  ["İspanyolca (Meksika)", ["es-MX"], "es"],
  ["İngilizce telefon + Meksika", ["en-MX"], "es"],
  ["Almanca telefon (listede yok)", ["de-DE"], "en"],
  ["Fransızca telefon + Türkiye bölgesi", ["fr-TR"], "tr"],
  ["Çince komut dosyası alt etiketiyle", ["zh-Hans-CN"], "en"],
  ["boş liste", [], "en"],
];
for (const [label, locales, want] of cases) {
  const got = defaultNativeLanguage(locales);
  const ok = got === want;
  if (!ok) fail++;
  console.log(`${ok ? "✅" : "❌"} ${label}: ${JSON.stringify(locales)} → ${got}${ok ? "" : ` (beklenen ${want})`}`);
}
const order = orderedNativeLanguages("tr").map((l) => l.code).join(",");
const orderOk = order.startsWith("tr,");
if (!orderOk) fail++;
console.log(`${orderOk ? "✅" : "❌"} varsayılan listede en üstte: ${order}`);
// 16 Ara 2026: "en" şimdilik seçim listesinde yok (yalnız tr + es)
const noEn = !orderedNativeLanguages("en").some((l) => l.code === "en");
if (!noEn) fail++;
console.log(`${noEn ? "✅" : "❌"} seçim listesinde İngilizce yok: ${orderedNativeLanguages("en").map((l) => l.code).join(",")}`);
console.log(fail ? `❌ ${fail} başarısız` : `✅ ${cases.length + 2} geçti`);
process.exit(fail ? 1 : 0);
