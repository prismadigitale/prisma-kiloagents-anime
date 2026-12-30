// Deterministic rig gallery used by the golden screenshot tests (dev-only, no host needed).
// URL params: view=activities|expressions|cast|cutin (default activities)
//             width, height (optional canvas size override)
;(function () {
  "use strict"

  const params = new URLSearchParams(location.search)
  const view = params.get("view") || "activities"
  const ACTIVITY_LIST = [
    "idle", "wandering", "coffee", "reading", "phone", "coding", "terminal", "designing", "searching", "browsing",
    "thinking", "writing", "meeting", "talking", "listening", "asking", "waiting", "celebrating", "error", "retrying",
    "syncing", "sleeping",
  ]
  const EXPRESSION_LIST = ["neutral", "focused", "happy", "tired", "confused", "panic", "sleepy"]
  const ALL_IDS = ["hero", "guest-1", "guest-2", "guest-3", "guest-4", "guest-5", "guest-6"]
  const layouts = {
    activities: { cols: 6, rows: 4, cellW: 210, cellH: 220, scale: 0.74 },
    expressions: { cols: 7, rows: 2, cellW: 180, cellH: 196, scale: 0.64 },
    cast: { cols: 7, rows: 1, cellW: 180, cellH: 230, scale: 0.78 },
    cutin: { cols: 4, rows: 1, cellW: 210, cellH: 230, scale: 0.74 },
  }
  const layout = layouts[view] || layouts.activities
  const width = Number(params.get("width") || layout.cols * layout.cellW)
  const height = Number(params.get("height") || layout.rows * layout.cellH)

  let characters = {}
  let sceneRef = null
  let manifests = {}

  function preload() {
    this.load.atlas("props", "/media/assets/props/atlas.png", "/media/assets/props/atlas.json")
    for (const id of ALL_IDS) {
      this.load.json(`manifest:${id}`, `/media/characters/${id}.json`)
      this.load.atlas(`char_${id.replace("-", "_")}`, `/media/assets/characters/${id}/atlas.png`, `/media/assets/characters/${id}/atlas.json`)
    }
    this.load.spritesheet("char_hero:cutin_task_complete", "/media/assets/characters/hero/cutin_task_complete.png", { frameWidth: 384, frameHeight: 448 })
  }

  function create() {
    sceneRef = this
    for (const id of ALL_IDS) manifests[id] = this.cache.json.get(`manifest:${id}`)
    characters = manifests
    this.cameras.main.setBackgroundColor("#f4efe6")
    drawGrid()
    if (view === "activities") buildActivities()
    else if (view === "expressions") buildExpressions()
    else if (view === "cast") buildCast()
    else if (view === "cutin") buildCutin()
    window.__galleryReady = true
  }

  function update() {
    // Static gallery: poses are rendered deterministically, never advanced by the loop.
  }

  function drawGrid() {
    const g = sceneRef.add.graphics()
    for (let r = 0; r < layout.rows; r++) {
      for (let c = 0; c < layout.cols; c++) {
        const x = c * layout.cellW
        const y = r * layout.cellH
        g.fillStyle(0xfffaf0, 1)
        g.fillRoundedRect(x + 6, y + 6, layout.cellW - 12, layout.cellH - 12, 14)
        g.lineStyle(2, 0xd9cbb8, 1)
        g.strokeRoundedRect(x + 6, y + 6, layout.cellW - 12, layout.cellH - 12, 14)
      }
    }
  }

  function caption(x, y, line1, line2) {
    const t1 = sceneRef.add.text(x, y, line1, { fontFamily: "ArkPixel, monospace", fontSize: "14px", color: "#2d2638" }).setOrigin(0.5, 0)
    if (line2) sceneRef.add.text(x, y + 17, line2, { fontFamily: "ArkPixel, monospace", fontSize: "11px", color: "#74698a" }).setOrigin(0.5, 0)
    return t1
  }

  function addRig(id, x, y, scale) {
    const manifest = manifests[id]
    return StarCharacter.CharacterFactory.create(sceneRef, manifest, {
      x,
      y,
      depth: 10,
      scale,
      blink: false,
      autoDepth: false,
    })
  }

  function buildActivities() {
    ACTIVITY_LIST.forEach((activity, i) => {
      const col = i % layout.cols
      const row = Math.floor(i / layout.cols)
      const id = ALL_IDS[i % ALL_IDS.length]
      const manifest = manifests[id]
      const def = manifest.activities[activity]
      const cx = col * layout.cellW + layout.cellW / 2
      const feetY = row * layout.cellH + 172
      const rig = addRig(id, cx, feetY, layout.scale)
      const duration = StarCharacter.clipDuration(manifest.clips[def.clip])
      rig.preview(activity, { elapsedMs: duration * 0.32 })
      caption(cx, row * layout.cellH + 178, `${activity}`, `${def.expression} · ${manifest.name}`)
    })
  }

  function buildExpressions() {
    const rows = ["hero", "guest-2"]
    rows.forEach((id, row) => {
      const manifest = manifests[id]
      EXPRESSION_LIST.forEach((expr, col) => {
        const cx = col * layout.cellW + layout.cellW / 2
        const feetY = row * layout.cellH + 156
        const rig = addRig(id, cx, feetY, layout.scale)
        rig.previewExpression(expr, 0)
        caption(cx, row * layout.cellH + 162, `${expr}`, manifest.name)
      })
    })
  }

  function buildCast() {
    ALL_IDS.forEach((id, col) => {
      const manifest = manifests[id]
      const cx = col * layout.cellW + layout.cellW / 2
      const feetY = 186
      const rig = addRig(id, cx, feetY, layout.scale)
      rig.preview("idle", { elapsedMs: 0 })
      caption(cx, 196, manifest.name, manifest.gender === "female" ? "female dev" : "male dev")
    })
  }

  function buildCutin() {
    const manifest = manifests.hero
    for (let i = 0; i < 4; i++) {
      const cx = i * layout.cellW + layout.cellW / 2
      const rig = addRig("hero", cx, 180, layout.scale)
      rig.previewClip("cutin_task_complete", (i / 4) * 500 + 10)
      caption(cx, 196, `cutin frame ${i}`, "task_complete sheet")
    }
  }

  document.fonts.load('14px "ArkPixel"').catch(() => {}).then(() => {
    new Phaser.Game({
      type: Phaser.CANVAS,
      width,
      height,
      parent: document.body,
      canvas: document.getElementById("gallery"),
      backgroundColor: "#f4efe6",
      pixelArt: false,
      scene: { preload, create, update },
      render: { antialias: true, roundPixels: false },
    })
  })
})()
