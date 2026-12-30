# Character Engine & Anime Cast

Fase 1 introduce il motore personaggi anime di **Prisma Kilo Agents Anime**: rig a parti
(`CharacterFactory` + `AnimationController`) con supporto a clip `rig` (timeline di keyframe) e
clip `sheet` (sprite sheet per cut-in). L'arte è originale (vettoriale, generata da
`scripts/build-assets.mjs`), non riusa i placeholder CC0 della Fase 0.

## Cast MVP (1 main + 6 guest)

Tutti i personaggi sono chibi anime (~2,5 teste; il main ~2,8), con outfit da sviluppatore
(hoodie/cardigan, lanyard e badge, sneakers) e accessori distintivi. 3 guest femmine + 3 guest
maschi + main femmina; palette e silhouette differenziate.

| id | Nome | Genere | Ruolo / outfit | Capelli | Accessorio |
| --- | --- | --- | --- | --- | --- |
| `hero` | Hikari | F | main developer, hoodie crema/menta | bob blu notte con ciocca cyan | clip a stella |
| `guest-1` | Ren | M | frontend dev, hoodie arancio | corti castani spettinati | occhiali |
| `guest-2` | Yura | F | architect & designer, cardigan viola | lunghi lavanda con ciocca rosa | cuffie |
| `guest-3` | Daichi | M | backend & SRE, hoodie blu | corti neri | — |
| `guest-4` | Momo | F | QA & tester, hoodie verde | coda di cavallo rosa, lentiggini | clip a stella |
| `guest-5` | Kaito | M | DevOps & security, hoodie rosso | corti argento, berretto con pompon | beanie |
| `guest-6` | Emi | F | docs & research, cardigan giallo | bun miele | occhiali |

Configurazione sorgente: `art-sources/characters/cast.json` (palette, stile capelli/outfit,
accessorio, scala, genere, display name).

## Struttura file

```
art-sources/characters/
  cast.json                 # configurazione cast originale
  <id>/<frame>.svg          # sorgenti SVG 1x, un layer per parte/espressione
  <id>/cutin_task_complete.svg  # sorgente sprite sheet cut-in (hero)
art-sources/props/<frame>.svg   # prop vettoriali originali
scripts/lib/rig-art.mjs     # generatore SVG parametrico (parti, espressioni, prop, cut-in)
scripts/lib/rig-template.mjs # clip timeline condivise + mapping Activity → clip/espressione/prop
scripts/build-assets.mjs    # render 2x, atlas PNG+JSON, manifest v2
media/assets/characters/<id>/atlas.png + atlas.json
media/assets/characters/hero/cutin_task_complete.png
media/assets/props/atlas.png + atlas.json
media/characters/<id>.json  # manifest v2 (rig, socket, clip, attività)
media/engine/character/index.js  # CharacterFactory, RigCharacter, AnimationController, computePose
dev/gallery.html + gallery.js    # gallery deterministica per test visivi/golden
```

Rigenerare arte e manifest: `npm run assets`. Output deterministici (atlas con frame ordinati
per altezza/nome, manifest JSON indentato). Le modifiche a palette/stili vanno fatte in
`cast.json`/`rig-art.mjs` e rigenerate; le animazioni condivise in `rig-template.mjs`.

## Formato manifest personaggio v2

Schema: `schemas/character.schema.json` (JSON Schema draft-07). Esempio ridotto:

```json
{
  "id": "hero",
  "version": 2,
  "role": "hero",
  "name": "Hikari",
  "gender": "female",
  "atlas": {
    "key": "char_hero",
    "image": "characters/hero/atlas.png",
    "data": "characters/hero/atlas.json"
  },
  "rasterScale": 2,
  "displayScale": 0.78,
  "expressions": ["neutral", "focused", "happy", "tired", "confused", "panic", "sleepy"],
  "parts": {
    "hair_back": { "frame": "hair_back", "x": 0, "y": -158, "depth": 0, "originX": 0.5, "originY": 0.61 },
    "leg_l": { "frame": "leg_l", "x": -12.5, "y": -58, "depth": 1, "originX": 0.5, "originY": 0.06 },
    "torso": { "frame": "torso", "x": 0, "y": -124, "depth": 3, "originX": 0.5, "originY": 0.07 },
    "face": {
      "frames": { "neutral": "face_neutral", "focused": "face_focused", "happy": "face_happy",
                  "tired": "face_tired", "confused": "face_confused", "panic": "face_panic",
                  "sleepy": "face_sleepy", "blink": "face_blink" },
      "x": 0, "y": -158, "depth": 5, "originX": 0.5, "originY": 0.375
    },
    "hair_front": { "frame": "hair_front", "x": 0, "y": -158, "depth": 6, "originX": 0.5, "originY": 0.7 },
    "arm_l": { "frame": "arm_l", "x": -24, "y": -118, "depth": 7, "originX": 0.5, "originY": 0.11 },
    "arm_r": { "frame": "arm_r", "x": 24, "y": -118, "depth": 8, "originX": 0.5, "originY": 0.11 },
    "accessory": { "frame": "accessory", "x": 0, "y": -158, "depth": 9, "originX": 0, "originY": 0.2 }
  },
  "groups": { "headGroup": ["hair_back", "head", "face", "hair_front", "accessory"] },
  "sockets": {
    "head": [0, -200], "front": [0, -87], "chest": [0, -87], "back": [0, -93],
    "handL": [-28, -72], "handR": [28, -72], "sideR": [67, -101], "earR": [28, -156]
  },
  "clips": {
    "idle_breath": {
      "type": "rig", "loop": true, "duration": 2600,
      "tracks": [
        { "part": "root", "prop": "y", "keys": [[0, 0], [0.5, -1.8], [1, 0]], "ease": "easeInOut" },
        { "part": "headGroup", "prop": "y", "keys": [[0, 0], [0.5, -0.7], [1, 0]], "ease": "easeInOut" },
        { "part": "arm_l", "prop": "rotation", "keys": [[0, 4], [0.5, 6.5], [1, 4]], "ease": "easeInOut" }
      ]
    },
    "type": { "type": "rig", "loop": true, "duration": 680, "tracks": [/* ... */] },
    "cutin_task_complete": {
      "type": "sheet", "sheet": "characters/hero/cutin_task_complete.png",
      "frameWidth": 384, "frameHeight": 448, "frames": 4, "fps": 8, "loop": false,
      "scale": 1, "origin": [0.5, 0.92857]
    }
  },
  "activities": {
    "coding": { "clip": "type", "expression": "focused",
                "prop": { "frame": "prop_laptop", "socket": "front", "dx": 0, "dy": 4 } },
    "error": { "clip": "panic", "expression": "panic",
               "prop": { "frame": "prop_drop", "socket": "head", "dx": -32, "dy": -10 } }
  }
}
```

Note:

- **Coordinate**: unità logiche relative all'anchor ai piedi `(0,0)` del personaggio (frame logico
  192×224). I PNG atlas sono renderizzati a `rasterScale = 2` (2x) e l'engine scala di
  `1 / rasterScale` dentro il container, poi `displayScale` scala sullo schermo.
- **Parti**: ogni parte ha un frame nel proprio atlas e un pivot (`originX`/`originY` normalizzati
  sul frame); `x/y` è la posizione del pivot relativa all'anchor. `face` usa il map `frames` per
  le 7 espressioni + `blink`. `groups.headGroup` raggruppa testa/capelli/viso/accessorio così i
  track su `headGroup` muovono tutta la testa insieme.
- **Sockets**: punti nominati (logici) per agganciare prop/emote: `head`, `front`, `chest`,
  `back`, `handL`, `handR`, `sideR`, `earR`.
- **Clip rig**: `type:"rig"`, `loop`, `duration` (ms), `tracks[]`. Ogni track ha `part` (nome parte,
  `root`, o gruppo), `prop` (`x`, `y`, `rotation` in gradi, `scaleX`, `scaleY`, `alpha`), `keys`
  `[tempoNormalizzato 0..1, valore]` e `ease` (`linear`, `easeIn`, `easeOut`, `easeInOut`).
  Le proprietà additive (`x/y/rotation`) si sommano al base; `scaleX/scaleY/alpha` moltiplicano.
- **Clip sheet**: `type:"sheet"`, immagine `sheet` (sprite sheet orizzontale, frame da
  `frameWidth×frameHeight`, `frames`, `fps`, `loop`), `origin`/`scale` opzionali; l'engine nasconde
  il rig e mostra lo sprite sheet, poi torna all'attività.
- **activities**: mappa completa delle 22 `Activity` (`src/activity.ts`), obbligatoria in ogni
  manifest (lo schema e `validate-scenes` falliscono se manca una voce). Ogni voce ha `clip`,
  `expression` e, opzionalmente, `prop` (`frame` dell'atlas prop + `socket` + offset `dx/dy`,
  `scale`, `rotation`).

## Clip condivise e mappatura attività

Tutte le clip sono condivise tra i personaggi (`scripts/lib/rig-template.mjs`) e scritte nel
manifest. Inventario:

- **Locomozione**: `walk`, `run`, `sit`, `sleep_z`, `stand`.
- **Base**: `idle_breath`, `blink` (frame viso automatico), `look_around`, `stretch`, `yawn`.
- **Lavoro**: `type`, `type_terminal`, `read_book`, `read_tablet`, `search`, `design`, `call`,
  `whiteboard`, `write`, `think`, `coffee`, `phone_scroll`.
- **Social**: `talk`, `listen`, `wave`, `ask`, `wait`, `meeting`, `cheer`, `high_five`.
- **Negativo**: `confused`, `panic`, `glitch`, `meditate_retry`, `sync`.
- **Cut-in**: `task_complete`, `error_cutin`, `meeting_cutin`, `release_cutin` (rig one-shot) +
  `cutin_task_complete` (sprite sheet 4 frame, hero).

Mappatura Activity → clip / espressione / prop:

| Activity | Clip | Espressione | Prop |
| --- | --- | --- | --- |
| `idle` | `idle_breath` | neutral | — |
| `wandering` | `walk` | neutral | — |
| `coffee` | `coffee` | happy | `prop_mug` |
| `reading` | `read_book` | focused | `prop_book` |
| `phone` | `phone_scroll` | neutral | `prop_phone` |
| `coding` | `type` | focused | `prop_laptop` |
| `terminal` | `type_terminal` | focused | `prop_terminal` |
| `designing` | `design` | focused | `prop_tablet` |
| `searching` | `search` | focused | `prop_magnifier` |
| `browsing` | `read_tablet` | neutral | `prop_tablet` |
| `thinking` | `think` | focused | `prop_thought` |
| `writing` | `write` | focused | `prop_tablet` |
| `meeting` | `meeting` | neutral | — |
| `talking` | `talk` | happy | — |
| `listening` | `listen` | happy | — |
| `asking` | `ask` | confused | `prop_question` |
| `waiting` | `wait` | confused | `prop_drop` |
| `celebrating` | `cheer` | happy | `prop_spark` |
| `error` | `panic` | panic | `prop_drop` |
| `retrying` | `meditate_retry` | tired | `prop_gear` |
| `syncing` | `sync` | tired | `prop_gear` |
| `sleeping` | `sleep_z` | sleepy | `prop_zzz` |

Zone della scena (`media/guests.js`): `work` usa l'`activity` dello snapshot; `error` mostra
`error`; `sync` mostra `retrying`/`syncing` o `sleeping`; `idle` sceglie `coffee`, `reading`,
`sit`/`stretch` (override clip) o `idle`.

## Engine (`media/engine/character/index.js`)

- **`CharacterFactory.create(scene, manifest, opts)`** → `RigCharacter`: container Phaser con
  immagini dei frame dell'atlas (ordinate per `depth`), prop image opzionale, sprite sheet
  cut-in opzionali; `opts`: `x`, `y`, `scale`, `depth`, `facing`, `activity`, `onClick`,
  `minHoldMs`, `seed`.
- **`RigCharacter`**: `setActivity(activity, {clip, expression, immediate})`,
  `setLocomotion("walk"|"run"|null)`, `playOneShot(name, {now})`, `setFacing(±1)`,
  `setPosition(x,y)`, `setDepth(d)`, `update(time, delta)`, `headPoint()`, `destroy()`.
  Include blink automatico (frame `face_blink` ~120 ms ogni 2.6–4.8 s), prop risolti via socket,
  cambio `scaleX` per il facing.
- **`AnimationController`**: stato attività/clip/espressione, **debounce** `minHoldMs` (default
  100 ms, quindi il cambio attività si assesta in <200 ms), priorità:
  `error > waiting/ask > meeting > work > thinking > idle`; i cambi ad alta priorità sono
  immediati, quelli di pari/bassa priorità entro la finestra vengono differiti e applicati a
  `resolve(now)` o annullati se si torna all'attività corrente. `playOneShot` riproduce una clip
  (`rig` o `sheet`) e al termine torna all'attività; `setLocomotion` forza `walk`/`run` e al
  rientro ripristina il clip dell'attività. Fallback su `idle_breath` per attività sconosciute.
- **`computePose(manifest, clip, elapsedMs)`**: funzione pura (testata in unit test) che
  interpola i keyframe, espande i gruppi (`headGroup`), calcola root e parti; per le clip `sheet`
  restituisce l'indice frame.
- **`clipDuration`, `ease`, `priorityFor`, `sampleKeys`**: helper esportati/testati.

## Test e golden screenshot

- Unit test: `test/character.test.ts` (tutti i personaggi coprono le 22 attività, pose finite,
  keyframe/gruppi, sheet, controller debounce/priorità/one-shot/locomotion/fallback),
  `test/manifests.test.ts`, `test/validators.test.ts`, `test/guests.test.ts`.
- Preview gallery deterministica: `dev/gallery.html?view=activities`, `?view=expressions`,
  `?view=cast`, `?view=cutin` (Canvas renderer, font Ark Pixel, niente random).
- Golden: `npm run golden` confronta `test/golden/{activities,expressions,cutin}.png` con
  tolleranza pixel (1,2% pixel con differenza canale >22); `npm run golden:update` li rigenera.
  La galleria avvia il preview server da sola (`npm run preview` necessario per `dev/out`).
- Validatori: `npm run validate` controlla schema v2, esistenza/non vuotezza dei frame atlas,
  clip/parti/socket, prop, sprite sheet cut-in, attività complete, spot e pathfinding.

## Budget prestazioni

- Atlanti: 1 PNG+JSON per personaggio (17 frame circa, ~50–71 KB ciascuno), 1 atlante prop
  (~22 KB) e 1 sheet cut-in hero (~122 KB): ~552 KB totali, 9 richieste di texture in preview.
- Runtime: rig = ~10 immagini per personaggio in un container Phaser, nessuna allocazione per
  frame (solo transform); `computePose` è puro e O(track). Preview con 8 personaggi: ~57–60 fps
  in Chromium headless (rAF), nessun errore runtime.
- Cache: atlas e manifest caricati una volta nel preload; il cambio attività è solo cambio clip.

## Aggiungere o modificare un personaggio

1. Modifica/aggiungi una voce in `art-sources/characters/cast.json` (id, ruolo, palette,
   hairStyle, outfitStyle, accessory, displayScale). Per un guest usa `slot` 1–6 e id
   `guest-N`; per il main `id: "hero"`, `role: "hero"` con `states`/`stateMap`/`label` in
   `officeHeroLayout()` di `scripts/build-assets.mjs`.
2. `npm run assets` rigenera SVG sorgente, atlas, manifest e cut-in.
3. Aggiorna `assets-licenses.json`, `CREDITS.md` se cambi asset; aggiorna `cast` table qui.
4. `npm run validate && npm test && npm run preview && npm run golden` (poi `golden:update` se
   hai cambiato l'aspetto intenzionalmente e il diff è voluto).
