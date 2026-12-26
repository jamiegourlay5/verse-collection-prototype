import puppeteer from "puppeteer-core"
import { mkdir } from "node:fs/promises"
import path from "node:path"

const base = process.env.APP_URL || "http://127.0.0.1:5174"
const outDir = path.resolve("screenshots")
await mkdir(outDir, { recursive: true })
const browser = await puppeteer.launch({
  executablePath: "/usr/local/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-gpu", "--hide-scrollbars"],
})
const page = await browser.newPage()
const errors = []
page.on("pageerror", (error) => errors.push(String(error)))

async function shot(name) {
  await page.screenshot({ path: path.join(outDir, name) })
  console.log("shot", name)
}

function report(label, value) {
  console.log(label, JSON.stringify(value))
}

async function measureArt() {
  return page.evaluate(() => {
    const art = [...document.querySelectorAll("[data-artwork]")].sort((a, b) => {
      const ar = a.getBoundingClientRect()
      const br = b.getBoundingClientRect()
      const visible = (rect) => Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0))
      return visible(br) - visible(ar)
    })[0]
    const img = art?.querySelector("img")
    const bar = document.querySelector("header")
    const profile = document.querySelector(".sticky.top-0")
    const rect = art?.getBoundingClientRect()
    const imgRect = img?.getBoundingClientRect()
    const barRect = bar?.getBoundingClientRect()
    const profileRect = profile?.getBoundingClientRect()
    const vh = window.innerHeight
    const vw = window.innerWidth
    const fullyIn = rect
      ? rect.top >= -1 && rect.left >= -1 && rect.bottom <= vh + 1 && rect.right <= vw + 1 && rect.height > 180 && rect.width > 180
      : false
    const imgIn = imgRect
      ? imgRect.top >= (rect?.top ?? 0) - 1 && imgRect.bottom <= (rect?.bottom ?? vh) + 1 && imgRect.height > 80
      : false
    return {
      vh,
      vw,
      fullyIn,
      imgIn,
      art: rect && { top: Math.round(rect.top), bottom: Math.round(rect.bottom), h: Math.round(rect.height), w: Math.round(rect.width) },
      img: imgRect && { top: Math.round(imgRect.top), bottom: Math.round(imgRect.bottom), h: Math.round(imgRect.height) },
      header: barRect && { top: Math.round(barRect.top), bottom: Math.round(barRect.bottom), h: Math.round(barRect.height) },
      profile: profileRect && { top: Math.round(profileRect.top), h: Math.round(profileRect.height), overflow: (profile?.scrollWidth ?? 0) > (profile?.clientWidth ?? 0) + 2 },
    }
  })
}

async function openGallery() {
  await page.goto(`${base}/?v=4#/@jamie`, { waitUntil: "domcontentloaded" })
  await page.evaluate(() => localStorage.clear())
  await page.goto(`${base}/?v=4#/@jamie`, { waitUntil: "domcontentloaded" })
  await page.waitForSelector("[data-artwork] img")
  await page.waitForFunction(() => {
    const img = document.querySelector("[data-artwork] img")
    return img && img.complete && img.naturalWidth > 0
  })
}

const failures = []
function expect(cond, message) {
  if (!cond) failures.push(message)
  console.log(cond ? "ok" : "FAIL", message)
}

await page.setViewport({ width: 1440, height: 900 })
await openGallery()
const follow = await page.evaluate(() => {
  const button = [...document.querySelectorAll("button")].find((node) => node.textContent?.trim() === "Follow")
  if (!button) return null
  const style = getComputedStyle(button)
  return { color: style.color, background: style.backgroundColor }
})
report("follow", follow)
expect(follow?.color === "rgb(255, 255, 255)", "follow text is white")
expect(follow?.background === "rgb(22, 22, 22)", "follow background is ink")

const at1440 = await measureArt()
report("1440", at1440)
expect(at1440.fullyIn && at1440.imgIn, "artwork fully inside 1440x900")
expect(at1440.profile?.h >= 52 && at1440.profile?.h <= 60, "profile bar is about 56px at 1440")
expect(at1440.profile?.overflow === false, "profile bar does not overflow at 1440")
await shot("20-gallery-1440.png")

await page.evaluate(() => {
  document.querySelector("[data-screen='gallery']")?.scrollBy(0, 200)
})
await page.waitForFunction(() => {
  const header = document.querySelector("header")
  if (!header) return false
  return header.getBoundingClientRect().bottom <= 0
})
await shot("21-header-hidden-1440.png")
const hidden = await measureArt()
report("1440-scrolled", hidden)
expect(hidden.fullyIn && hidden.imgIn, "artwork still fully inside after header hides")
expect(hidden.profile?.top === 0, "profile bar sticks to the top when the site header hides")

await new Promise((resolve) => setTimeout(resolve, 500))
await page.evaluate(() => {
  document.querySelector("[data-screen='gallery']")?.scrollTo(0, 0)
})
await page.waitForFunction(() => {
  const header = document.querySelector("header")
  return header && header.getBoundingClientRect().top >= -1
})

await page.click("button[aria-label='About this profile']")
await page.waitForFunction(() => /@jamie/.test(document.body.innerText) && /followers/.test(document.body.innerText))
await shot("22-about.png")

await page.evaluate(() => {
  const button = [...document.querySelectorAll("button")].find((node) => node.textContent?.trim() === "All works")
  button?.click()
})
await page.waitForSelector("[data-screen='all-works']")
await page.waitForFunction(() => /Collected /.test(document.body.innerText) && /Recently collected/.test(document.body.innerText))
const sorts = await page.evaluate(() => {
  const select = document.querySelector("[aria-label='Sort']")
  return select ? [...select.options].map((option) => option.textContent) : []
})
report("sorts", sorts)
expect(sorts.join("|") === "Recently collected|Oldest collected|Price high to low|Price low to high|Artist A–Z|Recently minted", "all works sorts")
await shot("23-all-works.png")

await page.setViewport({ width: 1280, height: 800 })
await page.evaluate(() => {
  location.hash = "#/@jamie"
})
await page.waitForSelector("[data-artwork] img")
await page.waitForFunction(() => {
  const img = document.querySelector("[data-artwork] img")
  return img && img.complete && img.naturalWidth > 0
})
const at1280 = await measureArt()
report("1280", at1280)
expect(at1280.fullyIn && at1280.imgIn, "artwork fully inside 1280x800")
expect(at1280.profile?.h >= 52 && at1280.profile?.h <= 60, "profile bar is about 56px at 1280")
expect(at1280.profile?.overflow === false, "profile bar does not overflow at 1280")
await shot("24-gallery-1280.png")

await page.click("button[aria-label='Full screen']")
await page.waitForFunction(() => !document.querySelector("header") && !document.body.innerText.includes("Preview:"))
const full = await measureArt()
report("fullscreen", full)
expect(full.fullyIn && full.imgIn, "artwork fully inside fullscreen")
expect(!full.header && !full.profile, "fullscreen hides both bars")
await shot("25-fullscreen.png")
await page.keyboard.press("Escape")
await page.waitForSelector("header")

await page.click("button[aria-label='Preview: Visitor'], button")
const openedPreview = await page.evaluate(() => {
  const pill = [...document.querySelectorAll("button")].find((node) => node.textContent?.includes("Preview:"))
  pill?.click()
  return Boolean(pill)
})
expect(openedPreview, "preview pill opens")
await page.waitForFunction(() => [...document.querySelectorAll("button")].some((node) => node.textContent?.trim() === "Your profile"))
await page.evaluate(() => {
  const button = [...document.querySelectorAll("button")].find((node) => node.textContent?.trim() === "Your profile")
  button?.click()
})
await page.waitForFunction(() => document.body.innerText.includes("Edit profile"))
await page.setViewport({ width: 1440, height: 900 })
const ownerBar = await measureArt()
report("owner-bar", ownerBar.profile)
expect(ownerBar.profile?.overflow === false, "owner profile bar does not overflow at 1440")
await shot("26-owner-bar.png")

await page.evaluate(() => {
  const button = [...document.querySelectorAll("button")].find((node) => node.textContent?.trim() === "All works")
  button?.click()
})
await page.waitForSelector("[data-screen='all-works']")
await page.hover("[data-screen='all-works'] .group")
const hiddenCheck = await page.evaluate(() => {
  const card = document.querySelector("[data-screen='all-works'] .group")
  const title = card?.getAttribute("data-title")
  const artist = card?.getAttribute("data-artist")
  const gallery = [...(card?.querySelectorAll("[role='switch']") ?? [])].find((node) => node.getAttribute("aria-label") === "In gallery")
  gallery?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }))
  return { title, artist }
})
await page.waitForFunction(() => /hidden from gallery/i.test(document.body.innerText))
await page.evaluate((artist) => {
  location.hash = `#/@jamie/artist/${artist}`
}, hiddenCheck.artist)
await page.waitForSelector("[data-screen='artist']")
const stillCurated = await page.evaluate((title) => !document.body.innerText.includes(title), hiddenCheck.title)
report("hidden-title", hiddenCheck)
expect(stillCurated, "hiding a work removes it from the curated gallery")
await page.evaluate(() => {
  location.hash = "#/@jamie/all"
})
await page.waitForFunction(
  (title) => document.body.innerText.toLowerCase().includes(title.toLowerCase()) && /hidden from gallery/i.test(document.body.innerText),
  {},
  hiddenCheck.title,
)
expect(true, "hidden work stays in all works")
await page.setViewport({ width: 1280, height: 800 })
const ownerNarrow = await page.evaluate(() => {
  const profile = document.querySelector(".sticky.top-0")
  return { overflow: (profile?.scrollWidth ?? 0) > (profile?.clientWidth ?? 0) + 2, h: profile?.getBoundingClientRect().height }
})
report("owner-1280", ownerNarrow)
expect(ownerNarrow.overflow === false, "owner profile bar does not overflow at 1280")

await page.evaluate(() => {
  location.hash = "#/@jamie/activity"
})
await page.waitForSelector("[data-screen='activity']")
const clearance = await page.evaluate(() => {
  const scroller = document.querySelector("[data-screen='activity']")
  scroller.scrollTop = scroller.scrollHeight
  const rows = [...scroller.querySelectorAll("button.grid")]
  const last = rows[rows.length - 1]?.getBoundingClientRect()
  const pill = [...document.querySelectorAll("div.fixed")].map((node) => node.getBoundingClientRect()).find((rect) => rect.bottom > window.innerHeight - 80)
  return {
    lastBottom: last ? Math.round(last.bottom) : null,
    pillTop: pill ? Math.round(pill.top) : null,
    vh: window.innerHeight,
  }
})
report("activity-clearance", clearance)
expect(clearance.lastBottom != null && clearance.pillTop != null && clearance.lastBottom <= clearance.pillTop + 1, "activity last row clears the preview pill")

await page.evaluate(() => {
  location.hash = "#/@jamie/manage"
})
await page.waitForSelector("[data-screen='works']")
const manageClearance = await page.evaluate(() => {
  const scroller = document.querySelector("[data-screen='works']")
  scroller.scrollTop = scroller.scrollHeight
  const rows = [...scroller.querySelectorAll("article")]
  const last = rows[rows.length - 1]?.getBoundingClientRect()
  const pill = [...document.querySelectorAll("div.fixed")].map((node) => node.getBoundingClientRect()).find((rect) => rect.bottom > window.innerHeight - 80)
  return {
    lastBottom: last ? Math.round(last.bottom) : null,
    pillTop: pill ? Math.round(pill.top) : null,
    count: rows.length,
  }
})
report("manage-clearance", manageClearance)
expect(manageClearance.lastBottom != null && manageClearance.pillTop != null && manageClearance.lastBottom <= manageClearance.pillTop + 1, "manage last row clears the preview pill")

if (errors.length) console.log("PAGE ERRORS\n" + [...new Set(errors)].slice(0, 8).join("\n"))
await browser.close()
if (failures.length) {
  console.log("FAILURES\n" + failures.join("\n"))
  process.exit(1)
}
console.log("ok")
