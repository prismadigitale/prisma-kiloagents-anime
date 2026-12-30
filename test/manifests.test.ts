import assert from "node:assert/strict"
import * as path from "node:path"
import { describe, it } from "node:test"
import { loadManifests, renderOfficeHtml } from "../src/webview"

describe("manifest bundle", () => {
  const manifests = loadManifests(path.resolve("media"))

  it("loads the office scene and all character manifests", () => {
    const scene = manifests.scene as { id: string; version: number; map: { spots: Record<string, unknown[]>; floor: unknown[] } }
    assert.equal(scene.id, "office-v1")
    assert.equal(scene.version, 1)
    assert.deepEqual(Object.keys(scene.map.spots), ["work", "idle", "error", "sync"])
    assert.equal(Object.keys(manifests.characters).length, 7)
    assert.ok(manifests.characters.hero)
    for (let n = 1; n <= 6; n++) assert.ok(manifests.characters[`guest-${n}`])
    for (const doc of Object.values(manifests.characters) as any[]) {
      assert.equal(doc.version, 2)
      assert.equal(doc.expressions.length, 7)
      assert.equal(Object.keys(doc.activities).length, 22)
      assert.ok(doc.parts.face.frames.neutral)
      assert.ok(doc.clips[doc.activities.coding.clip])
    }
  })

  it("embeds the manifests in the webview boot data", () => {
    const html = renderOfficeHtml({
      mediaUri: "https://example/media",
      cspSource: "",
      language: "en",
      officeName: "",
      room: "office",
      manifests,
    })
    const bootJson = html.match(/<script id="boot" type="application\/json">([\s\S]*?)<\/script>/)?.[1]
    assert.ok(bootJson)
    const boot = JSON.parse(bootJson)
    assert.equal(boot.manifests.scene.id, "office-v1")
    assert.equal(boot.manifests.characters.hero.role, "hero")
  })
})
