# Prisma Kilo Agents Anime

Un ufficio anime per i tuoi agenti [Kilo Code](https://kilo.ai): guarda il team multi-agente
lavorare, segui le riunioni e parla con ogni personaggio. Progetto basato su
[Star UI for Kilo](https://github.com/desanterre/star-ui-kilo) v0.1.7.

## Stato

Fase 0 del piano di sviluppo: base v0.1.7 importata, manifest v1 di scena e personaggi,
validazione JSON Schema, activity model iniziale e audit licenze. Il piano completo è in
[`docs/PIANO_DI_SVILUPPO.md`](docs/PIANO_DI_SVILUPPO.md).

> Nota identità: durante la Fase 0 l'estensione usa ancora l'ID base `desanterre.star-ui-kilo`
> e il nome visualizzato Star UI for Kilo Code. Il passaggio all'identità di prodotto
> `prismadigitale.prisma-kiloagents-anime` / **Prisma Kilo Agents Anime** e al namespace
> `prismaKiloAgentsAnime.*` è previsto in Fase 5 (decisione P7).

## Licenze

- Codice: MIT (vedi [`LICENSE`](LICENSE)).
- Asset: elenco file per file in [`assets-licenses.json`](assets-licenses.json) e provenienza in
  [`CREDITS.md`](CREDITS.md).
- **Attenzione**: parte dell'arte Star-Office-UI (sfondi, arredi, decorazioni) è ancora presente
  ed è **solo non commerciale**; è in attesa di sostituzione con arte originale/CC0 in Fase 1.
  `npm run validate:release` fallisce finché restano asset non ridistribuibili.

## Sviluppo

Requisiti: Node.js 20+ (CI usa 22), npm.

```bash
npm ci
npm run typecheck       # TypeScript
npm test                # unit test (inclusi manifest e validatori)
npm run validate        # schema + regole manifest e registro licenze asset
npm run preview         # genera dev/out/index.html per la preview
node dev/serve.mjs      # serve la preview su http://localhost:5317 (dopo npm run preview)
npm run package         # VSIX di verifica (esegue anche vscode:prepublish)
```

La preview locale accetta i parametri `?scenario=poses`, `?room=lodge`, `?lang=it`.

Comandi principali:

| Comando | Descrizione |
| --- | --- |
| `npm run validate` | `validate-scenes.mjs` + `validate-assets.mjs` |
| `npm run validate:scenes` | manifest scena/personaggi, frame sprite non vuoti, spot raggiungibili |
| `npm run validate:assets` | registro licenze e copertura file/prop inline |
| `npm run validate:release` | gate di release: fallisce con asset non ridistribuibili |
| `npm run test:vscode` | test d'integrazione in VS Code (opzionale, scarica VS Code) |

### Struttura manifest (Fase 0)

- `media/scenes/office-v1.json` — scena ufficio: dimensioni, sfondo, texture, animazioni,
  arredi (posizioni/profondità), mappa navigabile (floor, ostacoli, griglia, spot per zona,
  velocità, scala prop).
- `media/characters/hero.json` — personaggio principale: texture, clip (range frame e
  frameRate), stati/ancore/label, profondità.
- `media/characters/guest-1.json` … `guest-6.json` — guest: sheet, meta ancore, scala,
  direzioni e frameRate delle clip.
- `schemas/` — JSON Schema draft-07 per scena, personaggio e registro licenze.
- `assets-licenses.json` — registro licenze asset e prop inline (`ART`/`PALETTE`).

`npm run validate` controlla anche che ogni frame usato dagli sprite non sia vuoto; i validatori
falliscono su fixture rotte (vedi `test/validators.test.ts`).
