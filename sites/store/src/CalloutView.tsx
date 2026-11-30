import { type CSSProperties, type PointerEvent } from "react"
import { type Callout, type ImageInfo } from "./types"

/** A crop of a screenshot, enlarged, on a card with a deep shadow — it pops out over the phone. */
export function CalloutView({
  callout,
  image,
  outline,
  onPointerDown,
}: {
  callout: Callout
  image: ImageInfo | undefined
  outline?: CSSProperties["outline"]
  onPointerDown?: (event: PointerEvent) => void
}) {
  const { crop } = callout
  const naturalW = image?.w || 1320
  const naturalH = image?.h || 2868
  const scale = callout.width / (crop.w * naturalW)
  const height = crop.h * naturalH * scale
  return (
    <div
      onPointerDown={onPointerDown}
      style={{
        position: "absolute",
        left: callout.x - callout.width / 2,
        top: callout.y - height / 2,
        width: callout.width,
        height,
        borderRadius: callout.radius,
        overflow: "hidden",
        transform: `rotate(${callout.rotate}deg)`,
        background: "#140e0b",
        boxShadow: `0 ${callout.width * 0.04}px ${callout.width * 0.09}px rgba(70, 18, 0, 0.45), 0 0 0 ${callout.width * 0.0025}px rgba(255, 255, 255, 0.14)`,
        outline,
      }}
    >
      {image ? (
        <img
          src={image.url}
          alt=""
          draggable={false}
          style={{
            position: "absolute",
            width: naturalW * scale,
            height: naturalH * scale,
            left: -crop.x * naturalW * scale,
            top: -crop.y * naturalH * scale,
            maxWidth: "none",
          }}
        />
      ) : null}
    </div>
  )
}
