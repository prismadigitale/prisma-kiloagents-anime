#!/usr/bin/env node
// Builds the original anime chibi character art:
//   art-sources/characters/<id>/*.svg  (named layer sources, 1x)
//   media/assets/characters/<id>/atlas.png + atlas.json
//   media/characters/<id>.json (manifest v2: rig parts, sockets, clips, activities)
//   art-sources/props/*.svg, media/assets/props/atlas.png + atlas.json
//   media/assets/characters/hero/cutin_task_complete.png (sprite-sheet cut-in)
// Usage: node scripts/build-assets.mjs
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import sharp from "sharp"
import { buildCharacterFrames, buildHeroCutinSheet, buildPropFrames, RASTER, renderSvg, sourceSvg } from "./lib/rig-art.mjs"
import { ACTIVITY_LIST, EXPRESSIONS, buildActivities, buildClips } from "./lib/rig-template.mjs"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const CAST = JSON.parse(fs.readFileSync(path.join(ROOT, "art-sources", "characters", "cast.json"), "utf8"))
const clips = buildClips()
const activities = buildActivities()

// Every Activity of the MVP must be covered by the shared activity table.
for (const activity of ACTIVITY_LIST) {
  if (!activities[activity]) throw new Error(`activity "${activity}" is not mapped to a clip`)
}
for (const [activity, def] of Object.entries(activities)) {
  if (!clips[def.clip]) throw new Error(`activity "${activity}" references unknown clip "${def.clip}"`)
}
for (const clip of Object.values(clips)) {
  if (clip.type !== "rig") continue
  for (const tr of clip.tracks) {
    if (!Array.isArray(tr.keys) || tr.keys.length < 2) throw new Error(`clip track needs at least two keys (${tr.part}.${tr.prop})`)
  }
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true })
}

async function renderFramePng(fr) {
  return sharp(Buffer.from(renderSvg(fr))).png().toBuffer()
}

async function packAtlas(entries, outPng, outJson, imageName) {
  const pad = 2
  const maxWidth = 1024
  const sorted = [...entries].sort((a, b) => b.height - a.height || a.name.localeCompare(b.name))
  let x = pad
  let y = pad
  let rowHeight = 0
  let atlasW = 0
  for (const e of sorted) {
    if (x + e.width + pad > maxWidth && x > pad) {
      x = pad
      y += rowHeight + pad
      rowHeight = 0
    }
    e.x = x
    e.y = y
    x += e.width + pad
    rowHeight = Math.max(rowHeight, e.height)
    atlasW = Math.max(atlasW, e.x + e.width + pad)
  }
  const atlasH = y + rowHeight + pad
  const image = await sharp({
    create: { width: atlasW, height: atlasH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite(sorted.map((e) => ({ input: e.buffer, left: e.x, top: e.y })))
    .png({ compressionLevel: 9 })
    .toBuffer()
  fs.writeFileSync(outPng, image)
  const frames = {}
  for (const e of sorted) {
    frames[e.name] = {
      frame: { x: e.x, y: e.y, w: e.width, h: e.height },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: e.width, h: e.height },
      sourceSize: { w: e.width, h: e.height },
    }
  }
  const json = {
    frames,
    meta: {
      app: "prisma-kiloagents-anime build-assets",
      version: "1.0",
      image: imageName,
      format: "RGBA8888",
      size: { w: atlasW, h: atlasH },
      scale: "1",
    },
  }
  fs.writeFileSync(outJson, JSON.stringify(json, null, 2) + "\n")
  return { width: atlasW, height: atlasH, bytes: image.length, frames: sorted.length }
}

async function buildProps() {
  const propFrames = buildPropFrames()
  const srcDir = path.join(ROOT, "art-sources", "props")
  const outDir = path.join(ROOT, "media", "assets", "props")
  ensureDir(srcDir)
  ensureDir(outDir)
  const entries = []
  for (const fr of Object.values(propFrames)) {
    fs.writeFileSync(path.join(srcDir, `${fr.name}.svg`), sourceSvg(fr) + "\n")
    const png = await renderFramePng(fr)
    entries.push({ name: fr.name, buffer: png, width: Math.round(fr.width * RASTER), height: Math.round(fr.height * RASTER) })
  }
  const info = await packAtlas(entries, path.join(outDir, "atlas.png"), path.join(outDir, "atlas.json"), "atlas.png")
  console.log(`props: ${info.frames} frames, atlas ${info.width}x${info.height} (${(info.bytes / 1024).toFixed(1)} KB)`)
}

function officeHeroLayout() {
  return {
    states: {
      idle: { x: 798, y: 272, depth: 376, label: { x: 798, y: 154 } },
      work: { x: 217, y: 285, depth: 520, label: { x: 217, y: 160 } },
      error: { x: 1007, y: 221, depth: 304, label: { x: 1007, y: 118 } },
      syncing: { x: 1157, y: 592, depth: 665, label: { x: 1157, y: 480 } },
    },
    stateMap: {
      idle: "idle",
      writing: "work",
      researching: "work",
      executing: "work",
      error: "error",
      syncing: "syncing",
    },
    label: { depth: 2601, alertDepth: 2602, fontSize: "16px", alertFontSize: "22px" },
  }
}

async function buildCharacter(cfg) {
  const base = buildCharacterFrames(cfg)
  const srcDir = path.join(ROOT, "art-sources", "characters", cfg.id)
  const outDir = path.join(ROOT, "media", "assets", "characters", cfg.id)
  ensureDir(srcDir)
  ensureDir(outDir)

  const entries = []
  for (const fr of Object.values(base.frames)) {
    fs.writeFileSync(path.join(srcDir, `${fr.name}.svg`), sourceSvg(fr) + "\n")
    const png = await renderFramePng(fr)
    entries.push({ name: fr.name, buffer: png, width: Math.round(fr.width * RASTER), height: Math.round(fr.height * RASTER) })
  }
  const atlasKey = cfg.id === "hero" ? "char_hero" : "char_guest_" + cfg.slot
  const info = await packAtlas(entries, path.join(outDir, "atlas.png"), path.join(outDir, "atlas.json"), "atlas.png")

  const manifest = {
    id: cfg.id,
    version: 2,
    role: cfg.role,
    ...(cfg.slot ? { slot: cfg.slot } : {}),
    name: cfg.name,
    gender: cfg.gender,
    atlas: { key: atlasKey, image: `characters/${cfg.id}/atlas.png`, data: `characters/${cfg.id}/atlas.json` },
    rasterScale: RASTER,
    displayScale: cfg.displayScale,
    expressions: [...EXPRESSIONS],
    parts: base.parts,
    groups: base.groups,
    sockets: base.sockets,
    clips: JSON.parse(JSON.stringify(clips)),
    activities: JSON.parse(JSON.stringify(activities)),
  }

  if (cfg.role === "hero") {
    const sheet = buildHeroCutinSheet(cfg)
    ensureDir(srcDir)
    fs.writeFileSync(path.join(srcDir, "cutin_task_complete.svg"), sheet.sourceSvg + "\n")
    const png = await sharp(Buffer.from(sheet.svg)).png({ compressionLevel: 9 }).toBuffer()
    fs.writeFileSync(path.join(outDir, "cutin_task_complete.png"), png)
    manifest.clips.cutin_task_complete = {
      type: "sheet",
      sheet: "characters/hero/cutin_task_complete.png",
      frameWidth: sheet.frameWidth,
      frameHeight: sheet.frameHeight,
      frames: sheet.frames,
      fps: 8,
      loop: false,
      scale: 1,
      origin: [+sheet.originX.toFixed(5), +sheet.originY.toFixed(5)],
    }
    // Office layout anchors (used by media/office.js for the main character).
    Object.assign(manifest, officeHeroLayout())
  }

  fs.writeFileSync(path.join(ROOT, "media", "characters", `${cfg.id}.json`), JSON.stringify(manifest, null, 2) + "\n")
  console.log(
    `${cfg.id}: ${Object.keys(base.frames).length} frames, atlas ${info.width}x${info.height} (${(info.bytes / 1024).toFixed(1)} KB)`,
  )
}

await buildProps()
for (const cfg of CAST.characters) await buildCharacter(cfg)
console.log("assets built")
