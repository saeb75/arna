/**
 * A store variant: the same decks and assets for another product page (a custom product page), with its own words,
 * screenshots and covers — `?variant=learn-de` is the page for people learning German (the app in their language,
 * the content in German). No variant = the default product page.
 */
export const VARIANT = new URLSearchParams(location.search).get("variant") ?? ""

/** `&variant=…` for API calls, or nothing. */
export const variantQuery = VARIANT ? `&variant=${encodeURIComponent(VARIANT)}` : ""

/** The language being learned on this product page. */
export const LEARNING: "en" | "de" = VARIANT === "learn-de" ? "de" : "en"
