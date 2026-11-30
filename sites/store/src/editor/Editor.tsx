import { useCallback, useEffect, useState } from "react"
import { exportAll, loadAssets } from "../api"
import { LOCALES, loadFonts } from "../locales"
import { type Assets, type Device, type Target } from "../types"
import { Inspector } from "./Inspector"
import { SlideList } from "./SlideList"
import { Stage } from "./Stage"
import { removeTarget, slideOf } from "./deckOps"
import { useCopy, useDeck } from "./useDeck"

const STATUS = { loading: "Loading…", saving: "Saving…", saved: "Saved", error: "Not saved — is the server running?" }

/** The device and language being edited, remembered in this browser. */
function useRemembered<T extends string>(key: string, fallback: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      return (localStorage.getItem(key) as T | null) ?? fallback
    } catch {
      return fallback
    }
  })
  const set = (v: T) => {
    setValue(v)
    try {
      localStorage.setItem(key, v)
    } catch {
      // private window: not remembered
    }
  }
  return [value, set]
}

export function Editor() {
  const [device, setDevice] = useRemembered<Device>("store.device", "iphone")
  const [locale, setLocale] = useRemembered<string>("store.locale", "en")
  const { deck, status, mutate, undo, redo } = useDeck(device)
  const { copy, edit: editCopy } = useCopy(locale)
  const [fontsFor, setFontsFor] = useState("")
  const [assets, setAssets] = useState<Assets>({ shots: [], decor: [] })
  const [slideId, setSlideId] = useState<string | null>(null)
  const [target, setTarget] = useState<Target | null>(null)
  const [exporting, setExporting] = useState<string | null>(null)

  const refreshAssets = useCallback(() => loadAssets(device, locale).then(setAssets), [device, locale])
  useEffect(() => void refreshAssets(), [refreshAssets])

  // Text is fitted by measuring it: wait for the language's faces (with its own characters) before drawing.
  const text = Object.values(copy).map((c) => `${c.headline}${c.subline}`).join("")
  useEffect(() => {
    void loadFonts(locale, text).then(() => setFontsFor(`${locale}:${text.length}`))
  }, [locale, text])

  const slide = deck ? (deck.slides.find((s) => s.id === slideId) ?? deck.slides[0]) : undefined

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !typing) {
        e.preventDefault()
        e.shiftKey ? redo() : undo()
      } else if ((e.key === "Backspace" || e.key === "Delete") && !typing && slide && target) {
        if (target.kind !== "callout" && target.kind !== "layer") return
        mutate((d) => removeTarget(slideOf(d, slide.id), target))
        setTarget(null)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [undo, redo, mutate, slide, target])

  if (!deck || !slide) return <div className="loading">{STATUS[status]}</div>

  const runExport = async () => {
    setExporting("Exporting every language… (a few minutes)")
    try {
      const { files } = await exportAll()
      setExporting(`${files.length} PNGs in sites/store/export/`)
    } catch (error) {
      setExporting(`Export failed: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  return (
    <div className="editor" data-fonts={fontsFor}>
      <header>
        <strong>GlotMate · store screenshots</strong>
        <select value={device} onChange={(e) => setDevice(e.target.value as Device)}>
          <option value="iphone">iPhone</option>
          <option value="ipad">iPad</option>
          <option value="android">Android</option>
        </select>
        <select value={locale} onChange={(e) => setLocale(e.target.value)}>
          {LOCALES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.code} · {l.name}
            </option>
          ))}
        </select>
        <span className={`status ${status}`}>{STATUS[status]}</span>
        <div className="spacer" />
        <button onClick={undo} title="⌘Z">Undo</button>
        <button onClick={redo} title="⇧⌘Z">Redo</button>
        <a
          className="button"
          href={`/render?device=${device}&locale=${locale}&slide=${slide.id}&w=${deck.canvas.w}&h=${deck.canvas.h}`}
          target="_blank"
          rel="noreferrer"
        >
          Open full size
        </a>
        <button className="primary" disabled={exporting?.startsWith("Exporting")} onClick={runExport}>
          Export PNGs
        </button>
        {exporting ? <span className="status">{exporting}</span> : null}
      </header>
      <SlideList
        deck={deck}
        assets={assets}
        copy={copy}
        locale={locale}
        selected={slide.id}
        onSelect={(id) => {
          setSlideId(id)
          setTarget(null)
        }}
        mutate={mutate}
      />
      <Stage deck={deck} slide={slide} assets={assets} copy={copy} locale={locale} target={target} onTarget={setTarget} mutate={mutate} />
      <Inspector
        deck={deck}
        slide={slide}
        assets={assets}
        copy={copy}
        locale={locale}
        onCopy={editCopy}
        target={target}
        onTarget={setTarget}
        onAssets={refreshAssets}
        mutate={mutate}
      />
    </div>
  )
}
