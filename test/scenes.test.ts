import assert from "node:assert/strict"
import { createRequire } from "node:module"
import * as path from "node:path"
import { describe, it } from "node:test"
import { loadManifests } from "../src/webview"

const Scene = createRequire(__filename)(path.resolve("media/engine/scene/index.js"))
const manifests = loadManifests(path.resolve("media"))
const scenes = manifests.scenes as Record<string, any>

function snap(activities: Array<{ name?: string; activity?: string; state?: string; meetingID?: string; busy?: boolean }>) {
  const list = activities.map((a, i) => ({
    name: a.name || `agent-${i}`,
    state: a.state || "writing",
    activity: a.activity || "coding",
    ...a,
  }))
  return { main: list[0] || null, guests: list.slice(1), meetings: [], pastMeetings: [], log: [], connection: {} }
}

describe("SceneLoader", () => {
  it("lists the three MVP sets and resolves invalid ids to a safe fallback", () => {
    assert.deepEqual(
      Scene.SceneLoader.list(manifests).map((s: any) => s.id),
      ["office-tower", "cafe-lounge"],
    )
    assert.equal(Scene.SceneLoader.resolve("cafe-lounge", manifests).id, "cafe-lounge")
    assert.equal(Scene.SceneLoader.resolve("does-not-exist", manifests).id, "office-tower")
    const broken = { scenes: { "office-tower": { id: "office-tower", version: 2 }, "cafe-lounge": scenes["cafe-lounge"] }, defaultScene: "office-tower" }
    assert.equal(Scene.SceneLoader.resolve("office-tower", broken).id, "cafe-lounge")
    assert.throws(() => Scene.SceneLoader.resolve("x", { scenes: {} }))
  })

  it("rejects manifests missing layers, variants or zones", () => {
    assert.equal(Scene.SceneLoader.isRenderableScene(scenes["office-tower"]), true)
    assert.equal(Scene.SceneLoader.isRenderableScene({ ...scenes["office-tower"], map: { floor: [], obstacles: [], spots: {} } }), false)
    assert.equal(Scene.SceneLoader.isRenderableScene({ ...scenes["office-tower"], variants: {} }), false)
    assert.equal(Scene.SceneLoader.isRenderableScene(null), false)
  })

  it("derives render coordinates (1920x1080 → 1280x720) for guests and hero anchors", () => {
    const scene = scenes["office-tower"]
    const derived = Scene.SceneLoader.deriveRender(scene, 1280, 720)
    assert.equal(derived.renderScale, 2 / 3)
    const sourceFloor = scene.map.floor[0]
    derived.map.floor[0].forEach((value: number, i: number) => assert.ok(Math.abs(value - (sourceFloor[i] * 2) / 3) < 1e-6))
    assert.equal(derived.map.grid.cell, 16)
    assert.equal(derived.map.grid.cols, 80)
    assert.ok(Math.abs(derived.map.spots.work[0].x - (scene.map.spots.work[0].x * 2) / 3) < 1e-6)
    assert.ok(Math.abs(derived.map.spots.work[0].y - (scene.map.spots.work[0].y * 2) / 3) < 1e-6)
    assert.ok(Math.abs(derived.hero.states.work.x - (scene.hero.states.work.x * 2) / 3) < 1e-6)
    assert.ok(Math.abs(derived.hero.states.work.height - (scene.hero.states.work.height * 2) / 3) < 1e-6)
    assert.ok(Math.abs(derived.map.speeds.busy - (scene.map.speeds.busy * 2) / 3) < 1e-9)
    assert.equal(derived.workstations.length, 4)
    assert.ok(Math.abs(derived.workstations[0].prop.y - (scene.workstations[0].prop.y * 2) / 3) < 1e-6)
    assert.ok(Math.abs(derived.workstations[0].prop.width - (scene.workstations[0].prop.width * 2) / 3) < 1e-6)
    assert.equal(scene.size[0], 1920)
  })

  it("finds portals by proximity", () => {
    const source = scenes["cafe-lounge"]
    const scene = Scene.SceneLoader.deriveRender(source, 1280, 720)
    const target = source.portals[0]
    const portal = Scene.SceneLoader.portalAt(scene, (target.x * 2) / 3 + 8, (target.y * 2) / 3 - 4)
    assert.equal(portal.id, target.id)
    assert.equal(Scene.SceneLoader.portalAt(scene, 10, 10), null)
  })
})

describe("SceneDirector", () => {
  const settings = (over: Record<string, unknown> = {}) => ({ scene: "auto", timeOfDay: "auto", weather: "auto", reducedMotion: false, ...over })

  it("starts in the scene suggested by the dominant activity", () => {
    const d = new Scene.SceneDirector({ scenes, dwellMs: 1000 })
    const work = d.update({ settings: settings(), snapshot: snap([{ activity: "coding" }, { activity: "meeting" }]), now: 0, hour: 10 })
    assert.equal(work.scene, "office-tower")
    assert.equal(work.variant, "day")
    assert.equal(work.sceneChanged, true)
    assert.equal(work.reason, "initial")

    const d2 = new Scene.SceneDirector({ scenes })
    assert.equal(d2.update({ settings: settings(), snapshot: snap([{ activity: "idle" }, { activity: "coffee" }, { activity: "coding" }]), now: 0, hour: 10 }).scene, "cafe-lounge")
    const d3 = new Scene.SceneDirector({ scenes })
    assert.equal(d3.update({ settings: settings(), snapshot: snap([{ activity: "error" }, { activity: "coding" }, { activity: "idle" }]), now: 0, hour: 10 }).scene, "office-tower")
    const d4 = new Scene.SceneDirector({ scenes })
    assert.equal(d4.update({ settings: settings(), snapshot: snap([]), now: 0, hour: 10 }).scene, "office-tower")
  })

  it("waits for dwell and clears the candidate with hysteresis", () => {
    const d = new Scene.SceneDirector({ scenes, dwellMs: 8000 })
    d.update({ settings: settings(), snapshot: snap([{ activity: "coding" }]), now: 0, hour: 10 })
    const idle = snap([{ activity: "idle" }, { activity: "reading" }, { activity: "coffee" }])
    let r = d.update({ settings: settings(), snapshot: idle, now: 1000, hour: 10 })
    assert.equal(r.scene, "office-tower")
    assert.equal(r.sceneChanged, false)
    assert.equal(d.candidate.scene, "cafe-lounge")
    r = d.update({ settings: settings(), snapshot: idle, now: 8500, hour: 10 })
    assert.equal(r.scene, "office-tower")
    r = d.update({ settings: settings(), snapshot: idle, now: 10000, hour: 10 })
    assert.equal(r.scene, "cafe-lounge")
    assert.equal(r.sceneChanged, true)
    assert.equal(r.reason, "dwell")

    // Going back to work resets the pending candidate.
    const d2 = new Scene.SceneDirector({ scenes, dwellMs: 8000 })
    d2.update({ settings: settings(), snapshot: snap([{ activity: "coding" }]), now: 0, hour: 10 })
    d2.update({ settings: settings(), snapshot: idle, now: 1000, hour: 10 })
    d2.update({ settings: settings(), snapshot: snap([{ activity: "coding" }]), now: 4000, hour: 10 })
    assert.equal(d2.candidate, null)
    assert.equal(d2.update({ settings: settings(), snapshot: idle, now: 12000, hour: 10 }).scene, "office-tower")
    assert.equal(d2.update({ settings: settings(), snapshot: idle, now: 20000, hour: 10 }).scene, "cafe-lounge")
  })

  it("applies a manual scene change immediately and falls back for unknown ids", () => {
    const d = new Scene.SceneDirector({ scenes, dwellMs: 8000 })
    d.update({ settings: settings(), snapshot: snap([{ activity: "coding" }]), now: 0, hour: 10 })
    const r = d.update({ settings: settings({ scene: "cafe-lounge" }), snapshot: snap([{ activity: "coding" }]), now: 100, hour: 10 })
    assert.equal(r.scene, "cafe-lounge")
    assert.equal(r.sceneChanged, true)
    const bad = d.update({ settings: settings({ scene: "no-such-scene" }), snapshot: snap([{ activity: "coding" }]), now: 9000, hour: 10 })
    assert.equal(bad.scene, "cafe-lounge")
    assert.equal(bad.sceneChanged, false)
    assert.equal(bad.reason, "unknown-scene-fallback")
    const badLater = d.update({ settings: settings({ scene: "no-such-scene" }), snapshot: snap([{ activity: "coding" }]), now: 18000, hour: 10 })
    assert.equal(badLater.scene, "office-tower")
    assert.equal(badLater.sceneChanged, true)
    assert.equal(badLater.reason, "dwell")
    const unknown = new Scene.SceneDirector({ scenes })
    const u = unknown.update({ settings: settings({ scene: "bogus" }), snapshot: snap([{ activity: "coding" }]), now: 0, hour: 10 })
    assert.equal(u.reason, "initial")
    assert.ok(["office-tower", "cafe-lounge"].includes(u.scene))
  })

  it("picks variants by hour, time setting and weather; explicit changes are immediate", () => {
    const d = new Scene.SceneDirector({ scenes, dwellMs: 0, variantDwellMs: 1000 })
    let r = d.update({ settings: settings(), snapshot: snap([{ activity: "coding" }]), now: 0, hour: 10 })
    assert.equal(r.variant, "day")
    r = d.update({ settings: settings(), snapshot: snap([{ activity: "coding" }]), now: 5000, hour: 18 })
    assert.equal(r.variant, "sunset")
    assert.equal(r.variantChanged, true)
    r = d.update({ settings: settings(), snapshot: snap([{ activity: "coding" }]), now: 10000, hour: 23 })
    assert.equal(r.variant, "night")
    r = d.update({ settings: settings({ timeOfDay: "day" }), snapshot: snap([{ activity: "coding" }]), now: 10100, hour: 23 })
    assert.equal(r.variant, "day")
    assert.equal(r.variantChanged, true)
    r = d.update({ settings: settings({ timeOfDay: "day", weather: "rain" }), snapshot: snap([{ activity: "coding" }]), now: 10200, hour: 23 })
    assert.equal(r.variant, "rain")
    r = d.update({ settings: settings({ timeOfDay: "night", weather: "snow" }), snapshot: snap([{ activity: "coding" }]), now: 10300, hour: 10 })
    assert.equal(r.variant, "snow")
    r = d.update({ settings: settings({ timeOfDay: "night", weather: "clear" }), snapshot: snap([{ activity: "coding" }]), now: 10400, hour: 10 })
    assert.equal(r.variant, "night")
  })

  it("supports special event hints with TTL and cooldown", () => {
    const d = new Scene.SceneDirector({ scenes, dwellMs: 8000, eventTtlMs: 5000, eventCooldownMs: 1000 })
    d.update({ settings: settings(), snapshot: snap([{ activity: "coding" }]), now: 0, hour: 10 })
    assert.equal(d.event("error", 100), "office-tower")
    assert.equal(d.event("sync", 100), "cafe-lounge")
    let r = d.update({ settings: settings(), snapshot: snap([{ activity: "coding" }]), now: 500, hour: 10 })
    assert.equal(r.scene, "office-tower") // cooldown not elapsed
    r = d.update({ settings: settings(), snapshot: snap([{ activity: "coding" }]), now: 1500, hour: 10 })
    assert.equal(r.scene, "cafe-lounge")
    assert.equal(r.reason, "event-sync")
    r = d.update({ settings: settings(), snapshot: snap([{ activity: "coding" }]), now: 7000, hour: 10 })
    assert.equal(r.scene, "cafe-lounge") // event expired, auto work: dwell still pending
    r = d.update({ settings: settings(), snapshot: snap([{ activity: "coding" }]), now: 16000, hour: 10 })
    assert.equal(r.scene, "office-tower")
    assert.equal(d.event("meeting", 17000), "office-tower")
    assert.equal(d.event("unknown", 17000), null)
  })

  it("normalizes missing or invalid settings safely", () => {
    const d = new Scene.SceneDirector({ scenes })
    const r = d.update({ settings: { timeOfDay: "bogus", weather: "hail" }, snapshot: snap([{ activity: "idle" }]), now: 0, hour: 10 })
    assert.equal(r.variant, "day")
    assert.equal(r.scene, "cafe-lounge")
    assert.deepEqual(Scene.normalizeSettings({}), { scene: "auto", timeOfDay: "auto", weather: "auto", reducedMotion: false })
  })
})
