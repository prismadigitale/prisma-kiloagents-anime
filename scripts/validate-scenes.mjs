#!/usr/bin/env node
// Validates scene and character manifests against the JSON schemas and semantic rules:
// referenced assets and atlases exist, atlas frames are not empty, rig clips reference real parts,
// every Activity is mapped to an existing clip/expression/prop, sheet clips have non-empty frames,
// scene animations exist, spots are on walkable floor and reachable from each other.
// Usage: node scripts/validate-scenes.mjs [--dir <repo-root>]
import Ajv from "ajv"
import { createRequire } from "node:module"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import sharp from "sharp"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const dirFlag = argv.indexOf("--dir")
const root = path.resolve(dirFlag >= 0 && argv[dirFlag + 1] ? argv[dirFlag + 1] : path.join(HERE, ".."))
const require = createRequire(import.meta.url)
const G = require(path.join(root, "media", "guests.js"))
const ASSETS = path.join(root, "media", "assets")

const errors = []
const fail = (where, message) => errors.push(`${where}: ${message}`)
const readJson = (file, where) => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"))
  } catch (err) {
    fail(where, `cannot read JSON (${err.message})`)
    return null
  }
}

const ajv = new Ajv({ allErrors: true, strict: false })
const sceneSchema = readJson(path.join(root, "schemas", "scene.schema.json"), "schemas/scene.schema.json")
const characterSchema = readJson(path.join(root, "schemas", "character.schema.json"), "schemas/character.schema.json")
if (!sceneSchema || !characterSchema) {
  console.error(errors.join("\n"))
  process.exit(1)
}
const validateScene = ajv.compile(sceneSchema)
const validateCharacter = ajv.compile(characterSchema)
const schemaErrors = (validator) => (validator.errors || []).map((e) => `${e.instancePath || "/"} ${e.message}`).join("; ")

const EXPECTED_EXPRESSIONS = ["neutral", "focused", "happy", "tired", "confused", "panic", "sleepy"]
const ACTIVITIES = [
  "idle",
  "wandering",
  "coffee",
  "reading",
  "phone",
  "coding",
  "terminal",
  "designing",
  "searching",
  "browsing",
  "thinking",
  "writing",
  "meeting",
  "talking",
  "listening",
  "asking",
  "waiting",
  "celebrating",
  "error",
  "retrying",
  "syncing",
  "sleeping",
]
const REQUIRED_PARTS = ["hair_back", "leg_l", "leg_r", "torso", "head", "face", "hair_front", "arm_l", "arm_r"]

const metaCache = new Map()
async function assetMeta(rel) {
  if (!metaCache.has(rel)) {
    const abs = path.join(ASSETS, rel)
    if (!fs.existsSync(abs)) metaCache.set(rel, null)
    else {
      try {
        const m = await sharp(abs).metadata()
        metaCache.set(rel, { width: m.width, height: m.height, format: m.format })
      } catch (err) {
        metaCache.set(rel, { error: err.message })
      }
    }
  }
  return metaCache.get(rel)
}

const rawCache = new Map()
async function sheetData(rel) {
  if (!rawCache.has(rel)) {
    const abs = path.join(ASSETS, rel)
    try {
      const out = await sharp(abs).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
      rawCache.set(rel, { width: out.info.width, height: out.info.height, channels: out.info.channels, data: out.data })
    } catch (err) {
      rawCache.set(rel, null)
      fail(`media/assets/${rel}`, `cannot decode image (${err.message})`)
    }
  }
  return rawCache.get(rel)
}

function opaqueInRect(sheet, x, y, w, h) {
  if (!sheet) return null
  const alphaOffset = sheet.channels - 1
  let count = 0
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) {
      if (sheet.data[(yy * sheet.width + xx) * sheet.channels + alphaOffset] > 0) count++
    }
  }
  return count
}

function opaquePixels(sheet, frameWidth, frameHeight, index) {
  const cols = Math.floor(sheet.width / frameWidth)
  const rows = Math.floor(sheet.height / frameHeight)
  if (index < 0 || index >= cols * rows) return null
  return opaqueInRect(sheet, (index % cols) * frameWidth, Math.floor(index / cols) * frameHeight, frameWidth, frameHeight)
}

const seenAtlasKeys = new Set()
async function loadAtlas(meta, where) {
  if (!meta || typeof meta.key !== "string" || typeof meta.data !== "string" || typeof meta.image !== "string") {
    fail(where, "invalid atlas descriptor")
    return null
  }
  if (seenAtlasKeys.has(meta.key)) fail(where, `duplicate atlas key "${meta.key}"`)
  seenAtlasKeys.add(meta.key)
  const dataAbs = path.join(ASSETS, meta.data)
  const imageRel = meta.imagePath || meta.image
  const doc = fs.existsSync(dataAbs) ? readJson(dataAbs, `media/assets/${meta.data}`) : null
  if (!doc) {
    if (!fs.existsSync(dataAbs)) fail(where, `atlas data not found: media/assets/${meta.data}`)
    return null
  }
  const imageMeta = await assetMeta(imageRel)
  if (!imageMeta) {
    fail(where, `atlas image not found: media/assets/${imageRel}`)
    return null
  }
  if (imageMeta.error) {
    fail(where, `atlas image cannot be decoded: ${imageMeta.error}`)
    return null
  }
  const sheet = await sheetData(imageRel)
  const frames = doc.frames || {}
  if (!Object.keys(frames).length) fail(where, `atlas ${meta.data} has no frames`)
  for (const [name, entry] of Object.entries(frames)) {
    const f = entry && entry.frame
    if (!f || f.w <= 0 || f.h <= 0 || f.x < 0 || f.y < 0 || f.x + f.w > imageMeta.width || f.y + f.h > imageMeta.height) {
      fail(where, `atlas frame "${name}" is outside the atlas image`)
      continue
    }
    const opaque = opaqueInRect(sheet, f.x, f.y, f.w, f.h)
    if (opaque === 0) fail(where, `atlas frame "${name}" is empty in media/assets/${imageRel}`)
  }
  return { ...meta, imageRel, frames, sheet }
}

async function checkSceneTexture(key, tex, where) {
  if (tex.type === "atlas") {
    const atlas = await loadAtlas({ key, image: tex.image, imagePath: tex.image, data: tex.data }, where)
    return { type: "atlas", key, atlas, tex }
  }
  const meta = await assetMeta(tex.file)
  if (!meta) {
    fail(where, `texture "${key}" references missing asset media/assets/${tex.file}`)
    return null
  }
  if (meta.error) {
    fail(where, `texture "${key}" cannot be decoded: ${meta.error}`)
    return null
  }
  if (tex.type === "image") return { ...tex, type: "image", width: meta.width, height: meta.height }
  if (meta.width % tex.frameWidth !== 0 || meta.height % tex.frameHeight !== 0) {
    fail(where, `texture "${key}" (${meta.width}x${meta.height}) is not divisible by frame ${tex.frameWidth}x${tex.frameHeight}`)
    return null
  }
  const cols = meta.width / tex.frameWidth
  const rows = meta.height / tex.frameHeight
  return { ...tex, width: meta.width, height: meta.height, cols, rows, totalFrames: cols * rows }
}

async function checkFrames({ where, label, file, frameWidth, frameHeight, start, end, hidden }) {
  const sheet = await sheetData(file)
  if (!sheet) return
  const cols = Math.floor(sheet.width / frameWidth)
  const total = cols * Math.floor(sheet.height / frameHeight)
  if (start < 0 || end >= total || start > end) {
    fail(where, `${label}: frames ${start}..${end} out of range (sheet has ${total} frames)`)
    return
  }
  for (let i = start; i <= end; i++) {
    if (i === hidden) continue
    if (opaquePixels(sheet, frameWidth, frameHeight, i) === 0) fail(where, `${label}: frame ${i} is empty in media/assets/${file}`)
  }
}

// Props atlas (used by activity prop sockets).
const propsAtlasAbs = path.join(ASSETS, "props", "atlas.json")
let propFrames = new Set()
if (fs.existsSync(propsAtlasAbs)) {
  const propsDoc = JSON.parse(fs.readFileSync(propsAtlasAbs, "utf8"))
  propFrames = new Set(Object.keys(propsDoc.frames || {}))
  const propsImage = path.join(ASSETS, "props", "atlas.png")
  if (!fs.existsSync(propsImage)) fail("media/assets/props/atlas.png", "props atlas image not found")
} else {
  fail("media/assets/props/atlas.json", "props atlas not found")
}

const characters = []
const seenCharacters = new Set()
const guestSlots = new Map()
const charsDir = path.join(root, "media", "characters")
const charFiles = fs.existsSync(charsDir) ? fs.readdirSync(charsDir).filter((f) => f.endsWith(".json")).sort() : []
if (!charFiles.length) fail("media/characters", "no character manifests found")
for (const name of charFiles) {
  const where = `media/characters/${name}`
  const doc = readJson(path.join(charsDir, name), where)
  if (!doc) continue
  if (!validateCharacter(doc)) {
    fail(where, `schema: ${schemaErrors(validateCharacter)}`)
    continue
  }
  if (seenCharacters.has(doc.id)) fail(where, `duplicate character id "${doc.id}"`)
  seenCharacters.add(doc.id)
  if (doc.role === "hero" && doc.id !== "hero") fail(where, `hero manifest must have id "hero"`)
  if (doc.role === "guest") {
    if (guestSlots.has(doc.slot)) fail(where, `slot ${doc.slot} is already used by ${guestSlots.get(doc.slot)}`)
    guestSlots.set(doc.slot, doc.id)
  }

  const atlas = await loadAtlas(doc.atlas, where)
  if (atlas) {
    // parts and expression frames must exist in the atlas (non-empty check is done by loadAtlas for every frame)
    for (const partName of REQUIRED_PARTS) {
      if (!doc.parts[partName]) fail(where, `missing required part "${partName}"`)
    }
    for (const [partName, part] of Object.entries(doc.parts)) {
      const names = part.frames ? Object.values(part.frames) : [part.frame]
      for (const frameName of names) {
        if (!frameName) continue
        if (!atlas.frames[frameName]) fail(where, `part "${partName}" references missing atlas frame "${frameName}"`)
      }
      if (partName === "face") {
        for (const expr of EXPECTED_EXPRESSIONS) {
          if (!part.frames || !part.frames[expr]) fail(where, `face part is missing expression frame "${expr}"`)
        }
      }
    }
    for (const [groupName, members] of Object.entries(doc.groups || {})) {
      for (const member of members) {
        if (member !== "root" && !doc.parts[member]) fail(where, `group "${groupName}" references missing part "${member}"`)
      }
    }
    for (const [clipName, clip] of Object.entries(doc.clips)) {
      if (clip.type === "sheet") {
        const meta = await assetMeta(clip.sheet)
        if (!meta) fail(where, `sheet clip "${clipName}" references missing file media/assets/${clip.sheet}`)
        else if (meta.error) fail(where, `sheet clip "${clipName}" cannot be decoded: ${meta.error}`)
        else {
          if (meta.width !== clip.frameWidth * clip.frames || meta.height !== clip.frameHeight) {
            fail(where, `sheet clip "${clipName}" image is ${meta.width}x${meta.height}, expected ${clip.frameWidth * clip.frames}x${clip.frameHeight}`)
          } else {
            await checkFrames({
              where,
              label: `sheet clip "${clipName}"`,
              file: clip.sheet,
              frameWidth: clip.frameWidth,
              frameHeight: clip.frameHeight,
              start: 0,
              end: clip.frames - 1,
            })
          }
        }
      } else {
        for (const [i, tr] of clip.tracks.entries()) {
          const isRoot = tr.part === "root"
          const group = (doc.groups || {})[tr.part]
          const validPart = isRoot || !!doc.parts[tr.part] || (group && group.length > 0)
          if (!validPart) fail(where, `clip "${clipName}" track ${i} references unknown part "${tr.part}"`)
          if (!Array.isArray(tr.keys) || tr.keys.length < 2) fail(where, `clip "${clipName}" track ${i} needs at least 2 keys`)
          else {
            let prev = -Infinity
            for (const key of tr.keys) {
              if (key[0] < 0 || key[0] > 1) fail(where, `clip "${clipName}" track ${i} key time ${key[0]} outside 0..1`)
              if (key[0] < prev) fail(where, `clip "${clipName}" track ${i} keys are not ordered by time`)
              prev = key[0]
            }
          }
          if (tr.prop === "scaleX" || tr.prop === "scaleY" || tr.prop === "alpha") {
            for (const key of tr.keys) if (key[1] < 0) fail(where, `clip "${clipName}" track ${i} ${tr.prop} cannot be negative`)
          }
        }
        if (clip.expression && !EXPECTED_EXPRESSIONS.includes(clip.expression)) fail(where, `clip "${clipName}" has unknown expression`)
      }
    }
    for (const activity of ACTIVITIES) {
      const def = doc.activities[activity]
      if (!def) {
        fail(where, `activity "${activity}" is not mapped`)
        continue
      }
      if (!doc.clips[def.clip]) fail(where, `activity "${activity}" references unknown clip "${def.clip}"`)
      if (!doc.expressions.includes(def.expression)) fail(where, `activity "${activity}" uses unknown expression "${def.expression}"`)
      if (def.prop) {
        if (!propFrames.has(def.prop.frame)) fail(where, `activity "${activity}" references missing prop frame "${def.prop.frame}"`)
        if (!doc.sockets[def.prop.socket]) fail(where, `activity "${activity}" references unknown socket "${def.prop.socket}"`)
      }
    }
  }
  characters.push({ file: name, doc })
}
for (let slot = 1; slot <= 6; slot++) {
  if (!guestSlots.has(slot)) fail("media/characters", `missing guest manifest for slot ${slot} (guest-${slot}.json)`)
}
if (!characters.some((c) => c.doc.role === "hero")) fail("media/characters", "missing hero manifest")

const scenesDir = path.join(root, "media", "scenes")
const sceneFiles = fs.existsSync(scenesDir) ? fs.readdirSync(scenesDir).filter((f) => f.endsWith(".json")).sort() : []
if (!sceneFiles.length) fail("media/scenes", "no scene manifests found")
const seenSceneIds = new Set()
let sceneClipCount = 0
for (const name of sceneFiles) {
  const where = `media/scenes/${name}`
  const doc = readJson(path.join(scenesDir, name), where)
  if (!doc) continue
  if (!validateScene(doc)) {
    fail(where, `schema: ${schemaErrors(validateScene)}`)
    continue
  }
  if (seenSceneIds.has(doc.id)) fail(where, `duplicate scene id "${doc.id}"`)
  seenSceneIds.add(doc.id)

  const [sceneW, sceneH] = doc.size
  for (const [room, file] of Object.entries(doc.background.files)) {
    const meta = await assetMeta(file)
    if (!meta) fail(where, `background "${room}" references missing asset media/assets/${file}`)
    else if (meta.error) fail(where, `background "${room}" cannot be decoded (${meta.error})`)
    else if (meta.width !== sceneW || meta.height !== sceneH) fail(where, `background "${room}" is ${meta.width}x${meta.height}, expected ${sceneW}x${sceneH}`)
  }

  const textures = {}
  for (const [key, tex] of Object.entries(doc.textures)) textures[key] = await checkSceneTexture(key, tex, where)

  for (const [animKey, anim] of Object.entries(doc.animations)) {
    const tex = textures[anim.texture]
    if (!tex) {
      fail(where, `animation "${animKey}" references unknown scene texture "${anim.texture}"`)
      continue
    }
    if (tex.type !== "spritesheet") {
      fail(where, `animation "${animKey}" must use a spritesheet texture`)
      continue
    }
    await checkFrames({
      where,
      label: `animation "${animKey}"`,
      file: tex.file,
      frameWidth: tex.frameWidth,
      frameHeight: tex.frameHeight,
      start: anim.start,
      end: anim.end,
    })
  }
  sceneClipCount += Object.keys(doc.animations).length

  const decorIds = new Set()
  for (const item of doc.decor) {
    if (decorIds.has(item.id)) fail(where, `duplicate decor id "${item.id}"`)
    decorIds.add(item.id)
    const tex = textures[item.texture]
    if (!tex) {
      fail(where, `decor "${item.id}" references unknown texture "${item.texture}"`)
      continue
    }
    if (tex.type === "atlas") fail(where, `decor "${item.id}" cannot use an atlas texture directly`)
    if (item.randomFrame && tex.type !== "spritesheet") fail(where, `decor "${item.id}" uses randomFrame on a non-spritesheet texture`)
    if (item.animation) {
      const anim = doc.animations[item.animation]
      if (!anim) fail(where, `decor "${item.id}" references unknown animation "${item.animation}"`)
      else if (anim.texture !== item.texture) fail(where, `decor "${item.id}" animation texture differs from sprite texture`)
    }
    if (item.frame !== undefined && tex.type === "spritesheet" && item.frame >= tex.totalFrames) {
      fail(where, `decor "${item.id}" frame ${item.frame} out of range`)
    }
    if (item.autoplay && !item.animation) fail(where, `decor "${item.id}" has autoplay without animation`)
  }

  const map = doc.map
  const { cell, cols, rows } = map.grid
  if (cols * cell < sceneW || rows * cell < sceneH) fail(where, `grid ${cols}x${rows} @${cell}px does not cover scene ${sceneW}x${sceneH}`)
  const insideScene = (r) => r[0] >= 0 && r[1] >= 0 && r[2] <= sceneW && r[3] <= sceneH && r[0] < r[2] && r[1] < r[3]
  for (const [kind, rects] of [
    ["floor", map.floor],
    ["obstacle", map.obstacles],
  ]) {
    rects.forEach((r, i) => {
      if (!insideScene(r)) fail(where, `${kind} #${i} [${r.join(",")}] is outside the scene or empty`)
    })
  }
  const spots = []
  for (const [zone, list] of Object.entries(map.spots)) {
    list.forEach((spot, i) => {
      const label = `${zone}[${i}] (${spot.x},${spot.y})`
      if (spot.x < 0 || spot.y < 0 || spot.x > sceneW || spot.y > sceneH) fail(where, `spot ${label} is outside the scene`)
      else if (!G.walkable(map, spot.x, spot.y)) fail(where, `spot ${label} is not on walkable floor`)
      spots.push({ ...spot, label })
    })
  }
  const grid = G.buildGrid(map)
  for (const a of spots) {
    for (const b of spots) {
      if (a === b) continue
      const pathFound = G.findPath(grid, a, b, map)
      if (!pathFound || !pathFound.length) fail(where, `spot ${a.label} cannot reach ${b.label}`)
    }
  }
}

if (errors.length) {
  console.error(`Scene validation failed (${errors.length} error${errors.length === 1 ? "" : "s"}):`)
  for (const e of errors) console.error(`  - ${e}`)
  process.exit(1)
}
const clipTotal = characters.reduce((n, c) => n + Object.keys(c.doc.clips).length, 0)
console.log(
  `Scenes OK: ${sceneFiles.length} scene manifest${sceneFiles.length === 1 ? "" : "s"}, ${characters.length} character manifests (rig v2, ${clipTotal} clips, ${ACTIVITIES.length} activities each), ${sceneClipCount} scene animations, sprites, sheets and spots valid.`,
)
