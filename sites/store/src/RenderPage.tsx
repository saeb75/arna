import { useEffect, useState } from "react"
import { SlideView } from "./SlideView"
import { loadAssets, loadCopy, loadDeck } from "./api"
import { loadFonts } from "./locales"
import { type Assets, type Copy, type Deck, type Device } from "./types"

/**
 * /render?device=<iphone|ipad|android>&locale=<code>&slide=<id>&w=<px>&h=<px> — one slide in one language at an exact export
 * size, for the exporter. The design is drawn at its own width and scaled to w; the height follows the size's aspect.
 */
export function RenderPage() {
  const params = new URLSearchParams(location.search)
  const device = (params.get("device") ?? "iphone") as Device
  const locale = params.get("locale") ?? "en"
  const w = Number(params.get("w"))
  const h = Number(params.get("h"))
  const [data, setData] = useState<{ deck: Deck; assets: Assets; copy: Copy } | null>(null)

  useEffect(() => {
    Promise.all([loadDeck(device), loadAssets(device, locale), loadCopy(locale)]).then(async ([deck, assets, copy]) => {
      const text = Object.values(copy).map((c) => `${c.headline}${c.subline}`).join("")
      await loadFonts(locale, text)
      setData({ deck, assets, copy })
    })
  }, [device, locale])

  useEffect(() => {
    if (!data) return
    const images = Array.from(document.images).map((img) => img.decode().catch(() => undefined))
    Promise.all([document.fonts.ready, ...images]).then(() => {
      requestAnimationFrame(() => (window.__ready = true))
    })
  }, [data])

  if (!data) return null
  const slide = data.deck.slides.find((s) => s.id === params.get("slide"))
  if (!slide) return <p>No slide {params.get("slide")}</p>
  const scale = w / data.deck.canvas.w
  return (
    <div style={{ width: w, height: h, overflow: "hidden" }}>
      <div style={{ transform: `scale(${scale})`, transformOrigin: "0 0" }}>
        <SlideView deck={data.deck} slide={slide} assets={data.assets} copy={data.copy} locale={locale} height={h / scale} />
      </div>
    </div>
  )
}
