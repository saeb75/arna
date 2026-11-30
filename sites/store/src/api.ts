import { type Assets, type Copy, type Deck, type Device } from "./types"
import { variantQuery as v } from "./variant"

async function json<T>(response: Response): Promise<T> {
  const data = await response.json()
  if (!response.ok) throw new Error(data.error ?? response.statusText)
  return data as T
}

export const loadDeck = (device: Device) => fetch(`/api/deck?device=${device}${v}`).then((r) => json<Deck>(r))

export const saveDeck = (deck: Deck) =>
  fetch(`/api/deck?device=${deck.device}${v}`, { method: "PUT", body: JSON.stringify(deck) }).then((r) => json<{ ok: true }>(r))

export const loadCopy = (locale: string) => fetch(`/api/copy?locale=${locale}${v}`).then((r) => json<Copy>(r))

export const saveCopy = (locale: string, copy: Copy) =>
  fetch(`/api/copy?locale=${locale}${v}`, { method: "PUT", body: JSON.stringify(copy) }).then((r) => json<{ ok: true }>(r))

export const loadAssets = (device: Device, locale: string) =>
  fetch(`/api/assets?device=${device}&locale=${locale}${v}`).then((r) => json<Assets>(r))

export const uploadShot = (device: Device, locale: string, file: File) =>
  fetch(`/api/shots?device=${device}&locale=${locale}&name=${encodeURIComponent(file.name)}${v}`, { method: "POST", body: file }).then(
    (r) => json<{ name: string }>(r),
  )

export const exportAll = () => fetch(`/api/export?_=1${v}`, { method: "POST" }).then((r) => json<{ files: string[] }>(r))
