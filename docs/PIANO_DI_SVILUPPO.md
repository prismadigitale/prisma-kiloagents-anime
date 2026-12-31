# Prisma Kilo Agents Anime — Piano di sviluppo

- **Versione documento**: 0.2 (decisioni chiuse, pronto per implementazione)
- **Data**: 2026-12-29
- **Repository di destinazione**: <https://github.com/prismadigitale/prisma-kiloagents-anime>
- **Workspace locale**: `/home/flinx/www/prisma-kiloagents-anime`
- **Gestione repository**: l'account `Giovanni-Petrella` (credenziali già presenti su questa macchina) è collaboratore con permesso di push sul repository `prismadigitale/prisma-kiloagents-anime`.
- **Stato**: **tutti i punti P1–P7 chiusi il 2026-12-29** (sezione 10); piano pronto per l'implementazione dalla Fase 0 nella nuova sessione su `/home/flinx/www/prisma-kiloagents-anime`.

---

## 1. Sintesi esecutiva

L'obiettivo è trasformare la base esistente — il fork **Star UI for Kilo** con personaggi cartoon/anime — in un sistema nuovo, chiamato per ora **Prisma Kilo Agents Anime**: un "ufficio anime" vivo dentro VS Code, alimentato dagli eventi di **Kilo Code** e del relativo plugin.

Rispetto alla base attuale vogliamo:

1. **Personaggi in stile anime** (rig a parti con espressioni e animazioni ampie, oppure sprite sheet dedicati).
2. **Animazioni guidate dallo stato reale degli agenti**: coding, terminale, ricerca, lettura, meeting, attesa approvazione, errore, retry, syncing, celebrazione, pausa caffè, ecc.
3. **Scenari di sfondo dinamici**: set illustrati ad alta risoluzione, varianti giorno/notte/meteo, cambi di scena con transizioni, camere multiple, regole guidate da attività/orario/tema.
4. **HUD e UX in stile anime**: schede personaggio, fumetti/emote, quest card, selettore temi, accessibilità.
5. **Asset originali e licenze pulite**: niente più arte non commerciale di terzi nella versione distribuita.

Il lavoro è organizzato in fasi incrementali (0–5) descritte nella sezione 6; l'MVP consigliato è Fasi 0–3 (circa 6–8 settimane con produzione artistica in parallelo).

---

## 2. Antefatto completo

### 2.1 Punto di partenza: Star UI for Kilo

La storia parte dalla richiesta di provare **Star UI for Kilo Code** (`desanterre.star-ui-kilo`, v0.1.5), estensione VS Code + plugin Kilo che mostra gli agenti Kilo come personaggi in un ufficio pixel-art.

Architettura della base upstream (`https://github.com/desanterre/star-ui-kilo`):

| Componente | Percorso | Ruolo |
|---|---|---|
| Plugin Kilo | `plugin/star-ui-kilo.js` (installato in `~/.config/kilo/plugin/`) | Riceve gli eventi di Kilo Code (sessioni, status, tool, subagenti, richieste di approvazione, roster) e li inoltra a un bridge locale `127.0.0.1` |
| Estensione VS Code | `src/extension.ts`, `src/bridge.ts`, `src/kilo.ts`, ecc. | Avvia il bridge locale, installa/aggiorna il plugin, gestisce webview e impostazioni |
| Modello dati | `src/office.ts`, `src/protocol.ts` | Converte gli eventi in snapshot di agenti: `main`, `guests`, meeting, stato (`idle`, `writing`, `researching`, `executing`, `syncing`, `error`), stanza/zona |
| Webview ufficio | `media/office.js`, `media/guests.js`, `media/office.css`, `media/index.html` | Scena **Phaser 3** 1280×720: stanze fisse (office, lounge, server room, bedroom), pathfinding dei guest, pose, prop, chat, meeting |
| Asset | `media/assets/*` | Sfondo, mobili, decorazioni, sprite (originale Star-Office-UI) |
| Test / demo | `test/*.test.ts`, `dev/serve.mjs`, `dev/host.ts` | 57 test automatici e server di anteprima per stati/scenari |
| Funzioni già presenti | README, `src/office.ts` | Chat con gli agenti, team virtuali, meeting, profili/cartelle collegate, `ask_teammate`, comandi VS Code, i18n IT/EN, impostazioni (`room`, `language`, `officeName`, `scope`, `showBuiltInAgents`, `lingerSeconds`, ecc.) |

### 2.2 Prima prova: sostituzione asset pixel con personaggi cartoon/anime

È stata fatta una prova concreta di sostituzione dell'arte dei personaggi mantenendo il resto della scena:

- **Main character**: inizialmente *chibi girl* (CC0, ruberboy, OpenGameArt), poi sostituita su richiesta esplicita dell'utente con un personaggio **maschile**: **Chibi Swordman** di *sonild* (CC0, OpenGameArt), 10 frame idle + 10 walk + 8 run + 5 attack + 10 jump, frame nativi 386×594.
- **6 guest**: **Kenney Toon Characters 1** (CC0): Female adventurer, Female person, Male adventurer, Male person, Robot, Zombie; pose 96×128, camminata 8 frame.
- **Mapping stati main**:
  - `idle`: clip `Idle 1` davanti alla poltrona (sostituisce il panda seduto sul divano).
  - `working`: clip `Run` dietro la scrivania.
  - `error`: clip `Attack` nella server room (lotteria col bug).
  - `syncing`: versione dormiente con occhi chiusi (ritocco sul frame idle), ruotata sul letto.
- **Adattamenti tecnici fatti nel fork**:
  - `media/office.js`: frame guest da 32×32 a 96×128; `frameRate` aggiornati (idle 8, work 10, error 8, sync 4); main al lavoro spostato da `y=343` a `y=285` e label `work` a `y=160` per non essere coperto dal monitor.
  - `media/guests.js`: introdotti `FRAME_W=96`, `FRAME_H=128`, `META` in pixel frame, `SPRITE_SCALE=1.1` separato da `SCALE=4` (scala dei prop); `setFacing` usa le dimensioni frame reali.
  - `media/office.css`: rimosso `image-rendering: pixelated` per gli sprite cartoon.
  - `sync_anim`: il frame 0 dello spritesheet deve restare vuoto perché l'estensione lo usa per nascondere il main quando non è in `syncing`.
- **Bug trovato e corretto**: i frame 4–7 dei guest (rivolti a sinistra) erano composti fuori dalle colonne 0–3 (a `x = 4..7 * 96` su una sheet larga 384 px), quindi venivano tagliati e gli agenti con `face=-1` apparivano senza sprite (solo label). Corretto posizionandoli sulla **seconda riga** (`x=k*96, y=128`); verificato con 7 guest idle in preview. Rilasciato come **v0.1.7**.
- **Test**: typecheck e 57 test ereditati passati; verifica visuale tramite server di anteprima (`npm run preview`, `node dev/serve.mjs` su `localhost:5317`) e browser visibile; screenshot in `/tmp/staroffice-assets/` (temporanei).

### 2.3 Pubblicazione del fork v0.1.6 / v0.1.7

Dopo la prova, il fork è stato reso distribuibile:

- **Fork di lavoro**: `https://github.com/prismadigitale/star-ui-kilo-cartoon` (repo pubblica, branch `main`).
  - Origine upstream mantenuta come remote `upstream` → `https://github.com/desanterre/star-ui-kilo`.
  - Commit principali: fork cartoon/anime e pacchettizzazione portabile; fix frame left-facing; versione `package.json` portata a **0.1.7**.
  - Release: `v0.1.6` (prima versione, con bug guest left-facing) e **`v0.1.7`** (fix).
  - Asset della release: `star-ui-kilo-0.1.7.vsix` e `star-ui-kilo-cartoon-portable.zip` (portabile, 38 MB).
  - Contenuto del fork: modifiche `media/` e `src` originali, `INSTALL.md`, `tools/generate_assets.py`, `tools/apply_code_changes.py`, `tools/rebuild.sh`, `art-sources/` con i pacchetti CC0 di partenza (Kenney + Chibi Swordman), `README.md` con nota fork.
  - Workflow upstream `release.yml` rimosso nel fork per evitare pubblicazioni accidentali sul marketplace con tag `v*`; resta `ci.yml`.
- **Estensione installata localmente**: `desanterre.star-ui-kilo@0.1.7` in VS Code. La 0.1.6 risulta ancora come cartella residua in `~/.vscode/extensions` (VS Code la ripulisce).
- **Portabile**: `/home/flinx/Scrivania/star-ui-kilo-cartoon-portable/` e `.zip`; contiene VSIX, sorgente, tool e art-sources.
- **Residui da pulire**: la vecchia repo di appoggio `https://github.com/Giovanni-Petrella/star-ui-kilo-cartoon` esiste ancora (il token di Giovanni-Petrella non aveva `delete_repo`); va cancellata a mano da GitHub. Una richiesta di transfer verso `prismadigitale` è decaduta/non accettata.
- **Fork locale**: `/home/flinx/www/star-ui-kilo` (sorgente del fork con `origin` su `prismadigitale/star-ui-kilo-cartoon`).

### 2.4 Licenze e provenienza asset (stato attuale)

| Asset | Licenza | Note |
|---|---|---|
| Personaggio principale Chibi Swordman (sonild) | **CC0** | Sostituibile/riusabile; modificato per occhi chiusi |
| 6 guest Kenney Toon Characters 1 | **CC0** | Sorgente in `art-sources/kenney` |
| Codice Star UI for Kilo / fork | **MIT** (vedi `LICENSE`) | Mantenere attribuzioni upstream |
| Sfondo, mobili, decorazioni, prop pixel originali Star-Office-UI | **Solo non commerciale** (learning/demo/idea sharing) | **Da sostituire integralmente** per un prodotto nostro distribuibile; la stanza e i prop in `guests.js` sono ancora di questa provenienza |

### 2.5 Perché un nuovo progetto e un nuovo repository

`star-ui-kilo-cartoon` è nato come **esperimento di restyling** del fork esistente. Il nuovo progetto `prisma-kiloagents-anime` è invece un **sistema nostro** con ambizione diversa:

- motore scene/animazioni data-driven al posto di valori hardcoded;
- direzione artistica anime originale e licenze pulite;
- scenari dinamici, HUD, accessibilità, pipeline asset e test di regressione visiva;
- possibilità di evolvere indipendentemente dall'upstream (senza rompere il fork sperimentale).

Il fork `star-ui-kilo-cartoon` v0.1.7 resta il **punto di partenza tecnico** (codice, plugin, test, lezioni apprese) da importare, adattare e superare.

### 2.6 Stato repository e sessione di implementazione

- Repository di destinazione: **`https://github.com/prismadigitale/prisma-kiloagents-anime`** (pubblica, default branch `main`, al momento vuota).
- L'utente ha aggiunto `Giovanni-Petrella` come collaboratore; sulla macchina le credenziali di `Giovanni-Petrella` hanno già permesso il push (permesso `push=true` verificato via API).
- Cartella locale di lavoro: **`/home/flinx/www/prisma-kiloagents-anime`** (oggi contiene solo questo documento).
- L'implementazione partirà in una **nuova sessione con workspace su `/home/flinx/www/prisma-kiloagents-anime`**, leggendo questo piano e proseguendo le fasi dalla 0.
- Nota di sicurezza: il PAT di `prismadigitale` condiviso in chat per la gestione precedente va considerato compromesso e revocato; per gestire la nuova repo si usano le credenziali già configurate di `Giovanni-Petrella` (collaboratore).

### 2.7 Lezioni tecniche già acquisite

- La struttura a griglia degli spritesheet Phaser conta: **gli indici sono riga per riga** (`frames 0–3 = riga 0, 4–7 = riga 1`).
- Il frame 0 di `sync_anim` è usato come frame "nascosto": non va popolato.
- Le label e i prop sono indipendenti dallo sprite: se lo sprite è trasparente restano visibili e sembra "manca il personaggio".
- Le posizioni di main e guest sono legate a coordinate 1280×720 e depth = `y` dei piedi; aumentare la risoluzione richiede un sistema di coordinate/manifest, non solo scaling.
- Il main al lavoro è dietro il monitor (depth 520 vs desk 521): serve attenzione agli anchor e al depth di ogni scena.
- Il dev preview (`dev/serve.mjs` + scenari `?scenario=...`) e un browser automatizzato sono lo strumento più rapido per test visuali; i test unitari non coprono la resa grafica.

---

## 3. Obiettivi e non-obiettivi

### Obiettivi

1. Personaggi anime espressivi con ampio set di animazioni e stati leggibili a colpo d'occhio.
2. Scenari multipli illustrati con varianti atmosferiche e transizioni curate, governati da regole.
3. Activity model semantico che disaccoppia gli eventi Kilo dalla resa.
4. Architettura data-driven: scene, animazioni, spot, layer e varianti in manifest.
5. UI/HUD coerente, accessibile, IT/EN.
6. Asset originali con licenze chiare, pipeline riproducibile, build VSIX e suite di test.
7. Prestazioni fluide dentro VS Code (target 60 fps, fallback 30, lazy load).

### Non-obiettivi (per l'MVP)

- Backend cloud, multiplayer remoto, sincronizzazione tra macchine.
- Editor visuale di scene WYSIWYG (per ora manifest JSON + preview).
- Supporto agenti diversi da Kilo Code.
- Pubblicazione sul VS Code Marketplace / Open VSX (rimandata a decisione brand/fase 5).
- Voce/TTS e dialoghi generati: fuori scope salvo rivalutazione.

---

## 4. Architettura target

### 4.1 Vista d'insieme

```
Eventi Kilo (plugin + bridge)
        │
        ▼
Adapter protocollo (retrocompatibile)
        │
        ▼
Activity Model (activity + intensità + urgenza + focus)
        │
        ├──────────────► Scene Director (set, variante, transizione, camera)
        │
        └──────────────► Character State Machine (clip, espressione, emote, prop)
                                  │
                                  ▼
                        Renderer Phaser (scena, layer, character, FX, UI)
```

### 4.2 Activity Model (`src/activity.ts`)

Nuovo livello tra snapshot e webview. Ogni personaggio riceve:

```ts
type Activity =
  | "idle" | "wandering" | "coffee" | "reading" | "phone"
  | "coding" | "terminal" | "designing" | "searching" | "browsing"
  | "thinking" | "writing" | "meeting" | "talking" | "listening"
  | "asking" | "waiting" | "celebrating"
  | "error" | "retrying" | "syncing" | "sleeping"
```

Regole:
- Mapping **tool → attività** in tabella configurabile (`edit/write/apply_patch → coding`, `bash → terminal`, `read/grep/glob → searching/reading`, `webfetch/websearch → browsing`, `task/agent → meeting`, ecc.).
- Priorità: `error > waiting/ask > meeting > tool attivo > thinking > idle`; `retrying/compaction → syncing`.
- Effetti temporali: debounce (evitare flip su tool rapidi), `lingerSeconds`, idle prolungato → `wandering/coffee/phone`, seed deterministico per variazioni.
- Lo snapshot espone sia `state` attuale (retrocompatibilità) sia `activity`, `focus`, `expression`, `meetingId`.

### 4.3 Character Engine (`media/engine/character/`)

**Doppio binario supportato:**

- **Rig a parti (consigliato)**: il personaggio è un `Phaser.Container` con parti (retro capelli, corpo, braccia, testa, viso, occhi, bocca, accessori, outfit). Animazioni dichiarate in manifest come timeline (proprietà per frame/keyframe con easing): respiro, blink, sguardo, camminata, typing, saluto, ecc. Espressioni come set di frame/parti (occhi, bocca, sopracciglia, blush, sudore). Vantaggi: palette/outfit, animazioni compositive, meno frame disegnati.
- **Sprite sheet**: clip frame-by-frame per azioni complesse o cut-in (es. errore comico, celebrazione, inserto "task completato"). Stesse API del rig.

Componenti:
- `CharacterFactory`: costruisce il personaggio da `characters/<id>.json` e dagli atlas.
- `AnimationController`: sceglie clip/espressione da `activity` + contesto, transizioni, priorità, un one-shot e ritorno al loop.
- `Locomotion`: pathfinding esistente esteso (grid da manifest, anchor per stanza, portali).
- `EmoteLayer`: fumetti (…, !, ?, Z, ♪, cuori, ingranaggi), icone di stato, badge meeting.
- `PropSocket`: aggancio prop (laptop, terminale, libro, magnete, tazza, ombrello).

### 4.4 Scene Manifest (`media/scenes/*.json`)

Ogni scena è un file JSON versionato; niente più coordinate hardcoded in JS. Campi minimi:

```json
{
  "id": "office-tower",
  "version": 1,
  "title": { "it": "Torre uffici", "en": "Office tower" },
  "size": [1920, 1080],
  "variants": {
    "day": { "layers": ["bg_sky_day", "room", "fg"], "palette": "warm" },
    "night": { "layers": ["bg_sky_night", "room_night", "fg"], "overlay": "night" }
  },
  "floor": [[...]],
  "obstacles": [[...]],
  "spots": {
    "coding": [{ "x": 420, "y": 620, "face": 1, "anim": "type" }],
    "terminal": [{ "x": 300, "y": 620, "face": 1, "anim": "hack" }],
    "meeting": [{ "x": 960, "y": 700, "face": 1 }],
    "idle": [{ "x": 1200, "y": 780, "pose": "coffee", "prop": "mug" }],
    "error": [{ "x": 1600, "y": 600, "pose": "panic" }],
    "syncing": [{ "x": 1500, "y": 820, "pose": "sleep" }]
  },
  "portals": [{ "id": "desk-to-lounge", "from": [..], "to": [..] }],
  "props": [...],
  "ambient": [{ "type": "dust", "layer": "fg", "density": 20 }],
  "camera": { "default": { "x": 960, "y": 540, "zoom": 1 } }
}
```

Regole:
- Un manifest definisce **tutte le zone/stati** della scena; il cambio set non è più necessario a ogni evento.
- Scala logica 1920×1080 con rendering adattivo (es. 1280×720 su schermi piccoli); anchor dei personaggi in coordinate manifesto.
- Layer separati: cielo/esterno, stanza, arredi, foreground, luci/overlay, FX.
- Validazione con JSON Schema in CI (`scripts/validate-scenes.mjs`): floor/obstacles walkable, spot raggiungibili, animazioni esistenti, asset referenziati presenti, licenze registrate.

### 4.5 Scene Director (`media/engine/director.ts`)

- **Set corrente**: scelto da impostazioni utente (`auto`, set fisso), orario (day/sunset/night), tema (sakura, inverno, pioggia), stato del team:
  - tutti idle / pausa → Lounge/Café;
  - meeting attivo → sala meeting (o zoom meeting nella scena corrente);
  - error dominante → Server room / Cyber alley;
  - syncing/compaction → Bedroom / Onsen.
- **Anti-caos**: dwell minimo 8–10 s, isteresi su stato dominante, nessun cambio durante transizione, priorità al main/focus, cooldown dopo cambio manuale.
- **Transizioni**: fade/crossfade con layer, camera pan/zoom, "walk through door" se il set ha portali, cutscene breve per eventi speciali (errore, meeting, release).
- **Varianti**: cambio giorno/notte e meteo via layer/overlay senza cambiare set (palette, finestre accese, pioggia/neve/sakura, lucciole).
- **Scene custom**: caricamento da `~/.star-ui-kilo/scenes/` e (opzionale) dalla cartella workspace; fallback sicuro se invalide.

### 4.6 HUD e UI (`media/ui/`)

- Restyling completo in chiave anime (font leggibile, pannelli semi-trasparenti, ombre, palette curabili).
- Scheda personaggio su selezione: nome, ruolo, attività corrente, stato, meeting, ultimo tool (già presente nel modello), barra energia/progresso fittizia coerente con lo stato (opzionale).
- Fumetti/emote contestuali; banner per milestone ("Task completata!", "Errore risolto", "Meeting avviato").
- Barra comandi/scena: selettore set, variante, riduzione movimento, zoom/testo.
- Chat e pannello Team esistenti mantenuti e ristilizzati.
- Accessibilità: `prefers-reduced-motion` (disattiva loop/transizioni), contrasto, dimensione testo, nessun flash, i18n IT/EN.

### 4.7 Estensione, plugin, protocollo, impostazioni

- **Protocollo**: estendere lo snapshot webview in modo retrocompatibile (`activity`, `expression`, `focus`, `sceneHint`); tenere `state` come alias legacy.
- **Plugin Kilo**: nessuna modifica obbligatoria per l'MVP; opzionale arricchire con metadati tool (es. path/nome test) già disponibili nel bridge; rispettare privacy/local-only.
- **Nuove impostazioni** (nuovo prefisso `prismaKiloAgentsAnime.*`):
  - `prismaKiloAgentsAnime.artStyle`: `anime` (default) / `classic` per il look pixel storico (finché supportato).
  - `prismaKiloAgentsAnime.scene`: `auto` o id set (`office-tower`, `cafe-lounge`, `cyber-alley`, ...).
  - `prismaKiloAgentsAnime.timeOfDay`: `auto` / `day` / `sunset` / `night`.
  - `prismaKiloAgentsAnime.weather`: `auto` / `clear` / `rain` / `snow` / `sakura`.
  - `prismaKiloAgentsAnime.reducedMotion`: booleano (default segue VS Code).
  - `prismaKiloAgentsAnime.audio`: booleano, default `false`; `prismaKiloAgentsAnime.audioVolume`: 0–100.
  - `prismaKiloAgentsAnime.characterStyle`: preset di cast/palette (fase successiva).
  - Le altre impostazioni (`language`, `officeName`, `scope`, `showBuiltInAgents`, `lingerSeconds`, ecc.) vengono riportate sul nuovo prefisso; la vecchia `room` è deprecata e mappata su `scene`.
- **Brand/ID estensione (deciso, P7)**: nuovo prodotto indipendente, ID `prismadigitale.prisma-kiloagents-anime`, nome visualizzato **Prisma Kilo Agents Anime**, namespace comandi `prismaKiloAgentsAnime.*`; nessuna collisione con `desanterre.star-ui-kilo`. Pubblicazione Marketplace/Open VSX valutata in Fase 5.

### 4.8 Struttura file proposta nel nuovo repo

```
/media
  /engine
    /character      # factory, rig, animation controller, expressions, props
    /scene          # loader manifest, layers, variants, portals, FX
    /director.ts    # regole di cambio set/variante/focus
    /hud            # componenti UI
  /scenes           # *.json manifest
  /characters       # *.json definirzioni personaggi/animazioni
  /assets
    /characters/<id>/...
    /scenes/<id>/...
    /fonts /icons
  /vendor           # phaser e runtime
  office.js         # bootstrap webview
  guests.js         # da migrare progressivamente nel motore (compatibilità)
/src
  activity.ts       # eventi Kilo → Activity
  office.ts         # model adattato
  protocol.ts       # tipi snapshot estesi
  extension.ts      # impostazioni, webview, comandi
  ...
/plugin             # plugin Kilo (invariato)
/scripts
  build.mjs, build-assets.mjs, validate-scenes.mjs, validate-assets.mjs
/test
  unit + golden screenshot (Playwright)
/dev
  serve.mjs, host.ts, scenari preview
/docs
  PIANO_DI_SVILUPPO.md, ARCHITETTURA.md, ASSET.md, ...
/art-sources         # sorgenti artistici e licenze (se ridistribuibili)
LICENSE, CREDITS.md, README.md
```

---

## 5. Direzione artistica e produzione asset

### 5.1 Stile

- **Diorama 2.5D anime**: 1920×1080, luce calda, ombre morbide, profondità tramite layer/parallasse leggera.
- Personaggi **chibi anime** stile slice-of-life (proporzioni circa 2,5 teste) leggibili a scala stanza; main leggermente più grande (hero).
- Palette per personaggio e per ora del giorno; effettini (petali, polvere, scintille, pioggia) sobri.
- Evitare pixel art: forme pulite, linee morbide, shading cel-shading a 2–3 toni.

### 5.2 Pipeline asset

1. **Design**: moodboard + character sheet + scene concept (per ogni set).
2. **Produzione**: sorgenti in PSD/Krita/SVG con layer nominati e ancore documentate; export officina.
3. **Export**: script `scripts/build-assets.mjs` → PNG/WebP, atlas JSON, varianti, generazione manifest automatica dei frame.
4. **Validazione**: dimensioni/ancore/layer presenti, nessun frame vuoto (check automatico: almeno N pixel opachi per frame usato), licensing metadata (`CREDITS.md` + `assets-manifest.json` con license/author/source).
5. **Licenze**: solo asset nostri, commissionati con cessione, CC0 o CC-BY compatibili; nessun asset non commerciale nel pacchetto pubblico.

### 5.3 Specifiche tecniche sprite/rig

- Pixel base logico: **1920×1080**; personaggio alto ~220–300 px a 1080p (chibi ~220, main ~280).
- Anchor piedi: `(cx, foot)` in pixel frame; origin Phaser `(cx/width, foot/height)` o ancoraggio a contenitore.
- Frame consigliati se sprite sheet: 256×256 o 192×256, 12–16 frame per clip; atlas per personaggio.
- Rig a parti: ogni parte PNG/SVG a 2x, pivot JSON; timeline a 12–24 fps equivalenti; layer order esplicito.
- Naming: `<char>/<outfit>/<part>.png`, `<char>/anim/<clip>.json` + `<clip>_<n>.png`.
- Cut-in 512×512 con cornice dedicata e dissolvenza.

### 5.4 Inventario animazioni MVP

| Categoria | Clip |
|---|---|
| Locomozione | `walk` (8 frame), `run`, `sit`, `sleep`, `stand` |
| Base | `idle_breath`, `blink`, `look_around`, `stretch`, `yawn` |
| Lavoro | `type`, `type_terminal`, `read_book`, `read_tablet`, `search`, `design`, `call`, `whiteboard` |
| Social | `talk`, `listen`, `wave`, `ask`, `meeting`, `cheer`, `high_five` |
| Negativo | `confused`, `panic`, `glitch`, `meditate_retry`, `sleep_z` |
| Ambientale | `coffee`, `phone_scroll`, `umbrella`, `gardening` (opzionale) |
| Cut-in | `task_complete`, `error_cutin`, `meeting_cutin`, `release_cutin` |

Espressioni minime: `neutral`, `focused`, `happy`, `tired`, `confused`, `panic`, `sleepy`, `surprised`.

### 5.5 Set di scene (proposta; selezione MVP aperta)

1. **Office Tower** (MVP) — ufficio moderno + sale riunioni + angolo lounge + stanza notte; stato base.
2. **Café / Lounge** (MVP) — pausa, idle, social, lettura, caffè; include zona studio/server e stanza notte.
3. **Cyber Alley / Server Room** (MVP) — errori, retry, hacking, insegne neon, pioggia; include work/lounge/sync.
4. **Rooftop / Campus** (seconda ondata) — esterno per storie e celebrazioni, tramonto/notte.
5. **Onsen House / Bedroom** (seconda ondata) — syncing, sleep, relax, notte.

### 5.6 Budget artistico iniziale

- 1 main character rig completo + 2 outfit.
- 6–8 guest con parti condivise (basi diverse, outfit/palette) + espressioni.
- 3 background completi con 3–4 varianti (giorno/tramonto/notte/pioggia).
- Prop set (~15–20 oggetti).
- FX/atlas UI.
- Font web con licenza OFL o simile (Inter/Noto Sans JP per eventuali caratteri giapponesi decorativi).

---

## 6. Come realizzarlo: fasi operative dettagliate

> Stime indicative uomo-giorno (gg) senza contare l'attesa di produzione artistica; arte ed engine procedono in parallelo. Ogni fase termina con demo nel preview e test.

### Fase 0 — Bootstrap, licenze, manifest e rifattorizzazione minima (3–5 gg)

**Obiettivo**: nuovo repo operativo, base v0.1.7 importata, fondamenta dati e pulizia licenze.

Task:
1. Importare la base da `prismadigitale/star-ui-kilo-cartoon` v0.1.7:
   - consigliato: preservare la storia git upstream → clonare il fork in temporaneo, spostare `.git` nel nuovo workspace o fare push del branch nel nuovo repo; in alternativa nuovo commit iniziale con attribuzione in `CREDITS.md`.
   - impostare `origin` → `https://github.com/prismadigitale/prisma-kiloagents-anime.git`; `upstream` → `https://github.com/desanterre/star-ui-kilo.git`.
2. `README.md` del nuovo progetto, `LICENSE` (MIT + nota asset), `CREDITS.md` con provenienza CC0/upstream.
3. Audit asset esistenti: elencare ogni file in `media/assets`, `media/*.js` (ART/PALETTE prop) e relativa licenza in `assets-licenses.json`; marcare quelli da sostituire.
4. Estrarre costanti hardcoded in manifest v1:
   - da `guests.js`: `FLOOR`, `OBSTACLES`, `SPOTS` (per zone), `META` guest;
   - da `office.js`: anchor main, anchor label, depth di sfondo/arredi, frameRate (in `characters/*.json` e `scenes/office-v1.json`).
   - mantenere funzionamento identico alla v0.1.7 (regression test + screenshot before/after).
5. Schema JSON + validatore manifest e asset (`scripts/validate-scenes.mjs`, `scripts/validate-assets.mjs`), con controllo “frame non vuoti” per gli sprite.
6. Introdurre `src/activity.ts` con mapping iniziale (tabella sezione 7) + unit test; lo snapshot espone `activity` senza rimuovere `state`.
7. CI base: typecheck, test, build VSIX, validate manifest/assets; rimuovere/aggiornare workflow non adatti al nuovo repo.
8. Aggiornare la versione a `0.2.0-dev` o `0.1.8` e produrre un VSIX di verifica.

Deliverable: repo popolata e CI verde, manifest v1 per scena office e guest, activity model con test, audit licenze.
Accettazione: tutti i 57+ test passano; preview identico alla v0.1.7; validatori falliscono su fixture rotte volutamente.

### Fase 1 — Motore personaggi anime e arte MVP (2–3 settimane + arte)

Task:
1. `CharacterFactory` + `AnimationController` (rig a parti + sprite sheet): caricamento manifest personaggio, clip per attività, espressioni, transizioni, one-shot, fallback; unit test su priorità/debounce.
2. Definire documentazione rig (`docs/CHARACTERS.md`), esempio JSON animazione:
   ```json
   {
     "id": "hero",
     "clips": {
       "idle_breath": { "type": "rig", "loop": true, "duration": 2400, "tracks": [ /* keyframe */ ] },
       "type": { "type": "sheet", "sheet": "hero/type.png", "frames": 12, "fps": 12, "loop": true }
     },
     "expressions": ["neutral", "focused", "happy", "tired", "confused", "panic", "sleepy"],
     "sockets": { "handR": [..], "head": [..] }
   }
   ```
3. Produrre set personaggi MVP (1 main + 6 guest) con rig/espressioni e clip tabella 5.4; prop set sostitutivo (non più pixel ART in JS).
4. Sostituire in `media/` i prop ART e gli sprite guest/main con i nuovi asset (mantenendo il vecchio look dietro `artStyle=classic` solo se economico; altrimenti rimozione pulita).
5. Test visivi: Playwright preview per ogni attività/espressione; screenshot golden in CI (tolleranza pixel).
6. Budget prestazioni: atlas, richieste, memoria, 60 fps; caricamento iniziale.

Deliverable: personaggi anime animati nello scenario office, tutti gli stati mappati, test verdi, `docs/CHARACTERS.md`.
Accettazione: ogni `Activity` dell'MVP ha clip/espressione; nessun frame vuoto; cambio attività < 200 ms e senza scatto; 60 fps con 8 personaggi.

### Fase 2 — Scene dynamic engine e 3 set (2–3 settimane + arte)

Task:
1. `SceneLoader` / `SceneRenderer`: layer ordinati, varianti, palette/overlay, parallax leggero, anchor/logical scale 1920×1080, ambient particles; caching e lazy load.
2. Estendere pathfinding e depth sort da manifest; supporto a più stanze/zone, scale, porte/portali; mantenere compatibilità spot/extra.
3. `SceneDirector`: regole set/variante in base a impostazioni, orario, attività dominante; dwell/isteresi; eventi speciali (meeting/error/sync); API eventi per test.
4. Transizioni: fade/crossfade, camera pan/zoom, porta; durata 300–800 ms configurabile; attenzione a reduced motion.
5. Produrre 3 set completi con varianti (giorno/tramonto/notte/pioggia) e prop coerenti.
6. Impostazioni VS Code `scene`, `timeOfDay`, `weather`, `reducedMotion`; comando palette "Scegli scena" e selettore nella UI.
7. Validazione manifest, test unitari SceneDirector e screenshot per set/variante.

Deliverable: 3 set navigabili, cambio scena e varianti funzionanti, impostazioni esposte.
Accettazione: nessuna scena con zone mancanti; cambio set stabile e senza flicker; manifest invalido → fallback sicuro; 60 fps con particelle; test CI.

### Fase 3 — Activity mapping completo e reattività (1–2 settimane)

Task:
1. Completare `src/activity.ts`: tutti i tool/stati Kilo, priorità, urgenza, focus main, meeting, waiting/ask, error, retry/compaction; mapping configurabile (`activity-map.json` con override utente).
2. Eventi contestuali: task completato → `celebrating` + cut-in; errore → `error` cut-in/effetto; meeting → sala/suggest; approvazione → `asking`/wave; idle lungo → variazioni `coffee/phone/reading`.
3. Comportamento gruppo: stanza/spot per attività, evitare sovrapposizioni, aggregazione `×N`, scelta main/focus, priorità meeting; regole per più agenti nella stessa zona.
4. `SceneDirector` integrato: set suggeriti da attività dominante con isteresi; non interrompere meeting/transizioni.
5. Test: tabella di verità eventi→attività (fixture JSON eventi reali del demo), test integrazione con `dev/host.ts` per tutti gli scenari.
6. Demo scenario completo per QA (tutti gli stati, 12 agenti, transizioni).

Deliverable: reattività completa a tutti gli eventi Kilo; scenari QA e test.
Accettazione: ogni evento/attività mappato; nessun “personaggio fermo senza motivo” durante tool attivo; cambio attività fluido; meeting e error visibili entro 1 s.

### Fase 4 — HUD anime, accessibilità, extra (1–2 settimane)

Task:
1. Restyle CSS/HTML: tema chiaro/scuro coerente con VS Code, font, pannelli, animazioni UI sobrie; evitare dipendenze da framework esterni.
2. Scheda personaggio (click) con attività, stato, meeting, ultime azioni; emote/fumetti; quest card/banner milestone; menu scena/tema.
3. Personalizzazione: palette deterministica per agente, preset outfit/avatar picker (se arte lo consente), impostazioni dedicate.
4. Accessibilità: `prefers-reduced-motion`, scala UI, contrasto, focus tastiera dove sensato, i18n IT/EN con stringhe complete.
5. Audio ambientale opzionale (P6): asset con licenza compatibile, toggle impostazioni/UI, volume, off di default, sblocco su gesture, stop quando il pannello è nascosto, rispetto di `reducedMotion` per i suoni non essenziali.
5. Performance: profiling con molti agenti, memoria, throttling quando panel nascosto; fallback qualità bassa; cleanup risorse.
6. Screenshot golden aggiornati e smoke test in VS Code reale (F5 / VSIX).

Deliverable: UI/HUD completo, accessibilità e performance misurate.
Accettazione: Lighthouse-like checklist visuale, reduced motion verificato, testi IT/EN, nessun errore console, 60 fps target.

### Fase 5 — Packaging, migrazione, release (3–5 gg)

Task:
1. Applicare l'identità decisa (P7): publisher/name `prismadigitale.prisma-kiloagents-anime`, display name **Prisma Kilo Agents Anime**, prefisso impostazioni/comandi `prismaKiloAgentsAnime.*`, versione di prodotto, `CREDITS.md`, licenze; valutare pubblicazione Marketplace/Open VSX.
2. Pipeline build VSIX + portable zip + release GitHub (`prismadigitale/prisma-kiloagents-anime`), workflow CI (test, screenshot, build, release su tag).
3. Migrazione impostazioni dal fork `star-ui-kilo-cartoon` (stessi prefissi se si mantiene l'ID; altrimenti guida).
4. Documentazione utente: README, installazione, scenari/asset custom, troubleshooting, changelog.
5. Test di upgrade/installazione pulita, smoke su VS Code; pulizia repo vecchio `Giovanni-Petrella/star-ui-kilo-cartoon` e archivio fork precedente se non più necessario.

Deliverable: release 1.0 (o 0.2 solida) installabile e documentata.
Accettazione: installazione pulita, avvio, connessione Kilo, tutti i test CI verdi, arte con licenze pulite.

---

## 7. Mappatura attività (bozza da completare in Fase 0–3)

| Evento / tool Kilo | Activity | Animazione | Zona tipica | Note |
|---|---|---|---|---|
| `edit`, `write`, `apply_patch` | `coding` | `type` | desk/workstation | prop laptop/monitor |
| `bash`, `terminal` | `terminal` | `type_terminal`/`hack` | desk terminal | effetto schermo |
| `read`, `grep`, `glob`, `lsp` | `searching`/`reading` | `search`/`read_book` | bookshelf/desk | magnete/libro |
| `webfetch`, `websearch` | `browsing` | `read_tablet`/`phone_scroll` | lounge/desk | tablet |
| `task`, `agent`, subagenti | `meeting` | `meeting`/`talk` | sala meeting | riconoscere `meetingID` |
| `think`/reasoning | `thinking` | `think` | ovunque | fumetto “…”, nuvoletta |
| `ask`, `permission`, `waiting` | `asking` | `wave`/`ask` | ovunque | badge `!`, attenzione |
| tool attivo generico | `coding`/`writing` | in base al tool | work | fallback `type` |
| `status=busy` senza tool | `thinking`/`writing` | `think`/`writing` | work | |
| `error` / tool error | `error` | `confused` → `panic` | server/cyber | cut-in/glitch |
| `status=retry` | `retrying` | `meditate_retry` | server | |
| `compacting`/`syncing`/`offline` | `syncing` | `sleep` | bedroom/onsen | frame 0 nascosto |
| inattivo breve | `idle` | `idle_breath`/`look_around` | lounge | |
| inattivo prolungato | `coffee`/`phone`/`reading`/`wander` | clip dedicate | lounge/café | casuale pesato |
| task completato / release | `celebrating` | `cheer` + cut-in | scena corrente | one-shot |
| meeting avviato/finito | `meeting` | meeting clip | sala meeting | camera focus |

---

## 8. Qualità, test, performance, accessibilità

- **Unit test** (node:test, come base): `activity.ts` (tabella eventi→attività, priorità), `SceneDirector` (dwell/isteresi), manifest validation, character manifest, pathfinding esteso.
- **Golden screenshot** con Playwright sul dev preview per: ogni attività, ogni espressione, ogni set/variante, reduced motion, 12 agenti; soglia pixel configurabile; aggiornamento manuale con script.
- **Test asset**: frame non vuoti, dimensioni, ancore, atlas coverage, nessun asset senza licenza.
- **Integrazione**: `dev/host.ts` scenari (poses, debug-idle, meeting, error, sync, time-of-day); smoke con Kilo reale; test VSIX.
- **Performance**: budget fps 60 (fallback 30), memoria webview, tempo di caricamento < 2 s per scena, lazy load, `panel` nascosto → throttling; misurare con script in CI preview.
- **Accessibilità**: reduced motion, contrasto, font scaling, fusi orari/orologio; niente flash > 3 Hz; testi i18n.
- **CI/CD**: workflow GitHub su `prismadigitale/prisma-kiloagents-anime`: typecheck, unit, validate, build, golden screenshot (se headless stabile), release su tag.

---

## 9. Rischi e mitigazioni

| Rischio | Impatto | Mitigazione |
|---|---|---|
| Arte originale non commerciale | Blocca distribuzione pubblica | Fase 0 audit + sostituzione completa; `CREDITS.md` e manifest licenze obbligatori in CI |
| Qualità/budget arte anime | Ritardo o stile incoerente | Rig a parti + palette/outfit; commissione mirata 1 main + 6 guest + 3 set; concept approvati prima della produzione |
| Caos visivo e cambi scena frequenti | UX scarsa | Set multi-zona, Scene Director con dwell/isteresi, priorità main/meeting, impostazioni manuali |
| Performance webview | Lag in VS Code | Atlas, lazy load, risoluzione adattiva, FPS cap, profiling in CI, fallback qualità bassa |
| Divergenza dall'upstream | Difficoltà merge | Motore isolato in `media/engine`, protocollo retrocompatibile, `upstream` remote mantenuto, sync selettivo |
| API Kilo che cambiano | Rotture | Adapter isolato + test contratto su fixture eventi + versione protocollo |
| Scope creep | Ritardo MVP | Fasi con criteri di accettazione, MVP 0–3, funzioni extra in backlog |
| Licenza/crediti dimenticati | Problemi legali | Registro licenze macchina-verificabile, revisione in release |

---

## 10. Punti di decisione (decision log)

Tutti i punti P1–P7 sono stati **chiusi il 2026-12-29**. Le decisioni sono vincolanti per l'implementazione; eventuali modifiche future vanno registrate qui con data e motivazione.

| Punto | Tema | Stato | Decisione |
|---|---|---|---|
| P1 | Stile personaggi | Chiuso (2026-12-29) | Chibi anime 2,5 teste (main ~2,8 teste) |
| P2 | Tecnica animazione | Chiuso (2026-12-29) | Rig a parti + cut-in sprite sheet |
| P3 | Set scene MVP | Chiuso (2026-12-29) | Office Tower + Café/Lounge + Cyber Alley/Neon Night; Rooftop/Onsen in seconda ondata |
| P4 | Tono | Chiuso (2026-12-29) | Cozy slice-of-life + tocchi comici |
| P5 | Destinazione d'uso | Chiuso (2026-12-29) | Pubblico/open source; arte 100% compatibile già in Fase 0 |
| P6 | Audio | Chiuso (2026-12-29) | Audio ambientale opzionale, off di default |
| P7 | Brand/packaging | Chiuso (2026-12-29) | Nuovo prodotto/ID `prismadigitale.prisma-kiloagents-anime`, nome Prisma Kilo Agents Anime |

### P1 — Stile dei personaggi
- **Opzioni**:
  - A. **Chibi anime 2,5 teste** (raccomandata): leggibilità nel diorama, coerenza col cast attuale, animazioni più facili.
  - B. Anime 4–5 teste: più dettaglio, scala personaggi maggiore, più arte per ogni frame.
- **Impatto**: definisce il character sheet di Fase 1 e il layout delle scene.
- **Raccomandazione**: A per MVP (main leggermente più alto, ~2,8 teste), eventuale opzione B in futuro come pack.
- **Decisione (2026-12-29)**: **A — Chibi anime 2,5 teste** (main leggermente più alto, ~2,8 teste). Scelta su consiglio del team; nessuna alternativa 4–5 teste per l'MVP.
- **Stato**: **Chiuso**.

### P2 — Tecnica di animazione
- **Opzioni**:
  - A. **Rig a parti + cut-in sprite sheet** (raccomandata): ampia libreria di animazioni/espressioni con meno arte, outfit/palette; richiede motore timeline.
  - B. Solo sprite sheet frame-by-frame: pipeline più semplice, più frame da disegnare, meno combinazioni.
  - C. Ibrida con runtime esterno (Spine/Rive/Live2D): potenza, ma dipendenze/licenze/formato e integrazione Phaser più pesanti.
- **Raccomandazione**: A; supporto nativo a sheet per clip complesse.
- **Decisione (2026-12-29)**: **A — Rig a parti + cut-in sprite sheet**, con supporto nativo anche a sprite sheet per azioni complesse.
- **Stato**: **Chiuso**.

### P3 — Set di scene per l'MVP
- **Opzioni**: scegliere 3 tra Office Tower, Café/Lounge, Cyber Alley/Server Room, Rooftop/Campus, Onsen House/Bedroom.
- **Raccomandazione**: Office Tower + Café/Lounge + un terzo set; Rooftop e Onsen in seconda ondata.
- **Decisione (2026-12-29)**: **Office Tower + Café/Lounge + Cyber Alley/Neon Night**. Ogni set contiene tutte le zone/stati (lavoro, pausa, errore, syncing/notte) con varianti giorno/notte/meteo. Onsen House e Rooftop/Campus restano in seconda ondata.
- **Stato**: **Chiuso**.

### P4 — Tono generale
- **Opzioni**:
  - A. **Cozy / slice-of-life** (raccomandato): atmosfera rilassata, errori buffi ma non drammatici.
  - B. Comico/energico: cut-in esagerati, gag frequenti.
  - C. Serio/tech: cyber, neon, poche emozioni.
- **Raccomandazione**: A con punte di B su errori e celebrazioni.
- **Decisione (2026-12-29)**: **A — Cozy slice-of-life con tocchi comici** (gag leggere su errori/panico, celebrazioni allegre).
- **Stato**: **Chiuso**.

### P5 — Destinazione d'uso
- **Opzioni**:
  - A. Uso personale/team privato: si può riusare parte dell'arte attuale non commerciale in attesa di sostituzione.
  - B. **Prodotto pubblico/open source** (raccomandato per il nuovo repo): richiede 100% arte originale/CC0 compatibile, budget arte e controlli licenza già in Fase 0.
- **Impatto**: decide se Fase 0 è bloccante sulla rimozione arte non commerciale e il budget artistico.
- **Decisione (2026-12-29)**: **B — Pubblico / open source**. Il repository `prisma-kiloagents-anime` resta pubblico; licenze ammesse: originali nostri, CC0, CC-BY con attribuzione, MIT/BSD/OFL per codice/font; nessuna licenza NC/ND. L'arte originale Star-Office-UI (non commerciale) va rimossa/sostituita già in Fase 0; `CREDITS.md`, manifest licenze e controllo in CI sono obbligatori.
- **Stato**: **Chiuso**.

### P6 — Audio
- **Opzioni**:
  - A. Nessun audio: VS Code/webview, meno complessità e accessibilità.
  - B. **Audio ambientale opzionale off di default**: pioggia, caffè, notifiche soft, con toggle e volume.
- **Decisione (2026-12-29)**: **B — Audio ambientale opzionale**, disattivato di default. In Fase 4: asset audio con licenza compatibile (CC0/CC-BY), gestione autoplay/gesture, toggle nelle impostazioni e nella UI, volume, rispetto di `reducedMotion` per i suoni non essenziali, nessuna riproduzione a pannello nascosto.
- **Stato**: **Chiuso**.

### P7 — Brand, identità e packaging
- **Opzioni**:
  - A. **Nuovo prodotto indipendente** in `prisma-kiloagents-anime` con nuovo ID estensione, nome/logo propri; import della base come "based on Star UI for Kilo" nei crediti (raccomandata).
  - B. Continuare l'estensione `desanterre.star-ui-kilo` con un fork (ID invariato): continuità impostazioni, ma confusione sul marketplace e dipendenza dall'upstream.
  - C. Mantenere doppio binario: fork sperimentale `star-ui-kilo-cartoon` + nuovo prodotto in `prisma-kiloagents-anime`.
- **Decisione (2026-12-29)**: **A — nuovo prodotto indipendente**. ID estensione `prismadigitale.prisma-kiloagents-anime`, nome visualizzato **Prisma Kilo Agents Anime**, namespace impostazioni/comandi `prismaKiloAgentsAnime.*`; la base v0.1.7 viene importata con crediti a Star UI for Kilo (`desanterre/star-ui-kilo`) e al fork `prismadigitale/star-ui-kilo-cartoon`. Il fork precedente resta come riferimento storico. Pubblicazione Marketplace/Open VSX valutata in Fase 5 dopo pulizia licenze. Formato release: VSIX + portable zip + release GitHub.

---

## 11. Criteri di "pronto" per l'MVP

- Decisioni P1–P7 chiuse e documentate in questo file (fatte salvo modifiche registrate nel decision log).
- Tutti gli eventi/stati Kilo dell'MVP hanno un'attività e un'animazione visibile; nessun agente invisibile o fermo senza motivo.
- Almeno 3 set completi con varianti giorno/notte e transizioni fluide.
- Asset 100% con licenza registrata; nessun residuo non commerciale (se opzione pubblico).
- Test unitari + golden screenshot verdi in CI; build VSIX installabile; guida utente e credits.
- 60 fps con 8–12 agenti; reduced motion funzionante; IT/EN completi.

---

## 12. Prossimi passi

1. Punti P1–P7: **chiusi** il 2026-12-29 (sezione 10).
2. Aprire la nuova sessione con workspace `/home/flinx/www/prisma-kiloagents-anime`.
3. Iniziare dalla **Fase 0** di questo piano:
   - importare la base v0.1.7 da `prismadigitale/star-ui-kilo-cartoon` nel nuovo repo `prismadigitale/prisma-kiloagents-anime` (preferibilmente mantenendo la storia git e aggiungendo il commit con questo piano e l'identità P7);
   - CI, audit licenze con rimozione arte non commerciale, manifest v1, activity model;
   - quindi Fase 1 (rig anime + cut-in) e Fase 2 (3 set: Office Tower, Café/Lounge, Cyber Alley/Neon Night).

---

## Addendum 2026-12-31 — Revisione direzione artistica (supera P1 e la pipeline vettoriale)

Dopo la revisione dei prototipi della Fase 1/2, la direzione artistica «chibi 2,5 teste + arte
vettoriale generata da codice» è stata **abbandonata**: non soddisfaceva il requisito di
personaggi in età da lavoro e disegno anime giapponese definito.

Nuove specifiche vincolanti (già applicate in Fase 2):

- **Personaggi**: adulti in età da lavoro, stile anime giapponese definito. Cast MVP: 7 VN
  sprite da risorse gratuite **cy2026** (Free Anime VN Sampler + demo Modern City Cast):
  Nova (main, F), Kaito (M), Mio (F), Vittorio (M), Shun (M), Lucien (M), Haruka (F).
  Espressioni mappate sulle 22 Activity con `expressionMap`; cut-in sheet 4 frame per il main.
  Licenza `LicenseRef-cy2026` (uso commerciale, edit/recolor ok; vietata redistribuzione raw/
  come pack; AI-generated SDXL) — crediti in `CREDITS.md` e `assets-licenses.json`.
- **Ambienti**: sfondi anime **AniBG** 1920×1080 (Office Tower BG-331, Café/Lounge BG-005;
  Cyber Alley BG-348 rimossa su revisione del 2026-12-31 perché non coerente col concetto)
  con varianti day/sunset/night; `rain`/`snow`/`sakura` tramite overlay
  originali + particelle. Licenza `LicenseRef-AniBG` (uso commerciale, edit/crop ok, nessuna
  attribuzione richiesta; vietato rivendere/cedere le immagini da sole o come pack; AI-generated).
- **Lavoro e riposo**: i personaggi sono **seduti dietro scrivanie/tavoli mascherati** in primo
  piano (`workstations` + `table.webp`); laptop/tazza/zzz sono mostrati solo sulle postazioni
  occupate. Niente più sprite tagliati sopra un divano: pausa caffè/relax e sonno avvengono al
  tavolo con tazza/zzz; il main è ancorato a `hero.states` per stato.
- **Animazione**: `VnSpriteCharacter` (crossfade espressioni, micro-respiro/sway, transizioni
  dissolve, `reducedMotion`, cut-in sheet one-shot); `AnimationController` condiviso (debounce,
  priorità, one-shot, fallback) e rig engine mantenuto come doppio binario/test. I guest non
  camminano più come cutout: cambio zona con dissolvenza; scelta posti che massimizza la distanza
  dagli altri attori (incluso il main) e slot personaggio unici finché disponibili.
- **Motore scene**: `SceneLoader/Renderer/Director` restano quelli di Fase 2, estesi con
  `variant.background` (crossfade background), `workstations`/prop e derivazione coordinate
  render; restano dwell 8 s/isteresi, eventi speciali, varianti ora/meteo, fallback sicuro,
  lazy load, particelle, reduced motion.
- **Licenze/repo**: nessun asset non ridistribuibile (`npm run validate:release` passa); i
  termini AniBG/cy2026 sono registrati per file in `assets-licenses.json` e `CREDITS.md`; i file
  originali dei pack non sono nel repo (solo derivati WebP ottimizzati). Disclosure AI inclusa.
- **Test**: manifest scena v2/workstation, personaggi v3 `vn-sprite`, validatori aggiornati,
  `VnSpriteCharacter`/controller/griglia VN, gallery e 15 golden screenshot (3 cast + 12
  set×variante).

Restano validi gli altri punti del piano (Fasi 3–5, P2–P7), salvo P1 (chibi) qui superato.
