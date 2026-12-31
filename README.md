# Prisma Kilo Agents Anime

Un ufficio anime per i tuoi agenti [Kilo Code](https://kilo.ai): guarda il team multi-agente
lavorare al computer, seguire le riunioni e rilassarsi in pausa caffè. Progetto basato su
[Star UI for Kilo](https://github.com/desanterre/star-ui-kilo) v0.1.7.

## Stato

- **Fase 0** — bootstrap: base v0.1.7 importata, manifest v1, validatori, activity model, audit
  licenze.
- **Fase 1** — primo motore personaggi (rig a parti, ora dismesso dopo la revisione artistica).
- **Fase 2** — motore scene dinamico e **rework artistico con risorse gratuite**:
  - **3 set**: Office Tower (`BG-331` AniBG), Café / Lounge (`BG-005`), Cyber Alley (`BG-348`),
    ognuno con varianti giorno/tramonto/notte + pioggia/neve/sakura (overlay e particelle),
    logica 1920×1080 renderizzata a 1280×720;
  - **personaggi anime adulti** (VN sprite da cy2026, 3 F / 4 M) dietro postazioni/tavoli
    mascherati in primo piano: Nova (main), Kaito, Mio, Vittorio, Shun, Lucien, Haruka;
  - **motore VN sprite** (`media/engine/character/vn-sprite.js`): espressioni mappate sulle
    attività, crossfade espressioni, respiro/sway leggero, transizioni dissolve, riduzione
    movimento, supporto cut-in sheet per il main; `AnimationController` condiviso (debounce,
    priorità, one-shot);
  - **motore scene** (`media/engine/scene/index.js`): `SceneLoader` (fallback sicuro, coordinate
    render, portali), `SceneRenderer` (background per variante con crossfade, overlay, particelle,
    parallasse, lazy load), `SceneDirector` (attività dominante, dwell 8 s/isteresi, eventi,
    varianti ora/meteo);
  - **lavoro al computer / pausa**: postazioni con mascheratura tavolo, laptop e tazze mostrati
    solo per gli agenti presenti; il main e i guest sono seduti dietro il tavolo (niente tagli
    sopra il divano);
  - impostazioni `scene`, `timeOfDay`, `weather`, `reducedMotion`, comando palette **Scegli
    scena**, selettore scena nella UI; golden screenshot per ogni set/variante.

Piano completo: [`docs/PIANO_DI_SVILUPPO.md`](docs/PIANO_DI_SVILUPPO.md) (con addendum artistico
del 2026-12-31). Dettagli: [`docs/CHARACTERS.md`](docs/CHARACTERS.md),
[`docs/SCENES.md`](docs/SCENES.md), [`art-sources/FREE_ASSETS.md`](art-sources/FREE_ASSETS.md).

> Nota identità: durante queste fasi l'estensione usa ancora l'ID base `desanterre.star-ui-kilo`
> e il nome visualizzato Star UI for Kilo Code. Il passaggio all'identità di prodotto
> `prismadigitale.prisma-kiloagents-anime` / **Prisma Kilo Agents Anime** e al namespace
> `prismaKiloAgentsAnime.*` è previsto in Fase 5 (decisione P7).

> Nota licenze e AI: codice MIT; sfondi AniBG e sprite cy2026 sono risorse gratuite con licenze
> proprie (uso commerciale consentito, no redistribuzione come pack/raw; **contenuto AI-generated**).
> Tutto è tracciato in [`assets-licenses.json`](assets-licenses.json) e
> [`CREDITS.md`](CREDITS.md); `npm run validate:release` passa (0 asset non ridistribuibili).

## Sviluppo

Requisiti: Node.js 20+ (CI usa 22), npm.

```bash
npm ci
npm run typecheck       # TypeScript
npm test                # unit test (motori, manifest, activity, validatori)
npm run validate        # schema + regole manifest/scene + registro licenze
npm run preview         # genera dev/out/index.html
node dev/serve.mjs      # preview su http://localhost:5317
npm run assets          # rigenera derivati WebP/manifest da AniBG + cy2026 (vedi art-sources/FREE_ASSETS.md)
npm run golden          # confronta gli screenshot golden (rig + 3 set × 4 varianti)
npm run package         # VSIX di verifica (esegue vscode:prepublish)
```

Preview: `?scenario=poses`, `?scene=office-tower|cafe-lounge|cyber-alley|auto`,
`?timeOfDay=auto|day|sunset|night`, `?weather=auto|clear|rain|snow|sakura`, `?reducedMotion=1`,
`?lang=it`. Gallery deterministiche: `/dev/gallery.html?view=activities` (anche `expressions`,
`cutin`) e `/dev/scene-gallery.html?scene=cafe-lounge&variant=rain`.

| Comando | Descrizione |
| --- | --- |
| `npm run validate` | `validate-scenes.mjs` + `validate-assets.mjs` |
| `npm run validate:scenes` | manifest scena v2 e personaggi v3, frame/frame vuoti, attività, spot, workstations |
| `npm run validate:assets` | registro licenze e copertura file |
| `npm run validate:release` | gate release: fallisce con asset non ridistribuibili |
| `npm run assets` | rigenera da fonti free (richiede le sorgenti in `/tmp/kilo/free-assets`) |
| `npm run golden` / `golden:update` | confronta/aggiorna `test/golden/*.png` |

### Struttura

- `media/engine/character/vn-sprite.js` + `index.js` — `VnSpriteCharacter`, `CharacterFactory`,
  `AnimationController`, `RigCharacter` (doppio binario rig/sheet tenuto per test e cut-in).
- `media/engine/scene/index.js` — `SceneLoader`, `SceneRenderer`, `SceneDirector`.
- `media/scenes/*.json` — manifest scena v2: layer, varianti con background/overlay, ancore hero,
  mappa/spot, workstations/postazioni, portali.
- `media/characters/*.json` — manifest personaggio v3 (`kind: vn-sprite`): frame espressioni,
  expressionMap, attività, cut-in sheet.
- `media/assets/scenes/`, `media/assets/characters/<id>/`, `media/assets/props/` — derivati WebP
  ottimizzati con licenze tracciate.
- `art-sources/props/prop_zzz.svg` — unica sorgente vettoriale originale rimasta (MIT).
- `scripts/build-free-assets.mjs`, `scripts/lib/free-assets-config.mjs` — pipeline arte.
- `schemas/` — JSON Schema draft-07 per scena v2, personaggio v3 e registro licenze.
- `dev/gallery.*`, `dev/scene-gallery.*` — gallery deterministiche per i golden.
