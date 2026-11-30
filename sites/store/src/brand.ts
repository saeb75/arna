import brand from "virtual:brand"

/** The app's dark-scheme colours with the default accent, read from mobile/src/ui/colors.js at build time. */
export const BRAND: Record<string, string> = brand

/** Tokens offered in the colour pickers. */
export const BRAND_TOKENS = ["primary", "brand-strong", "brand-from", "brand-to", "canvas", "card", "on-brand"]

/** A token name or a literal colour. */
export function color(value: string): string {
  return BRAND[value] ?? value
}
