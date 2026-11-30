import { type ChangeEvent } from "react"
import { findImage } from "../SlideView"
import { uploadShot } from "../api"
import { localeOf } from "../locales"
import { type Assets, type Copy, type Deck, type Slide, type Target } from "../types"
import { CropPicker } from "./CropPicker"
import { newCallout, newLayer, removeTarget, slideOf } from "./deckOps"
import { ColorField, NumberField, SelectField, TextField, Toggle } from "./fields"
import { type Mutate } from "./useDeck"

/** The selected slide's text (in the language shown), screenshot, device, pop-outs and cards; the deck's colours and sizes. */
export function Inspector({
  deck,
  slide,
  assets,
  copy,
  locale,
  onCopy,
  target,
  onTarget,
  onAssets,
  mutate,
}: {
  deck: Deck
  slide: Slide
  assets: Assets
  copy: Copy
  locale: string
  onCopy: (slideId: string, field: "headline" | "subline", value: string) => void
  target: Target | null
  onTarget: (t: Target | null) => void
  onAssets: () => Promise<void>
  mutate: Mutate
}) {
  const edit = (key: string, change: (s: Slide) => void) => mutate((d) => change(slideOf(d, slide.id)), `${slide.id}:${key}`)
  const shotOptions = [
    { value: "", label: "— none —" },
    ...assets.shots.map((s) => ({ value: s.name, label: `${s.name} (${s.w}×${s.h})` })),
  ]

  const onUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    const { name } = await uploadShot(deck.device, locale, file)
    await onAssets()
    edit("shot", (s) => (s.shot = name))
  }

  return (
    <aside className="inspector">
      <section>
        <h3>Text · {localeOf(locale).name}</h3>
        <TextField label="Headline (white box)" value={copy[slide.id]?.headline ?? ""} onChange={(v) => onCopy(slide.id, "headline", v)} />
        <TextField label="Subline" value={copy[slide.id]?.subline ?? ""} onChange={(v) => onCopy(slide.id, "subline", v)} />
        <NumberField label="Headline size" value={slide.headlineSize} min={60} max={240} onChange={(v) => edit("hs", (s) => (s.headlineSize = v))} />
        <NumberField label="Subline size" value={slide.sublineSize} min={30} max={160} onChange={(v) => edit("ss", (s) => (s.sublineSize = v))} />
        <NumberField label="Top" value={slide.textY} min={0} max={deck.canvas.h} onChange={(v) => edit("ty", (s) => (s.textY = v))} />
      </section>

      <section>
        <h3>Screenshot</h3>
        <SelectField label={`App screenshot (shots/${deck.device}/${locale})`} value={slide.shot ?? ""} options={shotOptions} onChange={(v) => edit("shot", (s) => (s.shot = v || null))} />
        <label className="upload">
          Upload…
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={onUpload} hidden />
        </label>
        <Toggle
          label="Phone"
          value={slide.phone !== null}
          onChange={(on) => edit("phone", (s) => (s.phone = on ? { x: deck.canvas.w / 2, y: 760, width: 1040, rotate: 0 } : null))}
        />
        {slide.phone ? (
          <div onFocus={() => onTarget({ kind: "phone" })}>
            <NumberField label="Phone x (centre)" value={slide.phone.x} min={-400} max={deck.canvas.w + 400} onChange={(v) => edit("px", (s) => (s.phone!.x = v))} />
            <NumberField label="Phone y (top)" value={slide.phone.y} min={-1000} max={deck.canvas.h} onChange={(v) => edit("py", (s) => (s.phone!.y = v))} />
            <NumberField label="Phone width" value={slide.phone.width} min={300} max={1600} onChange={(v) => edit("pw", (s) => (s.phone!.width = v))} />
            <NumberField label="Phone rotation" value={slide.phone.rotate} min={-30} max={30} step={0.5} onChange={(v) => edit("pr", (s) => (s.phone!.rotate = v))} />
          </div>
        ) : null}
      </section>

      <section>
        <h3>
          Pop-outs
          <button onClick={() => {
            const c = newCallout(deck)
            mutate((d) => slideOf(d, slide.id).callouts.push(c))
            onTarget({ kind: "callout", id: c.id })
          }}>
            + Add
          </button>
        </h3>
        {slide.callouts.map((c, i) => {
          const open = target?.kind === "callout" && target.id === c.id
          const image = findImage(assets, c.shot ?? slide.shot)
          const set = (key: string, change: (callout: typeof c) => void) =>
            edit(`c${c.id}:${key}`, (s) => change(s.callouts.find((x) => x.id === c.id)!))
          return (
            <div key={c.id} className={`item${open ? " open" : ""}`}>
              <div className="item-head" onClick={() => onTarget(open ? null : { kind: "callout", id: c.id })}>
                <span>Pop-out {i + 1}</span>
                <button onClick={(e) => {
                  e.stopPropagation()
                  mutate((d) => removeTarget(slideOf(d, slide.id), { kind: "callout", id: c.id }))
                }}>
                  ✕
                </button>
              </div>
              {open ? (
                <div className="item-body">
                  <SelectField
                    label="From"
                    value={c.shot ?? ""}
                    options={[{ value: "", label: "the slide's screenshot" }, ...shotOptions.slice(1)]}
                    onChange={(v) => set("shot", (x) => (x.shot = v || null))}
                  />
                  {image ? <CropPicker image={image} crop={c.crop} onChange={(crop) => set("crop", (x) => (x.crop = crop))} /> : <p className="muted">Pick a screenshot first.</p>}
                  <NumberField label="x (centre)" value={c.x} min={-200} max={deck.canvas.w + 200} onChange={(v) => set("x", (x) => (x.x = v))} />
                  <NumberField label="y (centre)" value={c.y} min={0} max={deck.canvas.h} onChange={(v) => set("y", (x) => (x.y = v))} />
                  <NumberField label="Width" value={c.width} min={200} max={1600} onChange={(v) => set("w", (x) => (x.width = v))} />
                  <NumberField label="Rotation" value={c.rotate} min={-20} max={20} step={0.5} onChange={(v) => set("r", (x) => (x.rotate = v))} />
                  <NumberField label="Corner radius" value={c.radius} min={0} max={120} onChange={(v) => set("rad", (x) => (x.radius = v))} />
                </div>
              ) : null}
            </div>
          )
        })}
      </section>

      <section>
        <h3>Cards & images</h3>
        <SelectField
          label="Add"
          value=""
          options={[
            { value: "", label: "— pick an image —" },
            ...assets.decor.map((i) => ({ value: `decor/${i.name}`, label: i.name })),
            ...assets.shots.map((i) => ({ value: `shots/${i.name}`, label: `screenshot: ${i.name}` })),
          ]}
          onChange={(src) => {
            if (!src) return
            const l = newLayer(deck, src)
            mutate((d) => slideOf(d, slide.id).layers.push(l))
            onTarget({ kind: "layer", id: l.id })
          }}
        />
        {slide.layers.map((l) => {
          const open = target?.kind === "layer" && target.id === l.id
          const set = (key: string, change: (layer: typeof l) => void) =>
            edit(`l${l.id}:${key}`, (s) => change(s.layers.find((x) => x.id === l.id)!))
          return (
            <div key={l.id} className={`item${open ? " open" : ""}`}>
              <div className="item-head" onClick={() => onTarget(open ? null : { kind: "layer", id: l.id })}>
                <img src={`/${l.src}`} alt="" />
                <span>{l.src.split("/")[1]}</span>
                <button onClick={(e) => {
                  e.stopPropagation()
                  mutate((d) => removeTarget(slideOf(d, slide.id), { kind: "layer", id: l.id }))
                }}>
                  ✕
                </button>
              </div>
              {open ? (
                <div className="item-body">
                  <NumberField label="x (centre)" value={l.x} min={-400} max={deck.canvas.w + 400} onChange={(v) => set("x", (x) => (x.x = v))} />
                  <NumberField label="y (centre)" value={l.y} min={-400} max={deck.canvas.h + 400} onChange={(v) => set("y", (x) => (x.y = v))} />
                  <NumberField label="Width" value={l.width} min={100} max={1600} onChange={(v) => set("w", (x) => (x.width = v))} />
                  <NumberField label="Rotation" value={l.rotate} min={-45} max={45} step={0.5} onChange={(v) => set("r", (x) => (x.rotate = v))} />
                  <Toggle label="Over the phone" value={l.above} onChange={(v) => set("above", (x) => (x.above = v))} />
                  <Toggle label="Shadow" value={l.shadow} onChange={(v) => set("shadow", (x) => (x.shadow = v))} />
                </div>
              ) : null}
            </div>
          )
        })}
      </section>

      <section>
        <h3>All slides</h3>
        <ColorField label="Background from" value={deck.theme.from} onChange={(v) => mutate((d) => (d.theme.from = v), "t-from")} />
        <ColorField label="Background to" value={deck.theme.to} onChange={(v) => mutate((d) => (d.theme.to = v), "t-to")} />
        <NumberField label="Gradient angle" value={deck.theme.angle} min={0} max={360} onChange={(v) => mutate((d) => (d.theme.angle = v), "t-angle")} />
        <NumberField label="Top light" value={deck.theme.glow} min={0} max={1} step={0.05} onChange={(v) => mutate((d) => (d.theme.glow = v), "t-glow")} />
        <ColorField label="Box" value={deck.theme.box} onChange={(v) => mutate((d) => (d.theme.box = v), "t-box")} />
        <ColorField label="Headline" value={deck.theme.headline} onChange={(v) => mutate((d) => (d.theme.headline = v), "t-head")} />
        <ColorField label="Subline" value={deck.theme.subline} onChange={(v) => mutate((d) => (d.theme.subline = v), "t-sub")} />
        <Toggle label="Draw the Dynamic Island" value={deck.theme.island} onChange={(v) => mutate((d) => (d.theme.island = v))} />
        <p className="muted">
          Export sizes: {deck.sizes.map((s) => `${s.label} ${s.w}×${s.h}`).join(" · ")}
        </p>
      </section>
    </aside>
  )
}
