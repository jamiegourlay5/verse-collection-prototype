import { useEffect, useRef, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { formatCount } from "../format"
import { useVerse } from "../store"
import { cx } from "./Chrome"

export function SiteHeader() {
  const verse = useVerse()
  const [notice, setNotice] = useState<string | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const root = useRef<HTMLElement>(null)

  useEffect(() => {
    function onPointer(event: MouseEvent) {
      if (!root.current?.contains(event.target as Node)) {
        verse.setAccountMenu(false)
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false)
    }
    window.addEventListener("mousedown", onPointer)
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("mousedown", onPointer)
      window.removeEventListener("keydown", onKey)
    }
  }, [verse])

  function elsewhere(label: string) {
    setNotice(label)
    window.setTimeout(() => setNotice(null), 2200)
  }

  if (verse.chromeHidden) return null

  return (
    <header ref={root} className="relative z-20 border-b border-[#f2f2f2] bg-white">
      {searchOpen ? (
        <div className="flex h-14 items-center gap-3 px-4 lg:hidden">
          <label className="relative min-w-0 flex-1">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#9e9e9e]">
              <SearchIcon />
            </span>
            <input
              autoFocus
              value={verse.galleryQuery}
              onChange={(event) => {
                verse.setGalleryQuery(event.target.value)
                verse.setAllQuery(event.target.value)
              }}
              placeholder="Search artist, series, gallery, collector"
              className="h-10 w-full rounded-lg border border-[#dddddd] bg-white pr-3 pl-9 text-[13px] outline-none placeholder:text-[#9e9e9e]"
            />
          </label>
          <button className="h-10 shrink-0 px-2 text-[13px] text-[#060606]" onClick={() => setSearchOpen(false)}>
            Cancel
          </button>
        </div>
      ) : (
        <div className="flex h-14 items-center gap-3 px-4 lg:hidden">
          <button className="shrink-0 text-[#060606]" aria-label="Verse" onClick={() => verse.go("/@jamie")}>
            <VerseLogo />
          </button>
          <button aria-label="Search" className="ml-auto flex h-10 w-10 items-center justify-center text-[#484848]" onClick={() => setSearchOpen(true)}>
            <SearchIcon />
          </button>
          <button aria-label="Menu" className="flex h-10 w-10 items-center justify-center text-[#484848]" onClick={() => setMenuOpen(true)}>
            <MenuIcon />
          </button>
        </div>
      )}
      <div className="hidden h-14 items-center gap-12 px-10 lg:flex">
        <button className="shrink-0 text-[#060606]" aria-label="Verse" onClick={() => verse.go("/@jamie")}>
          <VerseLogo />
        </button>
        <label className="relative hidden min-w-0 flex-1 md:block md:max-w-[480px]">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#9e9e9e]">
            <SearchIcon />
          </span>
          <input
            value={verse.galleryQuery}
            onChange={(event) => {
              verse.setGalleryQuery(event.target.value)
              verse.setAllQuery(event.target.value)
            }}
            placeholder="Search artist, series, gallery, collector"
            className="h-10 w-full rounded-lg border border-[#dddddd] bg-white pr-3 pl-9 text-[13px] leading-[18.2px] text-[#060606] outline-none placeholder:text-[#9e9e9e] hover:shadow-[0_2px_8px_rgb(6_6_6_/_0.04)]"
          />
        </label>
        <nav className="ml-auto flex items-center gap-6">
          {["Releases", "Artworks", "Favorites", "Create"].map((item) => (
            <button
              key={item}
              className="text-[13px] leading-[18.2px] font-normal text-[#060606] hover:text-[#717171]"
              onClick={() => elsewhere(`${item} isn’t part of this profile prototype.`)}
            >
              {item}
            </button>
          ))}
          <button
            aria-label="Theme"
            className="flex h-[34px] w-[34px] items-center justify-center text-[#9e9e9e]"
            title="Theme stays light in this prototype"
            onClick={() => elsewhere("Theme stays light in this prototype.")}
          >
            <MoonIcon />
          </button>
          {verse.asOwner ? (
            <div className="relative">
              <button className="text-[13px] leading-[18.2px] font-normal text-[#484848]" onClick={() => verse.setAccountMenu(!verse.accountMenu)}>
                My Verse
              </button>
              {verse.accountMenu && (
                <div className="absolute top-full right-0 z-40 mt-3 w-64 border border-line bg-white py-2 shadow-lg">
                  <MenuItem label="Journal" onClick={() => elsewhere("Journal isn’t in this prototype.")} />
                  <MenuItem label="Activity" onClick={() => verse.go("/@jamie/activity")} />
                  <MenuItem label="Collection" onClick={() => verse.go("/@jamie")} />
                  <MenuItem
                    label="Account"
                    onClick={() => {
                      verse.setAccountMenu(false)
                      verse.setEditProfileOpen(true)
                    }}
                  />
                  <MenuItem label="Offers" onClick={() => verse.go("/@jamie/manage/offers")} />
                  <div className="my-1 border-t border-line" />
                  <MenuItem label="Theme: System" onClick={() => elsewhere("Theme stays light in this prototype.")} />
                  <MenuItem label="Log out" onClick={() => verse.setAsOwner(false)} />
                </div>
              )}
            </div>
          ) : (
            <button className="text-[13px] leading-[18.2px] font-normal text-[#484848] hover:text-[#717171]" onClick={() => elsewhere("Sign in isn’t available. Use the preview control to see your profile.")}>
              Sign in / Connect
            </button>
          )}
        </nav>
      </div>
      {menuOpen &&
        createPortal(
          <div className="fixed inset-0 z-[80] lg:hidden" onClick={() => setMenuOpen(false)}>
            <div className="absolute inset-0 bg-[rgba(6,6,6,0.4)]" />
            <aside className="absolute top-0 right-0 flex h-full w-[85vw] flex-col bg-white" onClick={(event) => event.stopPropagation()}>
              <div className="flex justify-end pr-4 pt-3">
                <button aria-label="Close menu" className="flex h-10 w-10 items-center justify-center text-[#060606]" onClick={() => setMenuOpen(false)}>
                  <MenuCloseIcon />
                </button>
              </div>
              <nav className="flex flex-col px-10 pt-1">
                {["Releases", "Artworks", "Favorites", "Create"].map((item) => (
                  <button
                    key={item}
                    className="flex h-[52px] items-center text-left text-[24px] leading-8 font-normal text-[#060606]"
                    onClick={() => {
                      setMenuOpen(false)
                      elsewhere(`${item} isn’t part of this profile prototype.`)
                    }}
                  >
                    {item}
                  </button>
                ))}
                <div className="mt-6 flex flex-col">
                  <button className="flex h-10 items-center text-left text-[18px] leading-6 text-[#060606]" onClick={() => { setMenuOpen(false); elsewhere("Sign in isn’t available. Use the preview control to see your profile.") }}>
                    Log in / Connect
                  </button>
                  <button className="flex h-10 items-center text-left text-[18px] leading-6 text-[#060606]" onClick={() => { setMenuOpen(false); elsewhere("Sign up isn’t available in this prototype.") }}>
                    Sign up
                  </button>
                  <button className="flex h-10 items-center text-left text-[18px] leading-6 text-[#060606]" onClick={() => { setMenuOpen(false); elsewhere("Theme stays light in this prototype.") }}>
                    Theme: System
                  </button>
                </div>
                <div className="mt-4 flex items-center gap-2 text-[#9e9e9e]">
                  <SocialLink label="Discord" href="https://discord.gg/ktUvhakWJv"><DiscordIcon /></SocialLink>
                  <SocialLink label="Instagram" href="https://instagram.com/verse_works"><InstagramIcon /></SocialLink>
                  <SocialLink label="Spotify" href="https://open.spotify.com/show/6zTl5KRy0W92it21JYPiCs"><SpotifyIcon /></SocialLink>
                  <SocialLink label="X" href="https://x.com/verse_works"><XSocialIcon /></SocialLink>
                </div>
              </nav>
            </aside>
          </div>,
          document.body,
        )}
      {notice && (
        <div className="absolute top-full right-4 z-40 mt-2 border border-line bg-white px-3 py-2 text-[13px] shadow-sm">{notice}</div>
      )}
    </header>
  )
}

function MenuItem({ label, onClick }: { label: string; onClick: () => void }) {
  const verse = useVerse()
  return (
    <button
      className="block w-full px-4 py-2 text-left text-sm hover:bg-soft"
      onClick={() => {
        verse.setAccountMenu(false)
        onClick()
      }}
    >
      {label}
    </button>
  )
}

export function ProfileBar() {
  const verse = useVerse()
  const aboutRef = useRef<HTMLDivElement>(null)
  const [tabsAway, setTabsAway] = useState(false)
  const [narrow, setNarrow] = useState(() => window.matchMedia("(max-width: 767px)").matches)
  const [pin, setPin] = useState(0)
  const [barBg, setBarBg] = useState("#ffffff")
  const page = verse.page
  const onGallery = page.name === "gallery" || page.name === "artist"
  const grid = page.name === "all"
  useEffect(() => {
    function onPointer(event: MouseEvent) {
      if (!aboutRef.current?.contains(event.target as Node)) verse.setProfileMenu(false)
    }
    window.addEventListener("mousedown", onPointer)
    return () => window.removeEventListener("mousedown", onPointer)
  }, [verse])
  useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)")
    function onChange() {
      setNarrow(query.matches)
    }
    onChange()
    query.addEventListener("change", onChange)
    return () => query.removeEventListener("change", onChange)
  }, [])
  useEffect(() => {
    const scroller = document.querySelector("[data-screen='page']")
    if (!scroller) return
    const root = scroller
    function onScroll() {
      const header = document.querySelector("header")
      const range = header instanceof HTMLElement ? header.offsetHeight : 56
      setPin(Math.min(1, Math.max(0, root.scrollTop / range)))
      setTabsAway(root.scrollTop > 12)
      const bar = aboutRef.current
      let next = "#ffffff"
      if (bar) {
        const barBox = bar.getBoundingClientRect()
        let best = 0
        for (const stage of document.querySelectorAll<HTMLElement>("[data-stage]")) {
          const box = stage.getBoundingClientRect()
          const overlap = Math.min(box.bottom, barBox.bottom) - Math.max(box.top, barBox.top)
          if (overlap > best) {
            best = overlap
            next = getComputedStyle(stage).backgroundColor
          }
        }
      }
      setBarBg((current) => (current === next ? current : next))
    }
    onScroll()
    root.addEventListener("scroll", onScroll, { passive: true })
    return () => root.removeEventListener("scroll", onScroll)
  }, [page.name, page.name === "gallery" ? page.view : ""])

  if (verse.chromeHidden) return null

  const tabs = [
    { id: "gallery", label: "Gallery", path: "/@jamie" },
    { id: "all", label: "Artworks", path: "/@jamie/all" },
    { id: "activity", label: "Activity", path: "/@jamie/activity" },
  ]
  function active(id: string) {
    if (id === "gallery") return onGallery
    if (id === "all") return grid
    return page.name === "activity"
  }
  function NameControl() {
    return (
      <div className="relative flex shrink-0 items-center">
        <button
          aria-label="About this profile"
          aria-expanded={verse.profileMenu}
          className="flex min-h-10 items-center"
          onClick={() => verse.setProfileMenu((open) => !open)}
        >
          <span className="text-[22px] leading-[30.8px] font-normal tracking-[-0.4px] text-[#060606]">{verse.profileName}</span>
        </button>
        <button
          type="button"
          aria-label="Profile details"
          aria-expanded={verse.profileMenu}
          className="flex h-10 w-8 items-center justify-center text-[#060606]"
          onClick={() => verse.setProfileMenu((open) => !open)}
        >
          <ChevronIcon className={verse.profileMenu ? "rotate-180" : ""} />
        </button>
        {verse.profileMenu && <AboutPanel />}
      </div>
    )
  }

  return (
    <>
      <div ref={aboutRef} className="sticky top-0 z-30 bg-white pt-[54px] md:pt-[60px]" style={{ backgroundColor: barBg }}>
        <div className="relative mx-auto w-full max-w-[1200px]">
          <div className={cx("flex h-14 items-center md:h-16", verse.sidebarOpen ? "pl-6 pr-4 md:pr-8 xl:pr-0" : "px-4 md:px-8 xl:px-0")}>
            <div className="md:hidden">
              <NameControl />
            </div>
            <div className="hidden md:block">
              <DesktopName />
            </div>
          </div>
          <div className={verse.sidebarOpen ? "pl-6 pr-4 md:pr-8 xl:pr-0" : "px-4 md:px-8 xl:px-0"}>
            <div className="flex items-center gap-2 md:gap-4" style={narrow && page.name === "gallery" ? { height: `${20 * (1 - pin)}px`, overflow: "hidden" } : undefined}>
              <div className="max-md:overflow-hidden md:contents">
                <nav
                  className={cx(
                    "flex shrink-0 items-center gap-2.5 md:gap-5 md:transition md:duration-200 md:ease-out",
                    tabsAway && "md:pointer-events-none md:-translate-y-1.5 md:opacity-0",
                    narrow && pin > 0.92 && "pointer-events-none",
                  )}
                  style={narrow ? { transform: `perspective(160px) rotateX(${(-70 * pin).toFixed(2)}deg)`, transformOrigin: "top center", opacity: 1 - pin } : undefined}
                >
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      className={cx("text-[14px] leading-5 whitespace-nowrap md:text-[15px] md:leading-[21px]", active(tab.id) ? "font-medium text-[#060606]" : "font-normal text-[#9e9e9e]")}
                      onClick={() => verse.go(tab.path)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </nav>
              </div>
              {page.name === "gallery" && (
                <div className="ml-auto max-md:hidden">
                  <GalleryViewSwitch view={page.view} />
                </div>
              )}
              {grid && (
                <div className="ml-auto hidden items-center gap-2 md:flex">
                  <GridSearch />
                  <SortMenu />
                  <FilterMenu />
                </div>
              )}
              {page.name === "activity" && (
                <div className="ml-auto hidden items-center gap-2 md:flex">
                  <ActivityPills />
                </div>
              )}
            </div>
            {grid && (
              <div className="flex items-center gap-2 pt-1 pb-2 md:hidden">
                <SortMenu />
                <FilterMenu />
                <div className="ml-auto">
                  <GridSearch />
                </div>
              </div>
            )}
            {page.name === "activity" && (
              <div className="flex gap-2 overflow-x-auto pb-2 md:hidden">
                <ActivityPills />
              </div>
            )}
          </div>
          {page.name === "gallery" && (
            <div className="absolute right-4 md:hidden" style={{ top: 56 - 38 * pin }}>
              <GalleryViewSwitch view={page.view} />
            </div>
          )}
        </div>
      </div>
    </>
  )
}

const SORTS = [
  ["featured", "Featured"],
  ["recent", "Recently transferred"],
  ["alpha", "Artist name"],
  ["lowest", "Lowest list price"],
] as const

export function placeMenu(trigger: HTMLElement, menu: HTMLElement) {
  const rect = trigger.getBoundingClientRect()
  const width = Math.min(224, window.innerWidth - 16)
  menu.style.position = "fixed"
  menu.style.width = `${width}px`
  let left = rect.left
  if (left + width > window.innerWidth - 8) left = window.innerWidth - 8 - width
  if (left < 8) left = 8
  menu.style.left = `${left}px`
  menu.style.top = `${rect.bottom + 8}px`
  menu.style.right = "auto"
  menu.style.zIndex = "70"
}

function SortMenu() {
  const verse = useVerse()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const grid = verse.page.name === "all"
  const options = grid ? SORTS.filter(([id]) => id !== "featured") : SORTS
  const active = grid ? (verse.allSort === "artist" ? "alpha" : verse.allSort === "lowest" ? "lowest" : "recent") : verse.gallerySort
  const current = options.some(([id]) => id === active) ? active : options[0][0]
  const label = options.find(([id]) => id === current)?.[1] ?? options[0][1]

  useEffect(() => {
    if (!open || !trigger.current || !menu.current) return
    placeMenu(trigger.current, menu.current)
  }, [open, label])

  useEffect(() => {
    function onPointer(event: MouseEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    window.addEventListener("mousedown", onPointer)
    return () => window.removeEventListener("mousedown", onPointer)
  }, [])

  return (
    <div ref={root} className="relative" data-sort-control>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        className="relative flex h-9 w-[77px] items-center rounded-[99px] border border-[#dddddd] bg-white pr-7 pl-3 text-[13px] leading-[18.2px] font-normal whitespace-nowrap text-[#060606]"
        onClick={() => setOpen(!open)}
      >
        Sort
        <span className="absolute top-1/2 right-3.5 -translate-y-1/2 text-[#060606]">
          <ChevronIcon />
        </span>
      </button>
      {open && (
        <div ref={menu} role="listbox" className="z-40 rounded-lg border border-[#dddddd] bg-white py-1 shadow-[0_2px_8px_rgb(6_6_6_/_0.04)]">
          {options.map(([id, text]) => (
            <button
              key={id}
              type="button"
              role="option"
              aria-selected={current === id}
              className={cx("flex min-h-12 w-full items-center px-4 text-left text-[13px] hover:bg-[#f7f7f7] md:min-h-0 md:py-2", current === id ? "text-[#060606]" : "text-[rgba(0,0,0,0.6)]")}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                if (grid) verse.setAllSort(id === "alpha" ? "artist" : id === "lowest" ? "lowest" : "recent")
                else verse.setGallerySort(id)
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

function ActivityPills() {
  const verse = useVerse()
  const pills = [
    ["mint", "Mint"],
    ["sale", "Sale"],
    ["listing", "Listing"],
    ["offer", "Offer"],
    ["transfer", "Transfer"],
  ] as const
  return (
    <>
      {pills.map(([id, label]) => (
        <button
          key={id}
          type="button"
          className={cx(
            "h-8 shrink-0 rounded-full border bg-white px-3 text-[14px] leading-none font-normal text-[#060606]",
            verse.activityFilter === id ? "border-[#060606]" : "border-[#dddddd]",
          )}
          onClick={() => verse.setActivityFilter(id)}
        >
          {label}
        </button>
      ))}
    </>
  )
}

function FilterMenu() {
  const verse = useVerse()
  const [open, setOpen] = useState(false)
  const [chainsOpen, setChainsOpen] = useState(true)
  const [walletsOpen, setWalletsOpen] = useState(true)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    function onPointer(event: MouseEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false)
    }
    window.addEventListener("mousedown", onPointer)
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("mousedown", onPointer)
      window.removeEventListener("keydown", onKey)
    }
  }, [])
  function toggleChain(id: string) {
    verse.setGridChains(verse.gridChains.includes(id) ? verse.gridChains.filter((item) => item !== id) : [...verse.gridChains, id])
  }
  function toggleWallet(id: "custodial" | "private") {
    verse.setGridWallets(verse.gridWallets.includes(id) ? verse.gridWallets.filter((item) => item !== id) : [...verse.gridWallets, id])
  }
  return (
    <div ref={root} className="relative">
      <button
        type="button"
        className="flex h-9 w-[87px] items-center justify-center gap-1.5 rounded-full border border-[#dddddd] bg-white text-[14px] leading-none text-[#060606]"
        onClick={() => setOpen(!open)}
      >
        Filter
        <FilterIcon />
      </button>
      {open &&
        createPortal(
          <div className="fixed inset-0 z-[80]">
            <button type="button" aria-label="Dimmed page" className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
            <aside className="absolute inset-0 flex flex-col bg-white md:inset-y-0 md:left-auto md:w-[380px] md:shadow-xl">
              <div className="flex h-16 items-center justify-between px-6">
                <h2 className="text-[22px] font-medium text-[#060606]">Filters</h2>
                <button type="button" aria-label="Close filters" className="flex h-10 w-10 items-center justify-center text-[#060606]" onClick={() => setOpen(false)}>
                  <FilterCloseIcon />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-auto px-6">
                <button type="button" className="flex h-12 w-full items-center justify-between text-left text-[16px] text-[#060606]" onClick={() => setChainsOpen(!chainsOpen)}>
                  Blockchain
                  <span className={cx("text-[#9e9e9e]", chainsOpen && "rotate-180")}>
                    <ChevronIcon />
                  </span>
                </button>
                {chainsOpen && (
                  <div className="pb-4">
                    {(
                      [
                        ["BASE", "Base"],
                        ["ETHEREUM", "Ethereum"],
                        ["SHAPE", "Shape"],
                        ["SOLANA", "Solana"],
                        ["TEZOS", "Tezos"],
                      ] as const
                    ).map(([id, label]) => (
                      <button key={id} type="button" className="flex h-10 w-full items-center gap-3 text-left text-[15px] text-[#060606]" onClick={() => toggleChain(id)}>
                        <span className={cx("h-[18px] w-[18px] rounded-[2px] border border-[#060606]", verse.gridChains.includes(id) && "bg-[#060606]")} />
                        {label}
                      </button>
                    ))}
                  </div>
                )}
                <button type="button" className="flex h-12 w-full items-center justify-between border-t border-[#f2f2f2] text-left text-[16px] text-[#060606]" onClick={() => setWalletsOpen(!walletsOpen)}>
                  Wallet
                  <span className={cx("text-[#9e9e9e]", walletsOpen && "rotate-180")}>
                    <ChevronIcon />
                  </span>
                </button>
                {walletsOpen && (
                  <div className="pb-6">
                    {(
                      [
                        ["custodial", "Verse custodial wallet"],
                        ["private", "Private wallet"],
                      ] as const
                    ).map(([id, label]) => (
                      <button key={id} type="button" className="flex h-10 w-full items-center gap-3 text-left text-[15px] text-[#060606]" onClick={() => toggleWallet(id)}>
                        <span className={cx("h-[18px] w-[18px] rounded-[2px] border border-[#060606]", verse.gridWallets.includes(id) && "bg-[#060606]")} />
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="p-4 md:hidden">
                <button type="button" className="h-12 w-full bg-[#060606] text-[14px] tracking-[0.08em] text-white uppercase" onClick={() => setOpen(false)}>
                  Done
                </button>
              </div>
            </aside>
          </div>,
          document.body,
        )}
    </div>
  )
}

function GridSearch() {
  const verse = useVerse()
  const [open, setOpen] = useState(Boolean(verse.allQuery))
  if (!open) {
    return (
      <button aria-label="Search works" className="flex h-8 w-8 items-center justify-center text-[#484848]" onClick={() => setOpen(true)}>
        <SearchGlyph />
      </button>
    )
  }
  return (
    <input
      autoFocus
      value={verse.allQuery}
      onChange={(event) => verse.setAllQuery(event.target.value)}
      onBlur={() => {
        if (!verse.allQuery) setOpen(false)
      }}
      placeholder="Artist or title"
      className="h-9 w-40 rounded-full border border-[#dddddd] px-3 text-[13px] outline-none placeholder:text-[#9e9e9e]"
    />
  )
}

function PencilIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m15 5 4 4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function DesktopName() {
  const verse = useVerse()
  return (
    <div className="relative flex items-center">
      <button
        type="button"
        aria-expanded={verse.profileMenu}
        aria-label="About this profile"
        className="flex items-center gap-1 text-[22px] leading-[30.8px] font-normal text-[#060606]"
        onClick={() => verse.setProfileMenu((open) => !open)}
      >
        <span>{verse.profileName}</span>
        <ChevronIcon className={verse.profileMenu ? "rotate-180" : ""} />
      </button>
      {verse.profileMenu && <VerseNameMenu />}
    </div>
  )
}

function VerseNameMenu() {
  const verse = useVerse()
  const [copied, setCopied] = useState(false)
  const followers = verse.collector.followers + (verse.following ? 1 : 0)
  const wallet = `${verse.collector.wallet.slice(0, 5)}...${verse.collector.wallet.slice(-5)}`
  return (
    <div className="absolute top-full left-0 z-40 mt-2 w-[190px] rounded-[4px] bg-white p-4 shadow-[0_5px_10px_rgba(6,6,6,0.1)]">
      <div className="flex items-center gap-2 text-[13px] leading-[18px] text-[#060606]">
        <XMark />
        <span>{verse.collector.twitter}</span>
      </div>
      <p className="mt-4 text-[13px] leading-[18px] text-[#9e9e9e]">Wallets</p>
      <button
        type="button"
        className="mt-2 flex w-full items-center justify-between text-left text-[13px] leading-[18px] text-[#060606]"
        onClick={() => {
          void navigator.clipboard?.writeText(verse.collector.wallet).then(() => {
            setCopied(true)
            window.setTimeout(() => setCopied(false), 1500)
          })
        }}
      >
        <span>{copied ? "Copied" : wallet}</span>
        <CopyIcon />
      </button>
      {verse.asOwner && (
        <button
          type="button"
          className="mt-3 text-left text-[13px] leading-[18px] text-[#060606]"
          onClick={() => {
            verse.setProfileMenu(false)
            verse.setEditProfileOpen(true)
          }}
        >
          Edit profile
        </button>
      )}
      <div className="mt-4 border-t border-[#f2f2f2] pt-3">
        <button
          type="button"
          className={cx(
            "h-8 min-w-[72px] rounded-full border px-3 text-[13px] leading-[18px] font-normal",
            verse.following ? "border-[#dddddd] bg-white text-[#060606]" : "border-transparent bg-[#060606] text-white",
          )}
          onClick={() => verse.setFollowing(!verse.following)}
        >
          {verse.following ? "Following" : "Follow"}
        </button>
        <p className="mt-2 text-[13px] leading-[18px] text-[rgba(0,0,0,0.6)]">{formatCount(followers)} followers</p>
      </div>
    </div>
  )
}

function XMark() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path fill="currentColor" d="M8.2 6.1 12.6.8h-1L7.7 5.3 4.4.8H.6l4.6 6.6L.6 13.2h1l4.1-4.6 3.4 4.6h3.8L8.2 6.1Zm-1.4 1.6-.5-.7L2.4 1.7h1.6l3 4.2.5.7 3.9 5.5H9.8L6.8 7.7Z" />
    </svg>
  )
}

function CopyIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="5.2" y="5.2" width="8" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
      <path d="M10.8 5.2V3.6A1.6 1.6 0 0 0 9.2 2H3.6A1.6 1.6 0 0 0 2 3.6v5.6A1.6 1.6 0 0 0 3.6 10.8H5.2" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}

function AboutPanel() {
  const verse = useVerse()
  const [copied, setCopied] = useState(false)
  const followers = verse.collector.followers + (verse.following ? 1 : 0)
  return (
    <div className="absolute top-full left-0 z-40 mt-2 w-80 border border-line bg-white shadow-lg">
      {verse.profileBanner && <img src={verse.profileBanner} alt="" className="h-24 w-full object-cover" />}
      <div className="p-4 text-sm">
        <p className="font-medium">{verse.profileName}</p>
        <p className="mt-1 text-muted">@{verse.collector.username}</p>
        {verse.asOwner && (
          <button
            type="button"
            className="mt-3 text-left text-[13px] text-[#060606] underline decoration-[#dddddd] underline-offset-4"
            onClick={() => {
              verse.setProfileMenu(false)
              verse.setEditProfileOpen(true)
            }}
          >
            Edit profile
          </button>
        )}
        <div className="mt-4 flex items-center gap-3">
          <button
            className={cx(
              "h-10 min-w-[75px] shrink-0 rounded-full border px-4 text-[13px] leading-[18.2px] font-normal",
              verse.following ? "border-[#dddddd] bg-white text-[#060606]" : "border-transparent bg-[#060606] text-white",
            )}
            onClick={() => verse.setFollowing(!verse.following)}
          >
            {verse.following ? "Following" : "Follow"}
          </button>
          <span className="text-[13px] leading-[18.2px] text-[rgba(0,0,0,0.6)]">{formatCount(followers)} followers</span>
        </div>
        {verse.profileBio && <p className="mt-3 leading-relaxed">{verse.profileBio}</p>}
        {!verse.profileBio && verse.subheading && <p className="mt-3 text-muted">{verse.subheading}</p>}
        <div className="mt-4 flex items-center gap-2">
          <span className="text-muted">𝕏</span>
          <span>@{verse.collector.twitter}</span>
        </div>
        <p className="mt-4 text-[11px] tracking-[0.14em] text-muted uppercase">Wallets</p>
        <button
          className="mt-1 flex w-full items-center justify-between text-left"
          onClick={() => {
            void navigator.clipboard?.writeText(verse.collector.wallet).then(() => {
              setCopied(true)
              window.setTimeout(() => setCopied(false), 1500)
            })
          }}
        >
          <span className="font-mono text-[12px]">{verse.collector.walletLabel}</span>
          <span className="text-[11px] text-muted">{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
    </div>
  )
}

function Avatar({ name, src }: { name: string; src: string }) {
  if (src) return <img src={src} alt="" className="h-14 w-14 rounded-full object-cover" />
  return <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#f7f7f7] text-lg">{name.slice(0, 1).toUpperCase()}</div>
}

function VerseLogo() {
  return (
    <svg width="77" height="17" viewBox="0 0 77 17" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <title>Verse</title>
      <path d="M12.6052 0.519209H15.1752L8.81139 15.8168H6.36378L0 0.519209H2.78416L7.61818 13.3386L12.6052 0.519209Z" fill="currentColor" />
      <path d="M24.7677 16.1227C23.3195 16.1227 22.0243 15.8066 20.8821 15.1743C19.7603 14.542 18.8832 13.6343 18.2509 12.4513C17.6186 11.2479 17.3025 9.82012 17.3025 8.16799C17.3025 6.51585 17.6186 5.09828 18.2509 3.91527C18.8832 2.71186 19.7501 1.79401 20.8515 1.16171C21.9529 0.529407 23.2073 0.213257 24.6147 0.213257C26.0425 0.213257 27.2561 0.519208 28.2555 1.13111C29.2754 1.74301 30.0504 2.57928 30.5808 3.63991C31.1111 4.68015 31.3762 5.85296 31.3762 7.15835C31.3762 7.50509 31.366 7.82124 31.3456 8.1068C31.3252 8.39235 31.2947 8.64731 31.2539 8.87168H18.8934V6.69942H30.183L28.9286 6.94418C28.9286 5.47562 28.5207 4.3436 27.7048 3.54812C26.9094 2.75265 25.8589 2.35492 24.5535 2.35492C23.5541 2.35492 22.6872 2.58948 21.9529 3.0586C21.2391 3.50733 20.6781 4.17023 20.2702 5.04729C19.8827 5.90395 19.6889 6.94418 19.6889 8.16799C19.6889 9.37139 19.8929 10.4116 20.3008 11.2887C20.7087 12.1657 21.2799 12.8388 22.0141 13.308C22.7688 13.7567 23.6663 13.9811 24.7065 13.9811C25.8283 13.9811 26.736 13.7669 27.4295 13.3386C28.1434 12.9102 28.7145 12.3289 29.1428 11.5946L31.0703 12.7267C30.6828 13.4201 30.183 14.0219 29.5711 14.5318C28.9796 15.0417 28.2759 15.4394 27.4601 15.725C26.6646 15.9901 25.7671 16.1227 24.7677 16.1227Z" fill="currentColor" />
      <path d="M36.0312 15.8168V0.519209H38.0199L38.3565 3.02801C38.7848 2.08976 39.4069 1.38607 40.2228 0.916945C41.059 0.44782 42.0687 0.213257 43.2517 0.213257C43.5168 0.213257 43.8024 0.233654 44.1083 0.274448C44.4347 0.315241 44.7101 0.396828 44.9344 0.519209L44.5061 2.75265C44.2817 2.67106 44.037 2.60987 43.7718 2.56908C43.5066 2.52829 43.1293 2.50789 42.6398 2.50789C42.0075 2.50789 41.365 2.69146 40.7123 3.0586C40.08 3.42574 39.5497 3.98666 39.1213 4.74134C38.693 5.47562 38.4788 6.41387 38.4788 7.55609V15.8168H36.0312Z" fill="currentColor" />
      <path d="M53.3701 16.1227C51.8811 16.1227 50.5043 15.8066 49.2397 15.1743C47.9955 14.542 47.0369 13.6445 46.3638 12.4819L48.4442 10.9827C48.893 11.921 49.5457 12.6553 50.4023 13.1856C51.2794 13.7159 52.3298 13.9811 53.5536 13.9811C54.6347 13.9811 55.4811 13.7771 56.093 13.3692C56.7049 12.9408 57.0109 12.3901 57.0109 11.717C57.0109 11.2887 56.8681 10.9012 56.5825 10.5544C56.3174 10.1873 55.7973 9.92211 55.0222 9.75893L51.3508 8.99406C49.8618 8.6881 48.791 8.17819 48.1383 7.4643C47.506 6.75041 47.1898 5.86316 47.1898 4.80252C47.1898 3.96626 47.4244 3.20138 47.8935 2.50789C48.3831 1.8144 49.0663 1.26369 49.9434 0.855755C50.8409 0.427423 51.8913 0.213257 53.0947 0.213257C54.6041 0.213257 55.8789 0.50901 56.9191 1.10052C57.9593 1.69202 58.7344 2.52829 59.2443 3.60931L57.1944 4.9555C56.8477 4.05804 56.2868 3.40535 55.5117 2.99741C54.7366 2.56908 53.931 2.35492 53.0947 2.35492C52.3604 2.35492 51.7281 2.4569 51.1978 2.66087C50.6879 2.86483 50.2902 3.15039 50.0046 3.51753C49.7394 3.86427 49.6069 4.26201 49.6069 4.71074C49.6069 5.15947 49.7598 5.5776 50.0658 5.96514C50.3717 6.33228 50.9428 6.59744 51.7791 6.76061L55.6035 7.55609C57.0313 7.84164 58.0307 8.31077 58.6018 8.96346C59.1729 9.61616 59.4585 10.4116 59.4585 11.3499C59.4585 12.3085 59.2035 13.155 58.6936 13.8893C58.1837 14.6032 57.4698 15.1539 56.5519 15.5414C55.6341 15.9289 54.5735 16.1227 53.3701 16.1227Z" fill="currentColor" />
      <path d="M70.3915 16.1227C68.9433 16.1227 67.6481 15.8066 66.5059 15.1743C65.3841 14.542 64.507 13.6343 63.8747 12.4513C63.2424 11.2479 62.9263 9.82012 62.9263 8.16799C62.9263 6.51585 63.2424 5.09828 63.8747 3.91527C64.507 2.71186 65.3739 1.79401 66.4753 1.16171C67.5767 0.529407 68.8311 0.213257 70.2385 0.213257C71.6662 0.213257 72.8798 0.519208 73.8793 1.13111C74.8991 1.74301 75.6742 2.57928 76.2045 3.63991C76.7348 4.68015 77 5.85296 77 7.15835C77 7.50509 76.9898 7.82124 76.9694 8.1068C76.949 8.39235 76.9184 8.64731 76.8776 8.87168H64.5172V6.69942H75.8068L74.5524 6.94418C74.5524 5.47562 74.1444 4.3436 73.3286 3.54812C72.5331 2.75265 71.4827 2.35492 70.1773 2.35492C69.1778 2.35492 68.311 2.58948 67.5767 3.0586C66.8628 3.50733 66.3019 4.17023 65.894 5.04729C65.5064 5.90395 65.3127 6.94418 65.3127 8.16799C65.3127 9.37139 65.5166 10.4116 65.9246 11.2887C66.3325 12.1657 66.9036 12.8388 67.6379 13.308C68.3926 13.7567 69.29 13.9811 70.3303 13.9811C71.4521 13.9811 72.3597 13.7669 73.0532 13.3386C73.7671 12.9102 74.3382 12.3289 74.7666 11.5946L76.694 12.7267C76.3065 13.4201 75.8068 14.0219 75.1949 14.5318C74.6034 15.0417 73.8997 15.4394 73.0838 15.725C72.2884 15.9901 71.3909 16.1227 70.3915 16.1227Z" fill="currentColor" />
    </svg>
  )
}

function SocialLink({ label, href, children }: { label: string; href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" aria-label={label} className="flex h-9 w-9 items-center justify-center">
      {children}
    </a>
  )
}

function MenuCloseIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path d="M11.5147 28.4852L28.4853 11.5147" stroke="currentColor" strokeWidth="2" strokeMiterlimit="10" strokeLinecap="square" />
      <path d="M11.5147 11.5148L28.4853 28.4853" stroke="currentColor" strokeWidth="2" strokeMiterlimit="10" strokeLinecap="square" />
    </svg>
  )
}

function DiscordIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 21 21" aria-hidden="true">
      <path fill="currentColor" d="M15.88 5.41a9.5 9.5 0 0 0-3.26-1c-.14.25-.4.83-.48.86a8.7 8.7 0 0 0-3.66 0c-.08-.03-.34-.61-.48-.86a9.4 9.4 0 0 0-3.26 1C2.7 8.53 2.13 11.55 2.41 14.54a.1.1 0 0 0 .02.04 10.6 10.6 0 0 0 4 2.06c.02 0 .04 0 .05-.02.31-.42.58-.86.81-1.33.02-.03 0-.05-.03-.06a7 7 0 0 1-1.25-.6c-.03-.02-.03-.06 0-.08l.25-.2c2.67 1.2 5.5 1.2 8.14 0l.25.2c.03.02.03.06 0 .08-.4.23-.82.43-1.25.6-.03.01-.03.03-.02.06.23.47.5.91.82 1.33.01.02.03.03.05.02a10.6 10.6 0 0 0 4-2.06c.33-3.45-.56-6.45-2.36-9.11Zm-8.2 7.31c-.79 0-1.44-.72-1.44-1.61s.64-1.61 1.44-1.61 1.44.73 1.43 1.61c0 .89-.64 1.61-1.43 1.61Zm5.32 0c-.79 0-1.44-.72-1.44-1.61s.64-1.61 1.44-1.61 1.44.73 1.43 1.61c0 .89-.63 1.61-1.43 1.61Z" />
    </svg>
  )
}

function InstagramIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="17.15" cy="6.85" r="1.05" fill="currentColor" />
    </svg>
  )
}

function SpotifyIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M12 3.2a8.8 8.8 0 1 0 .01 17.61A8.8 8.8 0 0 0 12 3.2Zm4.05 12.7a.55.55 0 0 1-.76.18c-2.08-1.27-4.7-1.56-7.78-.85a.55.55 0 0 1-.25-1.07c3.37-.77 6.26-.44 8.61.94.23.14.31.45.18.7Zm1.08-2.4a.69.69 0 0 1-.95.23c-2.38-1.46-6.01-1.89-8.82-1.03a.69.69 0 1 1-.4-1.32c3.22-.97 7.24-.5 9.94 1.16.3.18.4.58.23.96Zm.1-2.5C14.7 9.5 9.9 9.34 7.1 10.2a.82.82 0 1 1-.48-1.57c3.2-.97 8.5-.78 11.85 1.27a.82.82 0 0 1-.84 1.4Z" />
    </svg>
  )
}

function XSocialIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M14.7 10.3 22.4 1.5h-1.8l-6.7 7.6L8.4 1.5H2l8.1 11.5L2 22.5h1.8l7.1-8.1 5.7 8.1H22l-7.3-12.2Zm-2.5 2.8-.8-1.2-6.6-9.2h2.8l5.3 7.4.8 1.2 6.9 9.6h-2.8l-5.6-7.8Z" />
    </svg>
  )
}

function MenuIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path d="M6.25 12.5H33.75" stroke="currentColor" strokeWidth="2" strokeMiterlimit="10" strokeLinecap="square" />
      <path d="M6.25 20H33.75" stroke="currentColor" strokeWidth="2" strokeMiterlimit="10" strokeLinecap="square" />
      <path d="M6.25 27.5H33.75" stroke="currentColor" strokeWidth="2" strokeMiterlimit="10" strokeLinecap="square" />
    </svg>
  )
}

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <path d="M4 6.5 8 10.5 12 6.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}

function FilterIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M2 3.5h10M4 7h6M6 10.5h2" fill="none" stroke="currentColor" />
    </svg>
  )
}

export function EditProfileDialog() {
  const verse = useVerse()
  const [name, setName] = useState(verse.profileName)
  const [bio, setBio] = useState(verse.profileBio)
  const [avatar, setAvatar] = useState(verse.profileAvatar)
  const [banner, setBanner] = useState(verse.profileBanner)

  useEffect(() => {
    if (!verse.editProfileOpen) return
    setName(verse.profileName)
    setBio(verse.profileBio)
    setAvatar(verse.profileAvatar)
    setBanner(verse.profileBanner)
  }, [verse.editProfileOpen, verse.profileName, verse.profileBio, verse.profileAvatar, verse.profileBanner])

  if (!verse.editProfileOpen) return null

  async function readImage(file: File, max: number) {
    const url = URL.createObjectURL(file)
    try {
      const image = await loadImage(url)
      const scale = Math.min(1, max / Math.max(image.width, image.height))
      const canvas = document.createElement("canvas")
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      const context = canvas.getContext("2d")
      if (!context) return ""
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      return canvas.toDataURL("image/jpeg", 0.85)
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => verse.setEditProfileOpen(false)}>
      <div className="max-h-[90vh] w-full max-w-lg overflow-auto bg-white p-6 shadow-xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium">Edit profile</h2>
          <button aria-label="Close" className="text-xl text-muted" onClick={() => verse.setEditProfileOpen(false)}>
            ×
          </button>
        </div>
        <label className="mt-6 block text-[11px] tracking-[0.14em] text-muted uppercase">Avatar</label>
        <div className="mt-2 flex items-center gap-3">
          <Avatar name={name || verse.profileName} src={avatar} />
          <input
            type="file"
            accept="image/*"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void readImage(file, 256).then(setAvatar)
            }}
          />
        </div>
        <label className="mt-5 block text-[11px] tracking-[0.14em] text-muted uppercase">Banner</label>
        {banner && <img src={banner} alt="" className="mt-2 h-24 w-full object-cover" />}
        <input
          className="mt-2 block text-sm"
          type="file"
          accept="image/*"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void readImage(file, 1400).then(setBanner)
          }}
        />
        <label className="mt-5 block text-[11px] tracking-[0.14em] text-muted uppercase">Name</label>
        <input value={name} onChange={(event) => setName(event.target.value)} className="mt-2 w-full border border-line px-3 py-2 text-sm outline-none" />
        <label className="mt-5 block text-[11px] tracking-[0.14em] text-muted uppercase">Bio</label>
        <textarea value={bio} onChange={(event) => setBio(event.target.value)} rows={4} className="mt-2 w-full resize-y border border-line px-3 py-2 text-sm outline-none" />
        <p className="mt-6 text-[11px] tracking-[0.14em] text-muted uppercase">External wallets</p>
        <p className="mt-2 text-sm">{verse.collector.walletLabel}</p>
        <p className="mt-1 text-[12px] text-muted">Saved on this device. Nothing is sent to Verse.</p>
        <div className="mt-6 flex justify-end">
          <button
            className="bg-ink px-5 py-2 text-sm text-white"
            onClick={() => {
              verse.setProfileName(name.trim() || verse.collector.name)
              verse.setProfileBio(bio)
              verse.setProfileAvatar(avatar)
              verse.setProfileBanner(banner)
              verse.setEditProfileOpen(false)
              verse.notify("Profile saved on this device.")
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error("image"))
    image.src = url
  })
}

export function PreviewToggle() {
  const verse = useVerse()
  if (verse.chromeHidden || verse.editProfileOpen || verse.sidebarOpen) return null
  const pencilPage = verse.page.name === "gallery" || verse.page.name === "all" || verse.page.name === "activity" || verse.page.name === "artist"
  if (verse.asOwner && pencilPage) {
    return (
      <button
        type="button"
        aria-label="Customise gallery"
        title="Customise gallery"
        className="fixed bottom-7 left-4 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-[#E4E4E4] text-[#484848] shadow-[0_4px_12px_rgba(6,6,6,0.10)] hover:text-[#060606]"
        onClick={() => verse.setSidebarOpen(!verse.sidebarOpen)}
      >
        <PencilIcon />
      </button>
    )
  }
  return null
}

function GalleryViewSwitch({ view }: { view: "stage" | "thumbnails" | "contact" }) {
  const verse = useVerse()
  const options = [
    ["stage", "Gallery", "/@jamie"],
    ["thumbnails", "Thumbnails", "/@jamie/thumbnails"],
    ["contact", "Contact sheet", "/@jamie/contact"],
  ] as const
  return (
    <div className="flex items-center" role="tablist" aria-label="Gallery view">
      {options.map(([id, label, path]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-label={label}
          aria-selected={view === id}
          title={label}
          className={cx("flex h-5 w-8 items-center justify-center", view === id ? "text-[#060606]" : "text-[#636363]")}
          onClick={() => verse.go(path)}
        >
          <GalleryViewIcon kind={id} />
        </button>
      ))}
    </div>
  )
}

function GalleryViewIcon({ kind }: { kind: "stage" | "thumbnails" | "contact" }) {
  const frame = {
    width: 16,
    height: 16,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.25,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    className: "h-[18px] w-[18px] md:h-4 md:w-4",
  }
  if (kind === "thumbnails") {
    return (
      <svg {...frame}>
        <rect width="7" height="7" x="3" y="3" rx="1" />
        <rect width="7" height="7" x="14" y="3" rx="1" />
        <rect width="7" height="7" x="14" y="14" rx="1" />
        <rect width="7" height="7" x="3" y="14" rx="1" />
      </svg>
    )
  }
  if (kind === "contact") {
    return (
      <svg {...frame}>
        <rect width="18" height="18" x="3" y="3" rx="2" />
        <path d="M3 9h18" />
        <path d="M3 15h18" />
        <path d="M9 3v18" />
        <path d="M15 3v18" />
      </svg>
    )
  }
  return (
    <svg {...frame}>
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M21 9H3" />
      <path d="M21 15H3" />
    </svg>
  )
}

function SearchGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  )
}

function FilterCloseIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6 18 18M18 6 6 18" />
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M10.3637 3C8.90728 3 7.4836 3.43187 6.27266 4.24099C5.06173 5.05011 4.11792 6.20015 3.56058 7.54567C3.00325 8.89119 2.85743 10.3718 3.14155 11.8002C3.42568 13.2286 4.12699 14.5406 5.15681 15.5704C6.18663 16.6003 7.4987 17.3016 8.92709 17.5857C10.3555 17.8698 11.8361 17.724 13.1816 17.1667C14.5271 16.6093 15.6771 15.6655 16.4863 14.4546C17.2954 13.2437 17.7273 11.82 17.7273 10.3636C17.7271 8.41069 16.9513 6.5378 15.5704 5.15688C14.1895 3.77597 12.3166 3.00012 10.3637 3V3Z" fill="none" stroke="currentColor" strokeWidth="2" strokeMiterlimit="10" strokeLinecap="square" />
      <path d="M15.8573 15.8582L21 21.0008" fill="none" stroke="currentColor" strokeWidth="2" strokeMiterlimit="10" strokeLinecap="square" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M10 2.2A6 6 0 1 0 13.8 10 4.8 4.8 0 0 1 10 2.2Z" fill="none" stroke="currentColor" />
    </svg>
  )
}
