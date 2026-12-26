import puppeteer from "puppeteer-core"
import { mkdir } from "node:fs/promises"
import path from "node:path"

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

async function waitImage(screen) {
  await page.waitForFunction(
    (name) => {
      const root = document.querySelector(`[data-screen="${name}"]`)
      const img = root?.querySelector("img")
      return img && img.complete && img.naturalWidth > 0
    },
    { timeout: 30000 },
    screen,
  )
}

await page.setViewport({ width: 1440, height: 900 })
await page.goto("http://127.0.0.1:5173/?v=3#/@jamie", { waitUntil: "domcontentloaded" })
await page.evaluate(() => localStorage.clear())
await page.goto("http://127.0.0.1:5173/?v=4#/@jamie", { waitUntil: "networkidle0", timeout: 60000 })
await page.waitForFunction(() => /verse/.test(document.body.innerText) && /tinysoul/i.test(document.body.innerText))
await waitImage("gallery")
const body = await page.evaluate(() => document.body.innerText)
if (!body.includes("Sign in / Connect")) throw new Error("visitor header missing")
if (!body.includes("Gallery")) throw new Error("tabs missing")
if (!/dollhouse #1/.test(body)) throw new Error("gallery work missing")
await shot("16-visitor-gallery.png")

await page.evaluate(() => {
  const button = [...document.querySelectorAll("button")].find((node) => node.textContent?.trim().startsWith("Activity"))
  button?.click()
})
await page.waitForFunction(() => /Initial sale/.test(document.body.innerText) && /Mint/.test(document.body.innerText))
await shot("17-visitor-activity.png")

const switched = await page.evaluate(() => {
  const button = [...document.querySelectorAll("button")].find((node) => node.textContent.replace(/\s+/g, " ").trim() === "Your profile")
  if (!button) return false
  button.click()
  return true
})
if (!switched) throw new Error("owner toggle missing")
await page.waitForFunction(() => document.body.innerText.includes("Edit profile") && document.body.innerText.includes("My Verse"))
await page.evaluate(() => {
  const button = [...document.querySelectorAll("button")].find((node) => node.textContent.replace(/\s+/g, " ").trim().startsWith("Gallery"))
  button?.click()
})
await page.waitForFunction(() => /tinysoul/i.test(document.body.innerText))
await page.evaluate(() => {
  const button = [...document.querySelectorAll("button")].find((node) => node.textContent?.trim() === "Customise gallery")
  button?.click()
})
await page.waitForSelector("[data-screen='sidebar']")
const expanded = await page.$("button[aria-label='Collapse tinysoul']")
if (!expanded) await page.click("button[aria-label='Expand tinysoul']")
await page.waitForFunction(() => document.body.innerText.includes("blursed mario"))
await waitImage("gallery")
await shot("18-owner-customise.png")

await page.evaluate(() => {
  const button = [...document.querySelectorAll("button")].find((node) => node.textContent?.trim().startsWith("Manage"))
  button?.click()
})
await page.waitForSelector("[data-screen='inventory']")
await page.waitForFunction(() => /In gallery/i.test(document.body.innerText) && /Not for sale/i.test(document.body.innerText))
await waitImage("inventory")
await shot("19-owner-manage.png")

if (errors.length) console.log("PAGE ERRORS\n" + [...new Set(errors)].slice(0, 8).join("\n"))
await browser.close()
console.log("ok")
