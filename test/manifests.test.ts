import assert from "node:assert/strict"
import * as path from "node:path"
import { describe, it } from "node:test"
import { loadManifests, renderOfficeHtml } from "../src/webview"

describe("manifest bundle", () => {
  const manifests = loadManifests(path.resolve("media"))

  it("loads the office scene and all character manifests", () => {
    assert.equal(manifests.defaultScene, "office-tower")
    assert.deepEqual(Object.keys(manifests.scenes).sort(), ["cafe-lounge", "cyber-alley", "office-tower"])
    const scene = manifests.scenes["office-tower"] as {
      id: string
      version: number
      size: number[]
      variants: Record<string, { background: string; overlay: string }>
      workstations: Array<{ zone: string; prop: { type: string } }>
      map: { spots: Record<string, unknown[]>; floor: unknown[] }
    }
    assert.equal(scene.id, "office-tower")
    assert.equal(scene.version, 2)
    assert.deepEqual(scene.size, [1920, 1080])
    for (const v of ["day", "sunset", "night", "rain"]) {
      assert.ok(scene.variants[v], `variant ${v}`)
      assert.match(scene.variants[v].background, /^scenes\/office-tower\//)
      assert.match(scene.variants[v].overlay, /^scenes\/office-tower\//)
    }
    assert.deepEqual(scene.workstations.map((w) => w.zone), ["work", "idle", "error", "sync"])
    assert.equal(scene.workstations[0].prop.type, "laptop")
    assert.deepEqual(Object.keys(scene.map.spots), ["work", "idle", "error", "sync"])
    assert.equal(Object.keys(manifests.characters).length, 7)
    assert.ok(manifests.characters.hero)
    for (let n = 1; n <= 6; n++) assert.ok(manifests.characters[`guest-${n}`])
    for (const doc of Object.values(manifests.characters) as any[]) {
      assert.equal(doc.version, 3)
      assert.equal(doc.kind, "vn-sprite")
      assert.equal(doc.expressions.length, 7)
      assert.equal(Object.keys(doc.activities).length, 22)
      assert.ok(doc.frames.neutral)
      assert.equal(doc.expressionMap.panic, "surprised")
    }
    assert.equal((manifests.characters.hero as any).clips.cutin_task_complete.type, "sheet")
  })

  it("embeds the manifests in the webview boot data", () => {
    const html = renderOfficeHtml({
      mediaUri: "https://example/media",
      cspSource: "",
      language: "en",
      officeName: "",
      scene: "auto",
      manifests,
    })
    const bootJson = html.match(/<script id="boot" type="application\/json">([\s\S]*?)<\/script>/)?.[1]
    assert.ok(bootJson)
    const boot = JSON.parse(bootJson)
    assert.equal(boot.manifests.scenes["office-tower"].id, "office-tower")
    assert.equal(boot.manifests.characters.hero.role, "hero")
  })
})
