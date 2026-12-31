// Deterministic VN sprite gallery for golden screenshots (dev-only).
// URL params: view=activities|expressions|cutin (default activities)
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
    activities: { cols: 6, rows: 4, cellW: 210, cellH: 220, height: 185 },
    expressions: { cols: 7, rows: 2, cellW: 180, cellH: 196, height: 155 },
    cutin: { cols: 4, rows: 1, cellW: 210, cellH: 230, height: 170 },
  }
  const layout = layouts[view] || layouts.activities
  const width = Number(params.get("width") || layout.cols * layout.cellW)
  const height = Number(params.get("height") || layout.rows * layout.cellH)
  const manifests = {}
  let sceneRef = null

  async function start() {
    await Promise.all(ALL_IDS.map(async (id) => { manifests[id] = await (await fetch(`/media/characters/${id}.json`)).json() }))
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
  }

  function preload() {
    const Keys = window.VnSpriteKeys
    for (const id of ALL_IDS) {
      const m = manifests[id]
      for (const [expr, file] of Object.entries(m.frames)) {
        this.load.image(Keys.frameKey(id, expr), `/media/assets/${file}`)
      }
      for (const [clipName, clip] of Object.entries(m.clips || {})) {
        if (!clip || clip.type !== "sheet") continue
        this.load.spritesheet(Keys.sheetKey(id, clipName), `/media/assets/${clip.sheet}`, { frameWidth: clip.frameWidth, frameHeight: clip.frameHeight })
      }
    }
  }

  function create() {
    sceneRef = this
    this.cameras.main.setBackgroundColor("#f4efe6")
    drawGrid()
    if (view === "activities") buildActivities()
    else if (view === "expressions") buildExpressions()
    else if (view === "cutin") buildCutin()
    window.__galleryReady = true
  }

  function update() {}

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
    sceneRef.add.text(x, y, line1, { fontFamily: "ArkPixel, monospace", fontSize: "14px", color: "#2d2638" }).setOrigin(0.5, 0)
    if (line2) sceneRef.add.text(x, y + 17, line2, { fontFamily: "ArkPixel, monospace", fontSize: "11px", color: "#74698a" }).setOrigin(0.5, 0)
  }

  function addSprite(id, x, feetY) {
    const m = manifests[id]
    return StarCharacter.CharacterFactory.create(sceneRef, m, {
      x,
      y: feetY,
      depth: 10,
      height: layout.height,
      autoDepth: false,
      blink: false,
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
      const feetY = row * layout.cellH + 178
      const rig = addSprite(id, cx, feetY)
      rig.preview(activity)
      caption(cx, row * layout.cellH + 180, activity, `${def.expression} → ${manifest.expressionMap[def.expression]} · ${manifest.name}`)
    })
  }

  function buildExpressions() {
    const rows = ["hero", "guest-2"]
    rows.forEach((id, row) => {
      const manifest = manifests[id]
      EXPRESSION_LIST.forEach((expr, col) => {
        const cx = col * layout.cellW + layout.cellW / 2
        const feetY = row * layout.cellH + 162
        const rig = addSprite(id, cx, feetY)
        rig.previewExpression(expr)
        caption(cx, row * layout.cellH + 164, expr, `${manifest.expressionMap[expr]} · ${manifest.name}`)
      })
    })
  }

  function buildCutin() {
    const manifest = manifests.hero
    for (let i = 0; i < 4; i++) {
      const cx = i * layout.cellW + layout.cellW / 2
      const rig = addSprite("hero", cx, 190)
      rig.previewClip("cutin_task_complete", (i / 4) * 500 + 10)
      caption(cx, 196, `cutin frame ${i}`, "task_complete sheet")
    }
  }

  document.fonts.load('14px "ArkPixel"').catch(() => {}).then(start)
})()
