import { type CSSProperties, type PointerEvent } from "react"
import { color } from "./brand"
import { fontStack, localeOf } from "./locales"
import { type Slide, type Theme } from "./types"

const context = document.createElement("canvas").getContext("2d")

/** Width of the longest line at 1 px font size (the language's fonts are loaded before rendering, see locales.ts). */
export function widthPerPx(text: string, weight: number, spacingEm: number, family: string): number {
  if (!context) return 0.7 * Math.max(...text.split("\n").map((l) => l.length))
  context.font = `${weight} 100px ${family}`
  return Math.max(...text.split("\n").map((l) => context.measureText(l).width / 100 + spacingEm * l.length))
}

/** The size asked for, or smaller so the longest line fits `room` (plus `padEm` of padding). */
export function fit(text: string, size: number, weight: number, spacingEm: number, room: number, family: string, padEm = 0): number {
  return Math.min(size, room / (widthPerPx(text, weight, spacingEm, family) + padEm))
}

/**
 * A one-line text that would have to shrink below 82 % of its size to fit, broken in two where the halves are most
 * even: at a space, or (Chinese, Japanese) after a comma-like mark or mid-text. A text with its own line breaks stays.
 */
export function balance(text: string, size: number, weight: number, spacingEm: number, room: number, family: string): string {
  if (!text || text.includes("\n") || fit(text, size, weight, spacingEm, room, family) >= size * 0.82) return text
  const chars = [...text]
  const middle = chars.length / 2
  const breaks = chars.flatMap((c, i) => (c === " " ? [i] : /[、，,。・]/.test(c) ? [i + 1] : []))
  const at = breaks.length
    ? breaks.reduce((best, i) => (Math.abs(i - middle) < Math.abs(best - middle) ? i : best))
    : Math.round(middle)
  const head = chars.slice(0, at).join("").trimEnd()
  const tail = chars.slice(at).join("").trimStart()
  return head && tail ? `${head}\n${tail}` : text
}

/**
 * The headline in a white box, the subline under it in white — centred, its top at textY. Each shrinks to fit the
 * width; a new line in the text breaks it on purpose.
 */
export function TextBlock({
  slide,
  headline,
  subline,
  locale,
  theme,
  width,
  outline,
  onPointerDown,
}: {
  slide: Slide
  headline: string
  subline: string
  locale: string
  theme: Theme
  width: number
  outline?: CSSProperties["outline"]
  onPointerDown?: (event: PointerEvent) => void
}) {
  const family = fontStack(locale)
  const latin = localeOf(locale).font === "Inter"
  // Scripts without letter case read better without Inter's tight tracking.
  const tracking = latin ? -0.025 : 0
  const head = balance(headline, slide.headlineSize, 900, tracking, width - 2 * 70, family)
  const sub = balance(subline, slide.sublineSize, 800, 0.005, width - 2 * 60, family)
  const size = fit(head, slide.headlineSize, 900, tracking, width - 2 * 70, family, 0.6)
  const sublineSize = fit(sub, slide.sublineSize, 800, 0.005, width - 2 * 60, family)
  return (
    <div
      dir={localeOf(locale).rtl ? "rtl" : "ltr"}
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: slide.textY,
        fontFamily: family,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        pointerEvents: "none",
      }}
    >
      <div
        onPointerDown={onPointerDown}
        style={{
          pointerEvents: "auto",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          outline,
          outlineOffset: 16,
          borderRadius: size * 0.3,
        }}
      >
        <div
          style={{
            background: color(theme.box),
            color: color(theme.headline),
            borderRadius: size * 0.26,
            padding: `${size * 0.17}px ${size * 0.3}px ${size * 0.13}px`,
            fontWeight: 900,
            fontSize: size,
            lineHeight: latin ? 1 : 1.18,
            letterSpacing: `${tracking}em`,
            textAlign: "center",
            whiteSpace: "pre-line",
            boxShadow: `0 ${size * 0.12}px ${size * 0.3}px rgba(90, 25, 0, 0.18)`,
          }}
        >
          {head}
        </div>
        {sub ? (
          <div
            style={{
              marginTop: sublineSize * 0.42,
              color: color(theme.subline),
              fontWeight: 800,
              fontSize: sublineSize,
              lineHeight: latin ? 1.08 : 1.25,
              letterSpacing: "0.005em",
              textAlign: "center",
              whiteSpace: "pre-line",
              textShadow: `0 ${sublineSize * 0.05}px ${sublineSize * 0.25}px rgba(90, 25, 0, 0.22)`,
            }}
          >
            {sub}
          </div>
        ) : null}
      </div>
    </div>
  )
}
