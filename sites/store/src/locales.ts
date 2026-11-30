/**
 * The app's interface languages (GlotMate: Turkish + English, 30 Nov 2026). `asc`: the App Store Connect localizations each one's PNGs go to (one
 * set of screenshots serves both Spanish and both Portuguese stores). `font`: the headline face — Inter covers Latin,
 * Cyrillic and Vietnamese; the other scripts get their Noto Sans.
 */
export interface StoreLocale {
  code: string
  name: string
  asc: string[]
  font: string
  rtl?: boolean
}

export const LOCALES: StoreLocale[] = [
  { code: "tr", name: "Türkçe", asc: ["tr"], font: "Inter" },
  { code: "en", name: "English", asc: ["en-US"], font: "Inter" },
]

export const localeOf = (code: string): StoreLocale => LOCALES.find((l) => l.code === code) ?? LOCALES[0]!

/** The CSS font stack for a language: its face, then Inter for any Latin in it (brand names, numbers). */
export const fontStack = (code: string): string => {
  const { font } = localeOf(code)
  return font === "Inter" ? "Inter, system-ui, sans-serif" : `"${font}", Inter, system-ui, sans-serif`
}

/** Loads a language's headline face (weights 800 and 900) for the given text, so text fits are measured right. */
export async function loadFonts(code: string, text: string): Promise<void> {
  const { font } = localeOf(code)
  const sample = text || "Aa"
  await Promise.all(
    [800, 900].flatMap((w) => [document.fonts.load(`${w} 100px Inter`, sample), document.fonts.load(`${w} 100px "${font}"`, sample)]),
  )
}
