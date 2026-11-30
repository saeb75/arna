import { color } from "./brand"
import { type Bubble } from "./types"

/** `**word**` → highlighted parts */
function parts(text: string): { text: string; strong: boolean }[] {
  return text.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((p) =>
    p.startsWith("**") ? { text: p.slice(2, -2), strong: true } : { text: p, strong: false },
  )
}

const STYLE = {
  tutor: { bg: "#ffffff", fg: "#201510", strong: "#b94d17" },
  student: { bg: "#b94d17", fg: "#ffffff", strong: "#ffe3cf" },
  fix: { bg: "#e6f4ec", fg: "#0f5132", strong: "#0f5132" },
} as const

/** A speech bubble: rounded card, soft deep shadow, a tail from one bottom corner, an optional ✓ / ! mark. */
export function BubbleView({ bubble, text }: { bubble: Bubble; text: string }) {
  const s = STYLE[bubble.kind]
  const bg = color(s.bg)
  const pad = bubble.size * 0.62
  const radius = bubble.size * 1.05
  const tail = bubble.size * 0.7
  return (
    <div
      style={{
        position: "absolute",
        left: bubble.x - bubble.width / 2,
        top: bubble.y,
        width: bubble.width,
        transform: `rotate(${bubble.rotate}deg)`,
        filter: "drop-shadow(0 18px 36px rgba(70, 18, 0, 0.32))",
      }}
    >
      <div
        style={{
          position: "relative",
          background: bg,
          color: s.fg,
          borderRadius: radius,
          padding: `${pad * 0.8}px ${pad}px`,
          fontSize: bubble.size,
          fontWeight: 700,
          lineHeight: 1.22,
          letterSpacing: "-0.01em",
          display: "flex",
          gap: bubble.size * 0.4,
          alignItems: "flex-start",
        }}
      >
        {bubble.mark ? (
          <span
            style={{
              flex: "none",
              width: bubble.size * 1.15,
              height: bubble.size * 1.15,
              marginTop: bubble.size * 0.04,
              borderRadius: "50%",
              display: "grid",
              placeItems: "center",
              fontSize: bubble.size * 0.72,
              fontWeight: 900,
              color: "#ffffff",
              background: bubble.mark === "check" ? "#1f8a4c" : "#e2a400",
            }}
          >
            {bubble.mark === "check" ? "✓" : "!"}
          </span>
        ) : null}
        <span style={{ whiteSpace: "pre-line" }}>
          {parts(text).map((p, i) =>
            p.strong ? (
              <span key={i} style={{ color: color(s.strong), fontWeight: 900 }}>
                {p.text}
              </span>
            ) : (
              <span key={i}>{p.text}</span>
            ),
          )}
        </span>
        {bubble.tail !== "none" ? (
          <span
            style={{
              position: "absolute",
              bottom: -tail * 0.42,
              [bubble.tail]: radius * 0.55,
              width: tail,
              height: tail,
              background: bg,
              borderRadius: tail * 0.18,
              transform: "rotate(45deg)",
            }}
          />
        ) : null}
      </div>
    </div>
  )
}
