import assert from "node:assert/strict"
import { createRequire } from "node:module"
import * as path from "node:path"
import { describe, it } from "node:test"
import { ACTIVITIES } from "../src/activity"
import { loadManifests } from "../src/webview"

const Engine = createRequire(__filename)(path.resolve("media/engine/character/index.js"))
const manifests = loadManifests(path.resolve("media"))
const hero = manifests.characters.hero as any
const allChars = Object.values(manifests.characters) as any[]

// Synthetic rig manifest used only to unit-test the pure pose/controller code.
const rig = {
  id: "test-rig",
  activities: {
    idle: { clip: "idle_breath", expression: "neutral" },
    coffee: { clip: "coffee", expression: "happy" },
    coding: { clip: "type", expression: "focused" },
    terminal: { clip: "type_terminal", expression: "focused" },
    error: { clip: "panic", expression: "panic" },
    asking: { clip: "ask", expression: "confused" },
    meeting: { clip: "meeting", expression: "neutral" },
  },
  expressions: ["neutral", "focused", "happy", "tired", "confused", "panic", "sleepy"],
  parts: { head: { x: 0, y: -100 }, face: { x: 0, y: -100 } },
  groups: { headGroup: ["head", "face"] },
  clips: {
    idle_breath: {
      type: "rig",
      loop: true,
      duration: 1000,
      tracks: [
        { part: "root", prop: "y", keys: [[0, 0], [0.5, -10], [1, 0]], ease: "easeInOut" },
        { part: "headGroup", prop: "y", keys: [[0, 0], [0.5, -2], [1, 0]], ease: "easeInOut" },
        { part: "headGroup", prop: "rotation", keys: [[0, 0], [0.5, 6], [1, 0]], ease: "easeInOut" },
      ],
    },
    yawn: { type: "rig", loop: false, duration: 500, tracks: [], expression: "sleepy" },
    high_five: { type: "rig", loop: false, duration: 900, tracks: [], expression: "happy" },
    type: { type: "rig", loop: true, duration: 500, tracks: [] },
    type_terminal: { type: "rig", loop: true, duration: 500, tracks: [] },
    coffee: { type: "rig", loop: true, duration: 500, tracks: [] },
    panic: { type: "rig", loop: true, duration: 500, tracks: [] },
    ask: { type: "rig", loop: true, duration: 500, tracks: [] },
    meeting: { type: "rig", loop: true, duration: 500, tracks: [] },
    sit: { type: "rig", loop: true, duration: 500, tracks: [] },
    walk: { type: "rig", loop: true, duration: 500, tracks: [], expression: "neutral" },
    cutin_task_complete: {
      type: "sheet",
      sheet: "x.png",
      frameWidth: 100,
      frameHeight: 100,
      frames: 4,
      fps: 8,
      loop: false,
    },
  },
}

describe("VN character manifests", () => {
  it("cover all 22 activities and map every expression to an existing frame", () => {
    for (const char of allChars) {
      assert.equal(char.kind, "vn-sprite", char.id)
      assert.equal(char.version, 3)
      assert.ok(char.height > 0)
      assert.deepEqual(new Set(Object.keys(char.activities)), new Set(ACTIVITIES), char.id)
      for (const activity of ACTIVITIES) {
        const def = char.activities[activity]
        assert.ok(def.clip)
        assert.ok(char.expressions.includes(def.expression), `${char.id}.${activity}: expression ${def.expression}`)
      }
      for (const key of ["neutral", "focused", "happy", "tired", "confused", "panic", "sleepy"]) {
        assert.ok(char.expressions.includes(key), `${char.id}: expression ${key}`)
        const mapped = char.expressionMap[key]
        assert.ok(char.frames[mapped], `${char.id}: ${key} -> ${mapped} frame`)
      }
    }
  })

  it("provides a sheet cut-in clip for the hero", () => {
    const clip = hero.clips.cutin_task_complete
    assert.equal(clip.type, "sheet")
    assert.equal(clip.frames, 4)
    assert.ok(hero.stateMap && hero.label)
  })
})

describe("computePose (rig model kept for double-rail compatibility)", () => {
  it("applies keyframes, easing and group expansion", () => {
    const mid = Engine.computePose(rig, "idle_breath", 500)
    assert.ok(Math.abs(mid.root.y - -10) < 1e-6)
    assert.ok(Math.abs(mid.parts.head.y - -102) < 1e-6)
    assert.ok(Math.abs(mid.parts.face.y - -102) < 1e-6)
    assert.ok(Math.abs(mid.parts.head.rotation - 6) < 1e-6)
    assert.ok(Math.abs(mid.parts.face.rotation - 6) < 1e-6)
  })

  it("wraps looping clips and clamps one-shots", () => {
    const a = Engine.computePose(rig, "idle_breath", 500)
    const b = Engine.computePose(rig, "idle_breath", 1500)
    assert.ok(Math.abs(a.root.y - b.root.y) < 1e-6)
    assert.equal(Engine.computePose(rig, "yawn", 2000).phase, 1)
  })

  it("samples sprite-sheet cut-ins by frame", () => {
    assert.equal(Engine.computePose(rig, "cutin_task_complete", 0).sheetFrame, 0)
    assert.equal(Engine.computePose(rig, "cutin_task_complete", 300).sheetFrame, 2)
    assert.equal(Engine.computePose(rig, "cutin_task_complete", 600).sheetFrame, 3)
  })
})

describe("AnimationController", () => {
  it("debounces rapid tool changes and settles within the hold window", () => {
    const c = new Engine.AnimationController(rig)
    const first = c.setActivity("coding", 0)
    assert.equal(first.changed, true)
    assert.equal(first.clip, "type")
    const second = c.setActivity("terminal", 20)
    assert.equal(second.changed, false)
    assert.equal(second.deferred, true)
    assert.equal(c.resolve(50).clip, "type")
    const settled = c.resolve(120)
    assert.equal(settled.clip, "type_terminal")
    assert.equal(settled.appliedPending, true)
  })

  it("cancels a pending change when returning to the current activity", () => {
    const c = new Engine.AnimationController(rig)
    c.setActivity("coding", 0)
    assert.equal(c.setActivity("terminal", 20).deferred, true)
    const back = c.setActivity("coding", 30)
    assert.equal(back.changed, false)
    assert.equal(back.deferred, false)
    assert.equal(c.resolve(300).clip, "type")
  })

  it("applies high priority changes immediately (error, asking, meeting)", () => {
    const c = new Engine.AnimationController(rig)
    c.setActivity("idle", 0)
    assert.equal(c.setActivity("meeting", 10).changed, true)
    assert.equal(c.setActivity("asking", 20).changed, true)
    assert.equal(c.setActivity("error", 30).changed, true)
    const down = c.setActivity("coding", 40)
    assert.equal(down.deferred, true)
    assert.equal(c.resolve(140).clip, "type")
  })

  it("plays one-shots and returns to the activity clip", () => {
    const c = new Engine.AnimationController(rig)
    c.setActivity("coding", 0)
    assert.ok(c.playOneShot("high_five", 100))
    const mid = c.resolve(500)
    assert.equal(mid.clip, "high_five")
    assert.equal(mid.oneShot, true)
    assert.equal(mid.expression, "happy")
    const after = c.resolve(1200)
    assert.equal(after.oneShot, false)
    assert.equal(after.clip, "type")
    assert.equal(after.expression, "focused")
  })

  it("supports sprite-sheet one-shots (cut-in)", () => {
    const c = new Engine.AnimationController(rig)
    c.setActivity("idle", 0)
    assert.ok(c.playOneShot("cutin_task_complete", 100))
    const mid = c.resolve(300)
    assert.equal(mid.clip, "cutin_task_complete")
    assert.equal(mid.clipDef.type, "sheet")
    assert.equal(mid.oneShot, true)
    const after = c.resolve(700)
    assert.equal(after.clip, "idle_breath")
    assert.equal(after.oneShot, false)
  })

  it("overrides the activity with locomotion and restores it on arrival", () => {
    const c = new Engine.AnimationController(rig)
    c.setActivity("coding", 0)
    c.setLocomotion("walk", 10)
    const walking = c.resolve(20)
    assert.equal(walking.clip, "walk")
    assert.equal(walking.expression, "neutral")
    c.setLocomotion(null, 30)
    assert.equal(c.resolve(40).clip, "type")
  })

  it("uses fit and fallback expression without changing when repeated", () => {
    const c = new Engine.AnimationController(rig)
    const a = c.setActivity("coding", 0)
    assert.equal(a.changed, true)
    const b = c.setActivity("coding", 500)
    assert.equal(b.changed, false)
    const withClip = c.setActivity("idle", 1000, { clip: "sit", expression: "sleepy" })
    assert.equal(withClip.changed, true)
    assert.equal(withClip.clip, "sit")
    assert.equal(withClip.expression, "sleepy")
    const unknown = c.setActivity("does-not-exist", 5000, { immediate: true })
    assert.equal(unknown.clip, "idle_breath")
  })

  it("works with VN manifests that have no rig clips (sprite fallback)", () => {
    const c = new Engine.AnimationController(hero)
    const first = c.setActivity("coding", 0)
    assert.equal(first.clip, "type")
    const resolved = c.resolve(50)
    assert.equal(resolved.clip, "type")
    assert.equal(resolved.clipDef.type, "sprite")
    assert.equal(resolved.expression, "focused")
  })
})
