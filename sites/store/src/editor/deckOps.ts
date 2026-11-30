import { type Callout, type Deck, type Layer, type Slide, type Target } from "../types"

export const newId = () => crypto.randomUUID().slice(0, 8)

export function slideOf(deck: Deck, id: string): Slide {
  const slide = deck.slides.find((s) => s.id === id)
  if (!slide) throw new Error(`no slide ${id}`)
  return slide
}

export function newSlide(deck: Deck): Slide {
  return {
    id: newId(),
    textY: 230,
    headlineSize: 150,
    sublineSize: 84,
    shot: null,
    phone: { x: deck.canvas.w / 2, y: 760, width: 1040, rotate: 0 },
    callouts: [],
    layers: [],
  }
}

export function newCallout(deck: Deck): Callout {
  return {
    id: newId(),
    shot: null,
    crop: { x: 0.04, y: 0.4, w: 0.92, h: 0.14 },
    x: deck.canvas.w / 2,
    y: 1900,
    width: 1200,
    rotate: 0,
    radius: 48,
  }
}

export function newLayer(deck: Deck, src: string): Layer {
  return { id: newId(), src, x: deck.canvas.w / 2, y: 1400, width: 520, rotate: 0, above: false, shadow: true }
}

/** The dragged thing's position on the canvas (text: only its top). */
export function positionOf(slide: Slide, t: Target): { x: number; y: number } | null {
  if (t.kind === "text") return { x: 0, y: slide.textY }
  if (t.kind === "phone") return slide.phone ? { x: slide.phone.x, y: slide.phone.y } : null
  const item = t.kind === "callout" ? slide.callouts.find((c) => c.id === t.id) : slide.layers.find((l) => l.id === t.id)
  return item ? { x: item.x, y: item.y } : null
}

export function moveTo(slide: Slide, t: Target, x: number, y: number): void {
  if (t.kind === "text") slide.textY = Math.round(y)
  else if (t.kind === "phone" && slide.phone) Object.assign(slide.phone, { x: Math.round(x), y: Math.round(y) })
  else if (t.kind === "callout" || t.kind === "layer") {
    const item = t.kind === "callout" ? slide.callouts.find((c) => c.id === t.id) : slide.layers.find((l) => l.id === t.id)
    if (item) Object.assign(item, { x: Math.round(x), y: Math.round(y) })
  }
}

export function removeTarget(slide: Slide, t: Target): void {
  if (t.kind === "callout") slide.callouts = slide.callouts.filter((c) => c.id !== t.id)
  if (t.kind === "layer") slide.layers = slide.layers.filter((l) => l.id !== t.id)
}
