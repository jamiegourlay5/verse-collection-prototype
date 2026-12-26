import { useEffect, useRef, useState } from "react"
import { ListModal, Toast } from "./components/Chrome"
import { AllWorks } from "./components/AllWorks"
import { ArtistPage, ContactSheet, GalleryStage, Lightbox, Thumbnails } from "./components/Gallery"
import { ActivityPanel, InventoryView } from "./components/Manage"
import { CustomiseSidebar } from "./components/Sidebar"
import { EditProfileDialog, PreviewToggle, ProfileBar, SiteHeader } from "./components/VerseChrome"
import { useVerse } from "./store"

export function App() {
  const verse = useVerse()

  useEffect(() => {
    const hash = window.location.hash
    if (!hash || hash === "#" || hash === "#/") window.location.replace("#/@jamie")
  }, [])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return
      if (verse.editProfileOpen) {
        verse.setEditProfileOpen(false)
        return
      }
      if (verse.listDraft) {
        verse.closeList()
        return
      }
      if (verse.drawer) {
        verse.setDrawer(null)
        return
      }
      if (verse.route.name === "work") {
        verse.closeWork()
        return
      }
      if (verse.chromeHidden) {
        verse.setChromeHidden(false)
        return
      }
      if (verse.sidebarOpen) {
        verse.setSidebarOpen(false)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [verse])

  const page = verse.page
  const tab = page.name === "activity" ? "activity" : page.name === "inventory" ? "manage" : page.name === "all" ? "all" : "gallery"
  const previousTab = useRef(tab)
  useEffect(() => {
    if (previousTab.current === tab) return
    previousTab.current = tab
    const scroller = document.querySelector("[data-screen='page']")
    if (scroller) scroller.scrollTop = 0
  }, [tab])

  return (
    <div className="flex h-dvh bg-white text-[#060606]">
      {!verse.chromeHidden && <CustomiseSidebar />}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div data-screen="page" className="page-scroll relative z-0 min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto">
          <SiteHeader />
          <ProfileBar />
          <main className="min-w-0 pb-32">
            {page.name === "gallery" && page.view === "stage" && <GalleryStage />}
            {page.name === "gallery" && page.view === "thumbnails" && <Thumbnails />}
            {page.name === "gallery" && page.view === "contact" && <ContactSheet />}
            {page.name === "all" && <AllWorks />}
            {page.name === "artist" && <ArtistPage slug={page.slug} />}
            {page.name === "activity" && <ActivityPanel />}
            {page.name === "inventory" && <InventoryView />}
          </main>
        </div>
        <OwnerClearance />
      </div>
      <PreviewToggle />
      <EditProfileDialog />
      <Lightbox />
      <ListModal />
      <Toast />
    </div>
  )
}

function OwnerClearance() {
  const verse = useVerse()
  const [color, setColor] = useState("#ffffff")
  useEffect(() => {
    if (!verse.asOwner) return
    const scroller = document.querySelector("[data-screen='page']")
    if (!scroller) return
    const update = () => {
      const edge = scroller.getBoundingClientRect().bottom
      let next = "#ffffff"
      for (const stage of document.querySelectorAll<HTMLElement>("[data-stage]")) {
        const box = stage.getBoundingClientRect()
        if (box.top < edge - 1 && box.bottom > edge - 8) next = getComputedStyle(stage).backgroundColor
      }
      setColor((current) => (current === next ? current : next))
    }
    update()
    scroller.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    return () => {
      scroller.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [verse.asOwner, verse.page])
  if (!verse.asOwner) return null
  return <div className="h-24 shrink-0 md:hidden" style={{ backgroundColor: color }} aria-hidden="true" />
}
