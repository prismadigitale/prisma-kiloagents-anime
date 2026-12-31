#!/usr/bin/env node
// Golden rig screenshots (Playwright + Chromium Canvas renderer).
// Requires dev preview files (npm run preview). Starts its own preview server unless --url is given.
// Usage: node scripts/golden.mjs [--update] [--url http://localhost:5317]
// Env: CHROME / CHROME_BIN optional browser executable path.
import { spawn } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright-core"
import sharp from "sharp"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const GOLDEN_DIR = path.join(ROOT, "test", "golden")
const args = process.argv.slice(2)
const update = args.includes("--update")
const urlFlag = args.indexOf("--url")
const explicitUrl = urlFlag >= 0 ? args[urlFlag + 1] : null
const PORT = Number(process.env.GOLDEN_PORT || 5399)

const VIEWS = [
  { name: "activities", url: "/dev/gallery.html?view=activities", width: 1260, height: 880, ready: "window.__galleryReady === true" },
  { name: "expressions", url: "/dev/gallery.html?view=expressions", width: 1260, height: 392, ready: "window.__galleryReady === true" },
  { name: "cutin", url: "/dev/gallery.html?view=cutin", width: 840, height: 230, ready: "window.__galleryReady === true" },
]
for (const scene of ["office-tower", "cafe-lounge", "cyber-alley"]) {
  for (const variant of ["day", "sunset", "night", "rain"]) {
    VIEWS.push({
      name: `scene-${scene}-${variant}`,
      url: `/dev/scene-gallery.html?scene=${scene}&variant=${variant}`,
      width: 1280,
      height: 720,
      ready: "window.__sceneGalleryReady === true || !!window.__sceneGalleryError",
    })
  }
}

function findBrowser() {
  const candidates = [
    process.env.CHROME,
    process.env.CHROME_BIN,
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/opt/google/chrome/chrome",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  ].filter(Boolean)
  for (const p of candidates) if (existsSync(p)) return p
  throw new Error(`No Chromium/Chrome found. Set CHROME to a browser executable. Tried: ${candidates.join(", ")}`)
}

async function waitForServer(baseUrl, timeoutMs = 15000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${baseUrl}/dev/gallery.html`)
      if (res.ok) return
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 150))
  }
  throw new Error(`Preview server did not start at ${baseUrl}`)
}

async function compare(name, current) {
  const goldenPath = path.join(GOLDEN_DIR, `${name}.png`)
  if (update || !existsSync(goldenPath)) {
    mkdirSync(GOLDEN_DIR, { recursive: true })
    writeFileSync(goldenPath, current)
    return { ok: true, message: `wrote test/golden/${name}.png` }
  }
  const [a, b] = await Promise.all([
    sharp(goldenPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true }),
    sharp(current).ensureAlpha().raw().toBuffer({ resolveWithObject: true }),
  ])
  if (a.info.width !== b.info.width || a.info.height !== b.info.height) {
    return { ok: false, message: `size changed: golden ${a.info.width}x${a.info.height}, current ${b.info.width}x${b.info.height}` }
  }
  const total = a.info.width * a.info.height
  const threshold = 22
  let changed = 0
  const diff = Buffer.alloc(a.data.length)
  for (let i = 0; i < a.data.length; i += 4) {
    const d = Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2]))
    if (d > threshold) {
      changed++
      diff[i] = 220
      diff[i + 1] = 40
      diff[i + 2] = 40
      diff[i + 3] = 255
    } else {
      diff[i] = b.data[i]
      diff[i + 1] = b.data[i + 1]
      diff[i + 2] = b.data[i + 2]
      diff[i + 3] = 255
    }
  }
  const ratio = changed / total
  if (ratio > 0.012) {
    const currentPath = path.join(tmpdir(), `golden-${name}.current.png`)
    const diffPath = path.join(tmpdir(), `golden-${name}.diff.png`)
    writeFileSync(currentPath, current)
    writeFileSync(diffPath, await sharp(diff, { raw: { width: a.info.width, height: a.info.height, channels: 4 } }).png().toBuffer())
    return {
      ok: false,
      message: `${changed} px differ (${(ratio * 100).toFixed(2)}% > 1.2%): ${currentPath} · diff ${diffPath}`,
    }
  }
  return { ok: true, message: `${changed} px differ (${(ratio * 100).toFixed(2)}%), within tolerance` }
}

let server = null
let browser = null
try {
  if (!existsSync(path.join(ROOT, "dev", "out", "index.html"))) {
    throw new Error("dev/out/index.html missing: run `npm run preview` first")
  }
  let baseUrl = explicitUrl
  if (!baseUrl) {
    const port = PORT
    server = spawn(process.execPath, [path.join(ROOT, "dev", "serve.mjs")], {
      cwd: ROOT,
      env: { ...process.env, PORT: String(port) },
      stdio: "ignore",
    })
    baseUrl = `http://localhost:${port}`
    await waitForServer(baseUrl)
  }
  browser = await chromium.launch({
    executablePath: findBrowser(),
    headless: true,
    args: ["--no-sandbox", "--disable-gpu", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--force-device-scale-factor=1"],
  })
  let failures = 0
  for (const view of VIEWS) {
    const page = await browser.newPage({ viewport: { width: view.width, height: view.height }, deviceScaleFactor: 1 })
    await page.goto(`${baseUrl}${view.url}`, { waitUntil: "load" })
    await page.waitForFunction(view.ready, null, { timeout: 20000 })
    const galleryError = await page.evaluate(() => window.__sceneGalleryError || null)
    if (galleryError) throw new Error(`${view.name}: ${galleryError}`)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(150)
    const shot = await page.screenshot({ type: "png" })
    await page.close()
    const result = await compare(view.name, shot)
    console.log(`${result.ok ? "OK" : "FAIL"} ${view.name}: ${result.message}`)
    if (!result.ok) failures++
  }
  process.exitCode = failures ? 1 : 0
} catch (err) {
  console.error(err && err.message ? err.message : err)
  process.exitCode = 1
} finally {
  if (browser) await browser.close().catch(() => {})
  if (server) server.kill("SIGTERM")
}
