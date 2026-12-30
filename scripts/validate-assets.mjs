#!/usr/bin/env node
// Checks the asset license registry (assets-licenses.json):
// every file in media/assets, media/fonts, media/vendor and images is listed with a known license,
// every inline ART/PALETTE prop in media/*.js is listed, and no non-redistributable asset is left
// unmarked. With --strict it also fails while any non-redistributable asset is still present
// (release gate for the public build).
// Usage: node scripts/validate-assets.mjs [--dir <repo-root>] [--strict]
import Ajv from "ajv"
import { createRequire } from "node:module"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const dirFlag = argv.indexOf("--dir")
const root = path.resolve(dirFlag >= 0 && argv[dirFlag + 1] ? argv[dirFlag + 1] : path.join(HERE, ".."))
const strict = argv.includes("--strict")
const require = createRequire(import.meta.url)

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
const schema = readJson(path.join(root, "schemas", "assets-licenses.schema.json"), "schemas/assets-licenses.schema.json")
const doc = readJson(path.join(root, "assets-licenses.json"), "assets-licenses.json")
if (!schema || !doc) {
  console.error(errors.join("\n"))
  process.exit(1)
}
const validate = ajv.compile(schema)
if (!validate(doc)) {
  console.error("Asset license registry schema errors:")
  for (const e of validate.errors || []) console.error(`  - ${e.instancePath || "/"} ${e.message}`)
  process.exit(1)
}

const licenseIds = new Set(Object.keys(doc.licenses))
const listed = new Map()
for (const entry of doc.files) {
  if (listed.has(entry.path)) fail(entry.path, "listed more than once in files")
  listed.set(entry.path, entry)
  if (!licenseIds.has(entry.license)) fail(entry.path, `license "${entry.license}" is not declared in licenses`)
  if (entry.license === "LicenseRef-StarOfficeUI-NC" && entry.redistributable) {
    fail(entry.path, "non-commercial Star-Office-UI art cannot be marked redistributable")
  }
  if (!entry.redistributable && !entry.replace) fail(entry.path, "non-redistributable asset must be marked replace: true")
  if (!fs.existsSync(path.join(root, entry.path))) fail(entry.path, "listed file does not exist")
}

// Every file that ships with the extension must have a license record.
const coveredDirs = ["media/assets", "media/fonts", "media/vendor", "images"]
const walk = (rel) => {
  const abs = path.join(root, rel)
  if (!fs.existsSync(abs)) return []
  const out = []
  for (const child of fs.readdirSync(abs, { withFileTypes: true })) {
    const relChild = `${rel}/${child.name}`
    if (child.isDirectory()) out.push(...walk(relChild))
    else out.push(relChild)
  }
  return out
}
const actual = coveredDirs.flatMap(walk).sort()
for (const file of actual) {
  if (!listed.has(file)) fail(file, "file is not listed in assets-licenses.json")
}

const guestModulePath = path.join(root, "media", "guests.js")
const inlineExpected = new Map()
if (!fs.existsSync(guestModulePath)) {
  fail("media/guests.js", "missing guests module")
} else {
  const G = require(guestModulePath)
  if (G.ART && typeof G.ART === "object") for (const name of Object.keys(G.ART)) inlineExpected.set(name, "ART")
  if (G.PALETTE && typeof G.PALETTE === "object") inlineExpected.set("PALETTE", "PALETTE")
  if (inlineExpected.size === 0 && doc.inlineArt.length > 0) {
    fail("media/guests.js", "inlineArt registered but no inline ART/PALETTE props are exported")
  }
}
const inlineSeen = new Map()
for (const entry of doc.inlineArt) {
  if (inlineSeen.has(entry.name)) fail(`inline:${entry.name}`, "listed more than once in inlineArt")
  inlineSeen.set(entry.name, entry)
  if (!licenseIds.has(entry.license)) fail(`inline:${entry.name}`, `license "${entry.license}" is not declared in licenses`)
  if (!entry.redistributable && !entry.replace) fail(`inline:${entry.name}`, "non-redistributable asset must be marked replace: true")
  if (!fs.existsSync(path.join(root, entry.file))) fail(`inline:${entry.name}`, `file ${entry.file} does not exist`)
  const expectedSymbol = inlineExpected.get(entry.name)
  if (!expectedSymbol) fail(`inline:${entry.name}`, "prop is not defined in media/guests.js")
  else if (entry.symbol !== expectedSymbol) fail(`inline:${entry.name}`, `symbol should be ${expectedSymbol}`)
}
for (const [name, symbol] of inlineExpected) {
  if (!inlineSeen.has(name)) fail("media/guests.js", `${symbol}.${name} is missing from inlineArt in assets-licenses.json`)
}

const everything = [...doc.files, ...doc.inlineArt]
const pendingReplace = everything.filter((e) => e.replace).length
const nonRedistributable = everything.filter((e) => !e.redistributable).length
if (strict && nonRedistributable > 0) {
  fail("release gate", `${nonRedistributable} non-redistributable asset(s) still present: replace them before publishing`)
}

if (errors.length) {
  console.error(`Asset validation failed (${errors.length} error${errors.length === 1 ? "" : "s"}):`)
  for (const e of errors) console.error(`  - ${e}`)
  process.exit(1)
}
console.log(
  `Assets OK: ${doc.files.length} files, ${doc.inlineArt.length} inline props; ${pendingReplace} marked for replacement, ${nonRedistributable} non-redistributable${strict ? " (strict release gate)" : ""}.`,
)
if (nonRedistributable > 0 && !strict) {
  console.warn(`Warning: ${nonRedistributable} asset(s) cannot be redistributed yet; replace them before release (npm run validate:release).`)
}
