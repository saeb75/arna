import "@fontsource/inter/800.css"
import "@fontsource/inter/900.css"
import "./editor/editor.css"
import { createRoot } from "react-dom/client"
import { RenderPage } from "./RenderPage"
import { Editor } from "./editor/Editor"

// Text fits its width by measuring it, so each page loads its language's fonts (with its text) before drawing.
const root = createRoot(document.getElementById("root")!)
if (location.pathname === "/render") {
  document.body.classList.add("render")
  root.render(<RenderPage />)
} else {
  root.render(<Editor />)
}
