import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { CHAIN_OPTIONS, acquiredTime } from "./format"
import defaultBios from "./data/bios.json"
import {
  allArtists,
  collection,
  defaultFeaturedOrder,
  isListingsHash,
  orderArtists,
  walletKind,
  pathFor,
  parseHash,
  seriesGroups,
  workById,
} from "./model"
import type {
  ActivityEvent,
  AllSort,
  Artist,
  GallerySort,
  InventorySort,
  Listing,
  ListingsSort,
  Route,
  StatusFilter,
  Work,
  WorkStatus,
} from "./types"

const STORAGE_KEY = "verse-collection-prototype-v4"
const ALL_CHAINS = CHAIN_OPTIONS.map((chain) => chain.id)
const DEFAULT_MAT = "#ECECEC"
const bios = defaultBios as Record<string, string>

type Persisted = {
  asOwner?: boolean
  removedFromGallery?: string[]
  hiddenArtists?: string[]
  hiddenSeries?: Record<string, string[]>
  seriesOrder?: Record<string, string[]>
  workOrder?: Record<string, string[]>
  listingOverrides?: Record<string, Listing | null>
  covers?: Record<string, string>
  onView?: Record<string, string>
  liveView?: Record<string, boolean>
  matColor?: Record<string, string>
  bioOverrides?: Record<string, string>
  customOrder?: string[] | null
  galleryTitle?: string
  subheading?: string
  showBios?: boolean
  profileName?: string
  profileBio?: string
  profileAvatar?: string
  profileBanner?: string
  following?: boolean
  offerState?: Record<string, "open" | "accepted" | "declined">
  localActivity?: ActivityEvent[]
  randomSeed?: number
  gallerySort?: GallerySort
}

function loadState(): Persisted {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const data = JSON.parse(raw) as Persisted
    return data && typeof data === "object" ? data : {}
  } catch {
    return {}
  }
}

type VerseContextValue = ReturnType<typeof useVerseState>

const VerseContext = createContext<VerseContextValue | null>(null)

function workIsPublic(
  work: Work,
  hiddenArtists: Set<string>,
  hiddenSeries: Record<string, string[]>,
  removed: Set<string>,
) {
  if (hiddenArtists.has(work.artistSlug)) return false
  if ((hiddenSeries[work.artistSlug] ?? []).includes(work.series)) return false
  return !removed.has(work.id)
}

function visibleRecent(works: Work[]) {
  return works.reduce((max, work) => Math.max(max, acquiredTime(work)), 0)
}

function matchQuery(work: Work, query: string) {
  if (!query) return true
  const haystack = `${work.artist} ${work.title} ${work.artworkTitle} ${work.series}`.toLowerCase()
  return haystack.includes(query)
}

function matchChains(work: Work, chains: string[]) {
  if (chains.length === ALL_CHAINS.length) return true
  return chains.includes(work.chain)
}

export function VerseProvider({ children }: { children: ReactNode }) {
  const value = useVerseState()
  return <VerseContext.Provider value={value}>{children}</VerseContext.Provider>
}

export function useVerse() {
  const value = useContext(VerseContext)
  if (!value) throw new Error("useVerse must be used within VerseProvider")
  return value
}

function useVerseState() {
  const saved = useState(loadState)[0]
  const [asOwner, setAsOwnerState] = useState(Boolean(saved.asOwner))
  const [removedFromGallery, setRemovedFromGallery] = useState<string[]>(
    Array.isArray(saved.removedFromGallery) ? saved.removedFromGallery : [],
  )
  const [hiddenArtists, setHiddenArtists] = useState<string[]>(
    Array.isArray(saved.hiddenArtists) ? saved.hiddenArtists : [],
  )
  const [hiddenSeries, setHiddenSeries] = useState<Record<string, string[]>>(
    saved.hiddenSeries && typeof saved.hiddenSeries === "object" ? saved.hiddenSeries : {},
  )
  const [seriesOrder, setSeriesOrder] = useState<Record<string, string[]>>(
    saved.seriesOrder && typeof saved.seriesOrder === "object" ? saved.seriesOrder : {},
  )
  const [workOrder, setWorkOrder] = useState<Record<string, string[]>>(
    saved.workOrder && typeof saved.workOrder === "object" ? saved.workOrder : {},
  )
  const [onView, setOnView] = useState<Record<string, string>>(
    saved.onView && typeof saved.onView === "object" ? saved.onView : {},
  )
  const [liveView, setLiveViewState] = useState<Record<string, boolean>>(
    saved.liveView && typeof saved.liveView === "object" ? saved.liveView : {},
  )
  const [matColor, setMatColorState] = useState<Record<string, string>>(
    saved.matColor && typeof saved.matColor === "object" ? saved.matColor : {},
  )
  const [bioOverrides, setBioOverrides] = useState<Record<string, string>>(
    saved.bioOverrides && typeof saved.bioOverrides === "object" ? saved.bioOverrides : {},
  )
  const [subheading, setSubheading] = useState(saved.subheading ?? "")
  const [showBios, setShowBios] = useState(saved.showBios ?? true)
  const [profileName, setProfileName] = useState(saved.profileName || collection.collector.name)
  const [profileBio, setProfileBio] = useState(saved.profileBio ?? "")
  const [profileAvatar, setProfileAvatar] = useState(saved.profileAvatar ?? "")
  const [profileBanner, setProfileBanner] = useState(saved.profileBanner ?? "")
  const [following, setFollowing] = useState(Boolean(saved.following))
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [chromeHidden, setChromeHidden] = useState(false)
  const [editProfileOpen, setEditProfileOpen] = useState(false)
  const [accountMenu, setAccountMenu] = useState(false)
  const [profileMenu, setProfileMenu] = useState(false)
  const [listingOverrides, setListingOverrides] = useState<Record<string, Listing | null>>(
    saved.listingOverrides && typeof saved.listingOverrides === "object" ? saved.listingOverrides : {},
  )
  const [covers, setCovers] = useState<Record<string, string>>(
    saved.covers && typeof saved.covers === "object" ? saved.covers : {},
  )
  const [customOrder, setCustomOrder] = useState<string[] | null>(
    Array.isArray(saved.customOrder) ? saved.customOrder : null,
  )
  const [galleryTitle, setGalleryTitle] = useState(saved.galleryTitle || collection.collector.name)
  const [offerState, setOfferState] = useState<Record<string, "open" | "accepted" | "declined">>(
    saved.offerState && typeof saved.offerState === "object" ? saved.offerState : {},
  )
  const [localActivity, setLocalActivity] = useState<ActivityEvent[]>(
    Array.isArray(saved.localActivity) ? saved.localActivity : [],
  )
  const [randomSeed, setRandomSeed] = useState(saved.randomSeed || 1)
  const openedOnListings = isListingsHash(window.location.hash)
  const storedSort = saved.gallerySort === "random" || saved.gallerySort === "lowest" ? "featured" : saved.gallerySort
  const [gallerySort, setGallerySortState] = useState<GallerySort>(storedSort || "featured")
  const [galleryQuery, setGalleryQuery] = useState("")
  const [allSort, setAllSort] = useState<AllSort>(openedOnListings ? "lowest" : "recent")
  const [listedOnly, setListedOnly] = useState(false)
  const [allQuery, setAllQuery] = useState("")
  const [allArtist, setAllArtist] = useState("all")
  const [gridChains, setGridChains] = useState<string[]>([])
  const [activityFilter, setActivityFilter] = useState("mint")
  const [gridWallets, setGridWallets] = useState<Array<"custodial" | "private">>([])
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))
  const [background, setBackground] = useState<Route>({ name: "gallery", view: "stage" })
  const [listDraft, setListDraft] = useState<string[] | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [drawer, setDrawer] = useState<null | "listings" | "inventory">(null)
  const [inventoryQuery, setInventoryQuery] = useState("")
  const [inventoryStatus, setInventoryStatus] = useState<StatusFilter>("all")
  const [inventorySort, setInventorySort] = useState<InventorySort>("recent")
  const [inventoryChains, setInventoryChains] = useState<string[]>(ALL_CHAINS)
  const [inventoryWallet, setInventoryWallet] = useState(true)
  const [listingsQuery, setListingsQuery] = useState("")
  const [listingsSort, setListingsSort] = useState<ListingsSort>("price")
  const [listingChains, setListingChains] = useState<string[]>(ALL_CHAINS)
  const [listingsWallet, setListingsWallet] = useState(true)

  useEffect(() => {
    function redirectListings() {
      if (!isListingsHash(window.location.hash)) return false
      setAllSort("lowest")
      window.location.replace(window.location.hash.replace("/listings", "/all"))
      return true
    }
    const onHash = () => {
      if (redirectListings()) return
      setRoute(parseHash(window.location.hash))
      setProfileMenu(false)
      setAccountMenu(false)
    }
    redirectListings()
    window.addEventListener("hashchange", onHash)
    return () => window.removeEventListener("hashchange", onHash)
  }, [])

  useEffect(() => {
    const payload: Persisted = {
      asOwner,
      removedFromGallery,
      hiddenArtists,
      hiddenSeries,
      seriesOrder,
      workOrder,
      listingOverrides,
      covers,
      onView,
      liveView,
      matColor,
      bioOverrides,
      customOrder,
      galleryTitle,
      subheading,
      showBios,
      profileName,
      profileBio,
      profileAvatar,
      profileBanner,
      following,
      offerState,
      localActivity,
      randomSeed,
      gallerySort,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  }, [
    asOwner,
    removedFromGallery,
    hiddenArtists,
    hiddenSeries,
    seriesOrder,
    workOrder,
    listingOverrides,
    covers,
    onView,
    liveView,
    matColor,
    bioOverrides,
    customOrder,
    galleryTitle,
    subheading,
    showBios,
    profileName,
    profileBio,
    profileAvatar,
    profileBanner,
    following,
    offerState,
    localActivity,
    randomSeed,
    gallerySort,
  ])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2800)
    return () => window.clearTimeout(timer)
  }, [toast])

  const removedSet = useMemo(() => new Set(removedFromGallery), [removedFromGallery])
  const hiddenArtistSet = useMemo(() => new Set(hiddenArtists), [hiddenArtists])
  const baseOrder = useMemo(() => defaultFeaturedOrder(), [])
  const featuredOrder = customOrder ?? baseOrder

  function notify(message: string) {
    setToast(message)
  }

  function seriesHidden(work: Work) {
    return (hiddenSeries[work.artistSlug] ?? []).includes(work.series)
  }

  function isInGallery(id: string) {
    const work = workById.get(id)
    if (!work) return false
    if (hiddenArtistSet.has(work.artistSlug)) return false
    if (seriesHidden(work)) return false
    return !removedSet.has(id)
  }

  function listingOf(work: Work): Listing | null {
    if (Object.prototype.hasOwnProperty.call(listingOverrides, work.id)) {
      return listingOverrides[work.id]
    }
    return work.price
  }

  function statusOf(work: Work): WorkStatus {
    return isInGallery(work.id) ? "gallery" : "hidden"
  }

  function coverIdFor(slug: string, works: Work[]) {
    const preferred = covers[slug] || collection.defaultCovers[slug]
    if (preferred && works.some((work) => work.id === preferred)) return preferred
    return works[0]?.id
  }

  function onViewId(slug: string, works: Work[]) {
    const preferred = onView[slug]
    if (preferred && works.some((work) => work.id === preferred)) return preferred
    return coverIdFor(slug, works)
  }

  const galleryArtists = useMemo(() => {
    const query = galleryQuery.trim().toLowerCase()
    let list: Artist[] = allArtists
      .map((artist) => {
        const works = artist.works.filter((work) => asOwner || workIsPublic(work, hiddenArtistSet, hiddenSeries, removedSet))
        return { ...artist, works, recent: visibleRecent(works) }
      })
      .filter((artist) => artist.works.length > 0 && !hiddenArtistSet.has(artist.slug))
    if (query) {
      list = list
        .map((artist) => {
          if (artist.name.toLowerCase().includes(query)) return artist
          const works = artist.works.filter((work) => matchQuery(work, query))
          return { ...artist, works, recent: visibleRecent(works) }
        })
        .filter((artist) => artist.works.length > 0)
    }
    return orderArtists(list, "featured", featuredOrder, randomSeed)
  }, [asOwner, galleryQuery, gallerySort, featuredOrder, randomSeed, removedSet, hiddenArtistSet, hiddenSeries])

  const onViewCount = useMemo(() => {
    return collection.works.filter((work) => {
      if (hiddenArtistSet.has(work.artistSlug)) return false
      if ((hiddenSeries[work.artistSlug] ?? []).includes(work.series)) return false
      return !removedSet.has(work.id)
    }).length
  }, [hiddenArtistSet, hiddenSeries, removedSet])

  const listingWorks = useMemo(() => {
    const query = listingsQuery.trim().toLowerCase()
    const list = collection.works.filter((work) => {
      const listing = Object.prototype.hasOwnProperty.call(listingOverrides, work.id)
        ? listingOverrides[work.id]
        : work.price
      if (!listing) return false
      if (!listingsWallet) return false
      if (!matchChains(work, listingChains)) return false
      return matchQuery(work, query)
    })
    list.sort((a, b) => {
      if (listingsSort === "artist") return a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title)
      if (listingsSort === "recent") return acquiredTime(b) - acquiredTime(a)
      const left = listingOverrides[a.id] === undefined ? a.price : listingOverrides[a.id]
      const right = listingOverrides[b.id] === undefined ? b.price : listingOverrides[b.id]
      const av = left?.usd ?? Number.POSITIVE_INFINITY
      const bv = right?.usd ?? Number.POSITIVE_INFINITY
      return listingsSort === "priceDesc" ? bv - av : av - bv
    })
    return list
  }, [listingOverrides, listingsQuery, listingsSort, listingChains, listingsWallet])

  const inventoryBase = useMemo(() => {
    const query = inventoryQuery.trim().toLowerCase()
    return collection.works.filter((work) => {
      if (!inventoryWallet) return false
      if (!matchChains(work, inventoryChains)) return false
      return matchQuery(work, query)
    })
  }, [inventoryQuery, inventoryChains, inventoryWallet])

  const inventoryCounts = useMemo(() => {
    let hidden = 0
    let listed = 0
    for (const work of inventoryBase) {
      const shown = !hiddenArtistSet.has(work.artistSlug) && !(hiddenSeries[work.artistSlug] ?? []).includes(work.series) && !removedSet.has(work.id)
      const listing = Object.prototype.hasOwnProperty.call(listingOverrides, work.id) ? listingOverrides[work.id] : work.price
      if (!shown) hidden += 1
      if (listing) listed += 1
    }
    return { all: inventoryBase.length, listed, hidden }
  }, [inventoryBase, removedSet, hiddenArtistSet, hiddenSeries, listingOverrides])

  const inventoryWorks = useMemo(() => {
    const list = inventoryBase.filter((work) => {
      const shown = !hiddenArtistSet.has(work.artistSlug) && !(hiddenSeries[work.artistSlug] ?? []).includes(work.series) && !removedSet.has(work.id)
      const listing = Object.prototype.hasOwnProperty.call(listingOverrides, work.id)
        ? listingOverrides[work.id]
        : work.price
      if (inventoryStatus === "hidden") return !shown
      if (inventoryStatus === "listed") return Boolean(listing)
      return true
    })
    list.sort((a, b) => {
      if (inventorySort === "artist") return a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title)
      if (inventorySort === "title") return a.title.localeCompare(b.title)
      if (inventorySort === "price") {
        const left = (Object.prototype.hasOwnProperty.call(listingOverrides, a.id) ? listingOverrides[a.id] : a.price)?.usd
        const right = (Object.prototype.hasOwnProperty.call(listingOverrides, b.id) ? listingOverrides[b.id] : b.price)?.usd
        if (left == null && right == null) return 0
        if (left == null) return 1
        if (right == null) return -1
        return left - right
      }
      return acquiredTime(b) - acquiredTime(a)
    })
    return list
  }, [inventoryBase, inventoryStatus, inventorySort, removedSet, hiddenArtistSet, hiddenSeries, listingOverrides])

  const activity = useMemo(() => {
    return [...localActivity, ...collection.activity].sort(
      (a, b) => Date.parse(b.at) - Date.parse(a.at),
    )
  }, [localActivity])

  const openOffers = useMemo(
    () => collection.offers.filter((offer) => (offerState[offer.id] ?? "open") === "open"),
    [offerState],
  )

  const listedPrice = (work: Work) => {
    const listing = Object.prototype.hasOwnProperty.call(listingOverrides, work.id) ? listingOverrides[work.id] : work.price
    if (!listing) return null
    return listing.usd ?? Number.POSITIVE_INFINITY
  }

  const listedCount = useMemo(() => {
    const needle = allQuery.trim().toLowerCase()
    return collection.works.filter((work) => {
      if (allArtist !== "all" && work.artistSlug !== allArtist) return false
      if (!matchQuery(work, needle)) return false
      return listedPrice(work) != null
    }).length
  }, [allArtist, allQuery, listingOverrides])

  const allWorks = useMemo(() => {
    const needle = allQuery.trim().toLowerCase()
    const collected = (work: Work) => {
      const time = acquiredTime(work)
      return time > 0 ? time : null
    }
    const list = collection.works.filter((work) => {
      if (!asOwner && !workIsPublic(work, hiddenArtistSet, hiddenSeries, removedSet)) return false
      if (allArtist !== "all" && work.artistSlug !== allArtist) return false
      if (gridChains.length > 0 && !gridChains.includes(work.chain)) return false
      if (gridWallets.length > 0 && !gridWallets.includes(walletKind(work))) return false
      return matchQuery(work, needle)
    })
    const byNumber = (left: number | null, right: number | null, direction: 1 | -1) => {
      if (left == null && right == null) return 0
      if (left == null) return 1
      if (right == null) return -1
      return (left - right) * direction
    }
    list.sort((a, b) => {
      if (allSort === "artist") return a.artist.localeCompare(b.artist, "en-GB") || a.title.localeCompare(b.title, "en-GB")
      if (allSort === "lowest") return byNumber(listedPrice(a), listedPrice(b), 1) || a.title.localeCompare(b.title, "en-GB")
      return byNumber(collected(a), collected(b), -1) || a.title.localeCompare(b.title, "en-GB")
    })
    return list
  }, [allArtist, allQuery, allSort, asOwner, gridChains, gridWallets, hiddenArtistSet, hiddenSeries, listingOverrides, removedSet])

  const page = route.name === "work" ? background : route

  function go(path: string) {
    setProfileMenu(false)
    setAccountMenu(false)
    let next = path.startsWith("/") ? path : `/${path}`
    if (next.includes("/listings")) {
      setAllSort("lowest")
      next = next.replace("/listings", "/all")
    }
    const current = window.location.hash
    if (current === `#${next}` || (next === "/" && (current === "" || current === "#" || current === "#/"))) {
      setRoute(parseHash(current))
      return
    }
    window.location.hash = next
  }

  function openWork(id: string) {
    if (route.name !== "work") setBackground(route)
    go(`/work/${encodeURIComponent(id)}`)
  }

  function closeWork() {
    go(pathFor(background))
  }

  function setGallerySort(sort: GallerySort) {
    setGallerySortState(sort)
    if (sort === "lowest") {
      setAllSort("lowest")
      const hash = window.location.hash
      if (!hash.includes("/all") && !hash.includes("/listings")) go("/@jamie/all")
    }
  }

  function pushActivity(events: ActivityEvent[]) {
    setLocalActivity((current) => [...events, ...current])
  }

  function eventFor(work: Work, type: string, listing?: Listing | null): ActivityEvent {
    return {
      id: `local-${crypto.randomUUID()}`,
      type,
      at: new Date().toISOString(),
      usd: listing?.usd ?? null,
      cryptoValue: listing && listing.currency !== "USD" ? listing.value : null,
      cryptoSymbol: listing && listing.currency !== "USD" ? listing.currency : null,
      artist: work.artist,
      title: work.title,
      image: work.image,
      from: collection.collector.name,
      to: null,
      workId: work.id,
      simulated: true,
    }
  }

  function worksOf(slug: string) {
    return allArtists.find((artist) => artist.slug === slug)?.works ?? []
  }

  function setInGallery(ids: string[], on: boolean) {
    const selected = new Set(ids)
    if (!on) {
      setRemovedFromGallery((current) => [...new Set([...current, ...ids])])
      return
    }
    const slugs = new Set(ids.map((id) => workById.get(id)?.artistSlug).filter((slug): slug is string => Boolean(slug)))
    setRemovedFromGallery((current) => {
      const next = new Set(current)
      for (const id of ids) next.delete(id)
      for (const slug of slugs) {
        if (!hiddenArtistSet.has(slug)) continue
        for (const work of worksOf(slug)) {
          if (!selected.has(work.id)) next.add(work.id)
        }
      }
      for (const id of ids) {
        const work = workById.get(id)
        if (!work || !(hiddenSeries[work.artistSlug] ?? []).includes(work.series)) continue
        for (const sibling of worksOf(work.artistSlug)) {
          if (sibling.series === work.series && !selected.has(sibling.id)) next.add(sibling.id)
        }
      }
      return [...next]
    })
    setHiddenArtists((current) => current.filter((slug) => !slugs.has(slug)))
    setHiddenSeries((current) => {
      const next: Record<string, string[]> = { ...current }
      for (const id of ids) {
        const work = workById.get(id)
        if (!work) continue
        next[work.artistSlug] = (next[work.artistSlug] ?? []).filter((name) => name !== work.series)
      }
      return next
    })
  }

  function setArtistHidden(slug: string, hidden: boolean) {
    setHiddenArtists((current) => {
      const next = new Set(current)
      if (hidden) next.add(slug)
      else next.delete(slug)
      return [...next]
    })
  }

  function setSeriesHidden(slug: string, series: string, hidden: boolean) {
    setHiddenSeries((current) => {
      const list = new Set(current[slug] ?? [])
      if (hidden) list.add(series)
      else list.delete(series)
      return { ...current, [slug]: [...list] }
    })
  }

  function reorderArtists(fromSlug: string, toSlug: string) {
    if (fromSlug === toSlug) return
    const current = [...featuredOrder]
    const from = current.indexOf(fromSlug)
    const to = current.indexOf(toSlug)
    if (from < 0 || to < 0) return
    const [item] = current.splice(from, 1)
    current.splice(to, 0, item)
    setCustomOrder(current)
    setGallerySortState("featured")
  }

  function resetFeaturedOrder() {
    setCustomOrder(null)
    setGallerySortState("featured")
  }

  function orderedSeries(slug: string) {
    const names = seriesGroups(worksOf(slug)).map((group) => group.name)
    const custom = seriesOrder[slug] ?? []
    const known = new Set(names)
    return [...custom.filter((name) => known.has(name)), ...names.filter((name) => !custom.includes(name))]
  }

  function reorderSeries(slug: string, fromName: string, toName: string) {
    if (fromName === toName) return
    const current = [...orderedSeries(slug)]
    const from = current.indexOf(fromName)
    const to = current.indexOf(toName)
    if (from < 0 || to < 0) return
    const [item] = current.splice(from, 1)
    current.splice(to, 0, item)
    setSeriesOrder((existing) => ({ ...existing, [slug]: current }))
  }

  function unlist(ids: string[]) {
    const works = ids
      .map((id) => workById.get(id))
      .filter((work): work is Work => Boolean(work && listingOf(work)))
    if (works.length === 0) return
    setListingOverrides((current) => {
      const next = { ...current }
      for (const work of works) next[work.id] = null
      return next
    })
    pushActivity(works.map((work) => eventFor(work, "SM_DELISTED")))
  }

  function commitList(ids: string[], listing: Listing) {
    setListingOverrides((current) => {
      const next = { ...current }
      for (const id of ids) next[id] = listing
      return next
    })
    const events = ids
      .map((id) => workById.get(id))
      .filter((work): work is Work => Boolean(work))
      .map((work) => eventFor(work, "SM_LISTED", listing))
    pushActivity(events)
    setListDraft(null)
  }

  function resolveOffer(id: string, decision: "accepted" | "declined") {
    setOfferState((current) => ({ ...current, [id]: decision }))
    const offer = collection.offers.find((item) => item.id === id)
    const work = offer ? workById.get(offer.workId) : undefined
    if (offer && work) {
      pushActivity([
        {
          ...eventFor(work, decision === "accepted" ? "OFFER_ACCEPTED" : "OFFER_DECLINED"),
          usd: offer.usd,
          from: offer.from,
          to: collection.collector.name,
        },
      ])
    }
    notify(
      decision === "accepted"
        ? "Marked accepted on this device. The work was not transferred."
        : "Offer declined on this device.",
    )
  }

  function setCover(slug: string, workId: string) {
    setCovers((current) => ({ ...current, [slug]: workId }))
    const work = workById.get(workId)
    notify(work ? `Cover set to ${work.title}.` : "Cover updated.")
  }

  function moveArtist(slug: string, direction: -1 | 1) {
    const current = [...featuredOrder]
    const visible = current.filter((item) => {
      const artist = allArtists.find((entry) => entry.slug === item)
      return artist?.works.some((work) => !removedSet.has(work.id))
    })
    const index = visible.indexOf(slug)
    const target = index + direction
    if (index < 0 || target < 0 || target >= visible.length) return
    const from = current.indexOf(visible[index])
    const to = current.indexOf(visible[target])
    const next = [...current]
    const swapped = next[from]
    next[from] = next[to]
    next[to] = swapped
    setCustomOrder(next)
    setGallerySortState("featured")
  }

  async function shareGallery() {
    const url = `${window.location.origin}${window.location.pathname}#/`
    try {
      await navigator.clipboard.writeText(url)
      notify("Gallery link copied.")
    } catch {
      notify(url)
    }
  }

  function resetPrototype() {
    localStorage.removeItem(STORAGE_KEY)
    setRemovedFromGallery([])
    setHiddenArtists([])
    setHiddenSeries({})
    setSeriesOrder({})
    setWorkOrder({})
    setListingOverrides({})
    setCovers({})
    setOnView({})
    setLiveViewState({})
    setMatColorState({})
    setBioOverrides({})
    setCustomOrder(null)
    setGalleryTitle(collection.collector.name)
    setSubheading("")
    setShowBios(true)
    setProfileName(collection.collector.name)
    setProfileBio("")
    setProfileAvatar("")
    setProfileBanner("")
    setFollowing(false)
    setOfferState({})
    setLocalActivity([])
    setRandomSeed(1)
    setGallerySortState("featured")
    notify("Prototype reset to the public collection.")
  }

  function chooseOwner(value: boolean) {
    setAsOwnerState(value)
    setAccountMenu(false)
    setProfileMenu(false)
    if (!value) {
      setSidebarOpen(false)
      setEditProfileOpen(false)
      if (route.name === "inventory") go("/@jamie")
    }
  }

  return {
    collector: collection.collector,
    rates: collection.rates,
    asOwner,
    setAsOwner: chooseOwner,
    sidebarOpen,
    setSidebarOpen,
    chromeHidden,
    setChromeHidden,
    route,
    page,
    go,
    openWork,
    closeWork,
    galleryQuery,
    setGalleryQuery,
    gallerySort,
    setGallerySort,
    galleryArtists,
    allSort,
    setAllSort,
    listedOnly,
    setListedOnly,
    allQuery,
    setAllQuery,
    allArtist,
    setAllArtist,
    gridChains,
    setGridChains,
    activityFilter,
    setActivityFilter,
    gridWallets,
    setGridWallets,
    allWorks,
    listedCount,
    offerFor: (workId: string) => openOffers.find((offer) => offer.workId === workId) ?? null,
    galleryTitle,
    setGalleryTitle,
    subheading,
    setSubheading,
    showBios,
    setShowBios,
    profileName,
    setProfileName,
    profileBio,
    setProfileBio,
    profileAvatar,
    setProfileAvatar,
    profileBanner,
    setProfileBanner,
    following,
    setFollowing,
    editProfileOpen,
    setEditProfileOpen,
    accountMenu,
    setAccountMenu,
    profileMenu,
    setProfileMenu,
    onViewCount,
    hiddenCount: collection.works.length - onViewCount,
    totalCount: collection.works.length,
    isInGallery,
    listingOf,
    statusOf,
    coverIdFor,
    setInGallery,
    unlist,
    openList: (ids: string[]) => setListDraft(ids),
    listDraft,
    closeList: () => setListDraft(null),
    commitList,
    listingWorks,
    listingsQuery,
    setListingsQuery,
    listingsSort,
    setListingsSort,
    listingChains,
    setListingChains,
    listingsWallet,
    setListingsWallet,
    inventoryWorks,
    inventoryCounts,
    inventoryQuery,
    setInventoryQuery,
    inventoryStatus,
    setInventoryStatus,
    inventorySort,
    setInventorySort,
    inventoryChains,
    setInventoryChains,
    inventoryWallet,
    setInventoryWallet,
    drawer,
    setDrawer,
    activity,
    openOffers,
    offerState,
    resolveOffer,
    setCover,
    setOnViewWork: (slug: string, workId: string) => setOnView((current) => ({ ...current, [slug]: workId })),
    onViewId,
    liveViewOn: (slug: string) => liveView[slug] !== false,
    setLiveView: (slug: string, on: boolean) => setLiveViewState((current) => ({ ...current, [slug]: on })),
    matColorFor: (slug: string) => matColor[slug] || DEFAULT_MAT,
    setMatColor: (slug: string, color: string) => setMatColorState((current) => ({ ...current, [slug]: color })),
    bioFor: (slug: string) => (slug in bioOverrides ? bioOverrides[slug] : bios[slug] || ""),
    defaultBio: (slug: string) => bios[slug] || "",
    setBio: (slug: string, value: string) => setBioOverrides((current) => ({ ...current, [slug]: value })),
    artistHidden: (slug: string) => hiddenArtistSet.has(slug),
    setArtistHidden,
    seriesIsHidden: (slug: string, series: string) => (hiddenSeries[slug] ?? []).includes(series),
    setSeriesHidden,
    orderedSeries,
    reorderSeries,
    workOrderFor: (slug: string) => (Array.isArray(workOrder[slug]) ? workOrder[slug] : null),
    reorderWorks: (slug: string, fromId: string, toId: string, displayedIds: string[]) => {
      if (fromId === toId) return
      setWorkOrder((current) => {
        const base = current[slug]?.length ? [...current[slug]] : [...displayedIds]
        const from = base.indexOf(fromId)
        const to = base.indexOf(toId)
        if (from < 0 || to < 0) return current
        const next = [...base]
        const [item] = next.splice(from, 1)
        next.splice(to, 0, item)
        return { ...current, [slug]: next }
      })
    },
    moveArtist,
    reorderArtists,
    resetFeaturedOrder,
    featuredOrder,
    worksForArtist: worksOf,
    shareGallery,
    resetPrototype,
    toast,
    notify,
  }
}
