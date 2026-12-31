#!/usr/bin/env node
// Builds optimized derivatives from AniBG backgrounds and cy2026 VN sprites.
// Inputs are raw packs downloaded under /tmp/kilo/free-assets (see scripts/lib/free-assets-config.mjs).
// Outputs are media/assets/{scenes,characters,props} + media/scenes/*.json + media/characters/*.json.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import sharp from "sharp"
import { buildActivities, buildClips } from "./lib/rig-template.mjs"
import { CAST, EXPRESSION_MAP, FRAME_KEYS, LICENSES, PROPS, SCENES, SRC } from "./lib/free-assets-config.mjs"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const activities = buildActivities()
const vnActivities = Object.fromEntries(Object.entries(activities).map(([k, v]) => [k, { clip: v.clip, expression: v.expression }]))
const rigClips = buildClips()
const ensureDir = (p) => fs.mkdirSync(p, { recursive: true })
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"))

function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n")
}

function maskSvg(points, width = 1920, height = 1080) {
  const pts = points.map(([x, y]) => `${x},${y}`).join(" ")
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><polygon points="${pts}" fill="#fff"/></svg>`)
}

async function maskedWebp(sourceFile, points, output, tint, trim = false) {
  let img = sharp(sourceFile)
  if (tint) img = img.modulate(tint)
  let out = await img.composite([{ input: maskSvg(points), blend: "dest-in" }]).webp({ quality: 90, alphaQuality: 100 }).toBuffer()
  if (trim) out = await sharp(out).trim({ threshold: 1 }).webp({ quality: 90, alphaQuality: 100 }).toBuffer()
  fs.writeFileSync(output, out)
}

const sc = (x, y) => [Math.round(x * 1.5), Math.round(y * 1.5)]
const polygonSC = (points) => points.map(([x, y]) => sc(x, y))

const MEETING_TABLE = polygonSC([
  [170, 498],
  [944, 498],
  [952, 720],
  [165, 720],
])
const CAFE_TABLE = polygonSC([
  [980, 540],
  [1280, 540],
  [1280, 720],
  [980, 720],
])
const CAFE_COUNTER = polygonSC([
  [0, 430],
  [320, 430],
  [320, 720],
  [0, 720],
])

async function buildSceneAssets(scene) {
  const sceneDir = path.join(ROOT, "media", "assets", "scenes", scene.id)
  ensureDir(sceneDir)
  for (const variant of ["day", "sunset", "night"]) {
    const src = path.join(scene.bgDir, `${variant}.jpg`)
    await sharp(src).webp({ quality: 84 }).toFile(path.join(sceneDir, `${variant}.webp`))
  }
  for (const variant of ["day", "sunset", "night", "rain", "snow", "sakura"]) {
    const { buildOverlayArt } = await import("./lib/scene-art.mjs")
    const svg = buildOverlayArt(scene.id, variant)
    await sharp(Buffer.from(svg)).webp({ quality: 90, alphaQuality: 100 }).toFile(path.join(sceneDir, `overlay-${variant}.webp`))
  }

  const tableType = scene.table.type
  const tint = tableType === "neon" ? { brightness: 0.55, saturation: 1.05, hue: 205 } : tableType === "cafe" ? { brightness: 1.03, saturation: 1.05, hue: 12 } : undefined
  await maskedWebp(`${SRC}/media-office-tower/day.jpg`, MEETING_TABLE, path.join(sceneDir, "table.webp"), tint)
}

async function buildProps() {
  const propsDir = path.join(ROOT, "media", "assets", "props")
  ensureDir(propsDir)
  // laptop crop from BG-374 executive office (preview coords x870..980,y394..465)
  const laptopPoly = polygonSC([
    [878, 398],
    [972, 400],
    [975, 456],
    [875, 460],
  ])
  await maskedWebp(PROPS.laptop.file, laptopPoly, path.join(propsDir, "laptop.webp"), undefined, true)
  await maskedWebp(PROPS.laptop.file, laptopPoly, path.join(propsDir, "laptop-error.webp"), { brightness: 0.72, saturation: 1.3, hue: 340 }, true)
  // Single mug from BG-407 counter (rough crop around rightmost cup)
  const mugPoly = polygonSC([
    [170, 394],
    [205, 394],
    [205, 442],
    [170, 442],
  ])
  await maskedWebp(PROPS.mug.file, mugPoly, path.join(propsDir, "mug.webp"), undefined, true)
  const zzzSvg = path.join(ROOT, "art-sources", "props", "prop_zzz.svg")
  if (fs.existsSync(zzzSvg)) {
    await sharp(Buffer.from(fs.readFileSync(zzzSvg))).resize(112, 112).webp({ quality: 90 }).toFile(path.join(propsDir, "zzz.webp"))
  }
}

async function buildCharacter(cfg) {
  const outDir = path.join(ROOT, "media", "assets", "characters", cfg.id)
  ensureDir(outDir)
  const frames = {}
  const baseName = cfg.dir.split("/").pop().replace(/^\d+_/, "")
  const fileBase = baseName.toLowerCase()
  for (const expr of FRAME_KEYS) {
    const src = path.join(cfg.dir, `${fileBase}_${expr}.png`)
    // Sampler uses <character>_<expression>.png, demos use kaito_/haruka_casual_/haruka_work_.
    let input = src
    if (!fs.existsSync(input)) {
      const casual = cfg.id === "guest-6" ? `haruka_casual_${expr}.png` : null
      if (casual && fs.existsSync(path.join(cfg.dir, casual))) input = path.join(cfg.dir, casual)
      else {
        const alt = path.join(cfg.dir, `haruka_${expr}.png`)
        if (fs.existsSync(alt)) input = alt
      }
    }
    if (!fs.existsSync(input)) throw new Error(`missing sprite ${input}`)
    const out = path.join(outDir, `${expr}.webp`)
    await sharp(input).resize({ height: 900 }).webp({ quality: 84, alphaQuality: 100, effort: 3 }).toFile(out)
    frames[expr] = `characters/${cfg.id}/${expr}.webp`
  }

  const manifest = {
    id: cfg.id,
    version: 3,
    role: cfg.role,
    ...(cfg.slot ? { slot: cfg.slot } : {}),
    name: cfg.name,
    gender: cfg.gender,
    kind: "vn-sprite",
    height: 430,
    expressions: Object.keys(EXPRESSION_MAP),
    expressionMap: EXPRESSION_MAP,
    frames,
    activities: vnActivities,
    clips: cfg.cutin ? { cutin_task_complete: null } : {},
  }
  if (cfg.role === "hero") {
    manifest.stateMap = { idle: "idle", writing: "work", researching: "work", executing: "work", error: "error", syncing: "syncing" }
    manifest.label = { depth: 2601, alertDepth: 2602, fontSize: "16px", alertFontSize: "22px" }
  }
  if (cfg.cutin) {
    const sheet = await buildCutin(cfg)
    manifest.clips.cutin_task_complete = sheet
  }
  writeJson(path.join(ROOT, "media", "characters", `${cfg.id}.json`), manifest)
}

async function buildCutin(cfg) {
  const novaDir = cfg.dir
  const exprs = ["neutral", "happy", "happy", "surprised"]
  const frameW = 384
  const frameH = 448
  const frames = []
  for (let i = 0; i < 4; i++) {
    const expr = exprs[i]
    const bg = `<svg xmlns="http://www.w3.org/2000/svg" width="${frameW}" height="${frameH}" viewBox="0 0 ${frameW} ${frameH}">
      <rect width="${frameW}" height="${frameH}" fill="#26224a"/>
      <circle cx="192" cy="224" r="190" fill="#3a2f68"/>
      ${Array.from({ length: 12 }, (_, k) => {
        const a = (k / 12) * Math.PI * 2 + i * 0.35
        const r1 = 64 + (k % 2) * 20
        const r2 = 180
        const x1 = 192 + Math.cos(a) * r1
        const y1 = 224 + Math.sin(a) * r1
        const x2 = 192 + Math.cos(a) * r2
        const y2 = 224 + Math.sin(a) * r2
        return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${k % 2 ? "#ffd166" : "#ff9ac4"}" stroke-width="6" opacity="0.55" stroke-linecap="round"/>`
      }).join("")}
      <circle cx="192" cy="224" r="126" fill="#4b3d86" opacity="0.6"/>
    </svg>`
    const charFile = path.join(novaDir, `nova_${expr}.png`)
    const char = await sharp(charFile).resize({ height: 360 }).png().toBuffer()
    const composed = await sharp(Buffer.from(bg))
      .composite([{ input: char, gravity: "center" }])
      .png()
      .toBuffer()
    frames.push(composed)
  }
  const strip = await sharp({
    create: { width: frameW * 4, height: frameH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite(frames.map((b, i) => ({ input: b, left: i * frameW, top: 0 })))
    .png({ compressionLevel: 9 })
    .toBuffer()
  const out = path.join(ROOT, "media", "assets", "characters", cfg.id, "cutin_task_complete.png")
  fs.writeFileSync(out, strip)
  return {
    type: "sheet",
    sheet: `characters/${cfg.id}/cutin_task_complete.png`,
    frameWidth: frameW,
    frameHeight: frameH,
    frames: 4,
    fps: 8,
    loop: false,
    scale: 1,
    origin: [0.5, 0.92857],
  }
}

function buildSceneManifest(scene) {
  const overlay = { file: `scenes/${scene.id}/table.webp`, depth: scene.table.depth }
  const layers = [{ id: "backdrop", file: `scenes/${scene.id}/day.webp`, depth: -100, parallax: 0.008 }]
  const variants = {}
  for (const variant of ["day", "sunset", "night", "rain", "snow", "sakura"]) {
    const particlesByVariant = { day: "dust", sunset: "dust", night: "fireflies", rain: "rain", snow: "snow", sakura: "sakura" }
    const colorByVariant = { day: "#fff3c4", sunset: "#ffd9a8", night: "#ffe9a6", rain: "#cfe6ff", snow: "#ffffff", sakura: "#ffb7d2" }
    const labelByVariant = { day: "Day", sunset: "Sunset", night: "Night", rain: "Rain", snow: "Snow", sakura: "Sakura" }
    const baseByVariant = { day: "day", sunset: "sunset", night: "night", rain: "night", snow: "day", sakura: "sunset" }
    variants[variant] = {
      label: { en: labelByVariant[variant], it: labelByVariant[variant] },
      background: `scenes/${scene.id}/${baseByVariant[variant]}.webp`,
      overlay: `scenes/${scene.id}/overlay-${variant}.webp`,
      palette: { ambient: colorByVariant[variant], particle: colorByVariant[variant] },
      particles: { type: particlesByVariant[variant], count: variant === "rain" ? 40 : variant === "snow" ? 30 : variant === "sakura" ? 22 : variant === "fireflies" ? 12 : 16 },
    }
  }
  const workstations = [
    { zone: "work", overlay, prop: { type: "laptop", y: 790, width: 105, depth: 2470 } },
    { zone: "idle", overlay, prop: { type: "mug", y: 780, width: 34, depth: 2470 } },
    { zone: "error", overlay, prop: { type: "error-laptop", y: 790, width: 105, depth: 2470 } },
    { zone: "sync", overlay, prop: { type: "zzz", y: 470, width: 34, depth: 2470 } },
  ]
  const leftObstacle = scene.id === "cyber-alley" ? [0, 420, 240, 720] : [0, 420, 220, 720]
  const rightObstacle = scene.id === "cyber-alley" ? [1460, 420, 1720, 720] : [1460, 420, 1700, 720]
  const map = {
    floor: scene.id === "cyber-alley" ? [[60, 600, 1860, 1040]] : [[60, 520, 1860, 1040]],
    obstacles: [leftObstacle, rightObstacle],
    grid: { cell: 24, cols: 80, rows: 45 },
    spots: {
      work: [
        { x: 300, y: 930, face: 1 },
        { x: 420, y: 930, face: -1 },
        { x: 540, y: 930, face: 1 },
        { x: 660, y: 930, face: -1 },
        { x: 780, y: 930, face: 1 },
        { x: 900, y: 930, face: -1 },
        { x: 1020, y: 930, face: 1 },
        { x: 1140, y: 930, face: -1 },
      ],
      idle: [
        { x: 280, y: 930, face: 1, pose: "coffee" },
        { x: 380, y: 930, face: -1, pose: "coffee" },
        { x: 480, y: 930, face: 1, pose: "read" },
        { x: 580, y: 930, face: -1, pose: "sit" },
        { x: 680, y: 930, face: 1, pose: "sit" },
        { x: 780, y: 930, face: -1, pose: "stretch" },
        { x: 880, y: 930, face: 1, pose: "stand" },
      ],
      error: [
        { x: 1120, y: 930, face: 1 },
        { x: 1220, y: 930, face: -1 },
        { x: 1320, y: 930, face: -1 },
        { x: 1400, y: 930, face: -1 },
      ],
      sync: [
        { x: 300, y: 970, face: -1 },
        { x: 400, y: 970, face: -1 },
        { x: 500, y: 970, face: -1 },
      ],
    },
    speeds: { idle: 70, busy: 165 },
  }
  const heroStates = {
    idle: { x: 300, y: 930, height: 430, label: { x: 300, y: 440 } },
    work: { x: 800, y: 930, height: 430, label: { x: 800, y: 440 } },
    error: { x: 1300, y: 930, height: 430, label: { x: 1300, y: 440 } },
    syncing: { x: 400, y: 970, height: 430, label: { x: 400, y: 470 } },
  }
  return {
    id: scene.id,
    version: 2,
    title: scene.title,
    size: [1920, 1080],
    layers,
    variants,
    hero: { states: heroStates },
    map,
    portals: [
      { id: "entry-left", x: 245, y: 980, zone: "work", label: { en: "Entry", it: "Ingresso" } },
      { id: "exit-right", x: 1820, y: 980, zone: "idle", label: { en: "Exit", it: "Uscita" } },
    ],
    camera: { x: 960, y: 540, zoom: 1 },
    workstations,
  }
}

await buildProps()
for (const scene of SCENES) {
  await buildSceneAssets(scene)
  writeJson(path.join(ROOT, "media", "scenes", `${scene.id}.json`), buildSceneManifest(scene))
  console.log(`scene ${scene.id}: backgrounds + overlay + table masks`)
}
for (const cfg of CAST) await buildCharacter(cfg)
console.log(`built ${SCENES.length} scenes and ${CAST.length} VN sprite characters`)
