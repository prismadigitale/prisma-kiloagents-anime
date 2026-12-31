// Prisma Kilo Agents Anime — dynamic scene engine (Phase 2).
// UMD script loaded by the webview before office.js; pure parts (SceneLoader, SceneDirector)
// are also required by unit tests.
;(function (root) {
  "use strict"

  const SCENE_IDS = ["office-tower", "cafe-lounge", "cyber-alley"]
  const VARIANTS = ["day", "sunset", "night", "rain", "snow", "sakura"]
  const FALLBACK_SCENE = "office-tower"
  const REQUIRED_ZONES = ["work", "idle", "error", "sync"]
  const REQUIRED_ACTIVITIES = ["idle", "coffee", "reading", "phone", "sleeping", "wandering", "syncing", "retrying", "error"]

  function isRenderableScene(doc) {
    if (!doc || typeof doc !== "object") return false
    if (doc.version !== 2 || doc.id !== undefined && typeof doc.id !== "string") return false
    if (!Array.isArray(doc.size) || doc.size.length !== 2 || doc.size[0] <= 0 || doc.size[1] <= 0) return false
    if (!Array.isArray(doc.layers) || !doc.layers.length) return false
    if (!doc.variants || typeof doc.variants !== "object" || !Object.keys(doc.variants).length) return false
    if (!doc.map || !Array.isArray(doc.map.floor) || !doc.map.floor.length) return false
    if (!Array.isArray(doc.map.obstacles)) return false
    const spots = doc.map.spots
    if (!spots || !REQUIRED_ZONES.every((z) => Array.isArray(spots[z]) && spots[z].length > 0)) return false
    if (!doc.hero || !doc.hero.states) return false
    const st = doc.hero.states
    if (!["idle", "work", "error", "syncing"].every((k) => st[k] && typeof st[k].x === "number" && typeof st[k].y === "number")) return false
    if (doc.workstations !== undefined && !Array.isArray(doc.workstations)) return false
    return true
  }

  const SceneLoader = {
    sceneIds: SCENE_IDS,
    variants: VARIANTS,
    isRenderableScene,

    scenesFrom(bundle) {
      if (!bundle) return {}
      if (bundle.scenes && typeof bundle.scenes === "object") return bundle.scenes
      // allow passing the manifests object directly
      if (bundle.scenes === undefined && typeof bundle === "object") return bundle
      return {}
    },

    /** Returns a renderable scene manifest, falling back safely when id is unknown or broken. */
    resolve(sceneId, bundle) {
      const scenes = SceneLoader.scenesFrom(bundle)
      const valid = (id) => !!id && !!scenes[id] && isRenderableScene(scenes[id])
      if (valid(sceneId)) return scenes[sceneId]
      const fallbackOrder = [bundle && bundle.defaultScene, FALLBACK_SCENE, ...Object.keys(scenes).sort()]
      for (const id of fallbackOrder) if (valid(id)) return scenes[id]
      throw new Error("no renderable scene manifest available")
    },

    /** Lists renderable scenes; requested valid scenes first, then SCENE_IDS order, then others. */
    list(bundle) {
      const scenes = SceneLoader.scenesFrom(bundle)
      const ids = [...new Set([...SCENE_IDS, ...Object.keys(scenes).sort()])]
      return ids.filter((id) => scenes[id] && isRenderableScene(scenes[id])).map((id) => ({ id, title: (scenes[id] && scenes[id].title) || { en: id, it: id } }))
    },

    /**
     * Converts logical manifest coordinates (e.g. 1920x1080) to the render resolution (e.g. 1280x720).
     * Keeps the manifest structure for guests.js (floor/obstacles/grid/spots/speeds) and office.js (hero states).
     */
    deriveRender(scene, width = 1280, height = 720) {
      const sx = width / scene.size[0]
      const sy = height / scene.size[1]
      const s = Math.min(sx, sy)
      const scaleRect = (r) => [r[0] * sx, r[1] * sy, r[2] * sx, r[3] * sy]
      const map = {
        floor: scene.map.floor.map(scaleRect),
        obstacles: scene.map.obstacles.map(scaleRect),
        grid: { cell: scene.map.grid.cell * s, cols: scene.map.grid.cols, rows: scene.map.grid.rows },
        spots: {},
        speeds: { idle: scene.map.speeds.idle * s, busy: scene.map.speeds.busy * s },
      }
      for (const [zone, list] of Object.entries(scene.map.spots)) {
        map.spots[zone] = list.map((spot) => ({ ...spot, x: spot.x * sx, y: spot.y * sy }))
      }
      const heroStates = {}
      for (const [key, pose] of Object.entries(scene.hero.states)) {
        heroStates[key] = {
          x: pose.x * sx,
          y: pose.y * sy,
          depth: Math.round(pose.y * sy),
          ...(pose.height !== undefined ? { height: pose.height * s } : {}),
          label: { x: pose.label.x * sx, y: pose.label.y * sy },
        }
      }
      const workstations = (scene.workstations || []).map((ws) => ({
        ...ws,
        overlay: ws.overlay ? { ...ws.overlay } : undefined,
        prop: ws.prop
          ? {
              ...ws.prop,
              y: ws.prop.y * sy,
              ...(ws.prop.width !== undefined ? { width: ws.prop.width * sx } : {}),
            }
          : undefined,
      }))
      const portals = (scene.portals || []).map((p) => ({ ...p, x: p.x * sx, y: p.y * sy }))
      return {
        ...scene,
        map,
        hero: { states: heroStates },
        workstations,
        portals,
        renderScale: s,
        renderSize: [width, height],
      }
    },

    /** Returns a named portal nearest to a point when needed (e.g. door transitions). */
    portalAt(scene, x, y, radius = 80) {
      let best = null
      let bestD = Infinity
      for (const p of scene.portals || []) {
        const d = Math.hypot(p.x - x, p.y - y)
        if (d <= radius && d < bestD) {
          best = p
          bestD = d
        }
      }
      return best
    },
  }

  // ---------- SceneDirector (pure, unit-tested) ----------
  function normalizeSettings(settings) {
    const s = settings && typeof settings === "object" ? settings : {}
    return {
      scene: typeof s.scene === "string" && s.scene ? s.scene : "auto",
      timeOfDay: ["auto", "day", "sunset", "night"].includes(s.timeOfDay) ? s.timeOfDay : "auto",
      weather: ["auto", "clear", "rain", "snow", "sakura"].includes(s.weather) ? s.weather : "auto",
      reducedMotion: !!s.reducedMotion,
    }
  }

  function hourVariant(hour) {
    const h = Number.isFinite(hour) ? hour : new Date().getHours()
    if (h >= 6 && h < 17) return "day"
    if (h >= 17 && h < 20) return "sunset"
    return "night"
  }

  function variantFor(settings, hour, available) {
    let v
    if (settings.weather === "rain" || settings.weather === "snow" || settings.weather === "sakura") v = settings.weather
    else if (settings.timeOfDay === "day" || settings.timeOfDay === "sunset" || settings.timeOfDay === "night") v = settings.timeOfDay
    else v = hourVariant(hour)
    if (Array.isArray(available) && available.length && !available.includes(v)) {
      return available.includes("day") ? "day" : available[0]
    }
    return v
  }

  function fallbackActivity(state) {
    if (state === "error") return "error"
    if (state === "syncing") return "syncing"
    if (state === "researching") return "searching"
    if (state === "executing") return "terminal"
    if (state === "writing") return "coding"
    return "idle"
  }

  function activityCounts(snapshot) {
    const counts = { total: 0, error: 0, idle: 0, sync: 0, work: 0 }
    if (!snapshot) return counts
    const chars = [snapshot.main, ...(snapshot.guests || [])].filter(Boolean)
    for (const c of chars) {
      const a = c.activity || fallbackActivity(c.state)
      counts.total++
      if (a === "error") counts.error++
      else if (a === "syncing" || a === "retrying") counts.sync++
      else if (a === "idle" || a === "coffee" || a === "reading" || a === "phone" || a === "sleeping" || a === "wandering") counts.idle++
      else counts.work++
    }
    return counts
  }

  class SceneDirector {
    constructor(opts = {}) {
      const scenes = opts.scenes && typeof opts.scenes === "object" ? opts.scenes : {}
      this.scenes = scenes
      this.sceneIds = opts.sceneIds || (Object.keys(scenes).length ? Object.keys(scenes) : SCENE_IDS)
      this.dwellMs = opts.dwellMs === undefined ? 8000 : opts.dwellMs
      this.variantDwellMs = opts.variantDwellMs === undefined ? 1200 : opts.variantDwellMs
      this.eventTtlMs = opts.eventTtlMs === undefined ? 12000 : opts.eventTtlMs
      this.eventCooldownMs = opts.eventCooldownMs === undefined ? 2000 : opts.eventCooldownMs
      this.scene = null
      this.variant = null
      this.initialized = false
      this.lastSceneChangeAt = -Infinity
      this.lastVariantChangeAt = -Infinity
      this.candidate = null
      this.lastSettings = null
      this.eventHint = null
    }

    availableScenes() {
      const ids = this.sceneIds.filter((id) => !!this.scenes[id])
      return ids.length ? ids : [...SCENE_IDS]
    }

    hasScene(id) {
      if (!id) return false
      if (!this.scenes || !Object.keys(this.scenes).length) return SCENE_IDS.includes(id)
      return this.sceneIds.includes(id) && !!this.scenes[id]
    }

    variantsFor(sceneId) {
      const doc = this.scenes && this.scenes[sceneId]
      if (doc && doc.variants && Object.keys(doc.variants).length) return Object.keys(doc.variants)
      return VARIANTS
    }

    /** Special event hints (meeting/error/sync): requests an urgent scene for a short TTL. */
    event(type, now = Date.now()) {
      const map = { error: "cyber-alley", meeting: "office-tower", sync: "cafe-lounge" }
      const target = map[type]
      if (!target || !this.hasScene(target)) return null
      this.eventHint = { type, scene: target, at: now, until: now + this.eventTtlMs }
      return target
    }

    clearEvent() {
      this.eventHint = null
    }

    autoScene(snapshot) {
      const available = this.availableScenes()
      const counts = activityCounts(snapshot)
      let desired = "office-tower"
      if (counts.total === 0) desired = "office-tower"
      else if (counts.error > 0 && counts.error >= counts.work && counts.error >= counts.idle && counts.error >= counts.sync) desired = "cyber-alley"
      else if (counts.idle + counts.sync > counts.work && counts.idle + counts.sync >= Math.ceil(counts.total * 0.5)) desired = "cafe-lounge"
      if (available.includes(desired)) return desired
      return available.includes(FALLBACK_SCENE) ? FALLBACK_SCENE : available[0] || FALLBACK_SCENE
    }

    /**
     * One decision tick. Returns {scene, variant, sceneChanged, variantChanged, reason}.
     * Auto scene switches respect dwellMs + hysteresis; manual settings changes are immediate.
     */
    update(input = {}) {
      const settings = normalizeSettings(input.settings || this.lastSettings || {})
      const snapshot = input.snapshot || null
      const now = input.now === undefined ? Date.now() : input.now
      const hour = input.hour === undefined ? new Date(now).getHours() : input.hour
      const prev = this.lastSettings
      this.lastSettings = settings

      const manualScene = settings.scene !== "auto" && this.hasScene(settings.scene)
      let desiredScene
      let reason
      if (manualScene) {
        desiredScene = settings.scene
        reason = "manual-scene"
      } else if (settings.scene !== "auto") {
        desiredScene = this.autoScene(snapshot)
        reason = "unknown-scene-fallback"
      } else {
        desiredScene = this.autoScene(snapshot)
        reason = "auto"
      }
      if (!manualScene && this.eventHint && now < this.eventHint.until && this.hasScene(this.eventHint.scene)) {
        desiredScene = this.eventHint.scene
        reason = "event-" + this.eventHint.type
      }

      if (!this.initialized) {
        this.scene = this.hasScene(desiredScene) ? desiredScene : this.availableScenes()[0]
        this.variant = variantFor(settings, hour, this.variantsFor(this.scene))
        this.initialized = true
        this.lastSceneChangeAt = now
        this.lastVariantChangeAt = now
        return { scene: this.scene, variant: this.variant, sceneChanged: true, variantChanged: true, reason: "initial" }
      }

      let sceneChanged = false
      if (desiredScene !== this.scene && this.hasScene(desiredScene)) {
        const manualSettingChanged = !!prev && prev.scene !== settings.scene && manualScene
        const eventUrgent = !!this.eventHint && reason.startsWith("event-") && now < this.eventHint.until
        const eventReady = eventUrgent && now - this.lastSceneChangeAt >= this.eventCooldownMs
        const autoEvent = manualSettingChanged || eventReady
        if (autoEvent) {
          this.scene = desiredScene
          sceneChanged = true
          this.lastSceneChangeAt = now
          this.candidate = null
        } else if (!eventUrgent) {
          if (!this.candidate || this.candidate.scene !== desiredScene) this.candidate = { scene: desiredScene, since: now }
          if (now - this.candidate.since >= this.dwellMs && now - this.lastSceneChangeAt >= this.dwellMs) {
            this.scene = desiredScene
            sceneChanged = true
            this.lastSceneChangeAt = now
            this.candidate = null
            reason = "dwell"
          }
        }
      } else if (desiredScene === this.scene) {
        this.candidate = null
      }

      const targetVariant = variantFor(settings, hour, this.variantsFor(this.scene))
      let variantChanged = false
      if (targetVariant !== this.variant) {
        const manualVariantChanged = !!prev && (prev.timeOfDay !== settings.timeOfDay || prev.weather !== settings.weather)
        if (sceneChanged || manualVariantChanged || !prev || now - this.lastVariantChangeAt >= this.variantDwellMs) {
          this.variant = targetVariant
          variantChanged = true
          this.lastVariantChangeAt = now
        }
      }
      return { scene: this.scene, variant: this.variant, sceneChanged, variantChanged, reason }
    }

    reset() {
      this.scene = null
      this.variant = null
      this.initialized = false
      this.lastSceneChangeAt = -Infinity
      this.lastVariantChangeAt = -Infinity
      this.candidate = null
      this.lastSettings = null
      this.eventHint = null
    }
  }

  // ---------- SceneRenderer (Phaser) ----------
  function hashString(str) {
    let hash = 2166136261 >>> 0
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i)
      hash = Math.imul(hash, 16777619) >>> 0
    }
    return hash || 1
  }

  function colorNumber(hex) {
    const h = String(hex || "#ffffff").replace("#", "")
    return parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16) || 0xffffff
  }

  class SceneRenderer {
    constructor(scene, opts = {}) {
      this.scene = scene
      this.width = opts.width || 1280
      this.height = opts.height || 720
      this.assetBase = opts.assetBase || ""
      this.resolveAsset = opts.resolveAsset || ((file) => (this.assetBase ? `${this.assetBase.replace(/\/$/, "")}/${file}` : file))
      this.reducedMotion = !!opts.reducedMotion
      this.manifest = null
      this.variantName = null
      this.layerImages = []
      this.overlayImage = null
      this.particles = []
      this.overlayDepth = 2500
      this.particleDepth = 2520
      this.seed = 1
    }

    static textureKey(file) {
      return `scene:${file}`
    }

    /** Loads any missing layer/overlay textures for a scene (lazy, cached by Phaser textures). */
    ensureLoaded(scene, manifest) {
      const files = [
        ...manifest.layers.map((l) => l.file),
        ...Object.values(manifest.variants).flatMap((v) => [v.background, v.overlay]),
      ]
      const missing = [...new Set(files.filter((f) => f && !scene.textures.exists(SceneRenderer.textureKey(f))))]
      if (!missing.length) return Promise.resolve()
      return new Promise((resolve) => {
        let done = false
        const finish = () => {
          if (done) return
          done = true
          scene.load.off("complete", finish)
          scene.load.off("loaderror", finish)
          resolve()
        }
        for (const f of missing) scene.load.image(SceneRenderer.textureKey(f), this.resolveAsset(f))
        scene.load.once("complete", finish)
        scene.load.once("loaderror", finish)
        scene.load.start()
      })
    }

    /** Adds scene textures to an existing Phaser preload pass (initial scene). */
    queueInitial(scene, manifest, variantName) {
      const files = manifest.layers.map((l) => l.file)
      const v = manifest.variants[variantName]
      if (v && v.background) files.push(v.background)
      if (v && v.overlay) files.push(v.overlay)
      for (const f of [...new Set(files)]) {
        if (f && !scene.textures.exists(SceneRenderer.textureKey(f))) scene.load.image(SceneRenderer.textureKey(f), this.resolveAsset(f))
      }
    }

    clearParticles() {
      for (const p of this.particles) if (p.obj && p.obj.destroy) p.obj.destroy()
      this.particles = []
    }

    clearScene() {
      this.clearParticles()
      for (const img of this.layerImages) if (img && img.destroy) img.destroy()
      this.layerImages = []
      if (this.overlayImage && this.overlayImage.destroy) this.overlayImage.destroy()
      this.overlayImage = null
      this.backdrop = null
    }

    setScene(manifest, variantName, opts = {}) {
      this.clearScene()
      this.manifest = manifest
      this.variantName = manifest.variants[variantName] ? variantName : "day"
      this.reducedMotion = !!opts.reducedMotion
      const w = this.width
      const h = this.height
      const v = manifest.variants[this.variantName] || Object.values(manifest.variants)[0]
      const layers = [...manifest.layers].sort((a, b) => (a.depth || 0) - (b.depth || 0))
      for (const [idx, layer] of layers.entries()) {
        const file = layer.id === "backdrop" && v && v.background ? v.background : layer.file
        const key = SceneRenderer.textureKey(file)
        if (!this.scene.textures.exists(key)) continue
        const img = this.scene.add.image(w / 2, h / 2, key).setDisplaySize(w * 1.04, h * 1.04)
        img.setDepth(layer.depth === undefined ? idx : layer.depth)
        if (layer.alpha !== undefined) img.setAlpha(layer.alpha)
        img.parallax = layer.parallax || 0
        img.baseX = w / 2
        img.baseY = h / 2
        img.layerIndex = idx
        img.layerFile = file
        this.layerImages.push(img)
        if (layer.id === "backdrop") this.backdrop = { image: img, layer, file, idx }
      }
      if (!this.layerImages.length) {
        this.layerImages.push(this.scene.add.rectangle(w / 2, h / 2, w, h, 0x1a1a2e).setDepth(-100))
      }
      if (v && v.overlay) {
        const key = SceneRenderer.textureKey(v.overlay)
        if (this.scene.textures.exists(key)) {
          this.overlayImage = this.scene.add.image(w / 2, h / 2, key).setDisplaySize(w, h).setDepth(this.overlayDepth)
        }
      }
      if (this.reducedMotion) this.applyStaticParallax()
      this.buildParticles(this.variantName)
      return this
    }

    setOverlayImage(variantName, alpha) {
      const v = this.manifest && this.manifest.variants[variantName]
      if (!v || !v.overlay) return null
      const key = SceneRenderer.textureKey(v.overlay)
      if (!this.scene.textures.exists(key)) return null
      return this.scene.add.image(this.width / 2, this.height / 2, key).setDisplaySize(this.width, this.height).setDepth(this.overlayDepth + 1).setAlpha(alpha)
    }

    setVariant(variantName, opts = {}) {
      if (!this.manifest) return this
      const nextName = this.manifest.variants[variantName] ? variantName : "day"
      if (nextName === this.variantName && !opts.force) return this
      const duration = this.reducedMotion || opts.reducedMotion ? 0 : Math.max(0, opts.duration === undefined ? 450 : opts.duration)
      this.variantName = nextName
      // crossfade the variant base background (AniBG day/sunset/night)
      const newVariant = this.manifest.variants[nextName]
      if (newVariant && newVariant.background && this.backdrop && this.backdrop.file !== newVariant.background) {
        const key = SceneRenderer.textureKey(newVariant.background)
        if (this.scene.textures.exists(key)) {
          const layer = this.backdrop.layer
          const old = this.backdrop.image
          const oldIdx = this.backdrop.idx
          const img = this.scene.add.image(this.width / 2, this.height / 2, key).setDisplaySize(this.width * 1.04, this.height * 1.04)
          img.setDepth(layer.depth === undefined ? oldIdx : layer.depth)
          img.parallax = layer.parallax || 0
          img.baseX = this.width / 2
          img.baseY = this.height / 2
          img.layerIndex = oldIdx
          img.layerFile = newVariant.background
          const targetAlpha = layer.alpha === undefined ? 1 : layer.alpha
          if (duration > 0 && this.scene.tweens) {
            img.setAlpha(0)
            this.scene.tweens.add({ targets: img, alpha: targetAlpha, duration, ease: "Sine.easeInOut" })
            this.scene.tweens.add({
              targets: old,
              alpha: 0,
              duration,
              ease: "Sine.easeInOut",
              onComplete: () => {
                if (old && old.destroy) old.destroy()
                this.layerImages = this.layerImages.filter((i) => i !== old)
              },
            })
          } else {
            img.setAlpha(targetAlpha)
            if (old && old.destroy) old.destroy()
            this.layerImages = this.layerImages.filter((i) => i !== old)
          }
          this.layerImages.push(img)
          this.backdrop = { image: img, layer, file: newVariant.background, idx: oldIdx }
        }
      }
      const next = this.setOverlayImage(nextName, 1)
      if (next) {
        if (this.overlayImage) {
          const old = this.overlayImage
          this.overlayImage = next
          if (duration > 0 && this.scene.tweens) {
            next.setAlpha(0)
            this.scene.tweens.add({ targets: next, alpha: 1, duration, ease: "Sine.easeInOut" })
            this.scene.tweens.add({
              targets: old,
              alpha: 0,
              duration,
              ease: "Sine.easeInOut",
              onComplete: () => {
                if (old && old.destroy) old.destroy()
              },
            })
          } else if (old && old.destroy) {
            old.destroy()
          }
        } else {
          this.overlayImage = next
        }
      }
      this.buildParticles(nextName)
      return this
    }

    setReducedMotion(value) {
      const next = !!value
      if (next === this.reducedMotion) return
      this.reducedMotion = next
      if (next) {
        this.clearParticles()
        this.applyStaticParallax()
      } else {
        this.buildParticles(this.variantName)
      }
    }

    applyStaticParallax() {
      for (const img of this.layerImages) {
        if (!img || img.parallax === undefined) continue
        img.x = img.baseX
        img.y = img.baseY
      }
    }

    buildParticles(variantName) {
      this.clearParticles()
      if (this.reducedMotion || !this.manifest) return
      const v = this.manifest.variants[variantName] || this.manifest.variants.day || {}
      const spec = v.particles || { type: "dust", count: 0 }
      const count = Math.max(0, Math.min(80, spec.count || 0))
      if (!count) return
      const type = spec.type || "dust"
      const color = colorNumber((v.palette && v.palette.particle) || "#ffffff")
      let seed = hashString(`${this.manifest.id}|${variantName}`)
      const rnd = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        return seed / 4294967296
      }
      const w = this.width
      const h = this.height
      for (let i = 0; i < count; i++) {
        const x = rnd() * w
        const y = rnd() * h
        const phase = rnd() * Math.PI * 2
        let obj
        let p = { type, x, y, phase, baseAlpha: 0.6, amp: 8, vx: 0, vy: 0 }
        if (type === "rain") {
          const len = 12 + rnd() * 12
          obj = this.scene.add.rectangle(x, y, 2, len, color, 0.42)
          obj.setRotation(-0.28)
          p.vy = 520 + rnd() * 260
          p.vx = -p.vy * 0.28
          p.baseAlpha = 0.42
          p.amp = 0
        } else if (type === "snow") {
          const r = 2 + rnd() * 2.6
          obj = this.scene.add.circle(x, y, r, color, 0.85)
          p.vy = 28 + rnd() * 34
          p.vx = (rnd() - 0.5) * 16
          p.amp = 18
          p.baseAlpha = 0.85
        } else if (type === "sakura") {
          obj = this.scene.add.ellipse(x, y, 7 + rnd() * 5, 4 + rnd() * 2.2, color, 0.85)
          obj.setRotation(rnd() * Math.PI)
          p.vy = 22 + rnd() * 30
          p.vx = 26 + rnd() * 34
          p.amp = 22
          p.spin = 1.2 + rnd() * 1.4
          p.baseAlpha = 0.85
        } else if (type === "fireflies") {
          obj = this.scene.add.circle(x, y, 1.8 + rnd() * 2, color, 0.8)
          p.vx = (rnd() - 0.5) * 14
          p.vy = (rnd() - 0.5) * 12
          p.amp = 12
          p.pulse = 0.9 + rnd() * 1.4
          p.baseAlpha = 0.8
        } else if (type === "neon") {
          const big = rnd() > 0.55
          obj = big ? this.scene.add.rectangle(x, y, 3 + rnd() * 3, 10 + rnd() * 16, color, 0.5) : this.scene.add.circle(x, y, 1.6 + rnd() * 1.8, color, 0.75)
          p.vy = -(12 + rnd() * 22)
          p.vx = (rnd() - 0.5) * 12
          p.amp = 14
          p.baseAlpha = 0.65
        } else {
          const r = 1.2 + rnd() * 2.2
          obj = this.scene.add.circle(x, y, r, color, 0.35)
          p.vy = -(4 + rnd() * 10)
          p.vx = (rnd() - 0.5) * 10
          p.amp = 10
          p.baseAlpha = 0.35
        }
        obj.setDepth(this.particleDepth + (i % 5))
        p.obj = obj
        p.baseVx = p.vx
        p.baseVy = p.vy
        this.particles.push(p)
      }
    }

    update(time, delta) {
      if (!this.manifest) return
      const dt = Math.min(delta || 16, 50) / 1000
      const w = this.width
      const h = this.height
      if (!this.reducedMotion) {
        const t = time * 0.00018
        for (const img of this.layerImages) {
          if (!img || !img.parallax) continue
          const idx = img.layerIndex || 0
          img.x = img.baseX + Math.sin(t + idx * 1.7) * img.parallax * w * 0.5
          img.y = img.baseY + Math.cos(t * 0.8 + idx * 1.1) * img.parallax * w * 0.3
        }
      }
      for (const p of this.particles) {
        const obj = p.obj
        if (!obj || !obj.active) continue
        if (p.type === "rain") {
          p.y += p.vy * dt
          p.x += p.vx * dt
          if (p.y > h + 24) {
            p.y = -24
            p.x = (p.x + w * 0.37) % (w + 60)
          }
          if (p.x < -30) p.x += w + 60
        } else if (p.type === "fireflies") {
          p.x += (p.vx + Math.cos(time * 0.001 + p.phase) * p.amp) * dt
          p.y += (p.vy + Math.sin(time * 0.0013 + p.phase) * p.amp) * dt
          obj.setAlpha(p.baseAlpha * (0.45 + 0.55 * Math.sin(time * 0.0025 * p.pulse + p.phase) ** 2))
        } else {
          p.y += p.vy * dt
          p.x += (p.vx + Math.sin(time * 0.001 + p.phase) * p.amp) * dt
          if (p.spin) obj.setRotation(obj.rotation + p.spin * dt)
          if (p.type === "snow" || p.type === "sakura") {
            if (p.y > h + 16) {
              p.y = -16
              p.x = (p.x + w * 0.53) % w
            }
            if (p.x > w + 16) p.x = -16
            if (p.x < -16) p.x = w + 16
          } else {
            if (p.y < -20) {
              p.y = h + 20
              p.x = (p.x + w * 0.41) % w
            }
            if (p.y > h + 20) p.y = -20
            if (p.x > w + 20) p.x = -20
            if (p.x < -20) p.x = w + 20
          }
        }
        obj.setPosition(p.x, p.y)
      }
    }

    destroy() {
      this.clearScene()
      this.manifest = null
    }
  }

  const api = {
    SCENE_IDS,
    VARIANTS,
    FALLBACK_SCENE,
    SceneLoader,
    SceneDirector,
    SceneRenderer,
    isRenderableScene,
    normalizeSettings,
    activityCounts,
    variantFor,
    hourVariant,
  }
  if (typeof module === "object" && module.exports) module.exports = api
  else root.StarScene = api
})(typeof window !== "undefined" ? window : globalThis)
