import { readdir, readFile, writeFile, mkdir } from "node:fs/promises"
import { createRequire } from "node:module"
import path from "node:path"
import { type IncomingMessage } from "node:http"
import { imageSize } from "image-size"
import { type Plugin, type ViteDevServer } from "vite"

const root = path.dirname(new URL(import.meta.url).pathname)
const decksDir = path.join(root, "decks")
const copyDir = path.join(root, "copy")
const shotsDir = path.join(root, "public/shots")
const decorDir = path.join(root, "public/decor")
const exportDir = path.join(root, "export")
const IMAGE = /\.(png|jpe?g|webp)$/i
const NAME = /^[a-z0-9-]+$/i

/**
 * The app's palette (apps/mobile/colors.js — GlotMate shares GlotCast's ember brand): the dark scheme's brand for the
 * slides, the light scheme alongside.
 */
function brandModule(): string {
  const colors = createRequire(import.meta.url)("../../apps/mobile/colors.js")
  return `export default ${JSON.stringify(colors.themeColors("dark"))}\nexport const light = ${JSON.stringify(colors.themeColors("light"))}`
}

/**
 * The store variant from the query ("" = the default product page), checked: it becomes part of a path. A variant
 * keeps its deck in decks/<variant>/ (falling back to the default deck), its words in copy/<variant>/, its
 * screenshots in public/shots/<variant>/<device>/<locale>/ and its export in export/<variant>/.
 */
function variantOf(url: URL): string {
  const value = url.searchParams.get("variant") ?? ""
  if (value && !NAME.test(value)) throw new Error("bad variant")
  return value
}

/** A device or locale from the query, checked: it becomes part of a path. */
function param(url: URL, key: string, fallback: string): string {
  const value = url.searchParams.get(key) ?? fallback
  if (!NAME.test(value)) throw new Error(`bad ${key}`)
  return value
}

async function listImages(dir: string, urlBase: string) {
  await mkdir(dir, { recursive: true })
  const names = (await readdir(dir)).filter((n) => IMAGE.test(n)).sort()
  return Promise.all(
    names.map(async (name) => {
      const { width = 0, height = 0 } = imageSize(await readFile(path.join(dir, name)))
      return { name, url: `${urlBase}/${name}`, w: width, h: height }
    }),
  )
}

async function readJson(file: string, fallback: unknown) {
  try {
    return JSON.parse(await readFile(file, "utf8"))
  } catch {
    return fallback
  }
}

function body(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on("data", (c: Buffer) => chunks.push(c))
    req.on("end", () => resolve(Buffer.concat(chunks)))
    req.on("error", reject)
  })
}

function serverUrl(server: ViteDevServer): string {
  const url = server.resolvedUrls?.local[0]
  if (!url) throw new Error("the dev server has no local URL yet")
  return url
}

/**
 * The editor's backend inside the Vite dev server: a deck per device in decks/<device>.json, each language's words in
 * copy/<locale>.json, its screenshots in public/shots/<device>/<locale>/, decoration in public/decor; export renders
 * every slide of every deck in every language in Chrome.
 */
export function deckApi(): Plugin {
  return {
    name: "deck-api",
    resolveId: (id) => (id === "virtual:brand" ? `\0${id}` : undefined),
    load: (id) => (id === "\0virtual:brand" ? brandModule() : undefined),
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? "/", "http://local")
        const send = (status: number, data: unknown) => {
          res.statusCode = status
          res.setHeader("Content-Type", "application/json")
          res.end(JSON.stringify(data))
        }
        try {
          const variant = variantOf(url)
          if (url.pathname === "/api/deck") {
            const name = `${param(url, "device", "iphone")}.json`
            const file = path.join(decksDir, variant, name)
            if (req.method === "GET") return send(200, await readJson(file, null) ?? JSON.parse(await readFile(path.join(decksDir, name), "utf8")))
            if (req.method === "PUT") {
              await mkdir(path.dirname(file), { recursive: true })
              await writeFile(file, JSON.stringify(JSON.parse((await body(req)).toString("utf8")), null, 2) + "\n")
              return send(200, { ok: true })
            }
          }
          if (url.pathname === "/api/copy") {
            const file = path.join(copyDir, variant, `${param(url, "locale", "en")}.json`)
            if (req.method === "GET") return send(200, await readJson(file, {}))
            if (req.method === "PUT") {
              await mkdir(path.dirname(file), { recursive: true })
              await writeFile(file, JSON.stringify(JSON.parse((await body(req)).toString("utf8")), null, 2) + "\n")
              return send(200, { ok: true })
            }
          }
          if (url.pathname === "/api/assets" && req.method === "GET") {
            const device = param(url, "device", "iphone")
            const locale = param(url, "locale", "en")
            return send(200, {
              shots: await listImages(
                path.join(shotsDir, variant, device, locale),
                `/shots/${variant ? `${variant}/` : ""}${device}/${locale}`,
              ),
              decor: await listImages(decorDir, "/decor"),
            })
          }
          if (url.pathname === "/api/shots" && req.method === "POST") {
            const device = param(url, "device", "iphone")
            const locale = param(url, "locale", "en")
            const name = path.basename(url.searchParams.get("name") ?? "").replace(/[^\w.-]+/g, "-")
            if (!IMAGE.test(name)) return send(400, { error: "png, jpg or webp only" })
            await mkdir(path.join(shotsDir, variant, device, locale), { recursive: true })
            await writeFile(path.join(shotsDir, variant, device, locale, name), await body(req))
            return send(200, { name })
          }
          if (url.pathname === "/api/export" && req.method === "POST") {
            const { exportAll } = await import("./scripts/exporter.mjs")
            const files = await exportAll({ baseUrl: serverUrl(server), root, outDir: path.join(exportDir, variant), variant })
            return send(200, { files: files.map((f: string) => path.relative(root, f)) })
          }
        } catch (error) {
          return send(500, { error: error instanceof Error ? error.message : String(error) })
        }
        next()
      })
    },
  }
}
