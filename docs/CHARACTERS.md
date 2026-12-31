# Character Engine & Cast (rework artistico 2026-12-31)

Dopo la revisione della direzione artistica, i personaggi della Fase 1 (rig vettoriale chibi
originale) sono stati dismessi: il prodotto usa ora **VN sprite anime adulti** da risorse gratuite
cy2026, integrati dal motore `VnSpriteCharacter` con postazioni/tavoli mascherati in primo piano.
Il vecchio rig engine resta nel repository come doppio binario per `AnimationController` e clip
`sheet` (es. cut-in) e per i test del modello puro `computePose`.

## Cast (1 main + 6 guest, 3 F / 4 M)

| id | Nome | Genere | Ruolo | Sprite (cy2026) |
| --- | --- | --- | --- | --- |
| `hero` (`nova`) | Nova | F | main · creative developer | Free Anime VN Sampler — Neon City Cast |
| `guest-1` | Kaito | M | frontend dev | Modern City Cast Vol.1 demo |
| `guest-2` | Mio | F | UI/UX designer | Free Anime VN Sampler — Modern City Cast |
| `guest-3` | Vittorio | M | tech lead | Free Anime VN Sampler — Otome Love Interests |
| `guest-4` | Shun | M | junior dev | Free Anime VN Sampler — Academy Cast |
| `guest-5` | Lucien | M | security & creative | Free Anime VN Sampler — Gothic Romance Cast |
| `guest-6` | Haruka | F | QA & docs | Modern City Cast Vol.2 demo (casual) |

Sono tutti adulti in stile anime definito; le licenze e l'AI disclosure sono in `CREDITS.md` e
`assets-licenses.json`. I frame sono PNG 1664×2432 ridotti a WebP 900 px di altezza in
`media/assets/characters/<id>/{neutral,happy,sad,surprised,angry,embarrassed}.webp`.

## Manifest personaggio v3 (`media/characters/<id>.json`)

Schema: `schemas/character.schema.json` (JSON Schema draft-07). Esempio ridotto:

```json
{
  "id": "hero",
  "version": 3,
  "role": "hero",
  "name": "Nova",
  "gender": "female",
  "kind": "vn-sprite",
  "height": 430,
  "expressions": ["neutral", "focused", "happy", "tired", "confused", "panic", "sleepy"],
  "expressionMap": {
    "neutral": "neutral", "focused": "neutral", "happy": "happy", "tired": "sad",
    "confused": "surprised", "panic": "surprised", "sleepy": "sad"
  },
  "frames": {
    "neutral": "characters/hero/neutral.webp",
    "happy": "characters/hero/happy.webp",
    "sad": "characters/hero/sad.webp",
    "surprised": "characters/hero/surprised.webp",
    "angry": "characters/hero/angry.webp",
    "embarrassed": "characters/hero/embarrassed.webp"
  },
  "activities": {
    "coding": { "clip": "type", "expression": "focused" },
    "error": { "clip": "panic", "expression": "panic" }
  },
  "clips": {
    "cutin_task_complete": {
      "type": "sheet", "sheet": "characters/hero/cutin_task_complete.png",
      "frameWidth": 384, "frameHeight": 448, "frames": 4, "fps": 8, "loop": false,
      "scale": 1, "origin": [0.5, 0.92857]
    }
  },
  "stateMap": { "idle": "idle", "writing": "work", "researching": "work", "executing": "work", "syncing": "syncing", "error": "error" },
  "label": { "depth": 2601, "alertDepth": 2602, "fontSize": "16px", "alertFontSize": "22px" }
}
```

- `kind: "vn-sprite"`: `CharacterFactory` istanzia `VnSpriteCharacter` invece del rig.
- `height` (unità logiche 1920×1080): altezza display dello sprite; nel render 1280×720 viene
  moltiplicata per `renderScale` (2/3).
- Le 22 `Activity` sono tutte mappate (stessa tabella condivisa `scripts/lib/rig-template.mjs`);
  l'espressione richiesta viene tradotta con `expressionMap` nei frame disponibili.
- `clips` supporta opzionalmente clip `sheet` (cut-in). `stateMap`/`label` sono obbligatori per
  l'hero (usati da `office.js` per gli anchor di scena e la label).

## VnSpriteCharacter (`media/engine/character/vn-sprite.js`)

- Immagine VN con origine bottom-center (`origin 0.5,1`), scalata da `height`; clic sulle parti
  per aprire la chat; container Phaser con depth = y.
- **Espressioni**: immagini distinte per frame, switch con crossfade (~140 ms, 0 con reduced
  motion) tramite `AnimationController.resolve` → `expressionMap`.
- **Movimento sobrio**: micro-respiro verticale (≤ ~2 px) e sway ≤0.3°, nessun salto; con
  `reducedMotion` statico.
- **Transizioni**: `transitionTo(x,y)` dissolve fade-out → riposizionamento → fade-in (300 ms);
  i guest non camminano più come cutout (nessuna camminata tagliata).
- **One-shot/cut-in**: `playOneShot("cutin_task_complete")` mostra lo sprite sheet a 4 frame e
  torna all'attività; `AnimationController` supporta sia clip rig sia sheet.
- **Stati/label**: `headPoint()` restituisce il punto sopra la testa per label e fumetti;
  `office.js`/`guests.js` usano lo stesso contratto del vecchio rig (`setActivity`, `setPosition`,
  `setFacing`, `update`, `preview`, `previewExpression`, `previewClip`, …).
- **Postazioni**: i personaggi sono seduti dietro il tavolo di scena mascherato (`table.webp`);
  laptop/tazza/zzz sono prop separati mostrati solo sulle postazioni occupate (vedi
  `docs/SCENES.md`). Non esistono più sprite a mezzo busto appoggiati a un divano.

## Test, gallery e golden

- Unit test: `test/character.test.ts` (manifest VN: 22 attività, expressionMap, cut-in; modello
  rig `computePose` sintetico; `AnimationController` debounce/priorità/one-shot/locomotion/
  fallback sprite), `test/manifests.test.ts`, `test/scenes.test.ts`, `test/validators.test.ts`,
  `test/guests.test.ts`.
- Gallery deterministica: `/dev/gallery.html?view=activities|expressions|cutin` (VN sprite su
  card; label attività → espressione mappata).
- Golden: `test/golden/activities.png`, `expressions.png`, `cutin.png` + i 12 `scene-*.png`;
  `npm run golden` confronta con tolleranza 1,2%, `golden:update` rigenera.
- Validatori: `npm run validate` controlla schema v3, frame esistenti e non vuoti, espressioni
  tutte mappate, attività complete, clip sheet (dimensioni/frame non vuoti).
