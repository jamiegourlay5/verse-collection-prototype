import { useEffect, useState } from "react"

const STEPS = [80, 160, 320, 480, 640, 980, 1400, 2400, 3840]

// Stills whose CDN JPEG/PNG is a flat light plate. Local files keep the artwork
// and leave that plate transparent so it sits on the section background.
const PLATE_CUTOUTS: Record<string, string> = {
  "47255c69-a201-4efe-bfa5-0f7f2f8a4223.gif": "cutouts/47255c69-a201-4efe-bfa5-0f7f2f8a4223.png",
  "77b18e0d-c53a-40c6-9107-420bafa3e207.gif": "cutouts/77b18e0d-c53a-40c6-9107-420bafa3e207.png",
  "33b9c545-fc6e-451d-a6ef-efad60551242.gif": "cutouts/33b9c545-fc6e-451d-a6ef-efad60551242.png",
}

function plateCutout(template: string) {
  for (const [token, file] of Object.entries(PLATE_CUTOUTS)) {
    if (template.includes(token)) return `${import.meta.env.BASE_URL}${file}`
  }
  return null
}

export function imageUrl(template: string, width: number, format: "webp" | "gif" | "jpeg" | "png" = "webp") {
  if (!template) return ""
  const step = STEPS.find((size) => size >= width) ?? 3840
  return template.replace("{{SIZE}}", `w${step}`).replace("{{FORMAT}}", format)
}

export function artworkSources(image: string, animated: boolean | undefined, size: number, animate: boolean) {
  const isAnimated = Boolean(animated || image.toLowerCase().includes(".gif"))
  const cutout = plateCutout(image)
  const still = cutout ?? imageUrl(image, size, isAnimated ? "png" : "webp")
  const live = animate && isAnimated && !cutout ? imageUrl(image, 640, "gif") : null
  return { still, live }
}

const preloaded = new Set<string>()

export function preloadImage(url: string | null) {
  if (!url || preloaded.has(url)) return
  preloaded.add(url)
  const image = new Image()
  image.decoding = "async"
  image.src = url
}

export function ArtImage({
  image,
  animated,
  size,
  alt,
  className,
  animate = false,
  eager = false,
}: {
  image: string
  animated?: boolean
  size: number
  alt: string
  className?: string
  animate?: boolean
  eager?: boolean
}) {
  const { still, live } = artworkSources(image, animated, size, animate)
  const [gifReady, setGifReady] = useState<string | null>(null)
  useEffect(() => {
    if (!live) return
    let cancel = false
    const next = new Image()
    next.src = live
    next.decode?.().then(() => {
      if (!cancel) setGifReady(live)
    }).catch(() => {})
    return () => {
      cancel = true
    }
  }, [live])
  if (!image) {
    return <div className={className} />
  }
  // Show the still on the same render the work changes. The animated file,
  // which can be several megabytes, replaces it only after it has decoded.
  const src = live && gifReady === live ? live : still
  return <img src={src} alt={alt} className={className} loading={eager || animate ? "eager" : "lazy"} decoding="async" />
}
