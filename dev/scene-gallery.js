// Deterministic scene gallery (dev-only): scene + variant + VN cast behind table workstations.
// URL: /dev/scene-gallery.html?scene=office-tower&variant=day
;(function () {
  "use strict"
  const params = new URLSearchParams(location.search)
  const sceneId = params.get("scene") || "office-tower"
  const variant = params.get("variant") || "day"
  const CAST = [
    { id: "hero", activity: "coding", zone: "work", spot: 5 },
    { id: "guest-1", activity: "terminal", zone: "work", spot: 4 },
    { id: "guest-2", activity: "coffee", zone: "idle", spot: 0 },
    { id: "guest-4", activity: "error", zone: "error", spot: 2 },
    { id: "guest-6", activity: "sleeping", zone: "sync", spot: 2 },
  ]
  const PROP_ASSETS = { laptop: "props/laptop.webp", "error-laptop": "props/laptop-error.webp", mug: "props/mug.webp", zzz: "props/zzz.webp" }
  const W = 1280
  const H = 720
  let sceneManifest = null
  const characters = {}
  let renderer = null
  let derived = null

  async function start() {
    const fetchJson = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(`cannot load ${url}`); return r.json() })
    sceneManifest = await fetchJson(`/media/scenes/${sceneId}.json`)
    await Promise.all(CAST.map(async (item) => { characters[item.id] = await fetchJson(`/media/characters/${item.id}.json`) }))
    new Phaser.Game({
      type: Phaser.CANVAS,
      width: W,
      height: H,
      parent: document.body,
      canvas: document.getElementById("scene-gallery"),
      backgroundColor: "#151522",
      pixelArt: false,
      scene: { preload, create, update },
      render: { antialias: true, roundPixels: false },
    })
  }

  function preload() {
    const Keys = window.VnSpriteKeys
    const activeVariant = sceneManifest.variants[variant] || sceneManifest.variants.day
    for (const layer of sceneManifest.layers) {
      const file = layer.id === "backdrop" && activeVariant.background ? activeVariant.background : layer.file
      this.load.image(StarScene.SceneRenderer.textureKey(file), `/media/assets/${file}`)
    }
    if (activeVariant.overlay) this.load.image(StarScene.SceneRenderer.textureKey(activeVariant.overlay), `/media/assets/${activeVariant.overlay}`)
    const wsFiles = new Set()
    const propTypes = new Set()
    for (const ws of sceneManifest.workstations || []) {
      wsFiles.add(ws.overlay.file)
      propTypes.add(ws.prop.type)
    }
    for (const f of wsFiles) this.load.image("ws:" + f, `/media/assets/${f}`)
    for (const t of propTypes) this.load.image("wsprop:" + t, `/media/assets/${PROP_ASSETS[t]}`)
    for (const item of CAST) {
      const m = characters[item.id]
      for (const [expr, file] of Object.entries(m.frames)) this.load.image(Keys.frameKey(item.id, expr), `/media/assets/${file}`)
      for (const [clipName, clip] of Object.entries(m.clips || {})) {
        if (!clip || clip.type !== "sheet") continue
        this.load.spritesheet(Keys.sheetKey(item.id, clipName), `/media/assets/${clip.sheet}`, { frameWidth: clip.frameWidth, frameHeight: clip.frameHeight })
      }
    }
  }

  function create() {
    const scene = this
    renderer = new StarScene.SceneRenderer(scene, {
      width: W,
      height: H,
      resolveAsset: (file) => `/media/assets/${file}`,
      reducedMotion: false,
    })
    renderer.setScene(sceneManifest, sceneManifest.variants[variant] ? variant : "day", { reducedMotion: false })
    derived = StarScene.SceneLoader.deriveRender(sceneManifest, W, H)

    const overlays = new Set()
    const propTypesByZone = {}
    for (const ws of derived.workstations || []) {
      propTypesByZone[ws.zone] = ws.prop
      if (overlays.has(ws.overlay.file)) continue
      overlays.add(ws.overlay.file)
      const ov = scene.add.image(W / 2, H / 2, "ws:" + ws.overlay.file).setDisplaySize(W, H)
      ov.setDepth(ws.overlay.depth === undefined ? 2450 : ws.overlay.depth)
    }

    for (const item of CAST) {
      const ws = propTypesByZone[item.zone]
      const spot = derived.map.spots[item.zone][item.spot]
      if (ws) {
        const propImg = scene.add.image(spot.x, ws.y, "wsprop:" + ws.type)
        const nativeW = Number(propImg.width) || 1
        const nativeH = Number(propImg.height) || 1
        propImg.setDisplaySize(ws.width || 60, ((ws.width || 60) * nativeH) / nativeW)
        propImg.setDepth(ws.depth === undefined ? 2470 : ws.depth)
      }
      const manifest = characters[item.id]
      const heightPx = (manifest.height || 430) * (derived.renderScale || 1)
      const rig = StarCharacter.CharacterFactory.create(scene, manifest, {
        x: spot.x,
        y: spot.y,
        depth: spot.y,
        height: heightPx,
        blink: false,
        autoDepth: false,
      })
      rig.preview(item.activity)
    }
    window.__sceneGalleryReady = true
  }

  function update() {}

  start().catch((err) => {
    console.error(err)
    window.__sceneGalleryError = String(err && err.message ? err.message : err)
  })
})()
