// Prisma Kilo Agents Anime — VN sprite character (AniBG/cy2026 free art direction).
// High-resolution anime VN sprites placed behind foreground workstations/table masks.
// UMD: browser global VnSpriteCharacter + Node require for unit tests.
;(function (root) {
  "use strict"

  const DEG = Math.PI / 180

  function hashString(str) {
    let h = 2166136261 >>> 0
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i)
      h = Math.imul(h, 16777619) >>> 0
    }
    return h || 1
  }

  function getAnimationController() {
    if (root.StarCharacter && root.StarCharacter.AnimationController) return root.StarCharacter.AnimationController
    if (typeof require === "function") return require("./index.js").AnimationController
    throw new Error("AnimationController is not loaded")
  }

  const frameKey = (charId, expression) => `vn:${charId}:${expression}`
  const sheetKey = (charId, clipName) => `vn:${charId}:clip:${clipName}`

  class VnSpriteCharacter {
    constructor(scene, manifest, opts = {}) {
      if (!scene) throw new Error("VnSpriteCharacter requires a Phaser scene")
      this.scene = scene
      this.manifest = manifest
      this.kind = "vn-sprite"
      this.height = opts.height !== undefined ? opts.height : (manifest.height || 430) * (opts.renderScale || 1)
      this.baseX = opts.x || 0
      this.baseY = opts.y || 0
      this.facing = opts.facing === -1 ? -1 : 1
      this.onClick = opts.onClick || null
      this.autoDepth = opts.autoDepth !== false
      this.reducedMotion = !!opts.reducedMotion
      this.phase = (((opts.seed || hashString(manifest.id)) % 1000) / 1000) * Math.PI * 2
      this.baseAlpha = 1
      this.bobY = 0
      this.transitioning = false
      this.destroyed = false
      this.lastTime = null
      this.currentExpr = null
      this.currentClipKey = null
      this.moving = false

      this.container = scene.add.container(this.baseX, this.baseY)
      this.container.setDepth(opts.depth === undefined ? this.baseY : opts.depth)
      this.frameImages = {}
      for (const expr of Object.keys(manifest.frames || {})) {
        const key = frameKey(manifest.id, expr)
        const img = scene.add.image(0, 0, key)
        const nativeH = Number(img.height) || 900
        img.setOrigin(0.5, 1)
        img.setScale(this.height / nativeH)
        img.setPosition(0, 0)
        img.setVisible(false)
        img.setAlpha(0)
        if (this.onClick) {
          img.setInteractive({ useHandCursor: true })
          img.on("pointerdown", () => this.onClick(this))
        }
        this.container.add(img)
        this.frameImages[expr] = img
      }

      this.sheetSprites = {}
      for (const [clipName, clip] of Object.entries(manifest.clips || {})) {
        if (!clip || clip.type !== "sheet") continue
        const key = sheetKey(manifest.id, clipName)
        if (!scene.textures || !scene.textures.exists(key)) continue
        const sprite = scene.add.sprite(0, 0, key, 0)
        const origin = clip.origin || [0.5, 0.92857]
        sprite.setOrigin(origin[0], origin[1])
        sprite.setScale(((this.height * 1.25) / (clip.frameHeight || 448)) * (clip.scale || 1))
        sprite.setVisible(false)
        if (this.onClick) {
          sprite.setInteractive({ useHandCursor: true })
          sprite.on("pointerdown", () => this.onClick(this))
        }
        this.container.add(sprite)
        this.sheetSprites[clipName] = sprite
      }

      const AnimationController = getAnimationController()
      this.controller = new AnimationController(manifest, { minHoldMs: opts.minHoldMs })
      this.controller.setActivity(opts.activity || "idle", this.now(), { immediate: true })
      this.resolveState(0, true)
    }

    now() {
      return (this.scene && this.scene.time && this.scene.time.now) || 0
    }

    mappedExpression(rigExpression) {
      const map = this.manifest.expressionMap || {}
      const mapped = map[rigExpression] || rigExpression || "neutral"
      if (this.frameImages[mapped]) return mapped
      if (this.frameImages.neutral) return "neutral"
      return Object.keys(this.frameImages)[0] || "neutral"
    }

    setExpressionFrame(expression, duration = 150) {
      const expr = this.frameImages[expression] ? expression : this.mappedExpression("neutral")
      if (this.currentExpr === expr && this.frameImages[expr] && this.frameImages[expr].visible) return
      const prev = this.currentExpr && this.frameImages[this.currentExpr] ? this.frameImages[this.currentExpr] : null
      const next = this.frameImages[expr]
      if (!next) return
      this.currentExpr = expr
      if (this.scene && this.scene.tweens) {
        if (prev) this.scene.tweens.killTweensOf(prev)
        this.scene.tweens.killTweensOf(next)
      }
      next.setVisible(true)
      if (this.reducedMotion || duration <= 0 || !prev || !this.scene.tweens) {
        next.setAlpha(1)
        if (prev && prev !== next) {
          prev.setVisible(false)
          prev.setAlpha(0)
        }
      } else {
        next.setAlpha(0)
        this.scene.tweens.add({ targets: next, alpha: 1, duration, ease: "Sine.easeInOut" })
        this.scene.tweens.add({
          targets: prev,
          alpha: 0,
          duration,
          ease: "Sine.easeInOut",
          onComplete: () => {
            if (this.frameImages[this.currentExpr] !== prev) prev.setVisible(false)
          },
        })
      }
    }

    hideSheet() {
      for (const sprite of Object.values(this.sheetSprites)) sprite.setVisible(false)
    }

    hideFrames() {
      for (const img of Object.values(this.frameImages)) img.setVisible(false)
    }

    showSheet(clipName) {
      this.hideFrames()
      for (const [name, sprite] of Object.entries(this.sheetSprites)) sprite.setVisible(name === clipName)
      const sprite = this.sheetSprites[clipName]
      const clip = this.manifest.clips && this.manifest.clips[clipName]
      if (!sprite || !clip) return
      const oneShot = this.controller.oneShot
      let frame = 0
      if (oneShot) {
        const p = oneShot.duration > 0 ? Math.max(0, Math.min(0.999, (this.now() - oneShot.startedAt) / oneShot.duration)) : 0
        frame = Math.min(clip.frames - 1, Math.floor(p * clip.frames))
      }
      sprite.setFrame(frame)
    }

    applyStaticRoot() {
      this.bobY = 0
      this.container.setPosition(this.baseX, this.baseY)
      this.container.setRotation(0)
      this.container.setScale(this.facing, 1)
    }

    resolveState(duration = 0, immediate = false) {
      const state = this.controller.resolve(this.now())
      const clip = this.manifest.clips && this.manifest.clips[state.clip]
      if (clip && clip.type === "sheet" && state.oneShot) {
        this.showSheet(state.clip)
      } else {
        this.hideSheet()
        const mapped = this.mappedExpression(state.expression)
        this.setExpressionFrame(mapped, immediate || this.reducedMotion ? 0 : duration)
      }
      this.currentClipKey = state.clip
      return state
    }

    setActivity(activity, opts = {}) {
      const now = opts.now === undefined ? this.now() : opts.now
      this.controller.setActivity(activity, now, opts)
      if (opts.immediate) this.resolveState(0, true)
      return this
    }

    setLocomotion(kind) {
      const next = kind ? kind : null
      if (next !== this.locomotionKind) {
        this.locomotionKind = next
        this.controller.setLocomotion(next, this.now())
      }
      this.moving = !!next
      return this
    }

    playOneShot(clipName, opts = {}) {
      const now = opts.now === undefined ? this.now() : opts.now
      const res = this.controller.playOneShot(clipName, now, opts)
      if (res) this.resolveState(0, true)
      return res
    }

    setFacing(dir) {
      const next = dir < 0 ? -1 : 1
      if (next !== this.facing) {
        this.facing = next
        this.applyStaticRoot()
      }
      return this
    }

    setPosition(x, y) {
      this.baseX = x
      this.baseY = y
      if (this.autoDepth) this.container.setDepth(y)
      if (this.reducedMotion || this.transitioning) {
        this.container.setPosition(x, y + this.bobY)
      } else {
        this.container.setPosition(x, y + this.bobY)
      }
      return this
    }

    setDepth(depth) {
      this.container.setDepth(depth)
      return this
    }

    setAlpha(alpha) {
      this.baseAlpha = alpha
      this.container.setAlpha(alpha)
      return this
    }

    setReducedMotion(value) {
      this.reducedMotion = !!value
      if (this.reducedMotion) this.applyStaticRoot()
      return this
    }

    /** Dissolve/fade transition between spots (no childish cut-out walking). */
    transitionTo(x, y, opts = {}) {
      const duration = opts.duration === undefined ? 300 : opts.duration
      const done = () => {
        this.transitioning = false
        if (opts.onComplete) opts.onComplete()
      }
      if (this.reducedMotion || !this.scene || !this.scene.tweens || duration <= 0) {
        this.setPosition(x, y)
        this.applyStaticRoot()
        done()
        return
      }
      this.transitioning = true
      if (this.scene.tweens.killTweensOf) this.scene.tweens.killTweensOf(this.container)
      this.scene.tweens.add({
        targets: this.container,
        alpha: 0,
        duration: Math.round(duration * 0.45),
        ease: "Sine.easeIn",
        onComplete: () => {
          this.setPosition(x, y)
          this.scene.tweens.add({
            targets: this.container,
            alpha: this.baseAlpha,
            duration: Math.round(duration * 0.55),
            ease: "Sine.easeOut",
            onComplete: done,
          })
        },
      })
      return this
    }

    update(time, delta) {
      if (this.destroyed) return this
      this.resolveState(140, false)
      if (this.reducedMotion) {
        this.applyStaticRoot()
        return this
      }
      const t = time * 0.001
      const amplitude = Math.min(2.2, this.height * 0.004)
      this.bobY = Math.sin(t * 1.1 + this.phase) * amplitude
      const sway = Math.sin(t * 0.5 + this.phase * 0.7) * 0.3
      const scaleY = 1 + Math.sin(t * 1.1 + this.phase) * 0.0025
      if (this.transitioning) return this
      this.container.setPosition(this.baseX + Math.sin(t * 0.42 + this.phase) * 0.7, this.baseY + this.bobY)
      this.container.setRotation(sway * DEG)
      this.container.setScale(this.facing, scaleY)
      return this
    }

    headPoint() {
      const bob = this.reducedMotion ? 0 : this.bobY || 0
      return { x: this.baseX, y: this.baseY - this.height * 0.97 + bob }
    }

    preview(activity, opts = {}) {
      const now = opts.now === undefined ? 1000 : opts.now
      this.reducedMotion = true
      this.controller.setActivity(activity, now, { immediate: true, clip: opts.clip, expression: opts.expression })
      this.controller.setLocomotion(null, now)
      this.controller.oneShot = null
      const state = this.controller.resolve(now)
      this.currentExpr = null
      this.hideSheet()
      const clip = this.manifest.clips && this.manifest.clips[state.clip]
      if (clip && clip.type === "sheet") this.showSheet(state.clip)
      else this.setExpressionFrame(this.mappedExpression(state.expression), 0)
      this.applyStaticRoot()
      return this
    }

    previewExpression(expression, elapsedMs = 0) {
      this.reducedMotion = true
      const mapped = this.mappedExpression(expression)
      this.currentExpr = null
      this.hideSheet()
      this.setExpressionFrame(mapped, 0)
      this.applyStaticRoot()
      return this
    }

    previewClip(clipName, elapsedMs = 0, expressionOverride) {
      this.reducedMotion = true
      const clip = this.manifest.clips && this.manifest.clips[clipName]
      if (clip && clip.type === "sheet") {
        this.hideFrames()
        for (const [name, sprite] of Object.entries(this.sheetSprites)) sprite.setVisible(name === clipName)
        const sprite = this.sheetSprites[clipName]
        if (sprite) {
          const dur = root.StarCharacter && root.StarCharacter.clipDuration ? root.StarCharacter.clipDuration(clip) : (clip.frames / (clip.fps || 8)) * 1000
          const p = Math.max(0, Math.min(0.999, elapsedMs / Math.max(1, dur)))
          sprite.setFrame(Math.min(clip.frames - 1, Math.floor(p * clip.frames)))
        }
        this.applyStaticRoot()
        return this
      }
      return this.preview("idle", { expression: expressionOverride })
    }

    get activity() {
      return this.controller.activity
    }

    destroy() {
      this.destroyed = true
      if (this.container && this.container.destroy) this.container.destroy(true)
      this.frameImages = {}
      this.sheetSprites = {}
    }
  }

  const api = { VnSpriteCharacter, frameKey, sheetKey }
  if (typeof module === "object" && module.exports) module.exports = api
  else {
    root.VnSpriteCharacter = VnSpriteCharacter
    root.VnSpriteKeys = { frameKey, sheetKey }
  }
})(typeof window !== "undefined" ? window : globalThis)
