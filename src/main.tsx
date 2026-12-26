import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { App } from "./App"
import { VerseProvider } from "./store"
import "./index.css"

function applyArtistFont() {
  const requested = new URLSearchParams(window.location.search).get("font")
  if (requested === "eb" || requested === "kings") sessionStorage.setItem("verse-artist-font", requested)
  const font = sessionStorage.getItem("verse-artist-font")
  document.documentElement.classList.toggle("font-eb", font === "eb")
}

applyArtistFont()
window.addEventListener("hashchange", applyArtistFont)

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <VerseProvider>
      <App />
    </VerseProvider>
  </StrictMode>,
)
