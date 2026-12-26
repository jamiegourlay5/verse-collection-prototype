import type { Listing, Work } from "./types"

export const CHAIN_OPTIONS: { id: string; label: string }[] = [
  { id: "ETHEREUM", label: "Ethereum" },
  { id: "BASE", label: "Base" },
  { id: "SHAPE", label: "Shape" },
  { id: "SOLANA", label: "Solana" },
  { id: "TEZOS", label: "Tezos" },
  { id: "NONE", label: "Other" },
]

export function chainLabel(chain: string) {
  return CHAIN_OPTIONS.find((item) => item.id === chain)?.label ?? chain
}

export function nativeCurrency(chain: string) {
  if (chain === "TEZOS") return "XTZ"
  if (chain === "SOLANA") return "SOL"
  if (chain === "NONE") return "USD"
  return "ETH"
}

export function formatUsd(value: number) {
  if (!Number.isFinite(value)) return ""
  if (value === 0) return "$0"
  if (value >= 100 || (value >= 1 && Math.abs(value - Math.round(value)) < 0.001)) {
    return `$${Math.round(value).toLocaleString("en-US")}`
  }
  return `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function formatCrypto(value: string, currency: string) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return `${value} ${currency}`
  const digits = amount >= 1 ? 4 : 6
  return `${amount.toLocaleString("en-US", { maximumFractionDigits: digits })} ${currency}`
}

export function pricedListing(work: Work, amount: number, rates: Record<string, number>): Listing {
  const currency = work.price?.currency || nativeCurrency(work.chain)
  const rate = currency === "USD" ? 1 : rates[currency]
  const usd = rate != null && Number.isFinite(rate) ? amount * rate : null
  return { value: String(amount), currency, usd }
}

export function enteredPrice(listing: Listing) {
  if (listing.currency === "USD") return listing.usd != null ? formatUsd(listing.usd) : `${listing.value} USD`
  return formatCrypto(listing.value, listing.currency)
}

export function priceLabel(listing: Listing) {
  if (listing.usd != null) return formatUsd(listing.usd)
  return formatCrypto(listing.value, listing.currency)
}

export function formatShortDate(iso: string) {
  const date = new Date(iso)
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  const year = String(date.getFullYear()).slice(2)
  return `${month}/${day}/${year}`
}

export function formatLongDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

export function formatCount(value: number) {
  return value.toLocaleString("en-US")
}

export function workCountLabel(count: number) {
  return `${formatCount(count)} ${count === 1 ? "work" : "works"}`
}

export function activityLabel(type: string) {
  if (type === "OFFER_ACCEPTED") return "Accepted"
  if (type === "OFFER_DECLINED") return "Declined"
  if (type === "SM_LISTED" || type === "OS_LISTED") return "Listing"
  if (type === "SM_DELISTED") return "Delisted"
  if (type === "PM_SALE" || type === "ONCHAIN_MINT") return "Initial sale"
  if (type.includes("OFFER")) return "Offer"
  if (type.includes("SALE")) return "Sale"
  if (type.includes("TRANSFER")) return "Transfer"
  return "Transfer"
}

export function activityGroup(type: string) {
  const label = activityLabel(type)
  if (label === "Initial sale") return "mint"
  if (label === "Delisted" || label === "Listing") return "listing"
  if (label === "Sale") return "sale"
  if (label === "Offer" || label === "Accepted" || label === "Declined") return "offer"
  if (label === "Transfer") return "transfer"
  return "other"
}

export function formatRelative(iso: string) {
  const diff = Date.now() - Date.parse(iso)
  if (!Number.isFinite(diff)) return ""
  const minutes = Math.round(diff / 60000)
  if (minutes < 1) return "Just now"
  if (minutes < 60) return minutes === 1 ? "1 minute ago" : `${minutes} minutes ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return hours === 1 ? "1 hour ago" : `${hours} hours ago`
  const days = Math.round(hours / 24)
  if (days < 30) return days === 1 ? "1 day ago" : `${days} days ago`
  const months = Math.round(days / 30)
  if (months < 12) return months === 1 ? "1 month ago" : `${months} months ago`
  const years = Math.round(days / 365)
  return years === 1 ? "1 year ago" : `${years} years ago`
}

export function acquiredTime(work: Work) {
  if (!work.acquired) return 0
  const time = Date.parse(work.acquired)
  if (!Number.isFinite(time)) return 0
  const year = new Date(time).getUTCFullYear()
  if (year < 2009 || year > 2100) return 0
  return time
}

export function currenciesFor(works: Work[]) {
  const natives = new Set(works.map((work) => nativeCurrency(work.chain)))
  const options = ["USD"]
  if (natives.size === 1) {
    const native = [...natives][0]
    if (native !== "USD") options.unshift(native)
  }
  return options
}
