declare module "virtual:brand" {
  const colors: Record<string, string>
  export default colors
  /** The light scheme's tokens (white cards, dark text, level colours). */
  export const light: Record<string, string>
}

declare module "*.css"

interface Window {
  /** set by the render page once fonts and images are drawn; the exporter waits for it */
  __ready?: boolean
}
