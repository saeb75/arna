import { type CSSProperties, type PointerEvent } from "react"
import { type ImageInfo, type Layer } from "./types"

/** A free image on the canvas (a card from public/decor, usually), centred on x / y. */
export function LayerView({
  layer,
  image,
  outline,
  onPointerDown,
}: {
  layer: Layer
  image: ImageInfo | undefined
  outline?: CSSProperties["outline"]
  onPointerDown?: (event: PointerEvent) => void
}) {
  const height = image ? (layer.width * image.h) / image.w : layer.width * 1.4
  return (
    <img
      src={image?.url ?? `/${layer.src}`}
      alt=""
      draggable={false}
      onPointerDown={onPointerDown}
      style={{
        position: "absolute",
        left: layer.x - layer.width / 2,
        top: layer.y - height / 2,
        width: layer.width,
        height,
        transform: `rotate(${layer.rotate}deg)`,
        borderRadius: layer.width * 0.045,
        boxShadow: layer.shadow ? `0 ${layer.width * 0.06}px ${layer.width * 0.14}px rgba(70, 18, 0, 0.45)` : undefined,
        outline,
      }}
    />
  )
}
