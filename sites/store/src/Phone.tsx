import { type CSSProperties, type PointerEvent } from "react"
import { type Device, type PhoneSpec } from "./types"

/**
 * The screen's height over its width when no screenshot is set (iPhone 17 Pro Max 1320 × 2868, iPad Pro 13" 2064 × 2752;
 * Android shows the iPhone's screenshots).
 */
export const SCREEN_ASPECT: Record<Device, number> = { iphone: 2868 / 1320, ipad: 2752 / 2064, android: 2868 / 1320 }

/** Rim, glass border and screen corner, as fractions of the device's or the screen's width. */
const FRAME: Record<Device, { rim: number; bezel: number; corner: number }> = {
  iphone: { rim: 0.011, bezel: 0.026, corner: 0.135 },
  ipad: { rim: 0.006, bezel: 0.028, corner: 0.03 },
  // A Pixel: a thin even border, tighter corners.
  android: { rim: 0.009, bezel: 0.022, corner: 0.085 },
}

/** A device drawn in CSS: metal rim, black glass border, the screenshot as its screen (an iPad's border is even and thin). */
export function phoneGeometry(width: number, aspect?: number, device: Device = "iphone") {
  const frame = FRAME[device]
  const rim = width * frame.rim
  const bezel = width * frame.bezel
  const screenW = width - 2 * (rim + bezel)
  const screenH = screenW * (aspect ?? SCREEN_ASPECT[device])
  const screenR = screenW * frame.corner
  return { rim, bezel, screenW, screenH, screenR, height: screenH + 2 * (rim + bezel) }
}

const BUTTONS: Record<Device, { side: "left" | "right"; top: number; length: number }[]> = {
  iphone: [
    { side: "left", top: 0.185, length: 0.034 },
    { side: "left", top: 0.245, length: 0.062 },
    { side: "left", top: 0.322, length: 0.062 },
    { side: "right", top: 0.29, length: 0.098 },
  ],
  ipad: [
    { side: "right", top: 0.07, length: 0.045 },
    { side: "right", top: 0.125, length: 0.045 },
  ],
  // Power, then the volume rocker, both on the right.
  android: [
    { side: "right", top: 0.2, length: 0.055 },
    { side: "right", top: 0.29, length: 0.11 },
  ],
}

/** Material's status bar icons (24 × 24): Wi-Fi, mobile signal, battery, all full. */
const STATUS_ICONS = [
  "M12.01 21.49L23.64 7c-.45-.34-4.93-4-11.64-4C5.28 3 .81 6.66.36 7l11.63 14.49.01.01.01-.01z",
  "M2 22h20V2z",
  "M15.67 4H14V2h-4v2H8.33C7.6 4 7 4.6 7 5.33v15.33C7 21.4 7.6 22 8.33 22h7.33c.74 0 1.34-.6 1.34-1.33V5.33C17 4.6 16.4 4 15.67 4z",
]

/**
 * Android's status bar over a screenshot whose iOS clock and icons were cleared (scripts/android-shots.mjs): 9:41 on
 * the left, the icons on the right, dark like the app's light pages; the front camera's punch hole in the middle.
 */
function AndroidStatusBar({ screenW, camera }: { screenW: number; camera: boolean }) {
  const middle = screenW * 0.073
  const ink = "#1f1b19"
  const icon = screenW * 0.044
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: screenW * 0.08,
          top: middle,
          transform: "translateY(-50%)",
          fontFamily: "Inter, system-ui, sans-serif",
          fontWeight: 500,
          fontSize: screenW * 0.041,
          letterSpacing: "0.01em",
          color: ink,
        }}
      >
        9:41
      </div>
      <div
        style={{
          position: "absolute",
          right: screenW * 0.07,
          top: middle,
          transform: "translateY(-50%)",
          display: "flex",
          alignItems: "center",
          gap: screenW * 0.008,
        }}
      >
        {STATUS_ICONS.map((d) => (
          <svg key={d} viewBox="0 0 24 24" width={icon} height={icon} style={{ display: "block" }}>
            <path d={d} fill={ink} />
          </svg>
        ))}
      </div>
      {camera ? (
        <div
          style={{
            position: "absolute",
            left: screenW / 2 - screenW * 0.021,
            top: middle - screenW * 0.021,
            width: screenW * 0.042,
            height: screenW * 0.042,
            borderRadius: screenW,
            background: "radial-gradient(circle at 40% 35%, #2b2b30, #050505 60%)",
          }}
        />
      ) : null}
    </>
  )
}

export function Phone({
  spec,
  device = "iphone",
  src,
  aspect,
  island,
  outline,
  onPointerDown,
}: {
  spec: PhoneSpec
  device?: Device
  src: string | null
  aspect?: number
  /** draw the Dynamic Island / Android's punch hole (device screenshots lack it; simulator screenshots already have it) */
  island: boolean
  outline?: CSSProperties["outline"]
  onPointerDown?: (event: PointerEvent) => void
}) {
  const g = phoneGeometry(spec.width, aspect, device)
  const buttonW = spec.width * (device === "ipad" ? 0.005 : 0.009)
  const android = device === "android"
  return (
    <div
      onPointerDown={onPointerDown}
      style={{
        position: "absolute",
        left: spec.x - spec.width / 2,
        top: spec.y,
        width: spec.width,
        height: g.height,
        transform: `rotate(${spec.rotate}deg)`,
        outline,
        outlineOffset: spec.width * 0.01,
        borderRadius: g.screenR + g.bezel + g.rim,
      }}
    >
      {BUTTONS[device].map((b) => (
        <div
          key={`${b.side}${b.top}`}
          style={{
            position: "absolute",
            [b.side]: -buttonW * 0.7,
            top: g.height * b.top,
            width: buttonW,
            height: g.height * b.length,
            borderRadius: buttonW,
            background: "linear-gradient(90deg, #2a2724, #5b5650, #2a2724)",
          }}
        />
      ))}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: g.screenR + g.bezel + g.rim,
          background: android
            ? "linear-gradient(135deg, #4a4744 0%, #1e1d1c 22%, #2c2a28 50%, #1a1918 80%, #3f3c39 100%)"
            : "linear-gradient(135deg, #77716b 0%, #2d2a27 18%, #4a4540 50%, #262320 80%, #6a645e 100%)",
          boxShadow: `0 ${spec.width * 0.07}px ${spec.width * 0.15}px rgba(80, 22, 0, 0.42), 0 ${spec.width * 0.02}px ${spec.width * 0.05}px rgba(0, 0, 0, 0.3)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: g.rim,
          borderRadius: g.screenR + g.bezel,
          background: "#050505",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: g.rim + g.bezel,
          top: g.rim + g.bezel,
          width: g.screenW,
          height: g.screenH,
          borderRadius: g.screenR,
          overflow: "hidden",
          background: "#140e0b",
        }}
      >
        {src ? (
          <img src={src} alt="" draggable={false} style={{ width: "100%", height: "100%", display: "block" }} />
        ) : (
          <div
            style={{
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#9c8e82",
              fontSize: g.screenW * 0.05,
              fontWeight: 600,
            }}
          >
            Add a screenshot
          </div>
        )}
        {android ? <AndroidStatusBar screenW={g.screenW} camera={island} /> : null}
        {island && device === "iphone" ? (
          <div
            style={{
              position: "absolute",
              left: (g.screenW - g.screenW * 0.29) / 2,
              top: g.screenW * 0.026,
              width: g.screenW * 0.29,
              height: g.screenW * 0.085,
              borderRadius: g.screenW,
              background: "#000",
            }}
          />
        ) : null}
      </div>
    </div>
  )
}
