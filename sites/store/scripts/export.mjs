// npm run export [-- --device=android] [--variant=learn-de] [tr ar …] — starts the editor's server on a free port, writes every slide of
// every (or the given) deck in every (or the given) language at every size, stops.
import path from "node:path"
import { createServer } from "vite"
import { exportAll } from "./exporter.mjs"

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..")
const args = process.argv.slice(2)
const locales = args.filter((a) => !a.startsWith("--"))
const device = args.find((a) => a.startsWith("--device="))?.slice("--device=".length)
// --variant=<name>: another product page (decks/<name>/, copy/<name>/, public/shots/<name>/) → export/<name>/
const variant = args.find((a) => a.startsWith("--variant="))?.slice("--variant=".length) ?? ""
const server = await createServer({ root, server: { port: 0 }, logLevel: "warn" })
await server.listen()
try {
  const files = await exportAll({
    baseUrl: server.resolvedUrls.local[0],
    root,
    outDir: path.join(root, "export", variant),
    variant,
    ...(locales.length ? { locales } : {}),
    ...(device ? { devices: [device] } : {}),
  })
  console.log(`${files.length} PNGs in ${path.join("export", variant)}/`)
} finally {
  await server.close()
}
