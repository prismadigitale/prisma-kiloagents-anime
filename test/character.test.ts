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

describe("rig manifests", () => {
  it("maps every Activity to an existing clip, expression and socket for every character", () => {
    for (const char of allChars) {
      assert.deepEqual(new Set(Object.keys(char.activities)), new Set(ACTIVITIES), char.id)
      for (const activity of ACTIVITIES) {
        const def = char.activities[activity]
        assert.ok(char.clips[def.clip], `${char.id}.${activity}: clip ${def.clip}`)
        assert.ok(char.expressions.includes(def.expression), `${char.id}.${activity}: expression ${def.expression}`)
        if (def.prop) assert.ok(char.sockets[def.prop.socket], `${char.id}.${activity}: socket ${def.prop.socket}`)
      }
    }
  })

  it("computes finite poses for every activity and character", () => {
    for (const char of allChars) {
      for (const activity of ACTIVITIES) {
        const clip = char.activities[activity].clip
        const duration = Engine.clipDuration(char.clips[clip])
        for (const t of [0, duration * 0.5, duration]) {
          const pose = Engine.computePose(char, clip, t)
          assert.ok(Number.isFinite(pose.root.y))
          for (const [name, p] of Object.entries(pose.parts) as [string, any][]) {
            assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.rotation), `${char.id}.${activity}.${name}`)
          }
        }
      }
    }
  })
})

describe("computePose", () => {
  it("applies keyframes, easing and headGroup expansion", () => {
    const clip = hero.clips.idle_breath
    const mid = Engine.computePose(hero, "idle_breath", clip.duration / 2)
    assert.ok(Math.abs(mid.root.y - -1.8) < 1e-6)
    const baseHead = hero.parts.head
    assert.ok(Math.abs(mid.parts.head.y - (baseHead.y - 0.7)) < 1e-6)
    assert.ok(Math.abs(mid.parts.face.y - (hero.parts.face.y - 0.7)) < 1e-6)
    assert.ok(Math.abs(mid.parts.hair_front.y - (hero.parts.hair_front.y - 0.7)) < 1e-6)
    assert.ok(Math.abs(mid.parts.arm_l.rotation - 6.5) < 1e-6)
    assert.ok(Math.abs(mid.parts.arm_r.rotation - -6.5) < 1e-6)
  })

  it("wraps looping clips and clamps one-shots", () => {
    const clip = hero.clips.idle_breath
    const a = Engine.computePose(hero, "idle_breath", clip.duration / 2)
    const b = Engine.computePose(hero, "idle_breath", clip.duration + clip.duration / 2)
    assert.ok(Math.abs(a.root.y - b.root.y) < 1e-6)
    const yawn = hero.clips.yawn
    const end = Engine.computePose(hero, "yawn", yawn.duration * 2)
    assert.equal(end.phase, 1)
  })

  it("samples sprite-sheet cut-ins by frame", () => {
    const sheet = hero.clips.cutin_task_complete
    assert.equal(sheet.type, "sheet")
    assert.equal(Engine.computePose(hero, "cutin_task_complete", 0).sheetFrame, 0)
    assert.equal(Engine.computePose(hero, "cutin_task_complete", 300).sheetFrame, 2)
    assert.equal(Engine.computePose(hero, "cutin_task_complete", 600).sheetFrame, 3)
  })
})

describe("AnimationController", () => {
  it("debounces rapid tool changes and settles within the hold window", () => {
    const c = new Engine.AnimationController(hero)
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
    const c = new Engine.AnimationController(hero)
    c.setActivity("coding", 0)
    assert.equal(c.setActivity("terminal", 20).deferred, true)
    const back = c.setActivity("coding", 30)
    assert.equal(back.changed, false)
    assert.equal(back.deferred, false)
    assert.equal(c.resolve(300).clip, "type")
  })

  it("applies high priority changes immediately (error, asking, meeting)", () => {
    const c = new Engine.AnimationController(hero)
    c.setActivity("idle", 0)
    assert.equal(c.setActivity("meeting", 10).changed, true)
    assert.equal(c.setActivity("asking", 20).changed, true)
    assert.equal(c.setActivity("error", 30).changed, true)
    const down = c.setActivity("coding", 40)
    assert.equal(down.deferred, true)
    assert.equal(c.resolve(140).clip, "type")
  })

  it("plays one-shots and returns to the activity clip", () => {
    const c = new Engine.AnimationController(hero)
    c.setActivity("coding", 0)
    assert.ok(c.playOneShot("task_complete", 100))
    const mid = c.resolve(500)
    assert.equal(mid.clip, "task_complete")
    assert.equal(mid.oneShot, true)
    assert.equal(mid.expression, "happy")
    const after = c.resolve(1500)
    assert.equal(after.oneShot, false)
    assert.equal(after.clip, "type")
    assert.equal(after.expression, "focused")
  })

  it("supports sprite-sheet one-shots (cut-in)", () => {
    const c = new Engine.AnimationController(hero)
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
    const c = new Engine.AnimationController(hero)
    c.setActivity("coding", 0)
    c.setLocomotion("walk", 10)
    const walking = c.resolve(20)
    assert.equal(walking.clip, "walk")
    assert.equal(walking.expression, "neutral")
    c.setLocomotion(null, 30)
    assert.equal(c.resolve(40).clip, "type")
  })

  it("uses fit and fallback expression without changing when repeated", () => {
    const c = new Engine.AnimationController(hero)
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
})
