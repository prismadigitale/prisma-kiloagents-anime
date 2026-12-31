// Prisma Kilo Agents Anime — character engine (rig + controller + sprite-sheet clips).
// Plain UMD script: loaded by the webview before office.js/guests.js, and required by unit tests.
;(function (root) {
  "use strict"

  const DEG = Math.PI / 180

  // ---------- pure rig model ----------
  function ease(name, t) {
    const x = Math.max(0, Math.min(1, t))
    switch (name) {
      case "linear":
        return x
      case "easeIn":
        return x * x
      case "easeOut":
        return 1 - (1 - x) * (1 - x)
      case "easeInOut":
      default:
        return x * x * (3 - 2 * x)
    }
  }

  function sampleKeys(keys, phase, easeName) {
    if (!Array.isArray(keys) || !keys.length) return 0
    if (phase <= keys[0][0]) return keys[0][1]
    for (let i = 1; i < keys.length; i++) {
      const [t1, v1] = keys[i]
      if (phase <= t1) {
        const [t0, v0] = keys[i - 1]
        const span = t1 - t0
        const local = span > 0 ? (phase - t0) / span : 1
        const e = ease(keys[i][2] || easeName, local)
        return v0 + (v1 - v0) * e
      }
    }
    return keys[keys.length - 1][1]
  }

  function clipDuration(clip) {
    if (!clip) return 0
    if (clip.type === "sheet") return (clip.frames / Math.max(0.001, clip.fps || 1)) * 1000
    return clip.duration || 1000
  }

  /**
   * Computes the rig pose for a clip at elapsedMs.
   * Returns { clip, clipName, duration, phase, root, parts, sheetFrame, boneMap }.
   * Parts coordinates are in logical character units relative to the feet anchor.
   */
  function computePose(manifest, clipName, elapsedMs) {
    const clip = manifest.clips[clipName] || manifest.clips[manifest.activities.idle.clip]
    const name = manifest.clips[clipName] ? clipName : manifest.activities.idle.clip
    const duration = clipDuration(clip)
    if (clip.type === "sheet") {
      const raw = clip.loop ? elapsedMs % duration : Math.min(elapsedMs, duration)
      const progress = duration > 0 ? raw / duration : 0
      const frame = Math.max(0, Math.min(clip.frames - 1, Math.floor(progress * clip.frames)))
      return { clip, clipName: name, duration, phase: progress, root: restRoot(), parts: restParts(manifest), sheetFrame: frame, isSheet: true }
    }
    const phase = duration > 0 ? (clip.loop ? (elapsedMs % duration) / duration : Math.min(elapsedMs / duration, 1)) : 0
    const deltas = {}
    const add = (target, prop, value, combine) => {
      const acc = deltas[target] || (deltas[target] = {})
      if (combine === "add") acc[prop] = (acc[prop] || 0) + value
      else if (combine === "mul") acc[prop] = (acc[prop] === undefined ? 1 : acc[prop]) * value
      else acc[prop] = value
    }
    for (const tr of clip.tracks || []) {
      const value = sampleKeys(tr.keys, phase, tr.ease)
      let targets
      if (tr.part === "root") targets = ["root"]
      else {
        const group = manifest.groups && manifest.groups[tr.part]
        targets = (group || [tr.part]).filter((t) => t === "root" || (manifest.parts && manifest.parts[t]))
      }
      for (const target of targets) {
        if (tr.prop === "x" || tr.prop === "y" || tr.prop === "rotation") add(target, tr.prop, value, "add")
        else if (tr.prop === "scaleX" || tr.prop === "scaleY" || tr.prop === "alpha") add(target, tr.prop, value, "mul")
      }
    }
    const rootDelta = deltas.root || {}
    const root = {
      x: rootDelta.x || 0,
      y: rootDelta.y || 0,
      rotation: rootDelta.rotation || 0,
      scaleX: rootDelta.scaleX === undefined ? 1 : rootDelta.scaleX,
      scaleY: rootDelta.scaleY === undefined ? 1 : rootDelta.scaleY,
      alpha: rootDelta.alpha === undefined ? 1 : rootDelta.alpha,
    }
    const parts = {}
    for (const [partName, part] of Object.entries(manifest.parts || {})) {
      const d = deltas[partName] || {}
      parts[partName] = {
        x: (part.x || 0) + (d.x || 0),
        y: (part.y || 0) + (d.y || 0),
        rotation: d.rotation || 0,
        scaleX: d.scaleX === undefined ? 1 : d.scaleX,
        scaleY: d.scaleY === undefined ? 1 : d.scaleY,
        alpha: d.alpha === undefined ? 1 : d.alpha,
      }
    }
    return { clip, clipName: name, duration, phase, root, parts, sheetFrame: null, isSheet: false }
  }

  function restRoot() {
    return { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, alpha: 1 }
  }

  function restParts(manifest) {
    const parts = {}
    for (const [name, p] of Object.entries(manifest.parts || {})) {
      parts[name] = { x: p.x || 0, y: p.y || 0, rotation: 0, scaleX: 1, scaleY: 1, alpha: 1 }
    }
    return parts
  }

  // ---------- animation controller ----------
  // Priority: error > waiting/ask > meeting > active work > thinking > idle
  const PRIORITY = {
    error: 100,
    celebrating: 90,
    retrying: 85,
    syncing: 80,
    asking: 70,
    waiting: 70,
    meeting: 60,
    coding: 40,
    terminal: 40,
    designing: 40,
    writing: 40,
    searching: 38,
    reading: 36,
    browsing: 36,
    thinking: 30,
    talking: 25,
    listening: 25,
    phone: 10,
    coffee: 10,
    sleeping: 10,
    wandering: 10,
    idle: 0,
  }
  function priorityFor(activity) {
    return PRIORITY[activity] === undefined ? 15 : PRIORITY[activity]
  }

  class AnimationController {
    constructor(manifest, opts = {}) {
      this.manifest = manifest
      this.minHoldMs = opts.minHoldMs === undefined ? 100 : opts.minHoldMs
      const idle = manifest.activities.idle || manifest.activities[Object.keys(manifest.activities)[0]]
      this.activity = "idle"
      this.clipName = idle.clip
      this.expression = idle.expression || "neutral"
      this.currentPriority = 0
      this.clipStartedAt = -Infinity
      this.pending = null
      this.oneShot = null
      this.locomotion = null
    }

    mappingFor(activity) {
      return this.manifest.activities[activity] || this.manifest.activities.idle || this.manifest.activities[Object.keys(this.manifest.activities)[0]]
    }

    resolveExpression(map, clipName, requested) {
      if (requested && (this.manifest.expressions || []).includes(requested)) return requested
      if (map && map.expression) return map.expression
      const clip = this.manifest.clips[clipName]
      if (clip && clip.expression) return clip.expression
      return "neutral"
    }

    setActivity(activity, now, opts = {}) {
      const known = !!this.manifest.activities[activity]
      const act = known ? activity : "idle"
      const map = this.mappingFor(act)
      const requestedClip = opts.clip && this.manifest.clips[opts.clip] ? opts.clip : null
      const clipName = requestedClip || map.clip
      const expression = this.resolveExpression(map, clipName, opts.expression)
      const priority = priorityFor(act)
      this.activity = act
      if (clipName === this.clipName && expression === this.expression) {
        this.pending = null
        return { changed: false, deferred: false, clip: this.clipName, expression: this.expression }
      }
      const immediate =
        opts.immediate === true ||
        priority > this.currentPriority ||
        now - this.clipStartedAt >= this.minHoldMs ||
        this.clipStartedAt === -Infinity
      if (immediate) {
        const previousClip = this.clipName
        this.clipName = clipName
        this.expression = expression
        this.currentPriority = priority
        this.clipStartedAt = now
        this.pending = null
        return { changed: true, deferred: false, clip: clipName, expression, previousClip }
      }
      this.pending = {
        clip: clipName,
        expression,
        priority,
        activity: act,
        dueAt: this.clipStartedAt + this.minHoldMs,
      }
      return { changed: false, deferred: true, clip: this.clipName, expression: this.expression, dueAt: this.pending.dueAt }
    }

    setLocomotion(kind, now) {
      const next = kind && this.manifest.clips[kind] ? kind : null
      if (next !== this.locomotion) {
        this.locomotion = next
        this.locoChangedAt = now
      }
      return this.locomotion
    }

    playOneShot(clipName, now, opts = {}) {
      const clip = (this.manifest.clips && this.manifest.clips[clipName]) || (this.manifest.oneShots && this.manifest.oneShots[clipName])
      if (!clip) return null
      const duration = clip.duration || clipDuration(clip)
      this.oneShot = {
        clip: clipName,
        startedAt: now,
        endsAt: now + duration,
        duration,
        expression: opts.expression || clip.expression || null,
      }
      return { ...this.oneShot }
    }

    /**
     * Resolves the clip/expression to display at time `now`.
     * Applies a pending debounced activity once its hold expires, expires one-shots
     * returning to the current activity clip, and lets locomotion override the loop.
     */
    resolve(now) {
      let appliedPending = false
      if (this.oneShot && now >= this.oneShot.endsAt) this.oneShot = null
      if (!this.oneShot && this.pending && now >= this.pending.dueAt) {
        this.clipName = this.pending.clip
        this.expression = this.pending.expression
        this.currentPriority = this.pending.priority
        this.clipStartedAt = now
        this.pending = null
        appliedPending = true
      }
      let clipName = this.clipName
      let expression = this.expression
      let oneShot = false
      if (this.locomotion) {
        clipName = this.locomotion
        const lc = this.manifest.clips[clipName]
        expression = (lc && lc.expression) || "neutral"
      }
      if (this.oneShot) {
        clipName = this.oneShot.clip
        if (this.oneShot.expression) expression = this.oneShot.expression
        oneShot = true
      }
      const clipDef =
        (this.manifest.clips && (this.manifest.clips[clipName] || this.manifest.clips[this.activityClipFallback()])) || { type: "sprite" }
      return {
        clip: clipName,
        clipDef,
        expression,
        activity: this.activity,
        oneShot,
        oneShotData: this.oneShot ? { ...this.oneShot } : null,
        locomotion: this.locomotion,
        appliedPending,
        pending: this.pending ? { ...this.pending } : null,
      }
    }

    activityClipFallback() {
      return (this.mappingFor(this.activity) || {}).clip || this.clipName
    }

    isOneShotPlaying(now) {
      return !!this.oneShot && now < this.oneShot.endsAt
    }
  }

  // ---------- Phaser rig view / factory ----------
  class RigCharacter {
    constructor(scene, manifest, opts = {}) {
      if (!scene) throw new Error("RigCharacter requires a Phaser scene")
      this.scene = scene
      this.manifest = manifest
      this.atlasKey = manifest.atlas.key
      this.propsAtlas = manifest.propsAtlas || "props"
      this.rasterScale = manifest.rasterScale || 1
      this.displayScale = opts.scale !== undefined ? opts.scale : manifest.displayScale || 1
      this.baseX = opts.x || 0
      this.baseY = opts.y || 0
      this.facing = opts.facing === -1 ? -1 : 1
      this.onClick = opts.onClick || null
      this.autoDepth = opts.autoDepth !== false
      this.container = scene.add.container(this.baseX, this.baseY)
      this.container.setDepth(opts.depth !== undefined ? opts.depth : this.baseY)
      this.partImages = {}
      this.propImage = null
      this.propFrameName = null
      this.sheetSprites = {}
      this.controller = new AnimationController(manifest, { minHoldMs: opts.minHoldMs })
      this.currentClipKey = null
      this.clipElapsed = 0
      this.lastTime = null
      this.root = restRoot()
      this.blinkUntil = 0
      this.nextBlinkAt = 2200 + (opts.seed || 0) % 2600
      this.blinkEnabled = opts.blink !== false

      const parts = Object.entries(manifest.parts).sort((a, b) => (a[1].depth || 0) - (b[1].depth || 0))
      for (const [name, part] of parts) {
        const frame = part.frames ? part.frames[(manifest.expressions || [])[0] || "neutral"] : part.frame
        const img = scene.add.image(0, 0, this.atlasKey, frame)
        if (!img || !img.texture) throw new Error(`character ${manifest.id}: frame "${frame}" missing from atlas ${this.atlasKey}`)
        img.setOrigin(part.originX === undefined ? 0.5 : part.originX, part.originY === undefined ? 0.5 : part.originY)
        img.setScale(1 / this.rasterScale)
        img.setVisible(false)
        if (this.onClick) {
          img.setInteractive({ useHandCursor: true })
          img.on("pointerdown", () => this.onClick(this))
        }
        this.container.add(img)
        this.partImages[name] = img
      }

      for (const [clipName, clip] of Object.entries(manifest.clips)) {
        if (clip.type !== "sheet") continue
        const key = `${this.atlasKey}:${clipName}`
        if (!scene.textures.exists(key)) continue
        const sprite = scene.add.sprite(0, 0, key)
        const origin = clip.origin || [0.5, 0.928571]
        sprite.setOrigin(origin[0], origin[1])
        sprite.setScale((1 / this.rasterScale) * (clip.scale || 1))
        sprite.setVisible(false)
        if (this.onClick) {
          sprite.setInteractive({ useHandCursor: true })
          sprite.on("pointerdown", () => this.onClick(this))
        }
        this.container.add(sprite)
        this.sheetSprites[clipName] = sprite
      }

      this.controller.setActivity(opts.activity || "idle", this.now(), { immediate: true })
      this.applyCurrent(0, 1)
    }

    now() {
      return (this.scene && this.scene.time && this.scene.time.now) || 0
    }

    setPosition(x, y) {
      this.baseX = x
      this.baseY = y
      this.applyRoot()
      if (this.autoDepth) this.container.setDepth(y)
      return this
    }

    setDepth(depth) {
      this.container.setDepth(depth)
      return this
    }

    setFacing(dir) {
      const next = dir < 0 ? -1 : 1
      if (next !== this.facing) {
        this.facing = next
        this.applyRoot()
      }
      return this
    }

    setActivity(activity, opts = {}) {
      this.controller.setActivity(activity, opts.now === undefined ? this.now() : opts.now, opts)
      return this
    }

    setLocomotion(kind) {
      this.controller.setLocomotion(kind, this.now())
      return this
    }

    playOneShot(clipName, opts = {}) {
      const now = opts.now === undefined ? this.now() : opts.now
      return this.controller.playOneShot(clipName, now, opts)
    }

    applyRoot() {
      const root = this.root
      this.container.setPosition(this.baseX + root.x * this.displayScale * this.facing, this.baseY + root.y * this.displayScale)
      this.container.setRotation((root.rotation || 0) * DEG)
      this.container.setScale(this.displayScale * this.facing * (root.scaleX || 1), this.displayScale * (root.scaleY || 1))
      if (root.alpha !== undefined) this.container.setAlpha(root.alpha)
    }

    resolveProp(state) {
      if (state.oneShot || state.locomotion) return null
      const map = this.controller.mappingFor(state.activity)
      const def = map && map.prop
      if (!def) return null
      const sock = (this.manifest.sockets && this.manifest.sockets[def.socket]) || [0, 0]
      return {
        frame: def.frame,
        x: sock[0] + (def.dx || 0),
        y: sock[1] + (def.dy || 0),
        scale: def.scale === undefined ? 1 : def.scale,
        rotation: def.rotation || 0,
        depth: def.depth === undefined ? 50 : def.depth,
      }
    }

    applyCurrent(delta, timeScale = 1, opts = {}) {
      const time = this.now()
      const state = this.controller.resolve(time)
      if (state.clip !== this.currentClipKey) {
        this.currentClipKey = state.clip
        this.clipElapsed = 0
      } else if (opts.advance !== false) {
        this.clipElapsed += delta
      }
      const clip = state.clipDef || this.manifest.clips[this.manifest.activities.idle.clip]
      if (this.blinkEnabled && !opts.frozen) {
        if (time >= this.nextBlinkAt && time > this.blinkUntil) {
          this.blinkUntil = time + 120
          this.nextBlinkAt = time + 2600 + Math.floor((time * 7) % 2200)
        }
      }
      const blinking = this.blinkEnabled && !opts.frozen && time < this.blinkUntil
      const isSheet = clip.type === "sheet"
      for (const [name, sprite] of Object.entries(this.sheetSprites)) {
        sprite.setVisible(isSheet && name === state.clip)
      }
      if (isSheet) {
        for (const img of Object.values(this.partImages)) img.setVisible(false)
        if (this.propImage) this.propImage.setVisible(false)
        const sprite = this.sheetSprites[state.clip]
        if (sprite) {
          const dur = clipDuration(clip)
          const progress = dur > 0 ? (clip.loop ? (this.clipElapsed % dur) / dur : Math.min(this.clipElapsed / dur, 1)) : 0
          sprite.setFrame(Math.max(0, Math.min(clip.frames - 1, Math.floor(progress * clip.frames))))
        }
        return state
      }

      const pose = computePose(this.manifest, state.clip, this.clipElapsed)
      this.root = pose.root
      this.applyRoot()
      const face = this.partImages.face
      const faceParts = this.manifest.parts.face
      const faceExpr = blinking && faceParts.frames && faceParts.frames.blink ? "blink" : state.expression
      for (const [name, img] of Object.entries(this.partImages)) {
        const p = pose.parts[name] || { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, alpha: 1 }
        img.setVisible(true)
        img.setPosition(p.x, p.y)
        img.setRotation((p.rotation || 0) * DEG)
        img.setScale((1 / this.rasterScale) * (p.scaleX || 1), (1 / this.rasterScale) * (p.scaleY || 1))
        img.setAlpha(p.alpha === undefined ? 1 : p.alpha)
        if (name === "face" && faceParts.frames) {
          const frameName = faceParts.frames[faceExpr] || faceParts.frames.neutral
          if (frameName && img.frame.name !== frameName) img.setFrame(frameName)
        }
      }
      const prop = this.resolveProp(state)
      if (prop) {
        if (!this.propImage) {
          this.propImage = this.scene.add.image(0, 0, this.propsAtlas, prop.frame)
          this.propImage.setOrigin(0.5, 0.5)
          this.propImage.setScale(1 / this.rasterScale)
          if (this.onClick) {
            this.propImage.setInteractive({ useHandCursor: true })
            this.propImage.on("pointerdown", () => this.onClick(this))
          }
          this.container.add(this.propImage)
        }
        if (this.propFrameName !== prop.frame) {
          this.propImage.setTexture(this.propsAtlas, prop.frame)
          this.propFrameName = prop.frame
        }
        this.propImage.setVisible(true)
        this.propImage.setPosition(prop.x, prop.y)
        this.propImage.setRotation((prop.rotation || 0) * DEG)
        this.propImage.setScale((1 / this.rasterScale) * prop.scale)
      } else if (this.propImage) {
        this.propImage.setVisible(false)
      }
      return state
    }

    update(time, delta) {
      const dt = this.lastTime === null ? 0 : Math.max(0, time - this.lastTime)
      this.lastTime = time
      this.applyCurrent(dt, 1)
      return this
    }

    /** Deterministic static pose, used by the rig gallery and golden screenshots. */
    preview(activity, opts = {}) {
      const now = opts.now === undefined ? 1000 : opts.now
      this.controller.setActivity(activity, now, { immediate: true, clip: opts.clip, expression: opts.expression })
      this.controller.setLocomotion(null, now)
      this.controller.oneShot = null
      this.currentClipKey = null
      this.clipElapsed = opts.elapsedMs || 0
      this.lastTime = null
      this.blinkEnabled = false
      this.applyCurrent(0, 1, { advance: false, frozen: true })
      this.blinkEnabled = true
      return this
    }

    previewExpression(expression, elapsedMs = 0) {
      return this.preview("idle", { expression, elapsedMs })
    }

    previewClip(clipName, elapsedMs = 0, expressionOverride) {
      const now = 1000
      this.controller.setActivity(this.controller.activity || "idle", now, { immediate: true })
      this.controller.oneShot = null
      this.controller.locomotion = null
      this.controller.clipName = clipName
      this.controller.expression = expressionOverride || this.manifest.clips[clipName]?.expression || this.controller.expression
      this.currentClipKey = null
      this.clipElapsed = elapsedMs
      this.lastTime = null
      this.applyCurrent(0, 1, { advance: false, frozen: true })
      return this
    }

    headPoint() {
      const sock = (this.manifest.sockets && this.manifest.sockets.head) || [0, -170]
      const root = this.root || restRoot()
      return {
        x: this.baseX + (root.x + sock[0]) * this.displayScale * this.facing,
        y: this.baseY + (root.y + sock[1]) * this.displayScale * (root.scaleY || 1),
      }
    }

    get activity() {
      return this.controller.activity
    }

    destroy() {
      if (this.container && this.container.destroy) this.container.destroy(true)
      this.partImages = {}
      this.sheetSprites = {}
      this.propImage = null
    }
  }

  function getVnSpriteClass() {
    if (root.VnSpriteCharacter) return root.VnSpriteCharacter
    if (typeof require === "function") {
      try {
        return require("./vn-sprite.js").VnSpriteCharacter
      } catch {
        // ignore: falls back to error below
      }
    }
    return null
  }

  const CharacterFactory = {
    create(scene, manifest, opts = {}) {
      if (manifest && manifest.kind === "vn-sprite") {
        const VnSprite = getVnSpriteClass()
        if (!VnSprite) throw new Error("VnSpriteCharacter is not loaded")
        return new VnSprite(scene, manifest, opts)
      }
      return new RigCharacter(scene, manifest, opts)
    },
    build(scene, manifest, opts = {}) {
      return CharacterFactory.create(scene, manifest, opts)
    },
  }

  const api = {
    AnimationController,
    CharacterFactory,
    RigCharacter,
    computePose,
    clipDuration,
    ease,
    priorityFor,
    sampleKeys,
  }
  if (typeof module === "object" && module.exports) module.exports = api
  else root.StarCharacter = api
})(typeof window !== "undefined" ? window : globalThis)
