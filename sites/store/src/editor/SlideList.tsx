import { SlideView } from "../SlideView"
import { type Assets, type Copy, type Deck } from "../types"
import { newId, newSlide } from "./deckOps"
import { type Mutate } from "./useDeck"

const THUMB_W = 132

/** Every slide as a thumbnail, in App Store order: select, move, duplicate, delete, add. */
export function SlideList({
  deck,
  assets,
  copy,
  locale,
  selected,
  onSelect,
  mutate,
}: {
  deck: Deck
  assets: Assets
  copy: Copy
  locale: string
  selected: string
  onSelect: (id: string) => void
  mutate: Mutate
}) {
  const scale = THUMB_W / deck.canvas.w
  const move = (index: number, by: number) =>
    mutate((d) => {
      const [slide] = d.slides.splice(index, 1)
      if (slide) d.slides.splice(index + by, 0, slide)
    })
  return (
    <aside className="slides">
      {deck.slides.map((slide, index) => (
        <div key={slide.id} className={`slide-item${slide.id === selected ? " selected" : ""}`}>
          <button className="thumb" onClick={() => onSelect(slide.id)} style={{ width: THUMB_W, height: deck.canvas.h * scale }}>
            <div style={{ transform: `scale(${scale})`, transformOrigin: "0 0", pointerEvents: "none" }}>
              <SlideView deck={deck} slide={slide} assets={assets} copy={copy} locale={locale} height={deck.canvas.h} />
            </div>
          </button>
          <div className="slide-actions">
            <span>{String(index + 1).padStart(2, "0")}</span>
            <button title="Move up" disabled={index === 0} onClick={() => move(index, -1)}>
              ↑
            </button>
            <button title="Move down" disabled={index === deck.slides.length - 1} onClick={() => move(index, 1)}>
              ↓
            </button>
            <button
              title="Duplicate"
              onClick={() => {
                const id = newId()
                mutate((d) => d.slides.splice(index + 1, 0, { ...structuredClone(slide), id }))
                onSelect(id)
              }}
            >
              ⧉
            </button>
            <button
              title="Delete"
              disabled={deck.slides.length === 1}
              onClick={() => {
                if (!confirm(`Delete slide ${index + 1}?`)) return
                mutate((d) => d.slides.splice(index, 1))
                onSelect(deck.slides[index === 0 ? 1 : index - 1]!.id)
              }}
            >
              ✕
            </button>
          </div>
        </div>
      ))}
      <button
        className="add-slide"
        onClick={() => {
          const slide = newSlide(deck)
          mutate((d) => d.slides.push(slide))
          onSelect(slide.id)
        }}
      >
        + Slide
      </button>
    </aside>
  )
}
