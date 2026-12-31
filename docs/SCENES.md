# Scene Engine & Scene Sets (Fase 2, rework artistico con risorse gratuite)

Fase 2 fornisce il motore scene dinamico (`SceneLoader`, `SceneRenderer`, `SceneDirector`) e tre
set in stile anime. Dopo la revisione del 2026-12-31 gli sfondi sono **AniBG** (gratuiti, uso
commerciale, AI-generated) con varianti giorno/tramonto/notte, overlay meteo originali e
postazioni mascherate che fanno sedere i personaggi VN cy2026 dietro un tavolo di lavoro.
Vedi `art-sources/FREE_ASSETS.md`, `CREDITS.md`, `assets-licenses.json`.

## I 3 set

| id | Sfondo AniBG | Zona lavoro / pausa | Varianti |
| --- | --- | --- | --- |
| `office-tower` | BG-331 High-Rise Meeting Room (day/sunset/night) | tavolo conferenze con mascheratura `table.webp`: laptop per work/error, tazze per idle, zzz per sync | day, sunset, night, rain, snow, sakura |
| `cafe-lounge` | BG-005 Corner Café (day/sunset/night) | stesso tavolo comunitario in primo piano (tinta calda), sfondo caffetteria; laptop/tazze | come sopra |
| `cyber-alley` | BG-348 Cel-Shaded Cyber Alley (day/sunset/night) | tavolo `table.webp` tinto neon blu, laptop/tazze, atmosfera cyber | come sopra |

Ogni scena ha tutte e quattro le zone (`work`, `idle`, `error`, `sync`), ≥7 spot work, 7 idle,
4 error, 3 sync, ancore hero per stato, 2 portali e 4 workstation (una per zona). Le varianti
`rain`/`snow`/`sakura` usano background notte/giorno/tramonto + overlay e particelle dedicati.

## Pipeline arte (derivati gratuiti → WebP)

- Fonti grezze (fuori git): AniBG 1920×1080 + pacchetti cy2026 (vedi `art-sources/FREE_ASSETS.md`).
- `scripts/build-free-assets.mjs` + `scripts/lib/free-assets-config.mjs` generano:
  - `media/assets/scenes/<id>/{day,sunset,night}.webp` (1920×1080, da AniBG);
  - `overlay-{day,sunset,night,rain,snow,sakura}.webp` (SVG originali, MIT);
  - `table.webp` (maschera del tavolo BG-331, tinta per café/cyber) e
    `props/{laptop,laptop-error,mug,zzz}.webp` (crop/edit AniBG + zzz originale MIT);
  - `media/assets/characters/<id>/*.webp` (frame VN 900 px) + `hero/cutin_task_complete.png`;
  - `media/scenes/*.json` e `media/characters/*.json`.
- Overlay meteo originali: `scripts/lib/scene-art.mjs` (usato solo per `buildOverlayArt`).

## Manifest scena v2 (estratto)

Schema: `schemas/scene.schema.json`. Coordinate logiche 1920×1080, griglia 24 px / 80×45;
rendering a 1280×720 (`deriveRender`, `renderScale = 2/3`).

```json
{
  "id": "office-tower",
  "version": 2,
  "title": { "en": "Office Tower", "it": "Torre uffici" },
  "size": [1920, 1080],
  "layers": [{ "id": "backdrop", "file": "scenes/office-tower/day.webp", "depth": -100, "parallax": 0.008 }],
  "variants": {
    "day": {
      "label": { "en": "Day", "it": "Day" },
      "background": "scenes/office-tower/day.webp",
      "overlay": "scenes/office-tower/overlay-day.webp",
      "palette": { "ambient": "#fff3c4", "particle": "#fff3c4" },
      "particles": { "type": "dust", "count": 16 }
    }
  },
  "hero": {
    "states": {
      "idle": { "x": 300, "y": 930, "height": 430, "label": { "x": 300, "y": 440 } },
      "work": { "x": 800, "y": 930, "height": 430, "label": { "x": 800, "y": 440 } },
      "error": { "x": 1300, "y": 930, "height": 430, "label": { "x": 1300, "y": 440 } },
      "syncing": { "x": 400, "y": 970, "height": 430, "label": { "x": 400, "y": 470 } }
    }
  },
  "workstations": [
    { "zone": "work", "overlay": { "file": "scenes/office-tower/table.webp", "depth": 2450 },
      "prop": { "type": "laptop", "y": 790, "width": 105, "depth": 2470 } },
    { "zone": "idle", "overlay": { "file": "scenes/office-tower/table.webp", "depth": 2450 },
      "prop": { "type": "mug", "y": 780, "width": 34, "depth": 2470 } }
  ],
  "map": { "floor": [[60, 520, 1860, 1040]], "obstacles": [], "grid": { "cell": 24, "cols": 80, "rows": 45 }, "spots": { "...": [] }, "speeds": { "idle": 70, "busy": 165 } },
  "portals": [{ "id": "entry-left", "x": 245, "y": 980, "zone": "work", "label": { "en": "Entry", "it": "Ingresso" } }],
  "camera": { "x": 960, "y": 540, "zoom": 1 }
}
```

- **Variante** = `background` (AniBG day/sunset/night) + `overlay` (luce/meteo) + `palette` +
  `particles` (`dust`, `fireflies`, `rain`, `snow`, `sakura`, `neon`).
- **Workstation** = overlay di primo piano (tavolo mascherato) + prop per ogni spot della zona
  (`laptop`/`error-laptop`/`mug`/`zzz`, dimensione `width` e posizione `y` in unità logiche,
  `depth` sopra il tavolo e sotto overlay variante/label). `office.js` mostra il prop solo sulle
  postazioni occupate da guest/main; il tavolo copre la parte inferiore degli sprite VN, così i
  personaggi risultano seduti al computer/tavolo.
- **Portali**: punti walkable con zona/label; `SceneLoader.portalAt` li espone per transizioni.
- **Mappe**: floor/obstacles/spots restano validati (spot walkable e reciprocamente
  raggiungibili con A* di `guests.js`) e usati per assegnare le postazioni; i guest non
  camminano più come cutout: cambio zona = dissolvenza `VnSpriteCharacter.transitionTo`.

## Engine (`media/engine/scene/index.js`)

- **SceneLoader**
  - `resolve(sceneId, bundle)`: fallback sicuro a `defaultScene` → `office-tower` → primo valido;
    eccezione solo se nessuna scena è renderizzabile.
  - `deriveRender(scene, 1280, 720)`: converte coordinate logiche (map, hero states incl. height,
    workstations con prop.y/width, portali) in coordinate render e aggiunge `renderScale`.
  - `isRenderableScene`: verifica layers, variants, zones, hero states, workstations.
- **SceneRenderer** (Phaser)
  - `setScene(manifest, variant, {reducedMotion})`: layer con overscan 4% e parallasse; per il
    layer `backdrop` usa `variant.background`; overlay variante a depth 2500; particelle con seed
    deterministico da scena+variante.
  - `setVariant(name, {duration, reducedMotion})`: crossfade del background della variante
    (AniBG day/sunset/night) + crossfade dell'overlay + cambio particelle (0 ms con reduced).
  - `ensureLoaded` / `queueInitial`: caricamento lazy e cache Phaser delle texture
    (`scene:<file>`), incluse tutte le `variant.background`/`overlay`.
  - `update`: parallasse sinusoidale lieve e particelle (wrap, drift, pulse); `setReducedMotion`
    disattiva parallasse e particelle.
- **SceneDirector** (puro, testato)
  - Scelta scena: manuale vince subito; `auto` → error dominante = `cyber-alley`, maggioranza
    idle/sync = `cafe-lounge`, altrimenti `office-tower`; nessun agente = `office-tower`.
  - Dwell/isteresi: una nuova scena candidata deve restare per `dwellMs` (8000 ms) e non si cambia
    prima di `dwellMs` dall'ultimo cambio; tornare alla scena attuale azzera il candidato.
    I cambi manuali sono immediati.
  - Varianti: weather `rain/snow/sakura` → variante omonima; altrimenti `timeOfDay` esplicito;
    `auto` per ora locale (06–17 day, 17–20 sunset, altrimenti night). Cambi manuali immediati,
    automatici con `variantDwellMs` (1200 ms).
  - Eventi speciali: `event("error"|"meeting"|"sync", now)` imposta hint con TTL (12 s) e
    cooldown (2 s): error→cyber-alley, meeting→office-tower, sync→cafe-lounge; non sovrascrive
    un'impostazione manuale.
  - `normalizeSettings`: valori invalidi → `auto`.

## Integrazione webview

- `office.js`: all'avvio crea `SceneRenderer`/`SceneDirector`, sceglie e precarica la scena
  iniziale (solo background/overlay attivi + tutte le workstation/prop + tutti i frame VN), poi
  carica lazy le altre scene. `switchScene` fa fade camera 225+225 ms (450 ms, 300–800
  configurabile; 0 con reduced motion), ricarica texture mancanti, ricrea tavoli/prop e guest,
  riposiziona il main sull'anchor della scena. `setVariant` fa crossfade background+overlay.
- `guests.js`: assegnazione slot personaggi senza duplicati finché ci sono slot liberi (6 guest);
  scelta postazione che massimizza la distanza dagli altri attori (incluso il main); cambio
  zona tramite `transitionTo`; occupazione spot per i prop delle workstation.
- `VnSpriteCharacter`: vedi `docs/CHARACTERS.md`; label/fumetti via `headPoint()`.

## Impostazioni, comando e UI

- Impostazioni VS Code (`starUiKilo.*`, identità P7 in Fase 5): `scene` (`auto`|`office-tower`|
  `cafe-lounge`|`cyber-alley`), `timeOfDay` (`auto`|`day`|`sunset`|`night`), `weather`
  (`auto`|`clear`|`rain`|`snow`|`sakura`), `reducedMotion` (boolean, combinato con
  `prefers-reduced-motion`); `room` deprecato → `cafe-lounge` con `scene=auto`.
- Comando palette **Scegli scena** (`starUiKilo.chooseScene`) e `<select id="scene-select">`
  nel pannello Control Bar (`{type:"setSetting", key:"scene", value}`).
- Preview dev: `?scene=`, `?timeOfDay=`, `?weather=`, `?reducedMotion=1`.

## Test, gallery e golden

- `test/scenes.test.ts` (SceneLoader fallback/deriveRender/workstations/portali, SceneDirector
  scelta iniziale, dwell/isteresi, cambio manuale, varianti ora/meteo, eventi TTL/cooldown,
  normalizzazione settings); `test/character.test.ts`, `test/manifests.test.ts`,
  `test/validators.test.ts`, `test/guests.test.ts`.
- `scripts/validate-scenes.mjs`: schema v2/v3, background/overlay 1920×1080, workstations e
  prop asset, frame VN non vuoti, attività complete, clip sheet, spot/portali/hero walkable e
  raggiungibili, zone tutte presenti.
- `scripts/validate-assets.mjs`: registro licenze e copertura file; `--strict` per il gate
  release (passa: 0 asset non ridistribuibili; restano i termini d'uso AniBG/cy2026).
- Gallery: `/dev/gallery.html?view=activities|expressions|cutin` (VN sprite/espressioni/cut-in)
  e `/dev/scene-gallery.html?scene=<id>&variant=<variant>` (scena + cast fisso dietro il tavolo).
- Golden: 15 PNG in `test/golden/` (3 rig gallery + 12 scene set×variant); `npm run golden`
  confronta (tolleranza 1,2%), `golden:update` rigenera; CI esegue preview + golden su Ubuntu.
