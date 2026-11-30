/** Fractions (0–1) of an image's width and height. */
export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/** A part of a screenshot shown enlarged next to the phone (the "pop-out" card). x / y: its centre on the canvas. */
export interface Callout {
  id: string
  /** null = the slide's screenshot */
  shot: string | null
  crop: Rect
  x: number
  y: number
  width: number
  rotate: number
  radius: number
}

/** A free image (a card from public/decor, or a screenshot). x / y: its centre on the canvas. */
export interface Layer {
  id: string
  src: string
  x: number
  y: number
  width: number
  rotate: number
  /** drawn over the phone rather than behind it */
  above: boolean
  shadow: boolean
}

/**
 * A speech bubble (GlotMate concept slides: the tutor talks, the learner answers). Its words are per language in
 * copy/<locale>.json → <slide>.bubbles[<id>]; `**word**` is highlighted. x: its centre, y: its top edge.
 */
export interface Bubble {
  id: string
  x: number
  y: number
  width: number
  /** tutor: white card · student: the brand's solid colour · fix: the correct sentence (green) */
  kind: "tutor" | "student" | "fix"
  /** which bottom corner the tail points from (none: no tail) */
  tail: "left" | "right" | "none"
  size: number
  rotate: number
  /** a small mark before the text: ✓ (correct) or ! (there's a fix) */
  mark?: "check" | "warn"
}

/** x: the phone's centre, y: its top edge (canvas px). */
export interface PhoneSpec {
  x: number
  y: number
  width: number
  rotate: number
}

export interface Slide {
  id: string
  /** Its words live per language in copy/<locale>.json, under this slide's id. */
  textY: number
  headlineSize: number
  sublineSize: number
  /** A file name in public/shots/<device>/<locale>/ (each language has its own screenshots) */
  shot: string | null
  phone: PhoneSpec | null
  callouts: Callout[]
  layers: Layer[]
  bubbles?: Bubble[]
}

export interface Size {
  label: string
  w: number
  h: number
}

/** Colours are brand token names (apps/mobile/colors.js) or hex values. */
export interface Theme {
  from: string
  to: string
  angle: number
  /** strength of the soft light at the top, 0–1 */
  glow: number
  box: string
  headline: string
  subline: string
  /**
   * draw the Dynamic Island (Android: the front camera's punch hole): device screenshots lack it, simulator
   * screenshots already show it
   */
  island: boolean
}

/** android: a Pixel-like frame around the iPhone screenshots, Android's status bar drawn over theirs (see scripts/android-shots.mjs) */
export type Device = "iphone" | "ipad" | "android"

export interface Deck {
  /** decks/<device>.json: its screenshots come from that simulator, its frame is that device */
  device: Device
  /** the design size; every export size is scaled from its width */
  canvas: { w: number; h: number }
  sizes: Size[]
  theme: Theme
  slides: Slide[]
  /** The languages this deck is exported in (all when left out); the iPad set is English only. */
  locales?: string[]
}

export interface ImageInfo {
  name: string
  url: string
  w: number
  h: number
}

/** One language's words for every slide: the headline (the white box; new lines break it) and the line under it. */
export type Copy = Record<string, { headline: string; subline: string; bubbles?: Record<string, string> }>

export interface Assets {
  shots: ImageInfo[]
  decor: ImageInfo[]
}

/** What the stage lets you drag. */
export type Target =
  | { kind: "text" }
  | { kind: "phone" }
  | { kind: "callout"; id: string }
  | { kind: "layer"; id: string }
