#!/usr/bin/env node
// Validates scene and character manifests (v2 scenes with AniBG backgrounds + VN sprites v3):
// schema validation, asset/frame existence and non-empty frames, activities coverage, sheet clips,
// workstations/props, walkable spots/portals/hero anchors and full spot reachability.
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

const ACTIVITIES = [
  "idle", "wandering", "coffee", "reading", "phone", "coding", "terminal", "designing", "searching", "browsing",
  "thinking", "writing", "meeting", "talking", "listening", "asking", "waiting", "celebrating", "error", "retrying", "syncing", "sleeping",
]
const REQUIRED_EXPRESSIONS = ["neutral", "focused", "happy", "tired", "confused", "panic", "sleepy"]
const FRAME_KEYS = ["neutral", "happy", "sad", "surprised", "angry", "embarrassed"]
const PROP_FILES = { laptop: "props/laptop.webp", "error-laptop": "props/laptop-error.webp", mug: "props/mug.webp", zzz: "props/zzz.webp" }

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
  const total = cols * Math.floor(sheet.height / frameHeight)
  if (index < 0 || index >= total) return null
  return opaqueInRect(sheet, (index % cols) * frameWidth, Math.floor(index / cols) * frameHeight, frameWidth, frameHeight)
}

async function checkFrames({ where, label, file, frameWidth, frameHeight, start, end }) {
  const sheet = await sheetData(file)
  if (!sheet) return
  const cols = Math.floor(sheet.width / frameWidth)
  const total = cols * Math.floor(sheet.height / frameHeight)
  if (start < 0 || end >= total || start > end) {
    fail(where, `${label}: frames ${start}..${end} out of range (sheet has ${total} frames)`)
    return
  }
  for (let i = start; i <= end; i++) {
    if (opaquePixels(sheet, frameWidth, frameHeight, i) === 0) fail(where, `${label}: frame ${i} is empty in media/assets/${file}`)
  }
}

// props assets must exist and be non-empty
for (const [type, rel] of Object.entries(PROP_FILES)) {
  const meta = await assetMeta(rel)
  if (!meta) fail(`media/assets/${rel}`, `workstation prop "${type}" asset missing`)
  else if (meta.error) fail(`media/assets/${rel}`, `workstation prop "${type}" cannot be decoded (${meta.error})`)
  else {
    const sheet = await sheetData(rel)
    if (opaqueInRect(sheet, 0, 0, meta.width, meta.height) === 0) fail(`media/assets/${rel}`, `workstation prop "${type}" is empty`)
  }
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
  for (const key of REQUIRED_EXPRESSIONS) {
    if (!doc.expressions.includes(key)) fail(where, `missing expression "${key}"`)
    if (!doc.expressionMap[key]) fail(where, `expressionMap missing "${key}"`)
    else if (!FRAME_KEYS.includes(doc.expressionMap[key])) fail(where, `expressionMap.${key} points to unknown frame "${doc.expressionMap[key]}"`)
  }
  for (const key of FRAME_KEYS) {
    const rel = doc.frames[key]
    if (!rel) continue
    if (path.basename(rel) !== `${key}.webp` || !rel.startsWith(`characters/${doc.id}/`)) {
      fail(where, `frame "${key}" should live in characters/${doc.id}/${key}.webp`)
    }
    const meta = await assetMeta(rel)
    if (!meta) fail(where, `frame "${key}" missing media/assets/${rel}`)
    else if (meta.error) fail(where, `frame "${key}" cannot be decoded (${meta.error})`)
    else {
      const sheet = await sheetData(rel)
      if (opaqueInRect(sheet, 0, 0, meta.width, meta.height) === 0) fail(where, `frame "${key}" is empty in media/assets/${rel}`)
    }
  }
  for (const activity of ACTIVITIES) {
    const def = doc.activities[activity]
    if (!def) {
      fail(where, `activity "${activity}" is not mapped`)
      continue
    }
    if (!doc.expressions.includes(def.expression)) fail(where, `activity "${activity}" uses unknown expression "${def.expression}"`)
  }
  for (const [clipName, clip] of Object.entries(doc.clips || {})) {
    if (!clip) {
      fail(where, `clip "${clipName}" is empty`)
      continue
    }
    const meta = await assetMeta(clip.sheet)
    if (!meta) fail(where, `clip "${clipName}" references missing file media/assets/${clip.sheet}`)
    else if (meta.error) fail(where, `clip "${clipName}" cannot be decoded: ${meta.error}`)
    else if (meta.width !== clip.frameWidth * clip.frames || meta.height !== clip.frameHeight) {
      fail(where, `clip "${clipName}" image is ${meta.width}x${meta.height}, expected ${clip.frameWidth * clip.frames}x${clip.frameHeight}`)
    } else {
      await checkFrames({ where, label: `clip "${clipName}"`, file: clip.sheet, frameWidth: clip.frameWidth, frameHeight: clip.frameHeight, start: 0, end: clip.frames - 1 })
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
let variantCount = 0
let portalCount = 0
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
  if (sceneW !== 1920 || sceneH !== 1080) fail(where, `logical scene size must be 1920x1080 (found ${sceneW}x${sceneH})`)

  const layerIds = new Set()
  for (const layer of doc.layers) {
    if (layerIds.has(layer.id)) fail(where, `duplicate layer id "${layer.id}"`)
    layerIds.add(layer.id)
    const meta = await assetMeta(layer.file)
    if (!meta) fail(where, `layer "${layer.id}" references missing file media/assets/${layer.file}`)
    else if (meta.error) fail(where, `layer "${layer.id}" cannot be decoded (${meta.error})`)
    else if (meta.width !== sceneW || meta.height !== sceneH) fail(where, `layer "${layer.id}" is ${meta.width}x${meta.height}, expected ${sceneW}x${sceneH}`)
  }
  if (!layerIds.has("backdrop")) fail(where, `scene needs a backdrop layer`)

  for (const [variantName, variant] of Object.entries(doc.variants)) {
    variantCount++
    for (const field of ["background", "overlay"]) {
      const rel = variant[field]
      const meta = await assetMeta(rel)
      if (!meta) fail(where, `variant "${variantName}" references missing ${field} media/assets/${rel}`)
      else if (meta.error) fail(where, `variant "${variantName}" ${field} cannot be decoded (${meta.error})`)
      else if (meta.width !== sceneW || meta.height !== sceneH) fail(where, `variant "${variantName}" ${field} is ${meta.width}x${meta.height}, expected ${sceneW}x${sceneH}`)
    }
  }
  for (const required of ["day", "sunset", "night", "rain"]) {
    if (!doc.variants[required]) fail(where, `missing required variant "${required}"`)
  }

  const map = doc.map
  const { cell, cols, rows } = map.grid
  if (cols * cell < sceneW || rows * cell < sceneH) fail(where, `grid ${cols}x${rows} @${cell}px does not cover scene ${sceneW}x${sceneH}`)
  const insideScene = (r) => r[0] >= 0 && r[1] >= 0 && r[2] <= sceneW && r[3] <= sceneH && r[0] < r[2] && r[1] < r[3]
  for (const [kind, rects] of [["floor", map.floor], ["obstacle", map.obstacles]]) {
    rects.forEach((r, i) => {
      if (!insideScene(r)) fail(where, `${kind} #${i} [${r.join(",")}] is outside the scene or empty`)
    })
  }
  const spots = []
  for (const [zone, list] of Object.entries(map.spots)) {
    if (!list.length) fail(where, `zone "${zone}" has no spots`)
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

  const zonesWithWorkstation = new Set()
  for (const ws of doc.workstations) {
    zonesWithWorkstation.add(ws.zone)
    if (!map.spots[ws.zone] || !map.spots[ws.zone].length) fail(where, `workstation zone "${ws.zone}" has no spots`)
    const meta = await assetMeta(ws.overlay.file)
    if (!meta) fail(where, `workstation overlay media/assets/${ws.overlay.file} missing`)
    else if (meta.error) fail(where, `workstation overlay ${ws.overlay.file} cannot be decoded (${meta.error})`)
    if (!PROP_FILES[ws.prop.type]) fail(where, `workstation prop type "${ws.prop.type}" has no asset`)
    if (ws.prop.y < 0 || ws.prop.y > sceneH) fail(where, `workstation prop y ${ws.prop.y} is outside the scene`)
  }
  for (const zone of ["work", "idle", "error", "sync"]) {
    if (!zonesWithWorkstation.has(zone)) fail(where, `zone "${zone}" has no workstation setup`)
  }

  const portalIds = new Set()
  for (const portal of doc.portals) {
    portalCount++
    if (portalIds.has(portal.id)) fail(where, `duplicate portal id "${portal.id}"`)
    portalIds.add(portal.id)
    if (portal.x < 0 || portal.y < 0 || portal.x > sceneW || portal.y > sceneH) fail(where, `portal "${portal.id}" is outside the scene`)
    else if (!G.walkable(map, portal.x, portal.y)) fail(where, `portal "${portal.id}" is not on walkable floor`)
    if (!map.spots[portal.zone]) fail(where, `portal "${portal.id}" references unknown zone "${portal.zone}"`)
  }

  for (const [poseKey, pose] of Object.entries(doc.hero.states)) {
    if (pose.x < 0 || pose.y < 0 || pose.x > sceneW || pose.y > sceneH) fail(where, `hero pose "${poseKey}" is outside the scene`)
    else if (!G.walkable(map, pose.x, pose.y)) fail(where, `hero pose "${poseKey}" (${pose.x},${pose.y}) is not on walkable floor`)
    if (pose.label.x < 0 || pose.label.y < 0 || pose.label.x > sceneW || pose.label.y > sceneH) fail(where, `hero label "${poseKey}" is outside the scene`)
    if (pose.height !== undefined && pose.height <= 0) fail(where, `hero pose "${poseKey}" height must be positive`)
  }
  const cam = doc.camera
  if (cam.x < 0 || cam.y < 0 || cam.x > sceneW || cam.y > sceneH) fail(where, `camera anchor (${cam.x},${cam.y}) is outside the scene`)
}

if (errors.length) {
  console.error(`Scene validation failed (${errors.length} error${errors.length === 1 ? "" : "s"}):`)
  for (const e of errors) console.error(`  - ${e}`)
  process.exit(1)
}
console.log(
  `Scenes OK: ${sceneFiles.length} scene manifests (v2, ${variantCount} variants, ${portalCount} portals), ${characters.length} character manifests (VN sprite v3, ${ACTIVITIES.length} activities each), workstations and props valid.`,
)
