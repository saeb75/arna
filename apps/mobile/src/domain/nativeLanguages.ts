
/**
 * ANA DİL SEÇENEKLERİ (30 Kas 2026, kullanıcı kararı): öğrenci TEK bir dil seçer — hoca açıklamaları o
 * dilde yapar, arayüz de o dilin çevirisi varsa o dilde açılır (yoksa İngilizce; `i18n/index.ts`).
 * Listeye yalnız sunucuda tam desteği (chrome paketi, backend `src/i18n`) olan diller girer; "en" =
 * "dilim listede yok" — açıklamalar da İngilizce. Yeni dil = buraya satır + sunucu chrome paketi
 * (+ istenirse arayüz çevirisi). Dile ÖZEL kod yazılmaz; bölgeler yalnız varsayılan seçim için veridir.
 */
export interface NativeLanguage {
  code: string;
  /** Dilin kendi dilindeki adı — her arayüzde aynı yazılır */
  autonym: string;
  /** Bu dilin baskın olduğu bölgeler (ISO 3166) — telefon dili listede değilse varsayılanı bölgeden bul */
  regions: string[];
}

export const NATIVE_LANGUAGES: NativeLanguage[] = [
  { code: "tr", autonym: "Türkçe", regions: ["TR", "CY"] },
  {
    code: "es",
    autonym: "Español",
    regions: ["ES", "MX", "AR", "CO", "CL", "PE", "VE", "EC", "GT", "CU", "BO", "DO", "HN", "PY", "SV", "NI", "CR", "PA", "UY", "PR", "GQ"],
  },
  // pt = Brezilya Portekizcesi (içerik ve arayüz Brezilya yazımıyla; pt-PT ileride ayrı)
  { code: "pt", autonym: "Português", regions: ["BR", "PT", "AO", "MZ", "CV", "GW", "ST", "TL"] },
  {
    code: "fr",
    autonym: "Français",
    regions: ["FR", "BE", "LU", "MC", "SN", "CI", "CM", "ML", "BF", "NE", "GN", "BJ", "TG", "GA", "CG", "CD", "MG", "HT"],
  },
  { code: "it", autonym: "Italiano", regions: ["IT", "SM", "VA"] },
  { code: "de", autonym: "Deutsch", regions: ["DE", "AT", "LI"] },
  { code: "en", autonym: "English", regions: [] },
];

/** "tr-TR" → "tr" */
export const languageOf = (locale: string): string => locale.replace(/_/g, "-").split("-")[0]!.toLowerCase();

/** "en-TR" → "TR", "zh-Hans-CN" → "CN" (yoksa null) */
export function regionOf(locale: string): string | null {
  const parts = locale.replace(/_/g, "-").split("-").slice(1);
  return parts.find((p) => /^[A-Za-z]{2}$|^\d{3}$/.test(p))?.toUpperCase() ?? null;
}

/** Dil listede yoksa / seçilmediyse */
export const FALLBACK_NATIVE_LANGUAGE = "en";

export function autonym(code: string): string | null {
  return NATIVE_LANGUAGES.find((l) => l.code === code)?.autonym ?? null;
}

/**
 * Telefona göre varsayılan ana dil: telefonun BİRİNCİ dili listedeyse o; değilse (İngilizce dahil — o
 * "dilim yok" seçeneği, eşleşme sayılmaz) yerel ayarın BÖLGESİNDE baskın olan dil (İngilizce telefon +
 * Türkiye bölgesi → Türkçe); o da yoksa İngilizce. SAF (telefon okuması `i18n/device`) — test:
 * scripts/test-native-language.ts.
 */
export function defaultNativeLanguage(locales: string[]): string {
  const first = locales[0];
  if (!first) return FALLBACK_NATIVE_LANGUAGE;
  const lang = languageOf(first);
  if (lang !== FALLBACK_NATIVE_LANGUAGE && NATIVE_LANGUAGES.some((l) => l.code === lang)) return lang;
  const region = locales.map(regionOf).find((r) => r !== null) ?? null;
  return NATIVE_LANGUAGES.find((l) => region !== null && l.regions.includes(region))?.code ?? FALLBACK_NATIVE_LANGUAGE;
}

/**
 * ONBOARDING'DE SEÇİLEBİLEN diller (16 Ara 2026, kullanıcı kararı): şimdilik yalnız içeriği TAM hazır
 * olanlar (tr + es). "en" ("dilim listede yok") ŞİMDİLİK listede gösterilmez — tabloda durur: eski
 * profillerin ana dili "en" olabilir, ad/arayüz yedeği oradan çözülür. Geri açmak için bu filtreyi kaldır.
 */
export const SELECTABLE_NATIVE_LANGUAGES: NativeLanguage[] = NATIVE_LANGUAGES.filter((l) => l.code !== "en");

export function isSelectableNativeLanguage(code: string | null | undefined): code is string {
  return !!code && SELECTABLE_NATIVE_LANGUAGES.some((l) => l.code === code);
}

/** Seçim listesinin sırası: varsayılan (telefondan gelen) en üstte, gerisi tablo sırasıyla */
export function orderedNativeLanguages(first: string): NativeLanguage[] {
  return [...SELECTABLE_NATIVE_LANGUAGES].sort((a, b) => Number(b.code === first) - Number(a.code === first));
}
