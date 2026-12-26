import puppeteer from "puppeteer-core"
import { mkdir } from "node:fs/promises"
import path from "node:path"

const base = process.env.APP_URL || "http://127.0.0.1:5174"
const out = path.resolve("screenshots")
await mkdir(out, { recursive: true })
const browser = await puppeteer.launch({
  executablePath: "/usr/local/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-gpu", "--hide-scrollbars"],
})
const page = await browser.newPage()
const failures = []
function expect(ok, message) {
  console.log(ok ? "ok" : "FAIL", message)
  if (!ok) failures.push(message)
}
async function shot(name) {
  await page.screenshot({ path: path.join(out, name) })
  console.log("shot", name)
}
async function metrics() {
  return page.evaluate(() => {
    const scroller = document.querySelector("[data-screen='page']")
    const tabs = [...document.querySelectorAll("nav button")].map((node) => node.textContent.trim()).filter((text) => ["Gallery", "All artworks", "Activity", "Manage"].includes(text))
    const header = document.querySelector("header")
    return {
      scroll: scroller.scrollWidth - scroller.clientWidth,
      tabs,
      headerBorder: getComputedStyle(header).borderBottomColor,
      headerWidth: getComputedStyle(header).borderBottomWidth,
    }
  })
}
async function ready() {
  await page.waitForSelector("header svg")
  await page.waitForFunction(() => document.body.innerText.includes("Gallery"))
}

await page.setViewport({ width: 1440, height: 900 })
await page.goto(`${base}/?r=10#/@jamie`, { waitUntil: "domcontentloaded" })
await page.evaluate(() => localStorage.clear())
await page.reload({ waitUntil: "domcontentloaded" })
await ready()
await page.waitForFunction(() => {
  const img = document.querySelector("[data-artwork] img")
  return img && img.complete && img.naturalWidth > 0
})
let m = await metrics()
console.log("1440", m)
expect(m.scroll === 0, "1440 no horizontal pan")
expect(m.tabs.join(" · ") === "Gallery · All artworks · Activity", "desktop tabs")
expect(m.headerWidth === "1px", "header divider weight")
await shot("35-desktop-gallery-1440.png")

await page.evaluate(() => {
  const pill = [...document.querySelectorAll("button")].find((node) => node.textContent?.includes("Preview:"))
  pill?.click()
})
await page.waitForFunction(() => [...document.querySelectorAll("button")].some((node) => node.textContent?.trim() === "Your profile"))
await page.evaluate(() => [...document.querySelectorAll("button")].find((node) => node.textContent?.trim() === "Your profile")?.click())
await page.waitForSelector("button[aria-label='Open customise']")
await shot("36-desktop-owner-chevron-1440.png")
await page.click("button[aria-label='Open customise']")
await page.waitForSelector("[data-screen='sidebar']")
const panel = await page.evaluate(() => document.body.innerText.includes("Manage inventory") && document.body.innerText.includes("Offers"))
expect(panel, "customise panel has inventory and offers")
await shot("37-desktop-owner-panel-1440.png")
await page.click("button[aria-label='Close customise']")
await page.evaluate(() => {
  const tab = [...document.querySelectorAll("nav button")].find((node) => node.textContent.trim() === "All artworks")
  tab?.click()
})
await page.waitForSelector("[data-screen='all-works']")
await page.waitForSelector("[role='switch']")
await shot("38-desktop-all-artworks-owner-1440.png")

await page.setViewport({ width: 390, height: 844 })
await page.evaluate(() => {
  location.hash = "#/@jamie"
  document.querySelector("[data-screen='page']").scrollTop = 0
})
await page.waitForSelector("[data-artwork]")
m = await metrics()
console.log("390 gallery", m)
expect(m.scroll === 0, "390 gallery no horizontal pan")
const fit = await page.evaluate(() => {
  const stage = document.querySelector("[data-stage]")
  const scroller = document.querySelector("[data-screen='page']")
  const rect = stage.getBoundingClientRect()
  const view = scroller.getBoundingClientRect()
  return { stageH: Math.round(rect.height), viewH: Math.round(view.height), bottom: Math.round(rect.bottom), viewBottom: Math.round(view.bottom) }
})
console.log("fit", fit)
expect(fit.bottom <= fit.viewBottom + 8, "mobile presentation fits one screen")
await shot("39-mobile-gallery-390.png")
await page.evaluate(() => [...document.querySelectorAll("nav button")].find((node) => node.textContent.trim() === "All artworks")?.click())
await page.waitForSelector("[data-screen='all-works']")
m = await metrics()
expect(m.scroll === 0, "390 all artworks no horizontal pan")
await shot("40-mobile-all-390.png")
await page.evaluate(() => [...document.querySelectorAll("nav button")].find((node) => node.textContent.trim() === "Activity")?.click())
await page.waitForSelector("[data-screen='activity']")
m = await metrics()
expect(m.scroll === 0, "390 activity no horizontal pan")
await shot("41-mobile-activity-390.png")
await page.evaluate(() => {
  const pill = [...document.querySelectorAll("button")].find((node) => /Preview|Your profile|Visitor/.test(node.textContent || ""))
  if (pill && pill.textContent.includes("Preview")) pill.click()
})
await page.waitForFunction(() => document.body.innerText.includes("Edit profile") || document.body.innerText.includes("Your profile"))
await shot("42-mobile-owner-390.png")

await page.setViewport({ width: 768, height: 1024 })
await page.evaluate(() => {
  location.hash = "#/@jamie"
})
await page.waitForSelector("[data-artwork]")
m = await metrics()
console.log("768", m)
expect(m.scroll === 0, "768 no horizontal pan")
await shot("43-tablet-gallery-768.png")

await page.setViewport({ width: 1440, height: 900 })
await page.goto(`${base}/?font=eb#/@jamie`, { waitUntil: "domcontentloaded" })
await page.waitForSelector("[data-stage] h2")
const font = await page.evaluate(() => getComputedStyle(document.querySelector("[data-stage] h2")).fontFamily)
console.log("eb font", font)
expect(font.includes("EB Garamond"), "font=eb uses EB Garamond")
await shot("44-desktop-eb-garamond-1440.png")

await browser.close()
if (failures.length) {
  console.log("FAILURES\n" + failures.join("\n"))
  process.exit(1)
}
console.log("ok")
