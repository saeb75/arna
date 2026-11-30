import { useCallback, useEffect, useRef, useState } from "react"
import { loadCopy, loadDeck, saveCopy, saveDeck } from "../api"
import { type Copy, type Deck, type Device } from "../types"

export type SaveStatus = "loading" | "saving" | "saved" | "error"

/** Changes with the same key within this window are one undo step (a drag, typing in one field). */
const MERGE_MS = 1000

/**
 * A device's deck (decks/<device>.json), saved back 400 ms after each change, with undo / redo. `mutate` edits a
 * copy, so callers can change it in place.
 */
export function useDeck(device: Device) {
  const [deck, setDeck] = useState<Deck | null>(null)
  const [status, setStatus] = useState<SaveStatus>("loading")
  const current = useRef<Deck | null>(null)
  const past = useRef<Deck[]>([])
  const future = useRef<Deck[]>([])
  const last = useRef({ key: "", at: 0 })
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    setStatus("loading")
    past.current = []
    future.current = []
    loadDeck(device)
      .then((d) => {
        current.current = d
        setDeck(d)
        setStatus("saved")
      })
      .catch(() => setStatus("error"))
  }, [device])

  const commit = useCallback((next: Deck) => {
    current.current = next
    setDeck(next)
    setStatus("saving")
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      saveDeck(next)
        .then(() => setStatus("saved"))
        .catch(() => setStatus("error"))
    }, 400)
  }, [])

  const mutate = useCallback(
    (change: (draft: Deck) => void, key = "") => {
      const before = current.current
      if (!before) return
      const next = structuredClone(before)
      change(next)
      const now = Date.now()
      if (!key || key !== last.current.key || now - last.current.at > MERGE_MS) {
        past.current.push(before)
        if (past.current.length > 200) past.current.shift()
      }
      last.current = { key, at: now }
      future.current = []
      commit(next)
    },
    [commit],
  )

  const undo = useCallback(() => {
    const previous = past.current.pop()
    if (!previous || !current.current) return
    future.current.push(current.current)
    last.current = { key: "", at: 0 }
    commit(previous)
  }, [commit])

  const redo = useCallback(() => {
    const next = future.current.pop()
    if (!next || !current.current) return
    past.current.push(current.current)
    last.current = { key: "", at: 0 }
    commit(next)
  }, [commit])

  return { deck, status, mutate, undo, redo }
}

export type Mutate = ReturnType<typeof useDeck>["mutate"]

/** A language's words for every slide (copy/<locale>.json), saved back 400 ms after each change. */
export function useCopy(locale: string) {
  const [copy, setCopy] = useState<Copy>({})
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    loadCopy(locale).then(setCopy)
  }, [locale])

  const edit = useCallback(
    (slideId: string, field: "headline" | "subline", value: string) =>
      setCopy((before) => {
        const next = { ...before, [slideId]: { headline: "", subline: "", ...before[slideId], [field]: value } }
        clearTimeout(timer.current)
        timer.current = setTimeout(() => void saveCopy(locale, next), 400)
        return next
      }),
    [locale],
  )

  return { copy, edit }
}
