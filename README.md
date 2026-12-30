# Prisma Kilo Agents Anime

Un ufficio anime per i tuoi agenti [Kilo Code](https://kilo.ai): guarda il team multi-agente
lavorare, segui le riunioni e parla con ogni personaggio. Progetto basato su
[Star UI for Kilo](https://github.com/desanterre/star-ui-kilo) v0.1.7.

## Stato

- **Fase 0** — bootstrap: base v0.1.7 importata, manifest v1, validatori JSON Schema, activity
  model iniziale, audit licenze.
- **Fase 1** — **cast anime chibi originale** (1 main + 6 guest, sviluppatori e sviluppatrici con
  outfit e accessori da dev) costruito come rig a parti con `CharacterFactory` +
  `AnimationController`, 22 attività mappate, 7 espressioni + blink, prop vettoriali originali,
  cut-in sprite sheet, manifest personaggio v2, validatori aggiornati, golden screenshot
  Playwright in CI. I placeholder CC0/pixel della Fase 0 sono stati rimossi.

Piano completo: [`docs/PIANO_DI_SVILUPPO.md`](docs/PIANO_DI_SVILUPPO.md). Dettagli rig, cast,
manifest e pipeline arte: [`docs/CHARACTERS.md`](docs/CHARACTERS.md).

> Nota identità: durante queste fasi l'estensione usa ancora l'ID base `desanterre.star-ui-kilo`
> e il nome visualizzato Star UI for Kilo Code. Il passaggio all'identità di prodotto
> `prismadigitale.prisma-kiloagents-anime` / **Prisma Kilo Agents Anime** e al namespace
> `prismaKiloAgentsAnime.*` è previsto in Fase 5 (decisione P7).

> Nota licenze: i **personaggi e i prop sono originali** (MIT). Gli arredi/sfondi della stanza
> e i vecchi screenshot sono ancora l'arte Star-Office-UI non commerciale, in attesa di
> sostituzione con i set originali in Fase 2; `npm run validate:release` fallisce finché restano.
> Registro per-file: [`assets-licenses.json`](assets-licenses.json), provenienza in
> [`CREDITS.md`](CREDITS.md).

## Sviluppo

Requisiti: Node.js 20+ (CI usa 22), npm.

```bash
npm ci
npm run typecheck       # TypeScript
npm test                # unit test (engine, manifest, activity, validatori)
npm run validate        # schema + regole manifest/scene + registro licenze asset
npm run preview         # genera dev/out/index.html
node dev/serve.mjs      # preview su http://localhost:5317
npm run assets          # rigenera arte anime (SVG/atlas) e manifest v2
npm run golden          # confronta gli screenshot golden della gallery rig
npm run package         # VSIX di verifica (esegue vscode:prepublish)
```

La preview locale accetta `?scenario=poses`, `?room=lodge`, `?lang=it`; la gallery rig
deterministica è su `http://localhost:5317/dev/gallery.html?view=activities` (anche
`view=expressions`, `view=cast`, `view=cutin`).

Comandi principali:

| Comando | Descrizione |
| --- | --- |
| `npm run validate` | `validate-scenes.mjs` + `validate-assets.mjs` |
| `npm run validate:scenes` | manifest scena/personaggi, atlas/frame non vuoti, activity→clip, spot raggiungibili |
| `npm run validate:assets` | registro licenze e copertura file |
| `npm run validate:release` | gate di release: fallisce con asset non ridistribuibili |
| `npm run assets` | build arte: SVG sorgente → atlas PNG/JSON + manifest personaggi |
| `npm run golden` / `golden:update` | confronta/aggiorna `test/golden/*.png` (Playwright + Chromium) |
| `npm run test:vscode` | test d'integrazione in VS Code (opzionale, scarica VS Code) |

### Struttura (Fase 1)

- `media/engine/character/index.js` — `CharacterFactory`, `RigCharacter`,
  `AnimationController`, `computePose`, clipboard (rig) e sprite sheet (cut-in).
- `media/characters/*.json` — manifest personaggio v2 (rig, parti, gruppi, socket, clip,
  attività, espressioni, atlante); `hero.json` include gli anchor ufficio.
- `media/assets/characters/<id>/atlas.png + atlas.json` e
  `media/assets/characters/hero/cutin_task_complete.png` — arte anime 2x originale.
- `media/assets/props/atlas.png + atlas.json` — prop vettoriali originali.
- `art-sources/characters/` e `art-sources/props/` — sorgenti SVG e `cast.json`.
- `scripts/build-assets.mjs`, `scripts/lib/rig-*.mjs` — pipeline arte/animazioni.
- `schemas/` — JSON Schema draft-07 per scena, personaggio v2 e registro licenze.
- `dev/gallery.html` + `dev/gallery.js` — gallery rig deterministica per golden screenshot.
- `media/scenes/office-v1.json` — scena ufficio (mappa, arredi, texture, animazioni).
