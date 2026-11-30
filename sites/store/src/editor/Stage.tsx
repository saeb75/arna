import { type PointerEvent, useEffect, useRef, useState } from "react"
import { SlideView } from "../SlideView"
import { type Assets, type Copy, type Deck, type Slide, type Target } from "../types"
import { moveTo, positionOf, slideOf } from "./deckOps"
import { type Mutate } from "./useDeck"

/** Canvas px within which a dragged item's centre snaps to the middle. */
const SNAP = 14

/** The slide, scaled to fit; drag the text, the phone, pop-outs and cards. Shift locks the drag to one axis. */
export function Stage({
  deck,
  slide,
  assets,
  copy,
  locale,
  target,
  onTarget,
  mutate,
}: {
  deck: Deck
  slide: Slide
  assets: Assets
  copy: Copy
  locale: string
  target: Target | null
  onTarget: (t: Target | null) => void
  mutate: Mutate
}) {
  const box = useRef<HTMLDivElement>(null)
  const [area, setArea] = useState({ w: 0, h: 0 })

  useEffect(() => {
    const el = box.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setArea({ w: entry.contentRect.width, h: entry.contentRect.height })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const { w, h } = deck.canvas
  const scale = Math.max(0.05, Math.min((area.w - 48) / w, (area.h - 48) / h))

  const onGrab = (t: Target, e: PointerEvent) => {
    e.preventDefault()
    e.stopPropagation()
    onTarget(t)
    const origin = positionOf(slide, t)
    if (!origin) return
    const start = { x: e.clientX, y: e.clientY }
    const key = `drag:${slide.id}:${t.kind}:${"id" in t ? t.id : ""}:${start.x}`
    const move = (ev: globalThis.PointerEvent) => {
      let dx = (ev.clientX - start.x) / scale
      let dy = (ev.clientY - start.y) / scale
      if (ev.shiftKey) Math.abs(dx) > Math.abs(dy) ? (dy = 0) : (dx = 0)
      let x = origin.x + dx
      if (t.kind !== "text" && Math.abs(x - w / 2) < SNAP) x = w / 2
      mutate((d) => moveTo(slideOf(d, slide.id), t, x, origin.y + dy), key)
    }
    const up = () => {
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
    }
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
  }

  return (
    <div ref={box} className="stage" onPointerDown={() => onTarget(null)}>
      <div className="stage-canvas" style={{ width: w * scale, height: h * scale }}>
        <div style={{ transform: `scale(${scale})`, transformOrigin: "0 0" }}>
          <SlideView
            deck={deck}
            slide={slide}
            assets={assets} copy={copy} locale={locale}
            height={h}
            selected={target}
            outlineWidth={2 / scale}
            onGrab={onGrab}
          />
        </div>
      </div>
      <div className="stage-hint">
        {w} × {h} · drag to move · shift: one axis · ⌘Z / ⇧⌘Z · ⌫ removes a pop-out or card
      </div>
    </div>
  )
}
