// Prisma Kilo Agents Anime — guests: every agent other than the main character.
// Each guest is an anime chibi rig (media/engine/character + manifest v2) that walks on the scene
// grid, goes to the room matching its activity and acts it out with clips/expressions/props.
// Plain script: the webview loads it after the character engine; the unit tests require it.
;(function (root) {
  "use strict"

  // ---------- map helpers (grid and rectangles come from the scene manifest) ----------
  const inRect = (r, x, y) => x >= r[0] && x < r[2] && y >= r[1] && y < r[3]
  function walkable(map, x, y) {
    return map.floor.some((r) => inRect(r, x, y)) && !map.obstacles.some((r) => inRect(r, x, y))
  }

  function buildGrid(map) {
    const { cell, cols, rows } = map.grid
    const grid = new Uint8Array(cols * rows)
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) grid[r * cols + c] = walkable(map, c * cell + cell / 2, r * cell + cell / 2) ? 1 : 0
    return grid
  }

  const cellOf = (map, x, y) => {
    const { cell, cols, rows } = map.grid
    return [Math.max(0, Math.min(cols - 1, Math.floor(x / cell))), Math.max(0, Math.min(rows - 1, Math.floor(y / cell)))]
  }

  function nearestCell(grid, x, y, map) {
    const { cell, cols, rows } = map.grid
    const [c0, r0] = cellOf(map, x, y)
    for (let d = 0; d < 40; d++) {
      let best = -1
      let bestDist = Infinity
      for (let r = r0 - d; r <= r0 + d; r++) {
        for (let c = c0 - d; c <= c0 + d; c++) {
          if (Math.max(Math.abs(r - r0), Math.abs(c - c0)) !== d || r < 0 || c < 0 || r >= rows || c >= cols) continue
          if (!grid[r * cols + c]) continue
          const dist = (c * cell + cell / 2 - x) ** 2 + (r * cell + cell / 2 - y) ** 2
          if (dist < bestDist) {
            bestDist = dist
            best = r * cols + c
          }
        }
      }
      if (best >= 0) return best
    }
    return -1
  }

  function clearLine(grid, a, b, map) {
    const { cell, cols, rows } = map.grid
    const dist = Math.hypot(b.x - a.x, b.y - a.y)
    const steps = Math.ceil(dist / 4)
    for (let i = 1; i < steps; i++) {
      const t = i / steps
      if (t * dist < 6 || (1 - t) * dist < 6) continue
      const x = a.x + (b.x - a.x) * t
      const y = a.y + (b.y - a.y) * t
      const [c, r] = cellOf(map, x, y)
      if (r < 0 || r >= rows || c < 0 || c >= cols || !grid[r * cols + c] || !walkable(map, x, y)) return false
    }
    return true
  }

  // A* over the grid (8 directions, no corner cutting), then straightened.
  function findPath(grid, from, to, map) {
    const { cell, cols, rows } = map.grid
    const start = nearestCell(grid, from.x, from.y, map)
    const goal = nearestCell(grid, to.x, to.y, map)
    if (start < 0 || goal < 0) return null
    const n = cols * rows
    const g = new Float64Array(n).fill(Infinity)
    const came = new Int32Array(n).fill(-1)
    const closed = new Uint8Array(n)
    const gc = goal % cols
    const gr = Math.floor(goal / cols)
    const h = (i) => {
      const dx = Math.abs((i % cols) - gc)
      const dy = Math.abs(Math.floor(i / cols) - gr)
      return 10 * Math.max(dx, dy) + 4 * Math.min(dx, dy)
    }
    const heap = [[h(start), start]]
    const push = (item) => {
      heap.push(item)
      let i = heap.length - 1
      while (i > 0) {
        const p = (i - 1) >> 1
        if (heap[p][0] <= heap[i][0]) break
        ;[heap[p], heap[i]] = [heap[i], heap[p]]
        i = p
      }
    }
    const pop = () => {
      const top = heap[0]
      const last = heap.pop()
      if (heap.length) {
        heap[0] = last
        let i = 0
        for (;;) {
          const l = 2 * i + 1
          const r = l + 1
          let m = i
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r
          if (m === i) break
          ;[heap[m], heap[i]] = [heap[i], heap[m]]
          i = m
        }
      }
      return top
    }
    g[start] = 0
    while (heap.length) {
      const [, cur] = pop()
      if (closed[cur]) continue
      if (cur === goal) break
      closed[cur] = 1
      const c = cur % cols
      const r = Math.floor(cur / cols)
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue
          const nc = c + dx
          const nr = r + dy
          if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue
          const next = nr * cols + nc
          if (!grid[next] || closed[next]) continue
          if (dx && dy && (!grid[r * cols + nc] || !grid[nr * cols + c])) continue
          const cost = g[cur] + (dx && dy ? 14 : 10)
          if (cost < g[next]) {
            g[next] = cost
            came[next] = cur
            push([cost + h(next), next])
          }
        }
      }
    }
    if (start !== goal && came[goal] < 0) return null
    const cells = []
    for (let i = goal; i !== start && i >= 0; i = came[i]) cells.push(i)
    cells.reverse()
    const points = [{ x: from.x, y: from.y }]
    for (const i of cells.slice(0, -1)) points.push({ x: (i % cols) * cell + cell / 2, y: Math.floor(i / cols) * cell + cell / 2 })
    points.push({ x: to.x, y: to.y })
    const out = []
    let i = 0
    while (i < points.length - 1) {
      let j = points.length - 1
      while (j > i + 1 && !clearLine(grid, points[i], points[j], map)) j--
      out.push(points[j])
      i = j
    }
    return out
  }

  function guestDefs(characters) {
    const bySlot = new Map()
    for (const def of Object.values(characters || {})) {
      if (def && def.role === "guest") bySlot.set(def.slot, def)
    }
    return bySlot
  }

  function hashIndex(name, mod) {
    let hash = 0
    for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0
    return (hash % mod) + 1
  }

  function zoneOf(char) {
    if (char.state === "error") return "error"
    if (char.state === "syncing") return "sync"
    return char.busy || char.waiting || char.state !== "idle" ? "work" : "idle"
  }

  function fallbackActivity(state) {
    if (state === "error") return "error"
    if (state === "syncing") return "syncing"
    if (state === "researching") return "searching"
    if (state === "executing") return "terminal"
    if (state === "writing") return "coding"
    return "idle"
  }

  // Which rig activity/expression a guest shows in its zone/spot.
  function desiredActivity(zone, spot, char) {
    if (zone === "error") return { activity: char.activity || "error" }
    if (zone === "sync") {
      const a = char.activity
      return { activity: a === "retrying" || a === "syncing" ? a : "sleeping" }
    }
    if (zone === "idle") {
      const pose = (spot && spot.pose) || "stand"
      if (pose === "coffee") return { activity: "coffee" }
      if (pose === "read") return { activity: "reading" }
      if (pose === "sit") return { activity: "idle", clip: "sit" }
      if (pose === "stretch") return { activity: "idle", clip: "stretch" }
      return { activity: "idle" }
    }
    if (char.waiting) return { activity: char.waiting.kind === "question" ? "asking" : "waiting" }
    return { activity: char.activity || fallbackActivity(char.state) }
  }

  function createGuests(scene, opts) {
    const font = (opts && opts.font) || "monospace"
    const onClick = (opts && opts.onClick) || (() => {})
    const sceneManifest = opts && opts.scene
    if (!sceneManifest || !sceneManifest.map) throw new Error("createGuests requires opts.scene (scene manifest)")
    const factory = root.StarCharacter && root.StarCharacter.CharacterFactory
    if (!factory) throw new Error("character engine (StarCharacter) is not loaded")
    const map = sceneManifest.map
    const SPOTS = map.spots
    const SPEED = map.speeds
    const defs = guestDefs(opts && opts.characters)
    const grid = buildGrid(map)
    const guests = new Map()
    let heroX = null

    const spotKey = (zone, spot) => `${zone}:${spot}`
    function occupancy() {
      const taken = new Map()
      for (const g of guests.values()) taken.set(spotKey(g.zone, g.spot), (taken.get(spotKey(g.zone, g.spot)) || 0) + 1)
      return taken
    }

    function pickSpot(zone, near, taken, exclude) {
      const spots = SPOTS[zone]
      const occupiedX = [...guests.values()].map((g) => g.x)
      if (heroX !== null) occupiedX.push(heroX)
      const scored = spots
        .map((spot, i) => {
          const usedCount = taken.get(spotKey(zone, i)) || 0
          const minDist = occupiedX.length ? Math.min(...occupiedX.map((ox) => Math.abs(ox - spot.x))) : 1e9
          return { spot: i, usedCount, minDist }
        })
        .filter((s) => s.spot !== exclude)
      const free = scored.filter((s) => s.usedCount === 0)
      if (free.length) {
        free.sort((a, b) => b.minDist - a.minDist)
        return { spot: free[0].spot, extra: 0 }
      }
      scored.sort((a, b) => a.usedCount - b.usedCount || b.minDist - a.minDist)
      const choice = scored[0] || { spot: 0, usedCount: 0 }
      return { spot: choice.spot, extra: Math.max(1, choice.usedCount) }
    }

    function spotPoint(zone, spot, extra) {
      const s = SPOTS[zone][spot]
      for (const dx of extra ? [28 * extra, -28 * extra, 20 * extra] : [0]) {
        if (walkable(map, s.x + dx, s.y)) return { x: s.x + dx, y: s.y }
      }
      return { x: s.x, y: s.y }
    }

    function applyDesired(g) {
      const spot = SPOTS[g.zone][g.spot]
      const desired = desiredActivity(g.zone, spot, g.char)
      g.rig.setActivity(desired.activity, { clip: desired.clip })
    }

    function goTo(g, zone, choice) {
      g.zone = zone
      g.spot = choice.spot
      g.spotFace = SPOTS[zone][choice.spot].face || 1
      const dest = spotPoint(zone, choice.spot, choice.extra)
      if (g.rig.transitionTo && g.rig.kind === "vn-sprite") {
        g.x = dest.x
        g.y = dest.y
        g.path = []
        g.arrived = false
        g.transitioning = true
        g.rig.transitionTo(dest.x, dest.y, {
          duration: opts.reducedMotion ? 0 : 320,
          onComplete: () => {
            g.transitioning = false
            arrive(g)
          },
        })
        return
      }
      g.arrived = false
      g.rig.setLocomotion("walk")
      g.path = findPath(grid, { x: g.x, y: g.y }, dest, map) || [dest]
    }

    function arrive(g) {
      g.arrived = true
      g.transitioning = false
      g.nextWanderAt = scene.time.now + 25000 + Math.random() * 35000
      g.rig.setLocomotion(null)
      g.rig.setFacing(g.spotFace)
      g.rig.setPosition(g.x, g.y)
      applyDesired(g)
    }

    function spawn(char, zone, taken) {
      const preferred = hashIndex(char.name, 6)
      const usedSlots = new Set([...guests.values()].map((g) => g.n))
      let n = preferred
      if (!defs.has(n) || usedSlots.has(n)) {
        const freeSlot = [1, 2, 3, 4, 5, 6].find((slot) => defs.has(slot) && !usedSlots.has(slot))
        if (freeSlot !== undefined) n = freeSlot
      }
      const def = defs.get(n)
      if (!def) throw new Error(`guest character manifest missing for slot ${n}`)
      const choice = pickSpot(zone, char.inMeeting, taken)
      taken.set(spotKey(zone, choice.spot), (taken.get(spotKey(zone, choice.spot)) || 0) + 1)
      const at = spotPoint(zone, choice.spot, choice.extra)
      const rig = factory.create(scene, def, {
        x: at.x,
        y: at.y,
        depth: at.y,
        height: def.height * (sceneManifest.renderScale || 1),
        scale: 1,
        seed: n * 977 + char.name.length * 31,
        reducedMotion: !!opts.reducedMotion,
        onClick: () => onClick(char.name),
      })
      const nameText = scene.add
        .text(at.x, at.y, "", { fontFamily: font, fontSize: "15px", fill: "#ffffff", stroke: "#000", strokeThickness: 4 })
        .setOrigin(0.5)
        .setDepth(2640)
      nameText.setInteractive({ useHandCursor: true })
      nameText.on("pointerdown", () => onClick(char.name))
      const alert = scene.add
        .text(at.x, at.y, "!", { fontFamily: font, fontSize: "18px", fill: "#1a1b2f", backgroundColor: "#ffd700", padding: { x: 5, y: 1 } })
        .setOrigin(0.5)
        .setDepth(2660)
        .setVisible(false)
      const g = {
        name: char.name,
        n,
        def,
        rig,
        nameText,
        alert,
        char,
        x: at.x,
        y: at.y,
        zone,
        spot: choice.spot,
        spotFace: SPOTS[zone][choice.spot].face || 1,
        path: [],
        arrived: false,
        transitioning: false,
        nextWanderAt: 0,
      }
      guests.set(char.name, g)
      arrive(g)
      return g
    }

    function remove(g) {
      g.rig.destroy()
      g.nameText.destroy()
      g.alert.destroy()
      guests.delete(g.name)
    }

    function render(chars, main) {
      const seen = new Set()
      const taken = new Map()
      for (const char of chars) {
        const g = guests.get(char.name)
        if (g && g.zone === zoneOf(char)) taken.set(spotKey(g.zone, g.spot), (taken.get(spotKey(g.zone, g.spot)) || 0) + 1)
      }
      for (const char of chars) {
        seen.add(char.name)
        const view = { ...char, inMeeting: !!(main && char.meetingID && char.meetingID === main.meetingID) }
        const zone = zoneOf(view)
        let g = guests.get(char.name)
        if (!g) {
          g = spawn(view, zone, taken)
        } else {
          g.char = view
          if (g.zone !== zone) {
            const choice = pickSpot(zone, view.inMeeting, taken)
            taken.set(spotKey(zone, choice.spot), (taken.get(spotKey(zone, choice.spot)) || 0) + 1)
            goTo(g, zone, choice)
          } else if (g.arrived) {
            applyDesired(g)
          }
        }
        const count = char.activeSessions > 1 ? ` ×${char.activeSessions}` : ""
        g.nameText.setText((char.displayName || char.name) + count)
        g.nameText.setColor(char.color && /^#[0-9a-f]{6}$/i.test(char.color) ? char.color : "#ffffff")
        g.alert.setVisible(!!char.waiting)
      }
      for (const g of [...guests.values()]) if (!seen.has(g.name)) remove(g)
    }

    function update(time, delta) {
      for (const g of guests.values()) {
        if (g.rig.kind === "vn-sprite") {
          if (!g.transitioning) {
            if (!g.arrived) arrive(g)
            else if (g.zone === "idle" && time > g.nextWanderAt) {
              g.nextWanderAt = time + 25000 + Math.random() * 35000
              if (Math.random() < 0.5) {
                const choice = pickSpot("idle", false, occupancy(), g.spot)
                if (choice.spot !== g.spot && !choice.extra) goTo(g, "idle", choice)
              }
            }
            g.rig.setPosition(g.x, g.y)
          }
        } else {
          if (g.path.length) {
            const target = g.path[0]
            const dx = target.x - g.x
            const dy = target.y - g.y
            const dist = Math.hypot(dx, dy)
            const step = ((g.zone === "idle" ? SPEED.idle : SPEED.busy) * Math.min(delta, 100)) / 1000
            if (dist <= step) {
              g.x = target.x
              g.y = target.y
              g.path.shift()
            } else {
              g.x += (dx / dist) * step
              g.y += (dy / dist) * step
            }
            if (Math.abs(dx) > 1) g.rig.setFacing(dx > 0 ? 1 : -1)
          } else if (!g.arrived) {
            arrive(g)
          } else if (g.zone === "idle" && time > g.nextWanderAt) {
            g.nextWanderAt = time + 25000 + Math.random() * 35000
            if (Math.random() < 0.5) {
              const choice = pickSpot("idle", false, occupancy(), g.spot)
              if (choice.spot !== g.spot && !choice.extra) goTo(g, "idle", choice)
            }
          }
          g.rig.setPosition(g.x, g.y)
        }
        g.rig.update(time, delta)
        const hd = g.rig.headPoint()
        g.nameText.setPosition(hd.x, hd.y - 14)
        g.alert.setPosition(hd.x, hd.y - 38)
      }
      separateLabels()
    }

    function separateLabels() {
      const list = [...guests.values()].sort((a, b) => b.y - a.y)
      for (let i = 1; i < list.length; i++) {
        const t = list[i].nameText
        for (let j = 0; j < i; j++) {
          const o = list[j].nameText
          if (Math.abs(t.x - o.x) < (t.width + o.width) / 2 + 4 && Math.abs(t.y - o.y) < 16) {
            t.setY(o.y - 16)
            list[i].alert.setY(t.y - 24)
          }
        }
      }
    }

    function snapToTargets() {
      for (const g of guests.values()) {
        if (!g.path.length) continue
        const last = g.path[g.path.length - 1]
        g.x = last.x
        g.y = last.y
        g.path = []
      }
    }

    function destroy() {
      for (const g of [...guests.values()]) remove(g)
    }

    function occupiedSpots() {
      return [...guests.values()].map((g) => ({ zone: g.zone, index: g.spot }))
    }

    function setReducedMotion(value) {
      for (const g of guests.values()) if (g.rig.setReducedMotion) g.rig.setReducedMotion(value)
    }

    function setHeroPosition(x) {
      heroX = x
    }

    return {
      render,
      update,
      destroy,
      snapToTargets,
      occupiedSpots,
      setReducedMotion,
      setHeroPosition,
      has: (name) => guests.has(name),
      headOf: (name) => (guests.has(name) ? guests.get(name).rig.headPoint() : null),
    }
  }

  const api = { walkable, buildGrid, findPath, zoneOf, desiredActivity, fallbackActivity, createGuests }
  if (typeof module === "object" && module.exports) module.exports = api
  else root.StarGuests = api
})(typeof window !== "undefined" ? window : globalThis)
