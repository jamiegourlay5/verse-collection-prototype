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
const failures = []
function expect(cond, message) {
  console.log(cond ? "ok" : "FAIL", message)
  if (!cond) failures.push(message)
}

async function shot(name) {
  await page.screenshot({ path: path.join(outDir, name) })
  console.log("shot", name)
}

await page.setViewport({ width: 1440, height: 900 })
await page.goto(`${base}/?r=8#/@jamie`, { waitUntil: "domcontentloaded" })
await page.evaluate(() => localStorage.clear())
await page.goto(`${base}/?r=8#/@jamie`, { waitUntil: "domcontentloaded" })
await page.waitForSelector("[data-artwork] img")
await page.waitForFunction(() => {
  const img = document.querySelector("[data-artwork] img")
  return img && img.complete && img.naturalWidth > 0
})

const chrome = await page.evaluate(() => {
  const header = document.querySelector("header")
  const profile = document.querySelector(".sticky.top-0")
  const sort = document.querySelector("[data-sort-control]")
  const labels = [...document.querySelectorAll(".sticky.top-0 nav button")].map((node) => node.textContent.trim())
  const galleryButtons = [...document.querySelectorAll("button")].filter((node) => node.textContent.trim() === "Gallery").length
  const next = document.querySelectorAll("[data-stage]")[1]?.getBoundingClientRect()
  const scroller = document.querySelector("[data-screen='page']").getBoundingClientRect()
  const art = document.querySelector("[data-artwork]").getBoundingClientRect()
  return {
    headerPosition: getComputedStyle(header).position,
    headerTransition: getComputedStyle(header).transitionProperty,
    headerTop: Math.round(header.getBoundingClientRect().top),
    profileTop: profile ? Math.round(profile.getBoundingClientRect().top) : null,
    sort: sort && { left: Math.round(sort.getBoundingClientRect().left), width: Math.round(sort.getBoundingClientRect().width), top: Math.round(sort.getBoundingClientRect().top) },
    labels,
    galleryButtons,
    peek: next ? Math.round(next.top - scroller.bottom) : null,
    artBottom: Math.round(art.bottom),
    scrollerBottom: Math.round(scroller.bottom),
    artTop: Math.round(art.top),
    first: document.querySelector("[data-stage] h2")?.textContent,
  }
})
console.log("chrome", JSON.stringify(chrome))
expect(chrome.headerPosition !== "fixed" && chrome.headerPosition !== "sticky", "header is in normal flow")
expect(chrome.headerTop >= -1 && chrome.headerTop <= 1, "header starts at the top of the page")
expect(!/transform/.test(chrome.headerTransition), "header has no transform transition")
expect(chrome.labels.join(" · ") === "Gallery · All works · Activity", "visitor tabs")
expect(chrome.galleryButtons === 1, "Gallery appears once as a tab")
expect(chrome.first === "tinysoul", "featured order starts with tinysoul")
expect(chrome.peek != null && chrome.peek >= -1, "next artist stage does not peek")
expect(chrome.artBottom <= chrome.scrollerBottom + 1 && chrome.artTop >= 0, "artwork fits in the first screen")
await shot("27-gallery-visitor-1440.png")

await page.select("[data-sort-control]", "recent")
await page.waitForFunction(() => document.querySelector("[data-stage] h2")?.textContent === "Oscar Murillo")
const recentFirst = await page.evaluate(() => document.querySelector("[data-stage] h2")?.textContent)
expect(recentFirst === "Oscar Murillo", "recently collected reorders artists")

await page.select("[data-sort-control]", "alpha")
await page.waitForFunction(() => document.querySelector("[data-stage] h2")?.textContent === "0xDEAFBEEF")
const alphaFirst = await page.evaluate(() => document.querySelector("[data-stage] h2")?.textContent)
expect(alphaFirst === "0xDEAFBEEF", "artist A–Z reorders artists")
const gallerySortBox = await page.evaluate(() => {
  const sort = document.querySelector("[data-sort-control]").getBoundingClientRect()
  return { left: Math.round(sort.left), top: Math.round(sort.top), width: Math.round(sort.width) }
})
await shot("28-gallery-sort-1440.png")

await page.evaluate(() => {
  document.querySelector("[data-screen='page']").scrollTop = 120
})
const scrolled = await page.evaluate(() => {
  const header = document.querySelector("header").getBoundingClientRect()
  const profile = document.querySelector(".sticky.top-0").getBoundingClientRect()
  return { headerTop: Math.round(header.top), profileTop: Math.round(profile.top) }
})
console.log("scrolled", scrolled)
expect(scrolled.headerTop < 0, "header scrolls up with the page")
expect(scrolled.profileTop === 0, "profile bar sticks at the top")

await page.goto(`${base}/?r=8#/@jamie/listings`, { waitUntil: "domcontentloaded" })
await page.waitForFunction(() => location.hash === "#/@jamie/all")
await page.waitForSelector("[data-screen='all-works']")
const listed = await page.evaluate(() => {
  const sort = document.querySelector("[data-sort-control]")
  const toggle = [...document.querySelectorAll("button")].find((node) => node.textContent.includes("Listed only"))
  const titles = [...document.querySelectorAll("[data-title]")].slice(0, 4).map((node) => node.getAttribute("data-title"))
  const box = sort.getBoundingClientRect()
  return {
    sort: sort.value,
    pressed: toggle?.getAttribute("aria-pressed"),
    label: toggle?.textContent.trim(),
    titles,
    left: Math.round(box.left),
    top: Math.round(box.top),
    width: Math.round(box.width),
  }
})
console.log("listed", listed)
expect(listed.sort === "lowest", "listings redirect selects lowest listed price")
expect(listed.pressed === "true", "listings redirect turns on Listed only")
expect(listed.left === gallerySortBox.left && listed.width === gallerySortBox.width, "sort control stays in the same place")
const overlap = await page.evaluate(() => {
  const scroller = document.querySelector("[data-screen='page']").getBoundingClientRect()
  const cards = [...document.querySelectorAll("[data-screen='all-works'] .group")]
  const pill = document.querySelector(".fixed.bottom-4")?.getBoundingClientRect()
  const covered = cards.filter((card) => {
    const rect = card.getBoundingClientRect()
    const top = Math.max(rect.top, scroller.top)
    const bottom = Math.min(rect.bottom, scroller.bottom)
    if (bottom <= top) return false
    return pill && bottom > pill.top + 1 && top < pill.bottom
  }).length
  return { covered, scrollerBottom: Math.round(scroller.bottom), pillTop: pill ? Math.round(pill.top) : null }
})
console.log("overlap", overlap)
expect(overlap.covered === 0, "preview pill does not cover an All works card")
await page.evaluate(() => {
  document.querySelector("[data-screen='page']").scrollTop = 0
})
await shot("29-all-works-listed-1440.png")

await page.evaluate(() => {
  const pill = [...document.querySelectorAll("button")].find((node) => node.textContent?.includes("Preview:"))
  pill?.click()
})
await page.waitForFunction(() => [...document.querySelectorAll("button")].some((node) => node.textContent?.trim() === "Your profile"))
await page.evaluate(() => [...document.querySelectorAll("button")].find((node) => node.textContent?.trim() === "Your profile")?.click())
await page.goto(`${base}/?r=8#/@jamie`, { waitUntil: "domcontentloaded" })
await page.waitForSelector("[data-sort-control]")
await page.evaluate(() => {
  document.querySelector("[data-screen='page']").scrollTop = 0
})
await page.select("[data-sort-control]", "featured")
await page.waitForFunction(() => document.querySelector("[data-stage] h2")?.textContent === "tinysoul")
await page.evaluate(() => {
  document.querySelector("[data-screen='page']").scrollTop = 0
})
await page.waitForFunction(() => document.body.innerText.includes("Customise gallery") && document.body.innerText.includes("Manage"))
const ownerTabs = await page.evaluate(() => [...document.querySelectorAll(".sticky.top-0 nav button")].map((node) => node.textContent.trim()).join(" · "))
expect(ownerTabs === "Gallery · All works · Activity · Manage", "owner tabs")
await shot("30-owner-gallery-1440.png")

if (errors.length) console.log("PAGE ERRORS\n" + [...new Set(errors)].slice(0, 8).join("\n"))
await browser.close()
if (failures.length) {
  console.log("FAILURES\n" + failures.join("\n"))
  process.exit(1)
}
console.log("ok")
