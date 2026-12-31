// The office map used by the guests (media/guests.js): every spot is reachable, and nobody walks
// through walls or furniture.
import assert from "node:assert/strict"
import * as fs from "node:fs"
import { createRequire } from "node:module"
import * as path from "node:path"
import { describe, it } from "node:test"

const G = createRequire(__filename)(path.resolve("media/guests.js"))
const scene = JSON.parse(fs.readFileSync(path.resolve("media/scenes/office-tower.json"), "utf8"))
const map = scene.map

describe("office map", () => {
  const grid = G.buildGrid(map)
  const spots = Object.entries(map.spots as Record<string, { x: number; y: number }[]>).flatMap(([zone, list]) =>
    list.map((s, i) => ({ ...s, label: `${zone}${i}` })),
  )
  // How far a point is from the walkable floor, in pixels (0 when it is on it).
  const off = (x: number, y: number) => {
    if (G.walkable(map, x, y)) return 0
    for (let d = 1; d < 30; d++) {
      for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, -d], [d, -d], [-d, d]]) if (G.walkable(map, x + dx, y + dy)) return d
    }
    return 99
  }

  it("puts every spot on the floor", () => {
    for (const s of spots) assert.ok(G.walkable(map, s.x, s.y), s.label)
  })

  it("finds a way between any two spots, around walls and furniture", () => {
    let worst = 0
    for (const a of spots) {
      for (const b of spots) {
        if (a === b) continue
        const way = G.findPath(grid, a, b, map)
        assert.ok(way && way.length, `${a.label} -> ${b.label}`)
        assert.deepEqual(way[way.length - 1], { x: b.x, y: b.y })
        let prev = a
        for (const p of way) {
          const d = Math.hypot(p.x - prev.x, p.y - prev.y)
          for (let k = 1; k < d; k += 2) worst = Math.max(worst, off(prev.x + ((p.x - prev.x) * k) / d, prev.y + ((p.y - prev.y) * k) / d))
          prev = p
        }
      }
    }
    assert.ok(worst <= 3, `a path leaves the floor by ${worst}px`)
  })

  it("sends each agent to the room that matches what it does", () => {
    assert.equal(G.zoneOf({ state: "writing", busy: true }), "work")
    assert.equal(G.zoneOf({ state: "idle", busy: false, waiting: { kind: "permission" } }), "work")
    assert.equal(G.zoneOf({ state: "idle", busy: false }), "idle")
    assert.equal(G.zoneOf({ state: "error", busy: true }), "error")
    assert.equal(G.zoneOf({ state: "syncing", busy: true }), "sync")
  })

  it("maps zone and idle spot to the rig activity", () => {
    assert.deepEqual(G.desiredActivity("error", {}, { activity: "error" }), { activity: "error" })
    assert.deepEqual(G.desiredActivity("sync", {}, { activity: "retrying" }), { activity: "retrying" })
    assert.deepEqual(G.desiredActivity("sync", {}, { activity: "idle" }), { activity: "sleeping" })
    assert.deepEqual(G.desiredActivity("idle", { pose: "coffee" }, {}), { activity: "coffee" })
    assert.deepEqual(G.desiredActivity("idle", { pose: "read" }, {}), { activity: "reading" })
    assert.deepEqual(G.desiredActivity("idle", { pose: "sit" }, {}), { activity: "idle", clip: "sit" })
    assert.deepEqual(G.desiredActivity("work", {}, { activity: "coding" }), { activity: "coding" })
    assert.deepEqual(G.desiredActivity("work", {}, { state: "writing", waiting: { kind: "question" } }), { activity: "asking" })
    assert.deepEqual(G.desiredActivity("work", {}, { state: "writing", waiting: { kind: "permission" } }), { activity: "waiting" })
    assert.deepEqual(G.desiredActivity("work", {}, { state: "executing" }), { activity: "terminal" })
  })
})
