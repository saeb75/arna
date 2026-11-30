import { type PointerEvent, useRef } from "react"
import { type ImageInfo, type Rect } from "../types"

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))

/** The screenshot with the pop-out's crop on it: drag inside the frame to move it, outside to draw a new one. */
export function CropPicker({
  image,
  crop,
  onChange,
}: {
  image: ImageInfo
  crop: Rect
  onChange: (crop: Rect) => void
}) {
  const box = useRef<HTMLDivElement>(null)

  const onPointerDown = (e: PointerEvent) => {
    const el = box.current
    if (!el) return
    e.preventDefault()
    const r = el.getBoundingClientRect()
    const at = (ev: { clientX: number; clientY: number }) => ({
      x: clamp((ev.clientX - r.left) / r.width),
      y: clamp((ev.clientY - r.top) / r.height),
    })
    const p0 = at(e)
    const inside = p0.x >= crop.x && p0.x <= crop.x + crop.w && p0.y >= crop.y && p0.y <= crop.y + crop.h
    const start = { ...crop }
    const move = (ev: globalThis.PointerEvent) => {
      const p = at(ev)
      if (inside) {
        onChange({
          ...start,
          x: clamp(start.x + p.x - p0.x, 0, 1 - start.w),
          y: clamp(start.y + p.y - p0.y, 0, 1 - start.h),
        })
      } else {
        const w = Math.abs(p.x - p0.x)
        const h = Math.abs(p.y - p0.y)
        if (w > 0.01 && h > 0.005) onChange({ x: Math.min(p.x, p0.x), y: Math.min(p.y, p0.y), w, h })
      }
    }
    const up = () => {
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
    }
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
  }

  return (
    <div ref={box} className="crop-picker" style={{ aspectRatio: `${image.w} / ${image.h}` }} onPointerDown={onPointerDown}>
      <img src={image.url} alt="" draggable={false} />
      <div
        className="crop-frame"
        style={{
          left: `${crop.x * 100}%`,
          top: `${crop.y * 100}%`,
          width: `${crop.w * 100}%`,
          height: `${crop.h * 100}%`,
        }}
      />
    </div>
  )
}
