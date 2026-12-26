import { useState } from "react"
import { ArtImage } from "../images"
import { useVerse } from "../store"
import { enteredPrice, formatUsd } from "../format"
import { Empty, cx } from "./Chrome"
export function AllWorks() {
  const verse = useVerse()
  const works = verse.allWorks

  return (
    <div data-screen="all-works" className="mx-auto w-full max-w-[1200px] px-4 pt-8 pb-16 md:px-8 xl:px-0">
      {works.length === 0 ? (
        <Empty title="No works" body="Nothing in this collection matches that search." />
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 xl:grid-cols-4 xl:gap-x-16 xl:gap-y-16">
          {works.map((work) => {
            const listing = verse.listingOf(work)
            const offer = listing ? verse.offerFor(work.id) : null
            const price = listing ? enteredPrice(listing) : null
            const hidden = verse.asOwner && !verse.isInGallery(work.id)
            return (
              <div key={work.id} data-artist={work.artistSlug} data-title={work.title} className={cx("group relative min-w-0 text-center", hidden && "opacity-70")}>
                <div className="relative aspect-square bg-[#f5f5f5]">
                  <button className="absolute inset-0 z-0 overflow-hidden" onClick={() => verse.openWork(work.id)} aria-label={`Open ${work.title}`}>
                    <ArtImage
                      image={work.image}
                      animated={work.animated}
                      size={480}
                      alt={`${work.artist}, ${work.title}`}
                      className="absolute inset-0 h-full w-full object-contain"
                    />
                  </button>
                  {verse.asOwner && <SalePanel workId={work.id} />}
                </div>
                <div className="mt-4 text-center font-sans text-[12px] leading-[17px] font-medium text-[#060606]">{work.artist}</div>
                <div className="text-center font-sans text-[12px] leading-[17px] font-normal text-[#060606] italic">{work.title}</div>
                {hidden && <div className="mt-1 text-[11px] text-[#9e9e9e]">Hidden</div>}
                {price && <div className="mt-1 text-[12px] leading-[16.8px] font-medium text-[#060606]">{price}</div>}
                {offer && (
                  <div className="mt-1 text-[11px] leading-[16px] text-[rgba(0,0,0,0.6)]">Offer {formatUsd(offer.usd)}</div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function SalePanel({ workId }: { workId: string }) {
  const verse = useVerse()
  const [amount, setAmount] = useState("")
  return (
    <div className="sale-panel absolute inset-x-0 top-full z-20 hidden rounded-b-[12px] bg-[#f5f5f5] px-2.5 pt-2 pb-2.5 shadow-[0_8px_16px_rgba(6,6,6,0.12)] md:block">
      <div className="flex items-center gap-2">
        <label className="flex h-8 min-w-0 flex-1 items-center gap-1 rounded-md border border-[#d2d2d2] bg-white px-2">
          <input
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            inputMode="decimal"
            placeholder="0.00"
            aria-label="List price"
            className="w-full min-w-0 bg-transparent text-[13px] text-[#060606] outline-none"
          />
          <span className="shrink-0 text-[11px] text-[#9e9e9e]">ETH</span>
        </label>
        <button
          type="button"
          className="h-8 shrink-0 rounded-md bg-[#060606] px-2 text-[11px] font-medium text-white"
          onClick={() => verse.openList([workId])}
        >
          List for sale
        </button>
      </div>
    </div>
  )
}
