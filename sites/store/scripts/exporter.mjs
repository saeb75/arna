import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { chromium } from "playwright-core"
import { PNG } from "pngjs"

// The App Store Connect localization of each app language.
export const ASC = { tr: ["tr"], en: ["en-US"] }

/**
 * Renders every slide of every deck (decks/<device>.json) in every language at every size in Chrome (the /render page
 * draws one slide at the exact pixel size) and writes export/<App Store locale>/<w>x<h>/<nn>.png. App Store Connect
 * rejects PNGs with an alpha channel (Google Play too), so each file is re-encoded as plain RGB. `locales` limits the
 * languages, `devices` the decks; a deck's own `locales` limits it further (the iPad deck is English only). `variant`
 * renders another product page's decks (decks/<variant>/*.json), words and screenshots.
 */
export async function exportAll({ baseUrl, root, outDir, locales = Object.keys(ASC), devices: only, variant = "" }) {
  // A variant (another product page) exports its own decks (decks/<variant>/) with its words and screenshots.
  const decksDir = path.join(root, "decks", variant)
  const devices = (await readdir(decksDir))
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.slice(0, -5))
    .filter((d) => !only || only.includes(d))
  const browser = await chromium.launch({ channel: "chrome" })
  const files = []
  try {
    for (const device of devices) {
      const deck = JSON.parse(await readFile(path.join(decksDir, `${device}.json`), "utf8"))
      for (const locale of locales.filter((l) => !deck.locales || deck.locales.includes(l))) {
        const [first, ...aliases] = ASC[locale]
        for (const size of deck.sizes) {
          const dir = path.join(outDir, first, `${size.w}x${size.h}`)
          await mkdir(dir, { recursive: true })
          for (const [index, slide] of deck.slides.entries()) {
            const page = await browser.newPage({ viewport: { width: size.w, height: size.h }, deviceScaleFactor: 1 })
            const query = `device=${device}&locale=${locale}&slide=${slide.id}&w=${size.w}&h=${size.h}${variant ? `&variant=${variant}` : ""}`
            await page.goto(new URL(`render?${query}`, baseUrl).href)
            await page.waitForFunction(() => window.__ready === true, null, { timeout: 60_000 })
            const shot = PNG.sync.read(await page.screenshot({ clip: { x: 0, y: 0, width: size.w, height: size.h } }))
            await page.close()
            const name = `${String(index + 1).padStart(2, "0")}.png`
            const file = path.join(dir, name)
            await writeFile(file, PNG.sync.write(shot, { colorType: 2, inputHasAlpha: true }))
            files.push(file)
            for (const alias of aliases) {
              const aliasDir = path.join(outDir, alias, `${size.w}x${size.h}`)
              await mkdir(aliasDir, { recursive: true })
              await copyFile(file, path.join(aliasDir, name))
              files.push(path.join(aliasDir, name))
            }
          }
        }
      }
    }
  } finally {
    await browser.close()
  }
  return files
}
