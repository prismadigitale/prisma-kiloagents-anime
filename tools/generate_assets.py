#!/usr/bin/env python3
"""Genera gli asset cartoon/anime per Star UI for Kilo (tools portabile).

Sorgenti:
  - /tmp/staroffice-assets/chibi_swordman/** (CC0, sonild, OpenGameArt) - main maschile
  - /tmp/staroffice-assets/kenney/**         (CC0, Kenney Toon Characters 1) - guest

Destinazione (clone di prova del repo):
  - /tmp/star-ui-kilo/media/assets/
"""
from pathlib import Path
from PIL import Image, ImageDraw
import glob
import math
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art-sources"
DST = (ROOT / "source" / "media" / "assets") if (ROOT / "source").exists() else (ROOT / "media" / "assets")
DST.mkdir(parents=True, exist_ok=True)

TRANSPARENT = (0, 0, 0, 0)

# ---------- personaggi guest: Kenney Toon Characters, frame 96x128 ----------
FRAME_W, FRAME_H = 96, 128
GUESTS = [
    ("Female adventurer", "femaleAdventurer"),
    ("Female person", "femalePerson"),
    ("Male adventurer", "maleAdventurer"),
    ("Male person", "malePerson"),
    ("Robot", "robot"),
    ("Zombie", "zombie"),
]
WALK_FRAMES = [0, 2, 4, 6]  # 4 frame su 8, camminata fluida

for n, (folder, camel) in enumerate(GUESTS, start=1):
    sheet = Image.new("RGBA", (FRAME_W * 4, FRAME_H * 2), TRANSPARENT)
    for k, w in enumerate(WALK_FRAMES):
        pose = Image.open(SRC / "kenney" / folder / "PNG" / "Poses" / f"character_{camel}_walk{w}.png").convert("RGBA")
        assert pose.size == (FRAME_W, FRAME_H), pose.size
        sheet.alpha_composite(pose, (k * FRAME_W, 0))
        sheet.alpha_composite(pose.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (k * FRAME_W, FRAME_H))
    sheet.save(DST / f"guest_anim_{n}.webp", lossless=True, quality=100)

# ---------- personaggio principale maschile: Chibi Swordman (sonild, CC0) ----------
SWORD = SRC / "chibi_swordman" / "Sprite Sheet + Separate"


def load_clip(folder):
    files = sorted(
        glob.glob(str(SWORD / folder / "Separate" / "*.png")),
        key=lambda x: int(x.rsplit("(", 1)[1].split(")")[0]),
    )
    return [Image.open(f).convert("RGBA") for f in files]


idle_clip = load_clip("Idle 1")
walk_clip = load_clip("Walk 1")
run_clip = load_clip("Run")
attack_clip = load_clip("Attack")


def placed(img, cell, height, cx, bottom):
    """Scala l'immagine a 'height' px, la centra in orizzontale su cx con i piedi a bottom."""
    scale = height / img.height
    resized = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
    out = Image.new("RGBA", (cell, cell), TRANSPARENT)
    out.alpha_composite(resized, (round(cx - resized.width / 2), bottom - resized.height))
    return out


def make_sheet(path, cell, cols, rows, frames):
    sheet = Image.new("RGBA", (cols * cell, rows * cell), TRANSPARENT)
    for i in range(cols * rows):
        sheet.alpha_composite(frames(i), ((i % cols) * cell, (i // cols) * cell))
    sheet.save(path, lossless=True, quality=100)


# star_idle: 48 frame 256x256 (8x6), usa 0..46, in piedi davanti al divano
make_sheet(
    DST / "star-idle-v5.png",
    256,
    8,
    6,
    lambda i: placed(idle_clip[i % len(idle_clip)], 256, 200, 128, 250),
)
# star_working: 40 frame 300x300 (8x5), usa 0..37, dietro la scrivania (run)
make_sheet(
    DST / "star-working-spritesheet-grid.webp",
    300,
    8,
    5,
    lambda i: placed(run_clip[i % len(run_clip)], 300, 230, 150, 294),
)
# error_bug: 72 frame 220x220 (8x9), usa 0..71, lotta col bug (attack)
make_sheet(
    DST / "error-bug-spritesheet-grid.webp",
    220,
    8,
    9,
    lambda i: placed(attack_clip[i % len(attack_clip)], 220, 195, 110, 216),
)


# Frame con occhi chiusi derivato dall'idle 1 (per la posa da addormentato)
def closed_eyes(img):
    a = np.array(img)
    skin = np.array([246, 230, 194, 255], dtype=np.uint8)
    Y, X = np.ogrid[: a.shape[0], : a.shape[1]]
    ell = np.zeros(a.shape[:2], dtype=bool)
    for cx, cy, rx, ry in [(87, 225, 38, 28), (197, 224, 39, 29)]:
        ell |= ((X - cx) ** 2 / rx**2 + (Y - cy) ** 2 / ry**2) <= 1
    a[ell] = skin
    r, g, b, al = [a[:, :, i].astype(int) for i in range(4)]
    zone = (X > 52) & (X < 232) & (Y > 196) & (Y < 254)
    whiteish = (r > 210) & (g > 210) & (b > 205) & zone & (al > 100)
    tealish = (g > r + 25) & (g > 100) & (b > r + 10) & zone
    a[whiteish | tealish] = skin
    out = Image.fromarray(a)
    d = ImageDraw.Draw(out)

    def arc(cx, cy, r_, a1, a2, color=(45, 30, 25, 255), w=3):
        pts = [
            (cx + r_ * math.cos(math.radians(a1 + (a2 - a1) * i / 40)), cy + r_ * math.sin(math.radians(a1 + (a2 - a1) * i / 40)))
            for i in range(41)
        ]
        d.line(pts, fill=color, width=w, joint="curve")

    arc(86, 218, 25, 30, 150)
    arc(198, 217, 27, 30, 150)
    return out


sleep_clip = [closed_eyes(f) for f in idle_clip[:3]]


# sync_anim: 49 frame 256x256 (7x7), usa 1..46, chibi dormiente ruotato
def sleeping(i):
    # Il frame 0 è vuoto: l'estensione lo usa per nascondere il personaggio quando non è in syncing.
    if i == 0:
        return Image.new("RGBA", (256, 256), TRANSPARENT)
    src = sleep_clip[i % len(sleep_clip)]
    rot = src.rotate(-90, expand=True)  # testa verso destra (cuscino)
    scale = 0.30
    rot = rot.resize((round(rot.width * scale), round(rot.height * scale)), Image.LANCZOS)
    out = Image.new("RGBA", (256, 256), TRANSPARENT)
    bob = 1 if i % 4 == 1 else 0
    out.alpha_composite(rot, (128 - rot.width // 2, 128 - rot.height // 2 + bob))
    return out


make_sheet(DST / "sync-animation-v3-grid.webp", 256, 7, 7, sleeping)

# ---------- verifica dimensioni ----------
expected = {
    "star-idle-v5.png": (2048, 1536),
    "star-working-spritesheet-grid.webp": (2400, 1500),
    "error-bug-spritesheet-grid.webp": (1760, 1980),
    "sync-animation-v3-grid.webp": (1792, 1792),
    **{f"guest_anim_{n}.webp": (384, 256) for n in range(1, 7)},
}
for name, size in expected.items():
    got = Image.open(DST / name).size
    assert got == size, f"{name}: {got} != {size}"
print("Asset sostitutivi generati in", DST)
