#!/usr/bin/env python3
"""Applica le modifiche di prova (main maschile anime + guest cartoon) al clone /tmp/star-ui-kilo."""
from pathlib import Path
import sys

ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "source"


def patch(rel, old, new):
    p = ROOT / rel
    s = p.read_text()
    assert old in s, f"non trovato in {rel}: {old[:60]!r}"
    p.write_text(s.replace(old, new, 1))


# ---- office.js: frame guest 96x128, frameRate, posizione main al lavoro ----
patch(
    "media/office.js",
    'this.load.spritesheet(`guest_anim_${i}`, asset(`guest_anim_${i}.webp`), { frameWidth: 32, frameHeight: 32 })',
    'this.load.spritesheet(`guest_anim_${i}`, asset(`guest_anim_${i}.webp`), { frameWidth: 96, frameHeight: 128 })',
)
patch(
    "media/office.js",
    'this.anims.create({ key: "star_idle", frames: this.anims.generateFrameNumbers("star_idle", { start: 0, end: starIdleMax }), frameRate: 12, repeat: -1 })',
    'this.anims.create({ key: "star_idle", frames: this.anims.generateFrameNumbers("star_idle", { start: 0, end: starIdleMax }), frameRate: 8, repeat: -1 })',
)
patch(
    "media/office.js",
    'this.anims.create({ key: "star_working", frames: this.anims.generateFrameNumbers("star_working", { start: 0, end: 37 }), frameRate: 12, repeat: -1 })',
    'this.anims.create({ key: "star_working", frames: this.anims.generateFrameNumbers("star_working", { start: 0, end: 37 }), frameRate: 10, repeat: -1 })',
)
patch(
    "media/office.js",
    'this.anims.create({ key: "error_bug", frames: this.anims.generateFrameNumbers("error_bug", { start: 0, end: 71 }), frameRate: 12, repeat: -1 })',
    'this.anims.create({ key: "error_bug", frames: this.anims.generateFrameNumbers("error_bug", { start: 0, end: 71 }), frameRate: 8, repeat: -1 })',
)
patch(
    "media/office.js",
    'this.anims.create({ key: "sync_anim", frames: this.anims.generateFrameNumbers("sync_anim", { start: 1, end: Math.max(1, syncTotal - 2) }), frameRate: 12, repeat: -1 })',
    'this.anims.create({ key: "sync_anim", frames: this.anims.generateFrameNumbers("sync_anim", { start: 1, end: Math.max(1, syncTotal - 2) }), frameRate: 4, repeat: -1 })',
)
# Main al lavoro: alzato sopra il monitor così volto e busto restano visibili
patch(
    "media/office.js",
    'starWorking = this.add.sprite(217, 343, "star_working", 0).setOrigin(0.5).setScale(0.9).setDepth(520).setVisible(false)',
    'starWorking = this.add.sprite(217, 285, "star_working", 0).setOrigin(0.5).setScale(0.9).setDepth(520).setVisible(false)',
)
patch(
    "media/office.js",
    "work: { x: 217, y: 210 },",
    "work: { x: 217, y: 160 },",
)

# ---- guests.js: frame 96x128, META, scala sprite separata dagli oggetti ----
g = ROOT / "media/guests.js"
s = g.read_text()
old_meta = """  // ---------- guest sprites: 32x32 frames, 0-3 face right, 4-7 face left ----------
  // Where the feet, the top of the head, the body's centre and the hands are, in frame pixels.
  const META = {
    // lie: how far below the feet line the body's middle ends up when the guest lies down
    1: { foot: 32, top: 4, cx: 16, belly: 25, lie: 6 },
    2: { foot: 32, top: 13, cx: 16, belly: 27, lie: 4 },
    3: { foot: 32, top: 6, cx: 15, belly: 25, lie: 6 },
    4: { foot: 27, top: 7, cx: 14, belly: 21, lie: 20 },
    5: { foot: 27, top: 6, cx: 16, belly: 21, lie: 0 },
    6: { foot: 27, top: 6, cx: 16, belly: 21, lie: 0 },
  }
  const SCALE = 4"""
new_meta = """  // ---------- guest sprites: 96x128 frames, 0-3 face right, 4-7 face left ----------
  // Where the feet, the top of the head, the body's centre and the hands are, in frame pixels.
  const FRAME_W = 96
  const FRAME_H = 128
  const META = {
    // lie: how far below the feet line the body's middle ends up when the guest lies down
    1: { foot: 128, top: 31, cx: 48, belly: 103, lie: 10 },
    2: { foot: 128, top: 31, cx: 48, belly: 103, lie: 10 },
    3: { foot: 128, top: 20, cx: 48, belly: 103, lie: 10 },
    4: { foot: 128, top: 33, cx: 48, belly: 103, lie: 10 },
    5: { foot: 128, top: 36, cx: 48, belly: 103, lie: 10 },
    6: { foot: 128, top: 25, cx: 48, belly: 103, lie: 10 },
  }
  const SCALE = 4 // scala degli oggetti disegnati (prop)
  const SPRITE_SCALE = 1.1 // scala dei personaggi (frame 96x128)"""
assert old_meta in s
s = s.replace(old_meta, new_meta, 1)
repls = [
    ("g.sprite.setOrigin((face > 0 ? m.cx : 32 - m.cx) / 32, m.foot / 32)",
     "g.sprite.setOrigin((face > 0 ? m.cx : FRAME_W - m.cx) / FRAME_W, m.foot / FRAME_H)"),
    ("g.sprite.setAngle(0)\n      g.sprite.setScale(SCALE)\n      g.sprite.clearTint()",
     "g.sprite.setAngle(0)\n      g.sprite.setScale(SPRITE_SCALE)\n      g.sprite.clearTint()"),
    ("const hand = (g.meta.foot - g.meta.belly) * SCALE",
     "const hand = (g.meta.foot - g.meta.belly) * SPRITE_SCALE"),
    ("g.sprite.setScale(SCALE - s * 0.25, SCALE + s * 0.45)",
     "g.sprite.setScale(SPRITE_SCALE * (1 - s * 0.0625), SPRITE_SCALE * (1 + s * 0.1125))"),
    ("const sprite = scene.add.sprite(at.x, at.y, `guest_anim_${n}`, 0).setScale(SCALE)",
     "const sprite = scene.add.sprite(at.x, at.y, `guest_anim_${n}`, 0).setScale(SPRITE_SCALE)"),
    ("h: (meta.foot - meta.top) * SCALE,", "h: (meta.foot - meta.top) * SPRITE_SCALE,"),
]
for old, new in repls:
    assert old in s, old
    s = s.replace(old, new, 1)
g.write_text(s)

# ---- office.css: niente rendering pixelato per gli sprite cartoon ----
patch("media/office.css", "  aspect-ratio: 16 / 9;\n  image-rendering: pixelated;\n  overflow: hidden;", "  aspect-ratio: 16 / 9;\n  overflow: hidden;")
patch("media/office.css", "#game-container canvas {\n  display: block;\n  image-rendering: pixelated;\n}", "#game-container canvas {\n  display: block;\n}")
patch("media/office.css", "  flex: none;\n  image-rendering: pixelated;\n  background-repeat: no-repeat;", "  flex: none;\n  background-repeat: no-repeat;")

# ---- dev/host.ts (solo anteprima): scenari idle/syncing per il main ----
h = ROOT / "dev/host.ts"
s = h.read_text()
old = '// ?scenario=poses: one agent in each state, to check the guests\' rooms and animations.\nif (params.get("scenario") === "poses") {'
new = '''// ?scenario=idle|syncing: un solo agente principale, per provare gli stati del personaggio principale.
if (params.get("scenario") === "idle" || params.get("scenario") === "syncing") {
  const at = Date.now()
  const ev = (e: Parameters<typeof model.apply>[0]) => model.apply(e, at, { pid: -1 })
  ev({ t: "hello", version: "demo", project: "demo", client: "demo", commands: true })
  ev({ t: "roster", agents: [{ name: "manager", mode: "primary" }, { name: "code", mode: "primary" }] })
  ev({ t: "session", sid: "m", agent: "manager", title: "manager task" })
  if (params.get("scenario") === "syncing") ev({ t: "status", sid: "m", status: "retry", message: "Rate limited" })
} else if (params.get("scenario") === "poses") {'''
assert old in s
h.write_text(s.replace(old, new, 1))
print("patch applicata a", ROOT)
