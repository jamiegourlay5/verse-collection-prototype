import { useEffect, useRef, useState } from "react"
import { CHAIN_OPTIONS, currenciesFor, formatUsd, priceLabel, pricedListing } from "../format"
import { workById } from "../model"
import { useVerse } from "../store"

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ")
}

export function Header() {
  const verse = useVerse()
  const galleryMode = verse.page.name === "gallery" || verse.page.name === "artist"
  const view = verse.page.name === "gallery" ? verse.page.view : null
  const [menu, setMenu] = useState<"sort" | "role" | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const rootRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!menu) return
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setMenu(null)
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenu(null)
    }
    window.addEventListener("mousedown", onPointer)
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("mousedown", onPointer)
      window.removeEventListener("keydown", onKey)
    }
  }, [menu])

  const sortLabel = {
    featured: "Featured",
    recent: "Recently transferred",
    alpha: "Artist name",
    lowest: "Lowest list price",
    random: "Featured",
  }[verse.gallerySort]

  return (
    <header ref={rootRef} className="shrink-0 bg-white">
      <div className="grid h-14 grid-cols-[1fr_auto] items-center gap-3 px-4 lg:grid-cols-[1fr_auto_1fr] lg:px-7">
        <div className="flex min-w-0 items-center gap-4 overflow-x-auto sm:gap-6">
          <button
            className="shrink-0 text-[11px] tracking-[0.22em] uppercase"
            onClick={() => verse.go("/")}
          >
            {verse.galleryTitle}
            {verse.subheading && (
              <span className="hidden text-[12px] font-normal tracking-normal text-muted normal-case lg:inline">{verse.subheading}</span>
            )}
          </button>
          <nav className="flex items-center gap-4 text-[13px]">
            <button
              className={cx("hidden sm:inline", galleryMode ? "text-ink" : "text-muted hover:text-ink")}
              onClick={() => verse.go("/")}
            >
              Gallery
            </button>
            <button
              className={cx("hover:text-ink", verse.page.name === "all" ? "text-ink" : "text-muted")}
              onClick={() => verse.go("/@jamie/all")}
            >
              All works
            </button>
            {verse.asOwner && (
              <button
                className={cx(
                  "hover:text-ink",
                  verse.page.name === "inventory" ? "text-ink" : "text-muted",
                )}
                onClick={() => verse.go("/inventory")}
              >
                Inventory
              </button>
            )}
          </nav>
        </div>

        <div className="relative hidden justify-self-center lg:block">
          {verse.page.name === "gallery" && (
            <button
              className="text-[11px] tracking-[0.18em] uppercase text-ink"
              onClick={() => setMenu(menu === "sort" ? null : "sort")}
              aria-expanded={menu === "sort"}
            >
              {sortLabel}
              <span className="ml-1 text-faint">▾</span>
            </button>
          )}
          {menu === "sort" && verse.page.name === "gallery" && (
            <SortMenu
              value={verse.gallerySort}
              onChange={(sort) => {
                verse.setGallerySort(sort)
                setMenu(null)
              }}
            />
          )}
        </div>

        <div className="flex items-center justify-end gap-3 sm:gap-4">
          {verse.page.name === "gallery" && (
            <div className="hidden items-center gap-3 lg:flex">
              {searchOpen ? (
                <input
                  autoFocus
                  value={verse.galleryQuery}
                  onChange={(event) => verse.setGalleryQuery(event.target.value)}
                  placeholder="Artist or work"
                  className="w-36 border-b border-line bg-transparent pb-0.5 text-[13px] outline-none placeholder:text-faint"
                />
              ) : (
                <IconButton label="Search the gallery" onClick={() => setSearchOpen(true)}>
                  <SearchIcon />
                </IconButton>
              )}
              <ViewIcons view={view} onView={(next) => verse.go(next === "stage" ? "/" : `/${next}`)} />
              <IconButton
                label="Full screen"
                onClick={() => {
                  if (!document.fullscreenElement) void document.documentElement.requestFullscreen()
                  else void document.exitFullscreen()
                }}
              >
                <FullIcon />
              </IconButton>
            </div>
          )}
          {(verse.page.name === "gallery" || verse.page.name === "artist") && verse.asOwner && (
            <button className="text-[12px] text-muted hover:text-ink" onClick={() => verse.setSidebarOpen(!verse.sidebarOpen)}>
              Customise
            </button>
          )}
          <div className="relative flex flex-col items-end leading-none">
            <span className="text-[9px] tracking-[0.16em] text-faint uppercase">Prototype</span>
            <button
              data-testid="view-as"
              className="mt-1 text-[12px] text-muted hover:text-ink"
              onClick={() => setMenu(menu === "role" ? null : "role")}
            >
              View as {verse.asOwner ? "owner" : "visitor"}
              <span className="ml-1 text-faint">▾</span>
            </button>
            {menu === "role" && (
              <div className="absolute top-full right-0 z-40 mt-2 w-64 border border-line bg-white p-2 shadow-sm">
                <p className="px-2 py-1 text-[11px] text-muted">
                  {verse.collector.name} · {verse.collector.followers} followers · @{verse.collector.twitter}
                </p>
                <RoleOption
                  active={!verse.asOwner}
                  title="Visitor"
                  detail="The public gallery and collection."
                  onClick={() => {
                    verse.setAsOwner(false)
                    setMenu(null)
                    if (verse.page.name === "inventory") verse.go("/")
                  }}
                />
                <RoleOption
                  active={verse.asOwner}
                  title="Owner"
                  detail="Inventory, prices, and curation. Saved only in this browser."
                  onClick={() => {
                    verse.setAsOwner(true)
                    setMenu(null)
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {verse.page.name === "gallery" && (
        <div className="flex items-center justify-between px-4 pb-2 lg:hidden">
          <button className="text-[11px] tracking-[0.18em] uppercase" onClick={() => setMenu(menu === "sort" ? null : "sort")}>
            {sortLabel} <span className="text-faint">▾</span>
          </button>
          <input
            value={verse.galleryQuery}
            onChange={(event) => verse.setGalleryQuery(event.target.value)}
            placeholder="Search"
            aria-label="Search the gallery"
            className="w-28 border-b border-line bg-transparent pb-0.5 text-[13px] outline-none placeholder:text-faint"
          />
          <div className="flex items-center gap-3">
            <ViewIcons view={view} onView={(next) => verse.go(next === "stage" ? "/" : `/${next}`)} />
          </div>
        </div>
      )}
    </header>
  )
}

function RoleOption({
  active,
  title,
  detail,
  onClick,
}: {
  active: boolean
  title: string
  detail: string
  onClick: () => void
}) {
  return (
    <button className="block w-full px-2 py-2 text-left hover:bg-soft" onClick={onClick}>
      <span className="flex items-center gap-2 text-sm">
        <span className={cx("h-1.5 w-1.5 rounded-full", active ? "bg-ink" : "bg-transparent")} />
        {title}
      </span>
      <span className="mt-0.5 block pl-3.5 text-[11px] text-muted">{detail}</span>
    </button>
  )
}

function SortMenu({
  value,
  onChange,
}: {
  value: "featured" | "recent" | "alpha" | "lowest" | "random"
  onChange: (value: "featured" | "recent" | "alpha" | "lowest" | "random") => void
}) {
  const options = [
    ["featured", "Featured"],
    ["recent", "Recently collected"],
    ["alpha", "Alphabetical"],
    ["random", "Random"],
  ] as const
  return (
    <div className="absolute top-full left-1/2 z-40 mt-3 w-52 -translate-x-1/2 border border-line bg-white py-1 shadow-sm">
      {options.map(([id, label]) => (
        <button
          key={id}
          className={cx("block w-full px-3 py-1.5 text-left text-sm", value === id ? "text-ink" : "text-muted")}
          onClick={() => onChange(id)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function ViewIcons({
  view,
  onView,
}: {
  view: "stage" | "thumbnails" | "contact" | null
  onView: (view: "stage" | "thumbnails" | "contact") => void
}) {
  return (
    <div className="flex items-center gap-2.5 text-muted">
      <IconButton label="One artist" active={view === "stage"} onClick={() => onView("stage")}>
        <StageIcon />
      </IconButton>
      <IconButton label="Thumbnails" active={view === "thumbnails"} onClick={() => onView("thumbnails")}>
        <ThumbsIcon />
      </IconButton>
      <IconButton label="Contact sheet" active={view === "contact"} onClick={() => onView("contact")}>
        <SheetIcon />
      </IconButton>
    </div>
  )
}

function IconButton({
  label,
  onClick,
  active,
  children,
}: {
  label: string
  onClick: () => void
  active?: boolean
  children: React.ReactNode
}) {
  return (
    <button aria-label={label} title={label} onClick={onClick} className={cx("p-1", active ? "text-ink" : "text-muted hover:text-ink")}>
      {children}
    </button>
  )
}

export function OwnerNote() {
  const verse = useVerse()
  const show = verse.asOwner && (verse.page.name === "gallery" || verse.page.name === "artist")
  if (!show) return null
  return (
    <div className="flex shrink-0 items-center justify-center gap-3 border-b border-line px-4 py-1.5 text-[11px] text-muted">
      <span>
        Public gallery · {verse.onViewCount.toLocaleString("en-US")} on view
        {verse.hiddenCount > 0 ? ` · ${verse.hiddenCount.toLocaleString("en-US")} hidden` : ""}
      </span>
      <button className="underline decoration-line underline-offset-2 hover:text-ink" onClick={() => verse.go("/inventory")}>
        Inventory
      </button>
    </div>
  )
}

export function Switch({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={cx("relative h-10 w-11 shrink-0 rounded-full border md:h-4 md:w-7", on ? "border-ink bg-ink" : "border-line bg-white")}
    >
      <span
        className={cx(
          "absolute top-[1px] h-3 w-3 rounded-full bg-white",
          on ? "left-[13px]" : "left-[1px] border border-line",
        )}
      />
    </button>
  )
}

export function HideButton({ workId }: { workId: string }) {
  const verse = useVerse()
  const work = workById.get(workId)
  if (!verse.asOwner || !work) return null
  const hidden = !verse.isInGallery(work.id)
  return (
    <button
      type="button"
      aria-label={hidden ? "Show in gallery" : "Hide from gallery"}
      className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#060606]"
      onClick={(event) => {
        event.stopPropagation()
        verse.setInGallery([work.id], hidden)
      }}
    >
      <EyeIcon off={hidden} />
    </button>
  )
}

export function PriceField({ workId }: { workId: string }) {
  const verse = useVerse()
  const work = workById.get(workId)
  const listing = work ? verse.listingOf(work) : null
  const [value, setValue] = useState(listing?.value ?? "")
  useEffect(() => {
    setValue(listing?.value ?? "")
  }, [listing?.value, workId])
  if (!verse.asOwner || !work) return null
  function commit(next: string) {
    const trimmed = next.trim()
    if (!trimmed) {
      if (listing) verse.unlist([work!.id])
      return
    }
    const amount = Number(trimmed)
    if (!(amount > 0)) return
    verse.commitList([work!.id], pricedListing(work!, amount, verse.rates))
  }
  return (
    <div className="mt-2 flex max-w-full flex-wrap items-center justify-center gap-1">
      <input
        inputMode="decimal"
        aria-label={`Price for ${work.title}`}
        value={value}
        placeholder="Price"
        onChange={(event) => setValue(event.target.value)}
        onBlur={() => commit(value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault()
            commit(value)
          }
        }}
        className="h-9 w-[7.25rem] max-w-full shrink-0 rounded-full border border-[#dddddd] bg-white px-1.5 text-center text-[12px] text-[#060606] outline-none placeholder:text-[#9e9e9e]"
      />
      {listing && (
        <button
          type="button"
          className="h-9 rounded-full border border-[#dddddd] bg-white px-3 text-[13px] text-[#060606]"
          onClick={() => {
            setValue("")
            verse.unlist([work.id])
          }}
        >
          Delist
        </button>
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

export function WorkControls({ workId, compact = false }: { workId: string; compact?: boolean }) {
  const verse = useVerse()
  const work = workById.get(workId)
  if (!verse.asOwner || !work) return null
  const hidden = !verse.isInGallery(work.id)
  return (
    <div className={cx(compact ? "text-[12px]" : "mt-4 text-[13px]")}>
      <div className={cx("flex items-center gap-2", compact && "justify-center")}>
        <HideButton workId={workId} />
        {hidden && <span className="text-[11px] text-[#9e9e9e]">Hidden</span>}
      </div>
      <PriceField workId={workId} />
    </div>
  )
}

export function StatusBadges({ workId }: { workId: string }) {
  const verse = useVerse()
  const work = workById.get(workId)
  if (!work) return null
  const listing = verse.listingOf(work)
  const shown = verse.isInGallery(work.id)
  return (
    <span className="flex flex-wrap gap-1.5">
      {shown ? <Badge>In gallery</Badge> : <Badge>Hidden from gallery</Badge>}
      {listing ? <Badge solid>Listed {priceLabel(listing)}</Badge> : <Badge>Not for sale</Badge>}
    </span>
  )
}

function Badge({ children, solid = false }: { children: React.ReactNode; solid?: boolean }) {
  return (
    <span
      className={cx(
        "inline-flex items-center border px-1.5 py-0.5 text-[9px] tracking-[0.14em] uppercase",
        solid ? "border-ink text-ink" : "border-line text-muted",
      )}
    >
      {children}
    </span>
  )
}

export function FilterDrawer({
  open,
  chains,
  setChains,
  walletOn,
  setWalletOn,
  onClose,
}: {
  open: boolean
  chains: string[]
  setChains: (chains: string[]) => void
  walletOn: boolean
  setWalletOn: (on: boolean) => void
  onClose: () => void
}) {
  const verse = useVerse()
  if (!open) return null
  function toggle(id: string) {
    setChains(chains.includes(id) ? chains.filter((chain) => chain !== id) : [...chains, id])
  }
  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/20" onClick={onClose}>
      <aside className="h-full w-full max-w-sm overflow-auto bg-white p-6" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] tracking-[0.18em] uppercase">Filters</h2>
          <button aria-label="Close filters" onClick={onClose} className="text-xl leading-none text-muted">
            ×
          </button>
        </div>
        <fieldset className="mt-8">
          <legend className="text-sm">Blockchain</legend>
          <div className="mt-3 space-y-2">
            {CHAIN_OPTIONS.map((chain) => (
              <label key={chain.id} className="flex items-center gap-2 text-sm text-muted">
                <input type="checkbox" checked={chains.includes(chain.id)} onChange={() => toggle(chain.id)} />
                {chain.label}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="mt-8">
          <legend className="text-sm">Wallet</legend>
          <label className="mt-3 flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={walletOn} onChange={() => setWalletOn(!walletOn)} />
            {verse.collector.walletLabel}
          </label>
        </fieldset>
        <button
          className="mt-8 text-[12px] text-muted underline decoration-line underline-offset-2"
          onClick={() => {
            setChains(CHAIN_OPTIONS.map((chain) => chain.id))
            setWalletOn(true)
          }}
        >
          Reset filters
        </button>
      </aside>
    </div>
  )
}

export function ListModal() {
  const verse = useVerse()
  const draft = verse.listDraft
  const works = (draft ?? []).map((id) => workById.get(id)).filter((work) => work != null)
  const key = draft?.join(",") ?? ""
  const [currency, setCurrency] = useState("USD")
  const [amount, setAmount] = useState("")

  useEffect(() => {
    if (!draft || works.length === 0) return
    const options = currenciesFor(works)
    const current = works.length === 1 ? verse.listingOf(works[0]) : null
    if (current && options.includes(current.currency)) {
      setCurrency(current.currency)
      setAmount(current.value)
      return
    }
    setCurrency(options[0])
    setAmount("")
    // The draft key is the stable signal; works is derived from it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  if (!draft || works.length === 0) return null
  const options = currenciesFor(works)
  const value = Number(amount)
  const rate = currency === "USD" ? 1 : verse.rates[currency]
  const estimate = Number.isFinite(value) && value > 0 && rate ? value * rate : null
  const valid = Number.isFinite(value) && value > 0

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 p-4" onClick={verse.closeList}>
      <div className="w-full max-w-md border border-line bg-white p-6 shadow-sm" onClick={(event) => event.stopPropagation()}>
        <p className="text-[10px] tracking-[0.18em] text-muted uppercase">Simulated</p>
        <h2 className="mt-2 font-serif text-4xl leading-none">Set a price</h2>
        <p className="mt-3 text-sm text-muted">
          {works.length === 1 ? works[0].title : `${works.length} works`}
          {works.length === 1 ? ` · ${works[0].artist}` : ""}
        </p>
        <div className="mt-6 flex gap-3">
          <input
            autoFocus
            inputMode="decimal"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="0.00"
            className="w-full border-b border-line bg-transparent py-2 text-2xl outline-none"
          />
          <select
            value={currency}
            onChange={(event) => setCurrency(event.target.value)}
            className="border border-line bg-white px-2 text-sm"
          >
            {options.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>
        {currency !== "USD" && estimate != null && (
          <p className="mt-3 text-[12px] text-muted">About {formatUsd(estimate)}, from prices already in this collection.</p>
        )}
        {currency !== "USD" && estimate == null && amount !== "" && (
          <p className="mt-3 text-[12px] text-muted">No USD estimate for {currency} in this collection.</p>
        )}
        <div className="mt-6 flex justify-end gap-4 text-sm">
          <button className="text-muted" onClick={verse.closeList}>
            Cancel
          </button>
          <button
            className="border border-ink px-4 py-2 disabled:opacity-30"
            disabled={!valid}
            onClick={() =>
              verse.commitList(draft, {
                value: String(value),
                currency,
                usd: currency === "USD" ? value : estimate,
              })
            }
          >
            Save price
          </button>
        </div>
        {works.length > 1 && (
          <p className="mt-4 text-[11px] text-muted">The same price is applied to every selected work.</p>
        )}
      </div>
    </div>
  )
}

export function Toast() {
  const { toast } = useVerse()
  if (!toast) return null
  return (
    <div className="pointer-events-none fixed top-16 left-1/2 z-50 max-w-sm -translate-x-1/2 border border-line bg-white px-4 py-2 text-center text-[13px] shadow-sm">
      {toast}
    </div>
  )
}

export function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex h-full items-center justify-center px-6 py-24">
      <div className="max-w-sm text-center">
        <h2 className="font-serif text-4xl">{title}</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">{body}</p>
      </div>
    </div>
  )
}

function SearchIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true">
      <circle cx="6.5" cy="6.5" r="4.2" fill="none" stroke="currentColor" />
      <path d="M10 10.5 13 13.5" stroke="currentColor" />
    </svg>
  )
}

function FullIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true">
      <path d="M5.5 1.5H1.5V5.5M9.5 1.5h4v4M5.5 13.5h-4v-4M9.5 13.5h4v-4" fill="none" stroke="currentColor" />
    </svg>
  )
}

function StageIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true">
      <rect x="1.5" y="1.5" width="12" height="12" fill="none" stroke="currentColor" />
    </svg>
  )
}

function ThumbsIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true">
      <rect x="1.5" y="1.5" width="5" height="5" fill="none" stroke="currentColor" />
      <rect x="8.5" y="1.5" width="5" height="5" fill="none" stroke="currentColor" />
      <rect x="1.5" y="8.5" width="5" height="5" fill="none" stroke="currentColor" />
      <rect x="8.5" y="8.5" width="5" height="5" fill="none" stroke="currentColor" />
    </svg>
  )
}

function SheetIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true">
      <path d="M1.5 3.5h12M1.5 7.5h12M1.5 11.5h12" stroke="currentColor" />
    </svg>
  )
}
