import { useEffect, useRef, useState } from "react"
import { ArtImage } from "../images"
import { workById } from "../model"
import { useVerse } from "../store"
import {
  activityGroup,
  activityLabel,
  chainLabel,
  formatCrypto,
  formatCount,
  formatRelative,
  formatShortDate,
  enteredPrice,
  formatUsd,
  priceLabel,
  pricedListing,
} from "../format"
import { Empty, FilterDrawer, WorkControls, cx } from "./Chrome"
import { placeMenu } from "./VerseChrome"
import type { ActivityEvent, Work } from "../types"

export function ListingsView() {
  const verse = useVerse()
  return (
    <div data-screen="listings" className="keep-clear h-full overflow-auto px-5 py-6 sm:px-8 lg:px-10">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <input
          value={verse.listingsQuery}
          onChange={(event) => verse.setListingsQuery(event.target.value)}
          placeholder="Search listings"
          className="w-full border-b border-line bg-transparent py-1.5 text-sm outline-none sm:w-56"
        />
        <select
          value={verse.listingsSort}
          onChange={(event) => verse.setListingsSort(event.target.value as typeof verse.listingsSort)}
          className="border border-line bg-white px-2 py-1.5 text-sm"
        >
          <option value="price">Lowest price</option>
          <option value="priceDesc">Highest price</option>
          <option value="recent">Recently collected</option>
          <option value="artist">Artist</option>
        </select>
        <button className="border border-line px-3 py-1.5 text-sm" onClick={() => verse.setDrawer("listings")}>
          Filter
        </button>
      </div>
      {verse.listingWorks.length === 0 ? (
        <Empty title="No listings" body="Nothing for sale matches. Prices are set from inventory, on this device." />
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
          {verse.listingWorks.map((work) => {
            const listing = verse.listingOf(work)
            if (!listing) return null
            return (
              <div key={work.id} className="group text-left">
                <div className="relative aspect-square bg-soft">
                  <button className="absolute inset-0" onClick={() => verse.openWork(work.id)} aria-label={`Open ${work.title}`}>
                    <ArtImage
                      image={work.image}
                      animated={work.animated}
                      size={480}
                      alt={`${work.artist}, ${work.title}`}
                      className="absolute inset-0 h-full w-full object-contain p-3"
                    />
                  </button>
                  {verse.asOwner && (
                    <div className="pointer-events-none absolute inset-x-2 bottom-2 z-10 opacity-100 sm:opacity-0 sm:group-hover:pointer-events-auto sm:group-hover:opacity-100">
                      <div className="pointer-events-auto rounded-md bg-white/95 px-2 py-1 shadow-sm">
                        <WorkControls workId={work.id} compact />
                      </div>
                    </div>
                  )}
                </div>
                <div className="font-artist mt-2 text-[15px] leading-[21px] font-medium text-[#060606]">{work.artist}</div>
                <div className="truncate text-[13px] text-muted">{work.title}</div>
                <div className="mt-1 text-[13px]">{priceLabel(listing)}</div>
                {listing.currency !== "USD" && (
                  <div className="text-[12px] text-muted">{formatCrypto(listing.value, listing.currency)}</div>
                )}
                <div className="mt-1 text-[10px] tracking-[0.14em] text-faint uppercase">{chainLabel(work.chain)}</div>
              </div>
            )
          })}
        </div>
      )}
      <FilterDrawer
        open={verse.drawer === "listings"}
        chains={verse.listingChains}
        setChains={verse.setListingChains}
        walletOn={verse.listingsWallet}
        setWalletOn={verse.setListingsWallet}
        onClose={() => verse.setDrawer(null)}
      />
    </div>
  )
}

export function InventoryView() {
  const verse = useVerse()
  if (!verse.asOwner) {
    return (
      <div data-screen="inventory-gate" className="flex h-full items-center justify-center px-6">
        <div className="max-w-md text-center">
          <p className="text-[10px] tracking-[0.18em] text-muted uppercase">Private</p>
          <h1 className="mt-3 font-serif text-5xl">Inventory</h1>
          <button className="mt-6 border border-ink px-4 py-2 text-sm" onClick={() => verse.setAsOwner(true)}>
            View as owner
          </button>
        </div>
      </div>
    )
  }

  return (
    <div data-screen="inventory">
      <div className="shrink-0 px-4 pt-6 md:px-8 lg:px-10">
        <div className="flex gap-5 text-[15px] leading-[21px]">
          <Tab id="works" label="Works" />
          <Tab id="offers" label="Offers" />
        </div>
      </div>
      <div>
        {verse.page.name === "inventory" && verse.page.tab === "offers" && <OffersPanel />}
        {verse.page.name === "inventory" && verse.page.tab === "works" && <WorksPanel />}
      </div>
    </div>
  )
}

function Tab({ id, label }: { id: "works" | "offers"; label: string }) {
  const verse = useVerse()
  const active = verse.page.name === "inventory" && verse.page.tab === id
  return (
    <button className={cx("min-h-10 text-[15px] leading-[21px]", active ? "font-medium text-[#060606]" : "font-normal text-[#9e9e9e]")} onClick={() => verse.go(id === "works" ? "/@jamie/manage" : "/@jamie/manage/offers")}>
      {label}
    </button>
  )
}

const inventoryPill = "inline-flex h-9 items-center rounded-full border border-[#dddddd] bg-white px-4 text-[13px] leading-[18.2px] font-normal text-[#060606]"

function WorksPanel() {
  const verse = useVerse()
  const [visible, setVisible] = useState(48)
  const [selected, setSelected] = useState<string[]>([])
  const [pricing, setPricing] = useState<string | null>(null)
  const [amount, setAmount] = useState("")
  const anchor = useRef<string | null>(null)
  const shown = verse.inventoryWorks

  useEffect(() => {
    setVisible(48)
  }, [verse.inventoryStatus, verse.inventoryQuery, verse.inventorySort, verse.inventoryChains, verse.inventoryWallet])

  function toggle(id: string, shift: boolean) {
    setSelected((current) => {
      if (shift && anchor.current) {
        const ids = shown.map((work) => work.id)
        const start = ids.indexOf(anchor.current)
        const end = ids.indexOf(id)
        if (start >= 0 && end >= 0) {
          const [from, to] = start < end ? [start, end] : [end, start]
          return [...new Set([...current, ...ids.slice(from, to + 1)])]
        }
      }
      anchor.current = id
      return current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    })
  }

  const page = shown.slice(0, visible)
  const selectedWorks = selected.map((id) => workById.get(id)).filter((work): work is Work => Boolean(work))

  function savePrice(id: string) {
    const value = Number(amount)
    if (!(value > 0)) return
    const work = workById.get(id)
    if (!work) return
    verse.commitList([id], pricedListing(work, value, verse.rates))
    setPricing(null)
    setAmount("")
  }

  const anyListed = selectedWorks.some((work) => verse.listingOf(work))
  const anyUnlisted = selectedWorks.some((work) => !verse.listingOf(work))
  const anyHidden = selectedWorks.some((work) => !verse.isInGallery(work.id))
  const anyVisible = selectedWorks.some((work) => verse.isInGallery(work.id))

  return (
    <div data-screen="works" className="px-4 py-4 md:px-8 md:py-6 lg:px-10">
      <div className="flex gap-5 text-[15px] leading-[21px]">
        <StatusTab id="all" label="All" />
        <StatusTab id="listed" label="Listed" />
        <StatusTab id="hidden" label="Hidden" />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input
          value={verse.inventoryQuery}
          onChange={(event) => verse.setInventoryQuery(event.target.value)}
          placeholder="Search inventory"
          className="h-9 min-w-[10rem] flex-1 rounded-full border border-[#dddddd] bg-white px-4 text-[13px] text-[#060606] outline-none placeholder:text-[#9e9e9e] md:max-w-xs"
        />
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <InventorySort />
          <button className={inventoryPill} onClick={() => verse.setDrawer("inventory")}>
            Filter
          </button>
        </div>
      </div>

      {page.length === 0 ? (
        <Empty
          title={verse.inventoryStatus === "hidden" ? "Nothing hidden" : "No works"}
          body={verse.inventoryStatus === "hidden" ? "Nothing is in the hidden folder." : "Nothing in inventory matches."}
        />
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-8 xl:grid-cols-4">
          {page.map((work) => {
            const checked = selected.includes(work.id)
            const listing = verse.listingOf(work)
            const hidden = !verse.isInGallery(work.id)
            return (
              <article key={work.id} className={cx("group text-center", hidden && verse.inventoryStatus === "hidden" && "opacity-60")}>
                <div className="relative aspect-square bg-[#f5f5f5]">
                  <button className="absolute inset-0" onClick={() => verse.openWork(work.id)} aria-label={`Open ${work.title}`}>
                    <ArtImage
                      image={work.image}
                      animated={work.animated}
                      size={320}
                      alt={`${work.artist}, ${work.title}`}
                      className="absolute inset-0 h-full w-full object-contain"
                    />
                  </button>
                  <button
                    type="button"
                    aria-label={`Select ${work.title}`}
                    aria-pressed={checked}
                    className={cx("absolute top-2 left-2 z-10 flex h-10 w-10 items-center justify-center", checked ? "opacity-100" : "opacity-100 md:opacity-0 md:group-hover:opacity-100")}
                    onClick={(event) => toggle(work.id, event.shiftKey)}
                  >
                    <span className={cx("h-6 w-6 rounded border border-[#060606] bg-white", checked && "bg-[#060606]")} />
                  </button>
                  <button
                    aria-label={hidden ? "Show in gallery" : "Hide from gallery"}
                    className="absolute top-2 right-2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#060606]"
                    onClick={() => verse.setInGallery([work.id], hidden)}
                  >
                    <EyeIcon off={hidden} />
                  </button>
                </div>
                <div className="font-artist mt-4 text-[15px] leading-[21px] font-medium text-[#060606]">{work.artist}</div>
                <div className="truncate text-[12px] leading-[16.8px] font-normal text-[#060606] italic">{work.title}</div>
                {hidden && <div className="mt-1 text-[11px] text-[#9e9e9e]">Hidden</div>}
                {verse.inventoryStatus === "hidden" && listing && (
                  <div className="mt-1 text-[11px] text-[rgba(0,0,0,0.6)]">Listed</div>
                )}
                {pricing === work.id ? (
                  <div className="mt-2 flex items-center justify-center gap-2">
                    <input
                      autoFocus
                      inputMode="decimal"
                      value={amount}
                      onChange={(event) => setAmount(event.target.value)}
                      placeholder="0.00"
                      className="h-9 w-20 rounded-full border border-[#dddddd] px-3 text-center text-[13px] outline-none"
                    />
                    <button className={inventoryPill} onClick={() => savePrice(work.id)}>
                      Confirm
                    </button>
                  </div>
                ) : listing ? (
                  <div className="mt-2 flex flex-col items-center gap-2">
                    <div className="text-[12px] leading-[16.8px] font-medium text-[#060606]">{enteredPrice(listing)}</div>
                    <button className={inventoryPill} onClick={() => verse.unlist([work.id])}>
                      Delist
                    </button>
                  </div>
                ) : (
                  <button
                    className={cx(inventoryPill, "mt-2")}
                    onClick={() => {
                      setPricing(work.id)
                      setAmount("")
                    }}
                  >
                    List for sale
                  </button>
                )}
              </article>
            )
          })}
        </div>
      )}
      {visible < shown.length && (
        <button className={cx(inventoryPill, "mt-10")} onClick={() => setVisible((count) => count + 48)}>
          Show more
        </button>
      )}

      {selectedWorks.length > 0 && (
        <div data-screen="selection-bar" className="fixed inset-x-3 bottom-16 z-30 flex flex-wrap items-center justify-center gap-2 rounded-full border border-[#dddddd] bg-white px-3 py-2 md:inset-x-auto md:bottom-6 md:left-1/2 md:-translate-x-1/2">
          <span className="px-2 text-[13px] text-[rgba(0,0,0,0.6)]">{formatCount(selectedWorks.length)} selected</span>
          {anyUnlisted && <button className={inventoryPill} onClick={() => verse.openList(selected)}>List</button>}
          {anyListed && <button className={inventoryPill} onClick={() => verse.unlist(selected)}>Delist</button>}
          {anyVisible && <button className={inventoryPill} onClick={() => verse.setInGallery(selected, false)}>Hide</button>}
          {anyHidden && <button className={inventoryPill} onClick={() => verse.setInGallery(selected, true)}>Unhide</button>}
          <button className="h-9 px-3 text-[13px] text-[#9e9e9e]" onClick={() => setSelected([])}>
            Clear
          </button>
        </div>
      )}

      <FilterDrawer
        open={verse.drawer === "inventory"}
        chains={verse.inventoryChains}
        setChains={verse.setInventoryChains}
        walletOn={verse.inventoryWallet}
        setWalletOn={verse.setInventoryWallet}
        onClose={() => verse.setDrawer(null)}
      />
    </div>
  )
}

function StatusTab({ id, label }: { id: "all" | "listed" | "hidden"; label: string }) {
  const verse = useVerse()
  const active = verse.inventoryStatus === id
  return (
    <button
      className={cx("min-h-10 text-[15px] leading-[21px]", active ? "font-medium text-[#060606]" : "font-normal text-[#9e9e9e]")}
      onClick={() => verse.setInventoryStatus(id)}
    >
      {label}
    </button>
  )
}

function InventorySort() {
  const verse = useVerse()
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const options = [
    ["recent", "Recently transferred"],
    ["artist", "Artist name"],
    ["title", "Title"],
    ["price", "Lowest list price"],
  ] as const
  const label = options.find(([id]) => id === verse.inventorySort)?.[1] ?? "Recently transferred"
  useEffect(() => {
    if (!open || !trigger.current || !menu.current) return
    placeMenu(trigger.current, menu.current)
  }, [open, label])
  return (
    <div className="relative">
      <button ref={trigger} className={inventoryPill} onClick={() => setOpen(!open)}>
        {label}
      </button>
      {open && (
        <div ref={menu} className="z-30 rounded-lg border border-[#dddddd] bg-white py-1">
          {options.map(([id, text]) => (
            <button
              key={id}
              className="flex min-h-12 w-full items-center px-4 text-left text-[13px] hover:bg-[#f7f7f7] md:min-h-10"
              onClick={() => {
                verse.setInventorySort(id)
                setOpen(false)
              }}
            >
              {text}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M1.5 8S4 4 8 4s6.5 4 6.5 4-2.5 4-6.5 4S1.5 8 1.5 8Z" fill="none" stroke="currentColor" />
      <circle cx="8" cy="8" r="1.6" fill="none" stroke="currentColor" />
      {off && <path d="M3 13 13 3" stroke="currentColor" />}
    </svg>
  )
}

export function ActivityPanel() {
  const verse = useVerse()
  const query = verse.galleryQuery.trim().toLowerCase()
  const rows = verse.activity.filter((event) => {
    if (!verse.asOwner && event.workId && !verse.isInGallery(event.workId)) return false
    if (activityGroup(event.type) !== verse.activityFilter) return false
    if (!query) return true
    return `${event.artist} ${event.title} ${event.from ?? ""} ${event.to ?? ""}`.toLowerCase().includes(query)
  })
  return (
    <div data-screen="activity" className="px-4 pt-[26px] pb-16 md:px-8 xl:mx-auto xl:w-full xl:max-w-[1200px] xl:px-0">
      <div className="hidden grid-cols-[178px_374px_146px_188px_187px_minmax(0,1fr)] text-[13px] leading-[18px] font-normal tracking-normal text-[#9e9e9e] xl:grid">
        <span />
        <span>Artwork</span>
        <span>Price</span>
        <span>From</span>
        <span>To</span>
        <span>Time</span>
      </div>
      <div className="mt-6 xl:mt-12">
        {rows.map((event) => (
          <ActivityRow key={event.id} event={event} />
        ))}
      </div>
      {rows.length === 0 && <Empty title="No activity" body="Nothing in this filter yet." />}
    </div>
  )
}

function ActivityRow({ event }: { event: ActivityEvent }) {
  const verse = useVerse()
  const price =
    event.usd != null
      ? formatUsd(event.usd)
      : event.cryptoValue && event.cryptoSymbol
        ? formatCrypto(event.cryptoValue, event.cryptoSymbol)
        : "—"
  const crypto =
    event.usd != null && event.cryptoValue && event.cryptoSymbol && event.cryptoSymbol !== "USD"
      ? formatCrypto(event.cryptoValue, event.cryptoSymbol)
      : null
  return (
    <button
      className="flex w-full items-start gap-3 border-b border-[#eeeeee] py-4 text-left xl:grid xl:min-h-20 xl:grid-cols-[178px_374px_146px_188px_187px_minmax(0,1fr)] xl:items-center xl:gap-0 xl:py-0 xl:text-[14px]"
      onClick={() => event.workId && verse.openWork(event.workId)}
    >
      <span className="hidden items-center gap-2 text-[#060606] xl:flex">
        <SwapIcon />
        {activityLabel(event.type)}
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-3">
        {event.image && (
          <span className="relative h-14 w-14 shrink-0 overflow-hidden bg-[#f5f5f5] xl:h-12 xl:w-12">
            <ArtImage image={event.image} size={80} alt="" className="absolute inset-0 h-full w-full object-cover" />
          </span>
        )}
        <span className="min-w-0">
          <span className="font-artist block truncate text-[15px] leading-[21px] font-normal text-[#060606]">{event.artist}</span>
          <span className="block truncate text-[13px] text-[#060606] xl:text-[12px] xl:text-[#9e9e9e]">{event.title}</span>
          <span className="mt-1 block truncate text-[13px] text-[#060606] xl:hidden">{event.to ?? "—"}</span>
          <span className="block text-[13px] text-[#060606] xl:hidden">{activityLabel(event.type)}</span>
        </span>
      </span>
      <span className="shrink-0 text-right text-[13px] text-[#060606] xl:hidden">
        <span className="block">{price}</span>
        <span className="block text-[#9e9e9e]">{formatRelative(event.at)}</span>
      </span>
      <span className="hidden text-[#060606] xl:block">
        {price}
        {crypto && <span className="block text-[12px] text-[#9e9e9e]">{crypto}</span>}
      </span>
      <span className="hidden text-[#9e9e9e] xl:block">{event.from ?? "—"}</span>
      <span className="hidden text-[#060606] xl:block">{event.to ?? "—"}</span>
      <span className="hidden text-[#9e9e9e] xl:block">{formatRelative(event.at)}</span>
    </button>
  )
}

function SwapIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 7h11l-3-3M17 17H6l3 3" />
    </svg>
  )
}

function OffersPanel() {
  const verse = useVerse()
  if (verse.openOffers.length === 0) {
    return <Empty title="No open offers" body="Offers addressed to Jamie show up here. Accept and decline stay on this device." />
  }
  return (
    <div data-screen="offers" className="px-5 py-6 sm:px-8 lg:px-10">
      <div className="space-y-6">
        {verse.openOffers.map((offer) => {
          const work = workById.get(offer.workId)
          if (!work) return null
          const name = work.artworkTitle && work.artworkTitle !== work.title ? work.artworkTitle : work.title
          return (
            <article key={offer.id} className="grid gap-4 border-b border-line pb-6 sm:grid-cols-[120px_minmax(0,1fr)]">
              <button className="relative aspect-square bg-soft" onClick={() => verse.openWork(work.id)}>
                <ArtImage image={work.image} animated={work.animated} size={240} alt={work.title} className="absolute inset-0 h-full w-full object-cover" />
              </button>
              <div>
                <h2 className="font-serif text-3xl leading-none">{name}</h2>
                <p className="mt-2 text-sm text-muted">
                  <span className="font-artist font-medium">{work.artist}</span>
                  {name !== work.title ? ` · ${work.title}` : ""}
                </p>
                <p className="mt-3 text-sm">
                  {formatUsd(offer.usd)} from {offer.from}
                </p>
                <p className="text-[12px] text-muted">{formatShortDate(offer.at)}</p>
                <div className="mt-4 flex gap-3 text-sm">
                  <button className="border border-ink px-3 py-1.5" onClick={() => verse.resolveOffer(offer.id, "accepted")}>
                    Accept
                  </button>
                  <button className="border border-line px-3 py-1.5 text-muted" onClick={() => verse.resolveOffer(offer.id, "declined")}>
                    Decline
                  </button>
                </div>
                <p className="mt-3 max-w-md text-[12px] leading-relaxed text-muted">
                  Simulated. Accepting does not transfer the work or settle a sale.
                </p>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}

