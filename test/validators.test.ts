import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import * as fs from "node:fs"
import * as os from "node:os"
import * as path from "node:path"
import { describe, it } from "node:test"
import sharp from "sharp"

const ROOT = process.cwd()

function runValidator(script: "validate-scenes.mjs" | "validate-assets.mjs", dir: string, args: string[] = []) {
  const res = spawnSync(process.execPath, [path.resolve(ROOT, "scripts", script), "--dir", dir, ...args], { encoding: "utf8" })
  return { status: res.status, output: `${res.stdout || ""}${res.stderr || ""}` }
}

function fixture(withLicenseFiles: boolean): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pk-validate-"))
  fs.cpSync(path.join(ROOT, "schemas"), path.join(dir, "schemas"), { recursive: true })
  fs.mkdirSync(path.join(dir, "media"))
  for (const sub of ["scenes", "characters", "assets"]) {
    fs.cpSync(path.join(ROOT, "media", sub), path.join(dir, "media", sub), { recursive: true })
  }
  fs.copyFileSync(path.join(ROOT, "media", "guests.js"), path.join(dir, "media", "guests.js"))
  if (withLicenseFiles) {
    for (const sub of ["fonts", "vendor"]) fs.cpSync(path.join(ROOT, "media", sub), path.join(dir, "media", sub), { recursive: true })
    fs.cpSync(path.join(ROOT, "images"), path.join(dir, "images"), { recursive: true })
    fs.copyFileSync(path.join(ROOT, "assets-licenses.json"), path.join(dir, "assets-licenses.json"))
  }
  return dir
}

function editJson(file: string, mutate: (doc: any) => void): void {
  const doc = JSON.parse(fs.readFileSync(file, "utf8"))
  mutate(doc)
  fs.writeFileSync(file, JSON.stringify(doc, null, 2))
}

describe("manifest validators", () => {
  it("accepts the repository manifests and asset registry", () => {
    const scenes = runValidator("validate-scenes.mjs", ROOT)
    assert.equal(scenes.status, 0, scenes.output)
    const assets = runValidator("validate-assets.mjs", ROOT)
    assert.equal(assets.status, 0, assets.output)
  })

  it("fails on a fixture whose spot is not on walkable floor", () => {
    const dir = fixture(false)
    try {
      editJson(path.join(dir, "media", "scenes", "office-tower.json"), (scene) => {
        scene.map.spots.work[0] = { x: 200, y: 400, face: -1 }
      })
      const res = runValidator("validate-scenes.mjs", dir)
      assert.notEqual(res.status, 0, res.output)
      assert.match(res.output, /not on walkable floor/)
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })

  it("fails on a fixture with an empty sprite frame", async () => {
    const dir = fixture(false)
    try {
      const framePath = path.join(dir, "media", "assets", "characters", "guest-1", "neutral.webp")
      const meta = await sharp(framePath).metadata()
      fs.writeFileSync(framePath, await sharp({
        create: { width: meta.width!, height: meta.height!, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
      }).webp({ lossless: true }).toBuffer())
      const res = runValidator("validate-scenes.mjs", dir)
      assert.notEqual(res.status, 0, res.output)
      assert.match(res.output, /frame "neutral" is empty in media\/assets\/characters\/guest-1\/neutral\.webp/)
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })

  it("fails on a fixture whose asset registry misses a file", () => {
    const dir = fixture(true)
    try {
      editJson(path.join(dir, "assets-licenses.json"), (doc) => {
        doc.files = doc.files.filter((f: { path: string }) => f.path !== "images/icon.png")
      })
      const res = runValidator("validate-assets.mjs", dir)
      assert.notEqual(res.status, 0, res.output)
      assert.match(res.output, /not listed in assets-licenses\.json/)
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })

  it("passes the strict release gate on the repository and blocks non-redistributable fixture assets", () => {
    const repo = runValidator("validate-assets.mjs", ROOT, ["--strict"])
    assert.equal(repo.status, 0, repo.output)
    const dir = fixture(true)
    try {
      editJson(path.join(dir, "assets-licenses.json"), (doc) => {
        const icon = doc.files.find((f: { path: string }) => f.path === "images/icon.png")
        icon.redistributable = false
        icon.replace = true
      })
      const res = runValidator("validate-assets.mjs", dir, ["--strict"])
      assert.notEqual(res.status, 0, res.output)
      assert.match(res.output, /non-redistributable asset\(s\) still present/)
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})
