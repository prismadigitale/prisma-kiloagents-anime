#!/usr/bin/env node
// Validates scene and character manifests against the JSON schemas and semantic rules:
// referenced assets exist, spritesheets are divisible by their frame size, used frames are not empty,
// animations exist, spots are on the floor and reachable from each other.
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
const assetsDir = path.join(root, "media", "assets")

const ajv = new Ajv({ allErrors: true, strict: false })
const sceneSchema = readJson(path.join(root, "schemas", "scene.schema.json"), "schemas/scene.schema.json")
const characterSchema = readJson(path.join(root, "schemas", "character.schema.json"), "schemas/character.schema.json")
if (!sceneSchema || !characterSchema) {
  console.error(errors.join("\n"))
  process.exit(1)
}
const validateScene = ajv.compile(sceneSchema)
const validateCharacter = ajv.compile(characterSchema)
const schemaErrors = (validator) =>
  (validator.errors || []).map((e) => `${e.instancePath || "/"} ${e.message}`).join("; ")

const metaCache = new Map()
async function assetMeta(file) {
  if (!metaCache.has(file)) {
    const abs = path.join(assetsDir, file)
    if (!fs.existsSync(abs)) metaCache.set(file, null)
    else {
      try {
        const m = await sharp(abs).metadata()
        metaCache.set(file, { width: m.width, height: m.height, format: m.format })
      } catch (err) {
        metaCache.set(file, { error: err.message })
      }
    }
  }
  return metaCache.get(file)
}

const sheetCache = new Map()
async function sheetData(file) {
  if (!sheetCache.has(file)) {
    const abs = path.join(assetsDir, file)
    try {
      const out = await sharp(abs).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
      sheetCache.set(file, {
        width: out.info.width,
        height: out.info.height,
        channels: out.info.channels,
        data: out.data,
      })
    } catch (err) {
      sheetCache.set(file, null)
      fail(`media/assets/${file}`, `cannot decode image (${err.message})`)
    }
  }
  return sheetCache.get(file)
}

function opaquePixels(sheet, frameWidth, frameHeight, index) {
  const cols = Math.floor(sheet.width / frameWidth)
  const rows = Math.floor(sheet.height / frameHeight)
  if (index < 0 || index >= cols * rows) return null
  const fx = (index % cols) * frameWidth
  const fy = Math.floor(index / cols) * frameHeight
  const alphaOffset = sheet.channels - 1
  let count = 0
  for (let y = fy; y < fy + frameHeight; y++) {
    for (let x = fx; x < fx + frameWidth; x++) {
      if (sheet.data[(y * sheet.width + x) * sheet.channels + alphaOffset] > 0) count++
    }
  }
  return count
}

async function checkTexture(key, tex, where, seen) {
  if (seen.has(key)) fail(where, `duplicate texture key "${key}"`)
  seen.add(key)
  if (!tex || typeof tex.file !== "string") return null
  const meta = await assetMeta(tex.file)
  if (!meta) {
    fail(where, `texture "${key}" references missing asset media/assets/${tex.file}`)
    return null
  }
  if (meta.error) {
    fail(where, `texture "${key}" cannot be decoded: ${meta.error}`)
    return null
  }
  if (tex.type === "image") return { ...tex, width: meta.width, height: meta.height }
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
    const n = opaquePixels(sheet, frameWidth, frameHeight, i)
    if (n === 0) fail(where, `${label}: frame ${i} is empty in media/assets/${file}`)
  }
}

const characterDocs = []
const scenes = []
const seenTextureKeys = new Set()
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
  const textures = {}
  for (const [key, tex] of Object.entries(doc.textures)) textures[key] = await checkTexture(key, tex, where, seenTextureKeys)

  if (doc.role === "hero") {
    for (const [clipKey, clip] of Object.entries(doc.clips)) {
      const tex = textures[clip.texture]
      if (!tex) {
        fail(where, `clip "${clipKey}" references unknown texture "${clip.texture}"`)
        continue
      }
      if (tex.type !== "spritesheet") {
        fail(where, `clip "${clipKey}" must use a spritesheet texture`)
        continue
      }
      await checkFrames({
        where,
        label: `clip "${clipKey}"`,
        file: tex.file,
        frameWidth: tex.frameWidth,
        frameHeight: tex.frameHeight,
        start: clip.start,
        end: clip.end,
        hidden: clip.hiddenFrame,
      })
    }
    for (const [stateKey, pose] of Object.entries(doc.states)) {
      if (!doc.clips[pose.clip]) fail(where, `state "${stateKey}" references unknown clip "${pose.clip}"`)
    }
    for (const [legacy, poseKey] of Object.entries(doc.stateMap)) {
      if (!doc.states[poseKey]) fail(where, `stateMap.${legacy} references unknown hero state "${poseKey}"`)
    }
  } else if (doc.role === "guest") {
    if (guestSlots.has(doc.slot)) fail(where, `slot ${doc.slot} is already used by ${guestSlots.get(doc.slot)}`)
    guestSlots.set(doc.slot, doc.id)
    const tex = textures[doc.sheet]
    if (!tex) {
      fail(where, `sheet "${doc.sheet}" not found in its textures`)
      continue
    }
    if (tex.type !== "spritesheet") {
      fail(where, `sheet "${doc.sheet}" must be a spritesheet texture`)
      continue
    }
    if (doc.meta.foot > tex.frameHeight || doc.meta.top >= doc.meta.foot || doc.meta.cx > tex.frameWidth || doc.meta.belly > tex.frameHeight) {
      fail(where, "meta anchors do not fit inside the character frame")
    }
    const { framesPerDirection, directions } = doc.animation
    const total = tex.totalFrames
    for (const [side, start] of Object.entries(directions)) {
      if (start + framesPerDirection > total) {
        fail(where, `${side} frames ${start}..${start + framesPerDirection - 1} out of range (sheet has ${total} frames)`)
        continue
      }
      await checkFrames({
        where,
        label: `${side} animation`,
        file: tex.file,
        frameWidth: tex.frameWidth,
        frameHeight: tex.frameHeight,
        start,
        end: start + framesPerDirection - 1,
      })
    }
  }
  characterDocs.push({ file: name, doc })
}
for (let slot = 1; slot <= 6; slot++) {
  if (!guestSlots.has(slot)) fail("media/characters", `missing guest manifest for slot ${slot} (guest-${slot}.json)`)
}

const scenesDir = path.join(root, "media", "scenes")
const sceneFiles = fs.existsSync(scenesDir) ? fs.readdirSync(scenesDir).filter((f) => f.endsWith(".json")).sort() : []
if (!sceneFiles.length) fail("media/scenes", "no scene manifests found")
const seenSceneIds = new Set()
if (!characterDocs.some((c) => c.doc.role === "hero")) fail("media/characters", "missing hero manifest")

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
  for (const [key, tex] of Object.entries(doc.textures)) textures[key] = await checkTexture(key, tex, where, seenTextureKeys)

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

  const decorIds = new Set()
  for (const item of doc.decor) {
    if (decorIds.has(item.id)) fail(where, `duplicate decor id "${item.id}"`)
    decorIds.add(item.id)
    const tex = textures[item.texture]
    if (!tex) {
      fail(where, `decor "${item.id}" references unknown texture "${item.texture}"`)
      continue
    }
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
  for (const [kind, rects] of [["floor", map.floor], ["obstacle", map.obstacles]]) {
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

  scenes.push(doc)
}

if (errors.length) {
  console.error(`Scene validation failed (${errors.length} error${errors.length === 1 ? "" : "s"}):`)
  for (const e of errors) console.error(`  - ${e}`)
  process.exit(1)
}
const frameTotal = scenes.reduce((n, s) => n + Object.keys(s.animations).length, 0)
console.log(
  `Scenes OK: ${scenes.length} scene manifest${scenes.length === 1 ? "" : "s"}, ${characterDocs.length} character manifest${characterDocs.length === 1 ? "" : "s"}, ${frameTotal} scene animation${frameTotal === 1 ? "" : "s"}, sprites and spots valid.`,
)
