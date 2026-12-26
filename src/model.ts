import raw from "./data/collection.json"
import { acquiredTime } from "./format"
import type { Artist, CollectionFile, GallerySort, Work } from "./types"

export const collection = raw as unknown as CollectionFile

export const workById = new Map(collection.works.map((work) => [work.id, work]))

function groupArtists(works: Work[]): Artist[] {
  const groups = new Map<string, Artist>()
  for (const work of works) {
    const existing = groups.get(work.artistSlug)
    if (existing) {
      existing.works.push(work)
      existing.recent = Math.max(existing.recent, acquiredTime(work))
    } else {
      groups.set(work.artistSlug, {
        slug: work.artistSlug,
        name: work.artist,
        works: [work],
        recent: acquiredTime(work),
      })
    }
  }
  for (const artist of groups.values()) {
    artist.works.sort((a, b) => acquiredTime(b) - acquiredTime(a))
  }
  return [...groups.values()]
}

export const allArtists = groupArtists(collection.works)

export function defaultFeaturedOrder() {
  const known = new Set(allArtists.map((artist) => artist.slug))
  const head = collection.featured.filter((slug) => known.has(slug))
  const rest = allArtists
    .filter((artist) => !head.includes(artist.slug))
    .sort((a, b) => b.recent - a.recent || a.name.localeCompare(b.name))
    .map((artist) => artist.slug)
  return [...head, ...rest]
}

function hashSlug(seed: number, slug: string) {
  let hash = seed || 1
  for (let index = 0; index < slug.length; index += 1) {
    hash = Math.imul(hash ^ slug.charCodeAt(index), 16777619)
  }
  return hash >>> 0
}

export function orderArtists(list: Artist[], sort: GallerySort, featured: string[], seed: number) {
  const items = [...list]
  if (sort === "alpha") {
    items.sort((a, b) => a.name.localeCompare(b.name))
  } else if (sort === "recent") {
    items.sort((a, b) => b.recent - a.recent || a.name.localeCompare(b.name))
  } else if (sort === "random") {
    items.sort((a, b) => hashSlug(seed, a.slug) - hashSlug(seed, b.slug))
  } else {
    const rank = new Map(featured.map((slug, index) => [slug, index]))
    items.sort((a, b) => {
      const left = rank.get(a.slug) ?? 100000
      const right = rank.get(b.slug) ?? 100000
      if (left !== right) return left - right
      return b.recent - a.recent
    })
  }
  return items
}

export function withCoverFirst(works: Work[], coverId?: string) {
  if (!coverId) return works
  const index = works.findIndex((work) => work.id === coverId)
  if (index <= 0) return works
  return [works[index], ...works.filter((work) => work.id !== coverId)]
}

export function seriesGroups(works: Work[], order?: string[]) {
  const groups = new Map<string, Work[]>()
  for (const work of works) {
    const name = work.series || "Works"
    const list = groups.get(name) ?? []
    list.push(work)
    groups.set(name, list)
  }
  const rank = new Map((order ?? []).map((name, index) => [name, index]))
  return [...groups.entries()]
    .map(([name, items]) => ({
      name,
      works: [...items].sort((a, b) => acquiredTime(b) - acquiredTime(a)),
      recent: Math.max(...items.map((work) => acquiredTime(work))),
    }))
    .sort((a, b) => {
      const left = rank.has(a.name) ? rank.get(a.name)! : 100000 + (order ? 0 : -a.recent)
      const right = rank.has(b.name) ? rank.get(b.name)! : 100000 + (order ? 0 : -b.recent)
      if (left !== right) return left - right
      return a.name.localeCompare(b.name)
    })
}

export function walletKind(work: import("./types").Work): "custodial" | "private" {
  // This export has no per-work wallet. Ethereum and Tezos pieces are the Verse
  // custodial collection; other chains are treated as the private wallet.
  if (work.chain === "ETHEREUM" || work.chain === "TEZOS") return "custodial"
  return "private"
}

export function isListingsHash(hash: string) {
  return /\/listings(?:$|[/?#])/.test(hash)
}

export function parseHash(hash: string): import("./types").Route {
  const path = (hash.replace(/^#/, "") || "/").split("?")[0]
  const raw = path.split("/").filter(Boolean)
  if (raw[0] === "@jamie" || raw[0] === "@Jamie") raw.shift()
  const parts = raw
  if (parts.length === 0 || parts[0] === "gallery") {
    if (parts[1] === "thumbnails") return { name: "gallery", view: "thumbnails" }
    if (parts[1] === "contact") return { name: "gallery", view: "contact" }
    return { name: "gallery", view: "stage" }
  }
  if (parts[0] === "all" || parts[0] === "listings") return { name: "all" }
  if (parts[0] === "thumbnails") return { name: "gallery", view: "thumbnails" }
  if (parts[0] === "contact") return { name: "gallery", view: "contact" }
  if (parts[0] === "activity") return { name: "activity" }
  if (parts[0] === "manage" || parts[0] === "inventory") {
    if (parts[1] === "offers") return { name: "inventory", tab: "offers" }
    if (parts[1] === "activity") return { name: "activity" }
    return { name: "inventory", tab: "works" }
  }
  if (parts[0] === "artist" && parts[1]) {
    return { name: "artist", slug: decodeURIComponent(parts[1]) }
  }
  if (parts[0] === "work" && parts[1]) {
    return { name: "work", id: decodeURIComponent(parts[1]) }
  }
  return { name: "gallery", view: "stage" }
}

export function pathFor(route: import("./types").Route) {
  const base = "/@jamie"
  switch (route.name) {
    case "gallery":
      if (route.view === "thumbnails") return `${base}/thumbnails`
      if (route.view === "contact") return `${base}/contact`
      return base
    case "all":
      return `${base}/all`
    case "activity":
      return `${base}/activity`
    case "inventory":
      return route.tab === "offers" ? `${base}/manage/offers` : `${base}/manage`
    case "artist":
      return `${base}/artist/${encodeURIComponent(route.slug)}`
    case "work":
      return `${base}/work/${encodeURIComponent(route.id)}`
  }
}
