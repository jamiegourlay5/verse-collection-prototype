export type Listing = {
  usd: number | null
  value: string
  currency: string
}

export type Work = {
  id: string
  artist: string
  artistSlug: string
  series: string
  artworkTitle: string
  title: string
  year: string | null
  chain: string
  standard: string
  edition: number
  acquired: string | null
  image: string
  animated: boolean
  price: Listing | null
}

export type ActivityEvent = {
  id: string
  type: string
  at: string
  usd: number | null
  cryptoValue: string | null
  cryptoSymbol: string | null
  artist: string
  title: string
  image: string | null
  from: string | null
  to: string | null
  workId: string | null
  simulated: boolean
}

export type Offer = {
  id: string
  workId: string
  from: string
  usd: number
  at: string
}

export type CollectionFile = {
  collector: {
    name: string
    username: string
    twitter: string
    followers: number
    wallet: string
    walletLabel: string
  }
  rates: Record<string, number>
  featured: string[]
  defaultCovers: Record<string, string>
  works: Work[]
  activity: ActivityEvent[]
  offers: Offer[]
  fetched: string
}

export type Artist = {
  slug: string
  name: string
  works: Work[]
  recent: number
}

export type GalleryView = "stage" | "thumbnails" | "contact"
export type GallerySort = "featured" | "recent" | "alpha" | "lowest" | "random"
export type AllSort = "recent" | "oldest" | "priceDesc" | "lowest" | "artist" | "minted"
export type InventoryTab = "works" | "activity" | "offers"
export type StatusFilter = "all" | "listed" | "hidden"
export type InventorySort = "recent" | "artist" | "title" | "price"
export type ListingsSort = "price" | "priceDesc" | "artist" | "recent"
export type WorkStatus = "gallery" | "hidden"

export type Route =
  | { name: "gallery"; view: GalleryView }
  | { name: "all" }
  | { name: "activity" }
  | { name: "inventory"; tab: InventoryTab }
  | { name: "artist"; slug: string }
  | { name: "work"; id: string }
