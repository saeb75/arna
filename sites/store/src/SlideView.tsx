import { type PointerEvent } from "react"
import { BubbleView } from "./BubbleView"
import { CalloutView } from "./CalloutView"
import { LayerView } from "./LayerView"
import { Phone } from "./Phone"
import { TextBlock } from "./TextBlock"
import { color } from "./brand"
import { fontStack } from "./locales"
import { type Assets, type Copy, type Deck, type ImageInfo, type Layer, type Slide, type Target } from "./types"

export function findImage(assets: Assets, path: string | null): ImageInfo | undefined {
  if (!path) return undefined
  const [folder, name] = path.includes("/") ? path.split("/", 2) : ["shots", path]
  return (folder === "decor" ? assets.decor : assets.shots).find((i) => i.name === name)
}

function same(a: Target | null | undefined, b: Target): boolean {
  if (!a || a.kind !== b.kind) return false
  return !("id" in a) || !("id" in b) || a.id === b.id
}

/**
 * One slide at design size (deck.canvas.w wide, `height` tall) in one language: background, cards behind the device,
 * the device with that language's screenshot, cards over it, the pop-out crops, the language's text. The editor
 * passes `onGrab` and `selected`; the render page neither.
 */
export function SlideView({
  deck,
  slide,
  assets,
  copy,
  locale,
  height,
  selected,
  outlineWidth = 6,
  onGrab,
}: {
  deck: Deck
  slide: Slide
  assets: Assets
  copy: Copy
  locale: string
  height: number
  selected?: Target | null
  outlineWidth?: number
  onGrab?: (target: Target, event: PointerEvent) => void
}) {
  const { theme } = deck
  const outline = (t: Target) => (same(selected, t) ? `${outlineWidth}px solid #4da3ff` : undefined)
  const grab = (t: Target) => (onGrab ? (e: PointerEvent) => onGrab(t, e) : undefined)
  const shot = findImage(assets, slide.shot)
  const layer = (l: Layer) => (
    <LayerView
      key={l.id}
      layer={l}
      image={findImage(assets, l.src)}
      outline={outline({ kind: "layer", id: l.id })}
      onPointerDown={grab({ kind: "layer", id: l.id })}
    />
  )
  return (
    <div
      style={{
        position: "relative",
        width: deck.canvas.w,
        height,
        overflow: "hidden",
        background: `linear-gradient(${theme.angle}deg, ${color(theme.from)}, ${color(theme.to)})`,
        fontFamily: fontStack(locale),
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(120% 55% at 50% 0%, rgba(255, 255, 255, ${theme.glow * 0.4}), transparent 70%)`,
        }}
      />
      {slide.layers.filter((l) => !l.above).map(layer)}
      {slide.phone ? (
        <Phone
          spec={slide.phone}
          device={deck.device}
          src={shot ? shot.url : null}
          aspect={shot ? shot.h / shot.w : undefined}
          island={theme.island}
          outline={outline({ kind: "phone" })}
          onPointerDown={grab({ kind: "phone" })}
        />
      ) : null}
      {slide.layers.filter((l) => l.above).map(layer)}
      {slide.callouts.map((c) => (
        <CalloutView
          key={c.id}
          callout={c}
          image={findImage(assets, c.shot ?? slide.shot)}
          outline={outline({ kind: "callout", id: c.id })}
          onPointerDown={grab({ kind: "callout", id: c.id })}
        />
      ))}
      {(slide.bubbles ?? []).map((b) => (
        <BubbleView key={b.id} bubble={b} text={copy[slide.id]?.bubbles?.[b.id] ?? ""} />
      ))}
      <TextBlock
        slide={slide}
        headline={copy[slide.id]?.headline ?? ""}
        subline={copy[slide.id]?.subline ?? ""}
        locale={locale}
        theme={theme}
        width={deck.canvas.w}
        outline={outline({ kind: "text" })}
        onPointerDown={grab({ kind: "text" })}
      />
    </div>
  )
}
