import { useEffect, useRef, useState, type MutableRefObject } from "react"
import { ArtImage } from "../images"
import { allArtists } from "../model"
import { useVerse } from "../store"
import { cx } from "./Chrome"

export function CustomiseSidebar() {
  const verse = useVerse()
  const [expanded, setExpanded] = useState<string | null>(null)
  const [dragSlug, setDragSlug] = useState<string | null>(null)
  const dragging = useRef<string | null>(null)
  const onGalleryPage = verse.page.name === "gallery" || verse.page.name === "artist" || verse.page.name === "all"

  useEffect(() => {
    if (verse.sidebarOpen) setExpanded(null)
  }, [verse.sidebarOpen])

  if (!verse.asOwner || !onGalleryPage) return null

  const panel = (
    <PanelBody
      expanded={expanded}
      setExpanded={setExpanded}
      dragSlug={dragSlug}
      setDragSlug={setDragSlug}
      dragging={dragging}
    />
  )

  return (
    <aside
      data-screen={verse.sidebarOpen ? "sidebar" : undefined}
      aria-hidden={verse.sidebarOpen ? undefined : true}
      inert={verse.sidebarOpen ? undefined : true}
      className={cx(
        "relative z-50 h-full shrink-0 overflow-hidden bg-[#f6f6f6] transition-[width] duration-200 ease-out",
        verse.sidebarOpen ? "w-[320px] min-w-[320px] border-r border-[#e4e4e4]" : "w-0 min-w-0",
      )}
    >
      <div className="flex h-full w-[320px] flex-col">{panel}</div>
    </aside>
  )
}

function PanelBody({
  expanded,
  setExpanded,
  dragSlug,
  setDragSlug,
  dragging,
}: {
  expanded: string | null
  setExpanded: (slug: string | null) => void
  dragSlug: string | null
  setDragSlug: (slug: string | null) => void
  dragging: MutableRefObject<string | null>
}) {
  const verse = useVerse()
  return (
    <>
      <div className="flex shrink-0 items-center border-b border-[#e4e4e4]/80 bg-[#f6f6f6] px-4 py-3">
        <button type="button" aria-label="Close customise" className="-ml-1 flex h-9 w-9 items-center justify-center rounded text-[#636363] hover:bg-[#121212]/5 hover:text-[#121212]" onClick={() => verse.setSidebarOpen(false)}>
          <CloseIcon />
        </button>
      </div>
      <div className="keep-clear min-h-0 flex-1 space-y-6 overflow-auto px-4 py-6">
        <section className="space-y-3">
          <Field label="Title" value={verse.galleryTitle} onChange={verse.setGalleryTitle} />
          <Field label="Subheading" value={verse.subheading} placeholder="Digital art collection" onChange={verse.setSubheading} />
          <div className="flex items-center justify-between gap-3">
            <span className="text-[14px] text-[#121212]">Show artist bios</span>
            <EyeSwitch on={verse.showBios} label="Show artist bios" onClick={() => verse.setShowBios(!verse.showBios)} />
          </div>
        </section>
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[14px] text-[#636363]">Featured order</h3>
            <button type="button" className="text-[11px] tracking-[0.15em] text-[#636363] uppercase hover:text-[#121212]" onClick={() => verse.resetFeaturedOrder()}>
              Reset
            </button>
          </div>
        <ul className="-ml-2">
          {verse.featuredOrder.map((slug) => {
            const artist = allArtists.find((item) => item.slug === slug)
            if (!artist) return null
            const open = expanded === slug
            return (
              <li key={slug} data-artist-row={slug} className={cx("select-none", dragSlug === slug && "opacity-40")}>
                <div className="group flex items-center gap-1 rounded px-2 py-1.5 text-[14px] hover:bg-[#121212]/5">
                  <button
                    type="button"
                    aria-label={`Reorder ${artist.name}`}
                    className="inline-flex h-4 w-4 shrink-0 cursor-grab items-center justify-center text-[#636363] opacity-60 touch-none active:cursor-grabbing"
                    onPointerDown={(event) => {
                      dragging.current = slug
                      setDragSlug(slug)
                      event.currentTarget.setPointerCapture(event.pointerId)
                      event.currentTarget.dataset.moved = "0"
                    }}
                    onPointerMove={(event) => {
                      if (dragging.current !== slug) return
                      if (Math.abs(event.movementX) + Math.abs(event.movementY) > 2) event.currentTarget.dataset.moved = "1"
                      const row = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-artist-row]")
                      const over = row?.getAttribute("data-artist-row")
                      if (over && over !== slug) verse.reorderArtists(slug, over)
                    }}
                    onPointerUp={() => {
                      dragging.current = null
                      setDragSlug(null)
                    }}
                    onPointerCancel={() => {
                      dragging.current = null
                      setDragSlug(null)
                    }}
                  >
                    <GripIcon />
                  </button>
                  <button
                    type="button"
                    aria-label={open ? `Collapse ${artist.name}` : `Expand ${artist.name}`}
                    aria-expanded={open}
                    className="flex min-w-0 flex-1 items-center gap-1 text-left"
                    onClick={() => setExpanded(open ? null : slug)}
                  >
                    <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center text-[#636363]">
                      <PanelChevron direction={open ? "down" : "right"} />
                    </span>
                    <span className={cx("font-artist min-w-0 flex-1 truncate text-[14px] leading-5 font-normal text-[#121212]", verse.artistHidden(slug) && "opacity-50")}>
                      {artist.name}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={verse.artistHidden(slug) ? `Show ${artist.name}` : `Hide ${artist.name}`}
                    aria-pressed={verse.artistHidden(slug)}
                    title={verse.artistHidden(slug) ? "Show on gallery" : "Hide from gallery"}
                    className={cx("inline-flex h-5 w-5 shrink-0 items-center justify-center", verse.artistHidden(slug) ? "text-[#121212]" : "text-[#636363] hover:text-[#121212]")}
                    onClick={() => verse.setArtistHidden(slug, !verse.artistHidden(slug))}
                  >
                    {verse.artistHidden(slug) ? <EyeOffIcon /> : <EyeIcon />}
                  </button>
                </div>
                {open && <ArtistEditor slug={slug} />}
              </li>
            )
          })}
        </ul>
        </section>
        <div className="-mx-4 flex flex-col items-start gap-3 border-t border-[#e4e4e4]/80 px-4 py-4">
          <button type="button" className="text-left text-[14px] text-[#121212] hover:opacity-70" onClick={() => verse.notify("Reporting missing works isn’t available in this prototype.")}>
            Report missing works
          </button>
          <button type="button" className="text-left text-[14px] text-[#121212] hover:opacity-70" onClick={() => verse.setAsOwner(false)}>
            Sign out
          </button>
        </div>
      </div>
    </>
  )
}

function ArtistEditor({ slug }: { slug: string }) {
  const verse = useVerse()
  const artist = allArtists.find((item) => item.slug === slug)
  const [picking, setPicking] = useState<null | "cover" | "view">(null)
  const [dragSeries, setDragSeries] = useState<string | null>(null)
  if (!artist) return null
  const collectionCount = artist.works.length
  const onView = verse.onViewId(slug, artist.works)
  const onViewWork = artist.works.find((work) => work.id === onView)
  const cover = verse.coverIdFor(slug, artist.works)
  const individuallyHidden = artist.works.filter((work) => !verse.isInGallery(work.id) && !verse.artistHidden(slug) && !verse.seriesIsHidden(slug, work.series)).length

  return (
    <div className="px-1 pt-1 pb-4">
      <button
        type="button"
        className="text-[13px] text-[#060606] underline decoration-[#dddddd] underline-offset-2"
        onClick={() => verse.setArtistHidden(slug, !verse.artistHidden(slug))}
      >
        {verse.artistHidden(slug) ? "Show in gallery" : "Hide from gallery"}
      </button>
      <button className="mt-3 block text-[13px] text-[#060606] underline decoration-[#dddddd] underline-offset-2" onClick={() => setPicking(picking === "cover" ? null : "cover")}>
        Change cover image
      </button>
      {picking === "cover" && (
        <WorkPicker
          works={artist.works}
          selected={cover}
          onPick={(id) => {
            verse.setCover(slug, id)
            setPicking(null)
          }}
        />
      )}
      <p className="mt-3 text-[11px] text-muted">On view</p>
      <button className="mt-1 block text-left text-[13px] underline decoration-line underline-offset-2" onClick={() => setPicking(picking === "view" ? null : "view")}>
        {onViewWork?.title ?? "Choose a work"}
      </button>
      {picking === "view" && (
        <WorkPicker
          works={artist.works}
          selected={onView}
          onPick={(id) => {
            verse.setOnViewWork(slug, id)
            setPicking(null)
          }}
        />
      )}
      <div className="mt-3 flex items-center justify-between text-[13px]">
        <span>Show live view</span>
        <EyeSwitch on={verse.liveViewOn(slug)} label="Show live view" onClick={() => verse.setLiveView(slug, !verse.liveViewOn(slug))} />
      </div>
      <label className="mt-3 flex items-center justify-between text-[13px]">
        <span>Row background</span>
        <span className="flex items-center gap-2">
          <input
            aria-label={`Background for ${artist.name}`}
            type="color"
            value={toColorInput(verse.matColorFor(slug))}
            onChange={(event) => verse.setMatColor(slug, event.target.value.toUpperCase())}
            className="h-6 w-8 border border-line bg-white"
          />
          <span className="text-[11px] text-muted">{verse.matColorFor(slug)}</span>
        </span>
      </label>
      <label className="mt-3 block">
        <span className="text-[11px] text-muted">Bio</span>
        <textarea
          value={verse.bioFor(slug)}
          placeholder={verse.defaultBio(slug) || "Biography"}
          onChange={(event) => verse.setBio(slug, event.target.value)}
          rows={4}
          className="mt-1 w-full resize-y border border-line bg-white px-2 py-1.5 text-[12px] leading-relaxed outline-none"
        />
      </label>
      <p className="mt-4 text-[14px] text-[#636363]">Series</p>
      <ul className="mt-1">
        {verse.orderedSeries(slug).map((series) => {
          const shown = !verse.seriesIsHidden(slug, series)
          return (
            <li
              key={series}
              className={cx("flex items-center gap-2 rounded px-2 py-1 text-[13px]", dragSeries === series && "opacity-40")}
            >
              <span
                aria-label={`Reorder ${series}`}
                draggable
                onDragStart={() => setDragSeries(series)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => {
                  if (dragSeries) verse.reorderSeries(slug, dragSeries, series)
                  setDragSeries(null)
                }}
                className="inline-flex cursor-grab text-[#636363] opacity-60 active:cursor-grabbing"
              >
                <GripIcon />
              </span>
              <span className={cx("min-w-0 flex-1 truncate text-[#121212]", !shown && "opacity-50")}>{series}</span>
              <button
                type="button"
                aria-label={shown ? `Hide ${series}` : `Show ${series}`}
                aria-pressed={!shown}
                className={cx("inline-flex h-5 w-5 items-center justify-center", shown ? "text-[#636363]" : "text-[#121212]")}
                onClick={() => verse.setSeriesHidden(slug, series, shown)}
              >
                {shown ? <EyeIcon /> : <EyeOffIcon />}
              </button>
            </li>
          )
        })}
      </ul>
      <p className="mt-4 text-[14px] text-[#636363]">Works</p>
      <ul className="mt-1">
        {orderedWorks(artist.works, verse.workOrderFor(slug)).map((work) => {
          const shown = verse.isInGallery(work.id)
          const ids = orderedWorks(artist.works, verse.workOrderFor(slug)).map((item) => item.id)
          return (
            <WorkRow
              key={work.id}
              id={work.id}
              title={work.title}
              shown={shown}
              onToggle={() => verse.setInGallery([work.id], !shown)}
              onDrop={(fromId) => verse.reorderWorks(slug, fromId, work.id, ids)}
            />
          )
        })}
      </ul>
      {individuallyHidden > 0 && (
        <button
          className="mt-2 text-[12px] text-muted underline decoration-line underline-offset-2"
          onClick={() =>
            verse.setInGallery(
              artist.works.filter((work) => !verse.isInGallery(work.id)).map((work) => work.id),
              true,
            )
          }
        >
          Show {individuallyHidden} hidden {individuallyHidden === 1 ? "work" : "works"}
        </button>
      )}
      <p className="mt-2 text-[11px] text-faint">{collectionCount} in the collection</p>
    </div>
  )
}

function WorkPicker({
  works,
  selected,
  onPick,
}: {
  works: { id: string; title: string; image: string; animated: boolean }[]
  selected?: string
  onPick: (id: string) => void
}) {
  const [query, setQuery] = useState("")
  const [limit, setLimit] = useState(24)
  const filtered = works.filter((work) => work.title.toLowerCase().includes(query.trim().toLowerCase()))
  const page = filtered.slice(0, limit)
  return (
    <div className="mt-2 border border-line bg-white p-2">
      {works.length > 12 && (
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Find a work"
          className="mb-2 w-full border-b border-line bg-transparent py-1 text-[12px] outline-none"
        />
      )}
      <div className="grid max-h-48 grid-cols-4 gap-1 overflow-auto">
        {page.map((work) => (
          <button
            key={work.id}
            title={work.title}
            className={cx("aspect-square overflow-hidden bg-soft", work.id === selected && "ring-1 ring-ink")}
            onClick={() => onPick(work.id)}
          >
            <ArtImage image={work.image} animated={work.animated} size={80} alt={work.title} className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
      {limit < filtered.length && (
        <button className="mt-2 text-[11px] text-muted" onClick={() => setLimit((count) => count + 24)}>
          Show more
        </button>
      )}
    </div>
  )
}

function PanelChevron({ direction }: { direction: "right" | "down" }) {
  const turn = direction === "right" ? "-rotate-90" : ""
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" className={turn}>
      <path d="M4.5 6.25 8 9.75 11.5 6.25" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 6 18 18M18 6 6 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function GripIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
      {[9, 15].flatMap((x) => [6, 12, 18].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.2" fill="currentColor" />))}
    </svg>
  )
}

function EyeIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M2.1 12.3a1 1 0 0 1 0-.6C3.6 7.1 7.4 4.5 12 4.5s8.4 2.6 9.9 7.2a1 1 0 0 1 0 .6c-1.5 4.6-5.3 7.2-9.9 7.2s-8.4-2.6-9.9-7.2Z" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

function EyeOffIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3 3 21 21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M10.6 6.1A10 10 0 0 1 12 6c4.6 0 8.4 2.6 9.9 7.2a1 1 0 0 1 0 .6 12 12 0 0 1-3.2 4.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M6.7 6.7A12 12 0 0 0 2.1 12.3a1 1 0 0 0 0 .6C3.6 17.5 7.4 20.1 12 20.1c1.3 0 2.5-.2 3.6-.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
  return (
    <label className="block space-y-1">
      <span className="block text-[14px] text-[#636363]">{label}</span>
      <input
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded border border-[#e4e4e4] bg-white px-2 py-1.5 text-[14px] text-[#121212] outline-none placeholder:text-[#636363] focus:border-[#121212]/40"
      />
    </label>
  )
}

function orderedWorks<T extends { id: string }>(works: T[], order: string[] | null) {
  if (!order?.length) return works
  const byId = new Map(works.map((work) => [work.id, work]))
  const ranked = order.map((id) => byId.get(id)).filter((work): work is T => Boolean(work))
  const seen = new Set(ranked.map((work) => work.id))
  return [...ranked, ...works.filter((work) => !seen.has(work.id))]
}

function WorkRow({ id, title, shown, onToggle, onDrop }: { id: string; title: string; shown: boolean; onToggle: () => void; onDrop: (fromId: string) => void }) {
  return (
    <li
      className="flex items-center gap-2 rounded px-2 py-1 text-[13px]"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        const fromId = event.dataTransfer.getData("text/plain")
        if (fromId) onDrop(fromId)
      }}
    >
      <span
        aria-label={`Reorder ${title}`}
        draggable
        onDragStart={(event) => {
          event.dataTransfer.effectAllowed = "move"
          event.dataTransfer.setData("text/plain", id)
        }}
        className="inline-flex cursor-grab text-[#636363] opacity-60 active:cursor-grabbing"
      >
        <GripIcon />
      </span>
      <span className={cx("min-w-0 flex-1 truncate text-[#121212]", !shown && "opacity-50")}>{title}</span>
      <button
        type="button"
        aria-label={shown ? `Hide ${title}` : `Show ${title}`}
        aria-pressed={!shown}
        className={cx("inline-flex h-5 w-5 items-center justify-center", shown ? "text-[#636363]" : "text-[#121212]")}
        onClick={onToggle}
      >
        {shown ? <EyeIcon /> : <EyeOffIcon />}
      </button>
    </li>
  )
}

function EyeSwitch({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={cx("relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors", on ? "bg-[#121212]" : "bg-[#e4e4e4]")}
    >
      <span className={cx("inline-block h-4 w-4 rounded-full bg-white", on ? "translate-x-4" : "translate-x-0.5")} />
    </button>
  )
}

function toColorInput(value: string) {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#ECECEC"
}
