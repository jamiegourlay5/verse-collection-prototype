import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react"
import { ArtImage, artworkSources, preloadImage } from "../images"
import { allArtists, seriesGroups, withCoverFirst, workById } from "../model"
import { useVerse } from "../store"
import { chainLabel, formatLongDate, priceLabel, workCountLabel } from "../format"
import { Empty, WorkControls, cx } from "./Chrome"
import type { Artist, Work } from "../types"

export function GalleryStage() {
  const verse = useVerse()
  const [activeSlug, setActiveSlug] = useState<string | null>(null)
  const [indexes, setIndexes] = useState<Record<string, number>>({})
  const artists = verse.galleryArtists
  const visibleSlug = artists.some((artist) => artist.slug === activeSlug) ? activeSlug : artists[0]?.slug

  useEffect(() => {
    const root = document.querySelector("[data-screen='page']")
    if (!root) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveSlug(entry.target.getAttribute("data-artist"))
        }
      },
      { root, threshold: 0.6 },
    )
    root.querySelectorAll("[data-stage]").forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [artists])

  useLayoutEffect(() => {
    const root = document.querySelector("[data-screen='page']")
    if (!root) return
    const place = () => {
      const wide = window.matchMedia("(min-width: 768px)").matches
      root.querySelectorAll<HTMLElement>("[data-stage]").forEach((section) => {
        const art = section.querySelector<HTMLElement>("[data-artwork]")
        const details = section.querySelector<HTMLElement>(".gallery-details")
        if (!art || !details) return
        if (!wide) {
          details.style.left = ""
          return
        }
        const sectionBox = section.getBoundingClientRect()
        const artBox = art.getBoundingClientRect()
        const mid = (artBox.right + sectionBox.right) / 2
        details.style.left = `${mid - sectionBox.left - details.offsetWidth / 2}px`
      })
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(root)
    root.querySelectorAll("[data-stage], .gallery-details").forEach((node) => observer.observe(node))
    window.addEventListener("resize", place)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", place)
    }
  }, [artists])

  useEffect(() => {
    const artist = artists.find((item) => item.slug === visibleSlug)
    if (!artist) return
    const works = withCoverFirst(artist.works, verse.onViewId(artist.slug, artist.works))
    const index = Math.min(indexes[artist.slug] ?? 0, Math.max(works.length - 1, 0))
    const animate = verse.liveViewOn(artist.slug)
    for (const work of [works[index - 1], works[index], works[index + 1]]) {
      if (!work) continue
      const sources = artworkSources(work.image, work.animated, 980, animate)
      preloadImage(sources.still)
      preloadImage(sources.live)
    }
  }, [artists, indexes, verse, visibleSlug])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const tag = (event.target as HTMLElement | null)?.tagName
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return
      if (verse.route.name === "work") return
      if (verse.page.name !== "gallery" || verse.page.view !== "stage") return
      if (event.key === "ArrowDown" || event.key === "PageDown") {
        event.preventDefault()
        scrollBy(1)
      }
      if (event.key === "ArrowUp" || event.key === "PageUp") {
        event.preventDefault()
        scrollBy(-1)
      }
    }
    function scrollBy(direction: number) {
      const root = document.querySelector("[data-screen='page']") as HTMLElement | null
      const frame = root?.querySelector("[data-stage]") as HTMLElement | null
      if (!root || !frame) return
      root.scrollBy({ top: direction * frame.offsetHeight, behavior: "auto" })
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [verse.page, verse.route.name])

  if (artists.length === 0) {
    return (
      <Empty
        title="Nothing on view"
        body="No works in the public gallery match. Held works stay in inventory."
      />
    )
  }

  return (
    <div data-screen="gallery">
      {artists.map((artist, index) => {
        const opener = verse.onViewId(artist.slug, artist.works)
        const works = withCoverFirst(artist.works, opener)
        const workIndex = Math.min(indexes[artist.slug] ?? 0, works.length - 1)
        const work = works[workIndex]
        const atStart = workIndex <= 0
        const atEnd = workIndex >= works.length - 1
        const hiddenWork = verse.asOwner && !verse.isInGallery(work.id)
        const customRow = verse.matColorFor(artist.slug)
        const explicitRow = customRow.toLowerCase() !== "#ececec"
        const stageBg = explicitRow ? customRow : index % 2 === 0 ? "#ffffff" : "#E9E9E9"
        const dark = explicitRow && isDarkColor(customRow)
        return (
          <section
            key={artist.slug}
            data-stage
            data-artist={artist.slug}
            className={cx(
              "gallery-frame group relative flex flex-col gap-4 overflow-clip px-6 pt-12 pb-24 md:grid md:scroll-mt-16 md:grid-cols-[minmax(0,1fr)_minmax(0,28.72%)] md:items-center md:gap-0 md:overflow-visible md:px-0 md:pt-12 md:pb-16 md:pr-[18%] lg:pr-[calc(20%-32px)]",
              !explicitRow && (index % 2 === 0 ? "bg-white" : "bg-[#F3F3F3] md:bg-[#E9E9E9]"),
              verse.chromeHidden ? "min-h-dvh" : "",
              dark ? "text-white" : "text-[#060606]",
              hiddenWork && "opacity-70",
            )}
            style={explicitRow ? { background: stageBg } : undefined}
          >
            <div className="flex items-center justify-center">
            <button
              data-artwork
              className="mx-auto flex h-[48vh] w-full max-w-full touch-pan-y items-center justify-center overflow-clip bg-transparent md:aspect-square md:h-auto md:w-[min(500px,59.24%)] md:touch-auto md:overflow-hidden"
              onClick={() => verse.openWork(work.id)}
            >
              <ArtImage
                image={work.image}
                animated={work.animated}
                animate={visibleSlug === artist.slug && verse.liveViewOn(artist.slug)}
                eager
                size={980}
                alt={`${work.artist}, ${work.title}`}
                className="h-full w-full min-h-0 object-contain"
              />
            </button>
            </div>
            <div className="gallery-details min-h-0 md:self-center">
              <div className="flex items-center justify-between gap-3">
                <button className="min-w-0 text-left" onClick={() => verse.go(`/artist/${artist.slug}`)}>
                  <h2 className="gallery-artist-name font-artist text-[28px] leading-none font-normal tracking-[-1px] text-[#060606]">{artist.name}</h2>
                </button>
                <div className="flex shrink-0">
                  <button
                    type="button"
                    aria-label="Previous work"
                    disabled={atStart}
                    className={cx("work-chevron flex h-8 w-8 items-center justify-center", dark && "on-dark")}
                    onClick={() => {
                      if (atStart) return
                      setIndexes((current) => ({ ...current, [artist.slug]: workIndex - 1 }))
                    }}
                  >
                    <SideChevron direction="left" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next work"
                    disabled={atEnd}
                    className={cx("work-chevron flex h-8 w-8 items-center justify-center", dark && "on-dark")}
                    onClick={() => {
                      if (atEnd) return
                      setIndexes((current) => ({ ...current, [artist.slug]: workIndex + 1 }))
                    }}
                  >
                    <SideChevron direction="right" />
                  </button>
                </div>
              </div>
              <p className="gallery-count font-caption mt-4 text-[11px] tracking-[1.4px] text-[#9e9e9e] uppercase">
                {workCountLabel(artist.works.length)}
              </p>
              <div className={cx("mt-8 border-t pt-4", dark ? "border-white/15" : "border-black/10")}>
                <p className="gallery-onview-label font-caption text-[9px] tracking-[1.8px] text-[#9e9e9e] uppercase">On view</p>
                <button className="gallery-onview-title font-caption mt-2 block text-left text-[13px] leading-[1.5]" onClick={() => verse.openWork(work.id)}>
                  {work.title}
                </button>
                {hiddenWork && <p className="mt-2 text-[11px] text-[#9e9e9e]">Hidden</p>}
              </div>
            </div>
          </section>
        )
      })}
    </div>
  )
}

export function Thumbnails() {
  const verse = useVerse()
  const drag = useDragReorder((from, to) => verse.reorderArtists(from, to))
  if (verse.galleryArtists.length === 0) {
    return <Empty title="No artists" body="Nothing in the public gallery matches this search." />
  }
  return (
    <div data-screen="thumbnails" className="px-3 py-4 md:px-8 md:py-8 lg:px-10">
      <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 md:gap-x-4 md:gap-y-8 lg:grid-cols-6">
        {verse.galleryArtists.map((artist) => {
          const cover = verse.coverIdFor(artist.slug, artist.works)
          const work = artist.works.find((item) => item.id === cover) ?? artist.works[0]
          return (
            <div key={artist.slug} data-drag-id={artist.slug} className="min-w-0 text-left">
              <div className={cx("relative aspect-square overflow-hidden", transparentArtwork(work.image) ? "bg-transparent" : "bg-[#f3f3f3]")}>
                <button type="button" className="absolute inset-0 z-0" aria-label={artist.name} onClick={() => verse.go(`/artist/${artist.slug}`)}>
                  <ArtImage
                    image={work.image}
                    animated={work.animated}
                    size={320}
                    alt={`${artist.name}, ${work.title}`}
                    className="h-full w-full object-contain"
                  />
                </button>
                {verse.asOwner && <DragHandle label={`Reorder ${artist.name}`} {...drag(artist.slug)} />}
                {verse.asOwner && (
                  <button
                    type="button"
                    aria-label={`Hide ${artist.name} from gallery`}
                    className="absolute top-2 right-2 z-10 flex h-8 w-8 items-center justify-center rounded-[6px] bg-white/80 text-[#9e9e9e]"
                    onClick={() => verse.setArtistHidden(artist.slug, true)}
                  >
                    <EyeMark off={false} />
                  </button>
                )}
              </div>
              <button type="button" className="font-artist mt-3 block max-w-full truncate text-left text-[15px] leading-[21px] font-normal text-[#060606]" onClick={() => verse.go(`/artist/${artist.slug}`)}>
                {artist.name}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function ContactSheet() {
  const verse = useVerse()
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const drag = useDragReorder((from, to) => {
    const fromArtist = artistSlugForWork(from)
    const toArtist = artistSlugForWork(to)
    if (!fromArtist || fromArtist !== toArtist) return
    const artist = verse.galleryArtists.find((item) => item.slug === fromArtist)
    if (!artist) return
    const works = orderedArtistWorks(artist.works, verse.orderedSeries(artist.slug), verse.workOrderFor(artist.slug))
    verse.reorderWorks(fromArtist, from, to, works.map((work) => work.id))
  })
  if (verse.galleryArtists.length === 0) {
    return <Empty title="No works" body="Nothing in the public gallery matches this search." />
  }
  return (
    <div data-screen="contact" className="px-4 py-6 md:px-8 lg:px-10">
      <div className="space-y-10">
        {verse.galleryArtists.map((artist) => {
          const works = orderedArtistWorks(artist.works, verse.orderedSeries(artist.slug), verse.workOrderFor(artist.slug))
          const open = expanded[artist.slug]
          const visible = open ? works : works.slice(0, 12)
          return (
            <section key={artist.slug}>
              <button className="font-artist text-left text-[22px] leading-none font-normal text-[#060606] md:text-[28px]" onClick={() => verse.go(`/artist/${artist.slug}`)}>
                {artist.name}
              </button>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {visible.map((work) => (
                  <div key={work.id} data-drag-id={work.id} className={cx("relative aspect-square overflow-hidden", transparentArtwork(work.image) ? "bg-transparent" : "bg-[#f3f3f3]")}>
                    {verse.asOwner && <DragHandle label={`Reorder ${work.title}`} {...drag(work.id)} />}
                    <button
                      type="button"
                      className="absolute inset-0"
                      onClick={() => verse.openWork(work.id)}
                      title={work.title}
                    >
                      <ArtImage
                        image={work.image}
                        animated={work.animated}
                        size={320}
                        alt={`${work.artist}, ${work.title}`}
                        className="h-full w-full object-contain"
                      />
                    </button>
                  </div>
                ))}
              </div>
              {!open && works.length > visible.length && (
                <button
                  className="mt-3 min-h-10 text-[13px] text-[#9e9e9e]"
                  onClick={() => setExpanded((current) => ({ ...current, [artist.slug]: true }))}
                >
                  Show all {works.length}
                </button>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}

function transparentArtwork(image: string) {
  return /\.png(?:@|\?|$)/i.test(image)
}

function isDarkColor(hex: string) {
  const raw = hex.replace("#", "")
  const full = raw.length === 3 ? raw.split("").map((part) => part + part).join("") : raw
  if (full.length !== 6) return false
  const red = Number.parseInt(full.slice(0, 2), 16)
  const green = Number.parseInt(full.slice(2, 4), 16)
  const blue = Number.parseInt(full.slice(4, 6), 16)
  if ([red, green, blue].some((channel) => Number.isNaN(channel))) return false
  return (red * 299 + green * 587 + blue * 114) / 1000 < 140
}

function SideChevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={direction === "left" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} />
    </svg>
  )
}

function contactOrder(artist: Artist, seriesNames: string[]) {
  const rank = new Map(seriesNames.map((name, index) => [name, index]))
  return [...artist.works].sort(
    (a, b) => (rank.get(a.series) ?? 0) - (rank.get(b.series) ?? 0) || a.title.localeCompare(b.title),
  )
}

function orderedArtistWorks(works: Work[], seriesNames: string[], custom: string[] | null) {
  const base = contactOrder({ works } as Artist, seriesNames)
  if (!custom?.length) return base
  const byId = new Map(base.map((work) => [work.id, work]))
  const ranked = custom.map((id) => byId.get(id)).filter((work): work is Work => Boolean(work))
  const seen = new Set(ranked.map((work) => work.id))
  return [...ranked, ...base.filter((work) => !seen.has(work.id))]
}

function artistSlugForWork(workId: string) {
  return allArtists.find((artist) => artist.works.some((work) => work.id === workId))?.slug
}

function useDragReorder(onReorder: (from: string, to: string) => void, attribute = "data-drag-id", onFinish?: () => void) {
  const dragging = useRef<string | null>(null)
  const onReorderRef = useRef(onReorder)
  const onFinishRef = useRef(onFinish)
  onReorderRef.current = onReorder
  onFinishRef.current = onFinish
  function finish() {
    dragging.current = null
    onFinishRef.current?.()
  }
  return (id: string) => ({
    onPointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
      dragging.current = id
      event.currentTarget.setPointerCapture(event.pointerId)
      event.preventDefault()
      event.stopPropagation()
    },
    onPointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
      if (dragging.current !== id) return
      const tile = document.elementFromPoint(event.clientX, event.clientY)?.closest(`[${attribute}]`)
      const over = tile?.getAttribute(attribute)
      if (over && over !== dragging.current) onReorderRef.current(dragging.current, over)
    },
    onPointerUp: finish,
    onPointerCancel: finish,
  })
}

function DragHandle({
  label,
  inline = false,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
}: {
  label: string
  inline?: boolean
  onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onPointerMove: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onPointerUp: () => void
  onPointerCancel: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cx(
        "flex h-8 w-8 cursor-grab items-center justify-center rounded-[6px] bg-white/80 text-[#9e9e9e] active:cursor-grabbing",
        inline ? "shrink-0" : "absolute top-2 left-2 z-10",
      )}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
    >
      <SixDots />
    </button>
  )
}

function EyeSquare({ workId }: { workId: string }) {
  const verse = useVerse()
  const work = workById.get(workId)
  if (!verse.asOwner || !work) return null
  const hidden = !verse.isInGallery(work.id)
  return (
    <button
      type="button"
      aria-label={hidden ? "Show in gallery" : "Hide from gallery"}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-white/80 text-[#9e9e9e]"
      onClick={() => verse.setInGallery([work.id], hidden)}
    >
      <EyeMark off={hidden} />
    </button>
  )
}

function EyeMark({ off }: { off: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M4 20 20 4" />}
    </svg>
  )
}

function SixDots() {
  return (
    <svg width="10" height="14" viewBox="0 0 10 14" aria-hidden="true">
      {[2, 7, 12].flatMap((y) => [2.5, 7.5].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.05" fill="currentColor" />))}
    </svg>
  )
}

export function ArtistPage({ slug }: { slug: string }) {
  const verse = useVerse()
  const known = allArtists.find((item) => item.slug === slug)
  const artist = verse.galleryArtists.find((item) => item.slug === slug)
  const works = artist?.works ?? known?.works ?? []
  const seriesWarning = useRef(false)
  const drag = useDragReorder(
    (from, to) => {
      const seriesOf = (id: string) => works.find((work) => work.id === id)?.series || "Works"
      if (seriesOf(from) !== seriesOf(to)) {
        if (!seriesWarning.current) {
          seriesWarning.current = true
          verse.notify("Works can only be reordered within that series.")
        }
        return
      }
      const ordered = orderedArtistWorks(works, verse.orderedSeries(slug), verse.workOrderFor(slug))
      verse.reorderWorks(slug, from, to, ordered.map((work) => work.id))
    },
    "data-drag-id",
    () => {
      seriesWarning.current = false
    },
  )
  const seriesDrag = useDragReorder((from, to) => verse.reorderSeries(slug, from, to), "data-series-drag")
  const name = artist?.name ?? known?.name ?? slug
  const ordered = orderedArtistWorks(works, verse.orderedSeries(slug), verse.workOrderFor(slug))
  const rank = new Map(ordered.map((work, index) => [work.id, index]))
  const groups = seriesGroups(works, verse.orderedSeries(slug)).map((group) => ({
    ...group,
    works: [...group.works].sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0)),
  }))
  return (
    <div data-screen="artist" className="px-6 pt-8 pb-24 md:px-10">
      <button
        type="button"
        className="inline-flex items-center gap-2 text-[10px] tracking-[0.3em] text-[#9e9e9e] uppercase"
        onClick={() => verse.go("/@jamie")}
      >
        <span aria-hidden="true">←</span>
        {(verse.profileName || verse.galleryTitle).toUpperCase()}
      </button>
      <h1 className="font-artist mt-10 text-[32px] leading-[38.4px] font-normal text-[#060606]">{name}</h1>
      {works.length === 0 && (
        <p className="mt-10 max-w-md text-sm text-[#9e9e9e]">
          None of this artist’s works are in the public gallery.
          {verse.asOwner ? " Add them back from Manage." : ""}
        </p>
      )}
      <div className="mt-12 flex flex-col gap-12 lg:flex-row lg:items-start">
      <div className="min-w-0 flex-1 space-y-20">
        {groups.map((group) => (
          <section key={group.name}>
            <h2 className="text-[15px] leading-[22px] text-[#060606]">{group.name}</h2>
            <div className="mt-8 flex flex-col items-center gap-16">
              {group.works.map((work) => (
                <div key={work.id} data-drag-id={work.id} className={cx("flex w-full max-w-[860px] items-center justify-center gap-4", verse.asOwner && !verse.isInGallery(work.id) && "opacity-60")}>
                  {verse.asOwner && <DragHandle inline label={`Reorder ${work.title}`} {...drag(work.id)} />}
                  <div className="min-w-0 flex-1">
                    <button type="button" className="block w-full" onClick={() => verse.openWork(work.id)}>
                      <ArtImage
                        image={work.image}
                        animated={work.animated}
                        size={1400}
                        alt={`${work.artist}, ${work.title}`}
                        className="mx-auto max-h-[72vh] w-full object-contain"
                      />
                    </button>
                    <button
                      type="button"
                      className="mt-4 block w-full text-center text-[10px] tracking-[0.2em] text-[#9e9e9e] uppercase"
                      onClick={() => verse.openWork(work.id)}
                    >
                      {work.title}
                    </button>
                  </div>
                  {verse.asOwner && <EyeSquare workId={work.id} />}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
      {verse.asOwner && (
        <aside data-screen="series-sidebar" className="w-full shrink-0 bg-[#f6f6f6] px-4 py-4 lg:sticky lg:top-20 lg:w-[260px]">
          <h2 className="px-1 text-[13px] text-[#9e9e9e]">Series</h2>
          <ul className="mt-3 border-t border-[#e6e6e6]">
            {verse.orderedSeries(slug).map((series) => (
              <li key={series} data-series-drag={series} className="flex h-12 items-center gap-2 border-b border-[#e6e6e6]">
                <DragHandle inline label={`Reorder series ${series}`} {...seriesDrag(series)} />
                <span className="min-w-0 flex-1 truncate text-[14px] text-[#060606]">{series}</span>
              </li>
            ))}
          </ul>
        </aside>
      )}
      </div>
    </div>
  )
}

export function Lightbox() {
  const verse = useVerse()
  const id = verse.route.name === "work" ? verse.route.id : null
  const work = id ? workById.get(id) : undefined
  const [details, setDetails] = useState(verse.page.name === "all" || verse.page.name === "inventory")
  const neighbors = neighborsFor(verse, work)

  useEffect(() => {
    setDetails(verse.page.name === "all" || verse.page.name === "inventory")
  }, [id, verse.page.name])

  useEffect(() => {
    if (!id) return
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") verse.closeWork()
      if (!work) return
      const index = neighbors.findIndex((item) => item.id === work.id)
      if (event.key === "ArrowRight" && index >= 0 && neighbors[index + 1]) verse.openWork(neighbors[index + 1].id)
      if (event.key === "ArrowLeft" && index > 0) verse.openWork(neighbors[index - 1].id)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [id, neighbors, verse, work])

  if (!id) return null
  if (!work) {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-white">
        <button className="text-sm" onClick={verse.closeWork}>
          Close
        </button>
      </div>
    )
  }
  const listing = verse.listingOf(work)
  const showPrice = Boolean(listing) && (verse.asOwner || verse.page.name === "all")
  const index = neighbors.findIndex((item) => item.id === work.id)

  return (
    <div data-screen="lightbox" className="fixed inset-0 z-40 flex bg-white">
      <button aria-label="Close" className="absolute top-5 right-5 z-10 text-2xl leading-none text-muted" onClick={verse.closeWork}>
        ×
      </button>
      {index > 0 && (
        <button
          aria-label="Previous"
          className="absolute top-1/2 left-4 z-10 -translate-y-1/2 text-2xl text-faint hover:text-ink"
          onClick={() => verse.openWork(neighbors[index - 1].id)}
        >
          ‹
        </button>
      )}
      {index >= 0 && index < neighbors.length - 1 && (
        <button
          aria-label="Next"
          className="absolute top-1/2 right-4 z-10 -translate-y-1/2 text-2xl text-faint hover:text-ink"
          onClick={() => verse.openWork(neighbors[index + 1].id)}
        >
          ›
        </button>
      )}
      <div className={cx("flex flex-1 items-center justify-center p-8 sm:p-16", details && "lg:pr-8")}>
        <ArtImage
          image={work.image}
          animated={work.animated}
          animate
          size={1400}
          alt={`${work.artist}, ${work.title}`}
          className="max-h-[82vh] max-w-full object-contain"
        />
      </div>
      {details && (
        <aside className="hidden w-[340px] shrink-0 overflow-auto border-l border-line p-8 lg:block">
          <button className="font-artist text-left text-[32px] leading-[38.4px] font-normal text-[#060606]" onClick={() => verse.go(`/artist/${work.artistSlug}`)}>
            {work.artist}
          </button>
          <dl className="mt-8 space-y-4 text-sm">
            <Row label="Title" value={work.title} />
            {work.year && <Row label="Year" value={work.year} />}
            <Row label="Series" value={work.series} />
            {work.standard && <Row label="Token standard" value={work.standard} />}
            <Row label="Chain" value={chainLabel(work.chain)} />
            {work.acquired && <Row label="Collected" value={formatLongDate(work.acquired)} />}
            {showPrice && listing && (
              <Row
                label="Price"
                value={
                  listing.currency === "USD" || listing.usd == null
                    ? priceLabel(listing)
                    : `${priceLabel(listing)} · ${listing.value} ${listing.currency}`
                }
              />
            )}
          </dl>
          <WorkControls workId={work.id} />
          {verse.asOwner && verse.isInGallery(work.id) && (
            <button className="mt-6 text-[12px] text-muted underline decoration-line underline-offset-2" onClick={() => verse.setCover(work.artistSlug, work.id)}>
              Use as gallery cover
            </button>
          )}
          {!verse.asOwner && verse.page.name === "all" && listing && (
            <p className="mt-8 text-[12px] leading-relaxed text-muted">Checkout isn’t part of this prototype.</p>
          )}
        </aside>
      )}
      <button
        aria-label="Details"
        className="absolute right-5 bottom-5 flex h-10 w-10 items-center justify-center rounded-full border border-line text-sm"
        onClick={() => setDetails((open) => !open)}
      >
        i
      </button>
      {details && (
        <div className="absolute inset-x-0 bottom-0 max-h-[55%] overflow-auto border-t border-line bg-white p-6 lg:hidden">
          <p className="font-artist text-[32px] leading-[38.4px] font-normal text-[#060606]">{work.artist}</p>
          <p className="mt-2 text-sm">{work.title}</p>
          {showPrice && listing && <p className="mt-2 text-sm">{priceLabel(listing)}</p>}
          <WorkControls workId={work.id} />
        </div>
      )}
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] tracking-[0.16em] text-muted uppercase">{label}</dt>
      <dd className="mt-1">{value}</dd>
    </div>
  )
}

function neighborsFor(
  verse: ReturnType<typeof useVerse>,
  work: Work | undefined,
): Work[] {
  if (!work) return []
  if (verse.page.name === "all") return verse.allWorks
  if (verse.page.name === "inventory") return verse.inventoryWorks
  const artist = verse.galleryArtists.find((item) => item.slug === work.artistSlug)
  if (!artist) return [work]
  return withCoverFirst(artist.works, verse.coverIdFor(artist.slug, artist.works))
}
