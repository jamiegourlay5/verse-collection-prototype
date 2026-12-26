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
await page.goto(`${base}/?r=9#/@jamie`, { waitUntil: "domcontentloaded" })
await page.evaluate(() => localStorage.clear())
await page.goto(`${base}/?r=9#/@jamie`, { waitUntil: "networkidle2", timeout: 60000 }).catch(() => {})
await page.waitForSelector("[data-artwork] img")
await page.waitForFunction(() => {
  const img = document.querySelector("[data-artwork] img")
  return img && img.complete && img.naturalWidth > 0
})

const presentation = await page.evaluate(() => {
  const logo = document.querySelector("header svg")
  const name = document.querySelector("[data-stage] h2")
  const nameStyle = name ? getComputedStyle(name) : null
  const body = getComputedStyle(document.body)
  const header = document.querySelector("header")
  const bar = document.querySelector(".sticky.top-0")
  const tabs = [...document.querySelectorAll(".sticky.top-0 nav button")].map((node) => node.textContent.trim())
  const next = document.querySelectorAll("[data-stage]")[1]?.getBoundingClientRect()
  const scroller = document.querySelector("[data-screen='page']").getBoundingClientRect()
  const art = document.querySelector("[data-artwork]").getBoundingClientRect()
  return {
    logo: logo ? { w: logo.getAttribute("width"), h: logo.getAttribute("height") } : null,
    bodyFont: body.fontFamily,
    nameFont: nameStyle?.fontFamily,
    nameSize: nameStyle?.fontSize,
    headerH: header ? Math.round(header.getBoundingClientRect().height) : null,
    barH: bar ? Math.round(bar.getBoundingClientRect().height) : null,
    tabs,
    toolbars: document.querySelectorAll("[data-toolbar]").length,
    peek: next ? Math.round(next.top - scroller.bottom) : null,
    artBottom: Math.round(art.bottom),
    scrollerBottom: Math.round(scroller.bottom),
    first: name?.textContent,
  }
})
console.log("presentation", JSON.stringify(presentation))
expect(presentation.logo?.w === "77", "Verse logo is 77px wide")
expect(presentation.bodyFont.includes("Work Sans"), "body uses Work Sans")
expect(presentation.nameFont?.includes("Instrument Serif"), "artist name uses Instrument Serif")
expect(presentation.tabs.join(" · ") === "Gallery · Activity", "visitor tabs are Gallery and Activity")
expect(presentation.toolbars === 0, "no second toolbar")
expect(presentation.peek != null && presentation.peek >= -1, "next stage does not peek")
expect(presentation.artBottom <= presentation.scrollerBottom + 1, "artwork fits above the fold")
await shot("31-gallery-presentation-1440.png")

const before = await page.evaluate(() => document.querySelector("[data-screen='page']").scrollTop)
await page.click("[data-sort-control] button")
await page.waitForFunction(() => document.body.innerText.includes("Recently transferred"))
const menu = await page.evaluate(() => {
  const button = document.querySelector("[data-sort-control] button")
  const style = getComputedStyle(button)
  const chevron = button.querySelector("span")
  const buttonBox = button.getBoundingClientRect()
  const chevronBox = chevron.getBoundingClientRect()
  return {
    outline: style.outlineStyle,
    padRight: style.paddingRight,
    gap: Math.round(buttonBox.right - chevronBox.right),
  }
})
console.log("menu", menu)
expect(menu.outline === "none", "sort button has no focus outline")
expect(menu.gap >= 12, "chevron sits away from the pill edge")
await shot("33-sort-open-1440.png")
await page.evaluate(() => {
  const option = [...document.querySelectorAll("[role='option']")].find((node) => node.textContent.trim() === "Recently transferred")
  option?.click()
})
await page.waitForFunction(() => document.querySelector("[data-sort-control] button")?.textContent?.includes("Recently transferred"))
const after = await page.evaluate(() => ({
  scroll: document.querySelector("[data-screen='page']").scrollTop,
  first: document.querySelector("[data-stage] h2")?.textContent,
}))
console.log("after sort", after, "before scroll", before)
expect(after.scroll === before, "sort does not jump the scroll position")
expect(after.first === "Oscar Murillo", "recently transferred reorders artists")

await page.click("button[aria-label='Grid']")
await page.waitForSelector("[data-screen='all-works']")
const grid = await page.evaluate(() => {
  const card = document.querySelector("[data-screen='all-works'] .group")
  const text = card?.innerText || ""
  return {
    hasChain: /ethereum|tezos|shape/i.test(document.body.innerText),
    hasCollected: /collected /i.test(text),
    hasCount: /listed only/i.test(document.body.innerText),
    titleStyle: getComputedStyle(card.querySelector(".italic")).fontStyle,
    centered: getComputedStyle(card).textAlign,
  }
})
console.log("grid", grid)
expect(!grid.hasCollected, "cards do not show a collected date")
expect(!grid.hasCount, "no listed count")
expect(grid.titleStyle === "italic", "titles are italic")
await page.click("button[aria-label='Sort'], [data-sort-control] button")
await page.evaluate(() => {
  const option = [...document.querySelectorAll("[role='option']")].find((node) => node.textContent.trim() === "Lowest list price")
  option?.click()
})
await page.waitForFunction(() => document.querySelector("[data-sort-control] button")?.textContent?.includes("Lowest list price"))
await page.evaluate(() => {
  const filter = [...document.querySelectorAll("button")].find((node) => node.textContent.trim().startsWith("Filter"))
  filter?.click()
})
await page.waitForFunction(() => document.body.innerText.includes("Verse custodial wallet"))
await shot("32-gallery-grid-1440.png")

await page.evaluate(() => {
  const pill = [...document.querySelectorAll("button")].find((node) => node.textContent?.includes("Preview:"))
  pill?.click()
})
await page.waitForFunction(() => [...document.querySelectorAll("button")].some((node) => node.textContent?.trim() === "Your profile"))
await page.evaluate(() => [...document.querySelectorAll("button")].find((node) => node.textContent?.trim() === "Your profile")?.click())
await page.click("button[aria-label='Presentation']")
await page.waitForFunction(() => document.body.innerText.includes("Customise") && document.querySelector("[data-sort-control] button")?.textContent?.includes("Featured"))
await page.evaluate(() => {
  document.querySelector("[data-screen='page']").scrollTop = 0
})
await shot("34-owner-1440.png")

await browser.close()
if (failures.length) {
  console.log("FAILURES\n" + failures.join("\n"))
  process.exit(1)
}
console.log("ok")
