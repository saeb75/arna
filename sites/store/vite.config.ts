import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { deckApi } from "./deck-api"

export default defineConfig({
  plugins: [react(), deckApi()],
  server: { port: 5190 },
})
