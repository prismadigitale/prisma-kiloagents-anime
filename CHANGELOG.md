# Changelog

## 0.4.0-dev

- Phase 2 — dynamic scene engine and art-direction rework with free anime resources:
  - 2 scene sets built on **AniBG** free anime backgrounds (Office Tower BG-331, Café / Lounge
    BG-005) with day/sunset/night variants, project overlays/particles for rain/snow/sakura and
    foreground table masks/props (laptop, error laptop, mug, zzz); Cyber Alley was later removed
    on review (it did not fit the office concept);
  - **cy2026** free VN sprite cast of 7 adults (3 F / 4 M): Nova (hero) + Kaito, Mio, Vittorio,
    Shun, Lucien, Haruka; expressions mapped to the 22 Activities; hero 4-frame cut-in sheet;
  - new `VnSpriteCharacter` runtime (expression crossfade, gentle breathing/sway, dissolve
    transitions, reduced motion, cut-in sheet one-shot); kept rig `computePose`/`AnimationController`
    as double-rail/test model;
  - scene engine: `SceneLoader`/`deriveRender` with workstations, `SceneRenderer` variant
    background crossfade + overlay + particles + lazy cache, `SceneDirector` dwell/hysteresis,
    events, time/weather rules; those work behind masked tables with props shown only on
    occupied spots; guests no longer walk as cut-outs and no longer appear cut above a sofa;
  - VS Code settings `scene`, `timeOfDay`, `weather`, `reducedMotion`, deprecated `room`;
    palette command “Scegli scena”; control bar scene picker;
  - schemas/validators updated (scene v2 backgrounds/workstations, character v3 VN sprite,
    non-empty frame checks), 97 unit tests, galleries + 15 golden screenshots (12 scenes + 3
    cast/expression/cut-in), license registry with `LicenseRef-AniBG` and `LicenseRef-cy2026`
    and AI-generated disclosure; old vector rig/scene assets removed; strict release gate passes;
  - docs: rewritten `docs/SCENES.md`, `docs/CHARACTERS.md`, `CREDITS.md`, `LICENSE`, README and
    `art-sources/FREE_ASSETS.md`; artistic addendum in the development plan.

## 0.3.0-dev

- Phase 1 — anime character engine and original MVP art:
  - original anime chibi cast (hero Hikari + 6 developer guests, male/female) with 7 expressions,
    automatic blink, developer outfits/accessories; part-based rig (SVG sources, 2x atlases);
  - `CharacterFactory` / `RigCharacter` / `AnimationController` (rig timeline clips + cut-in
    sprite sheets, debounce/priority, one-shot, locomotion, prop sockets, expression fallback);
  - 22 Activities mapped to clips/expressions/props, shared clip library (locomotion, base,
    work, social, negative, cut-in) and hero cut-in sheet `cutin_task_complete`;
  - original vector prop set (laptop, terminal, tablet, phone, book, magnifier, mug, gear,
    thought, spark, drop, question, zzz, clipboard) replacing the inline pixel ART/PALETTE;
  - character manifest v2 + updated JSON Schema/validators (empty atlas frames, parts/groups,
    sockets, clips, activity coverage, sheet frames);
  - deterministic rig gallery + Playwright golden screenshots (`npm run golden`) in CI;
  - removed Phase 0 CC0/pixel placeholder sprites, sources and inline pixel props;
  - `docs/CHARACTERS.md` rig/cast documentation.

## 0.2.0-dev

- Phase 0 bootstrap of **Prisma Kilo Agents Anime**, based on Star UI for Kilo 0.1.7:
  scene and character manifests v1 (`media/scenes/office-v1.json`, `media/characters/*.json`),
  JSON Schema validators (`validate-scenes`, `validate-assets`) with empty-frame and reachability
  checks, initial `activity` model exposed in snapshots alongside `state`, asset license registry
  (`assets-licenses.json`) and new project docs (`README`, `LICENSE`, `CREDITS`).

## 0.1.5

- Agents walk around walls and furniture, and go to the room that matches what they do: office when working, lounge when idle, server room on errors, bedroom during retries and compaction.
- New animations for every state: laptop, terminal and gear, thought bubble, magnifying glass, book, coffee, beanbag, stretching, question marks, sleeping on a futon. Characters face the right way and pass behind furniture.
- Team briefing: at every turn, each agent is told its role, its teammates and their roles, and the cross-repository experts.
- Profiles for the team and for each agent: custom context, linked folders (readable without asking, summed up in the briefing) and memory. New `remember` tool for agents to save lasting notes. *Preview the briefing* in the office.
- Finished meetings move to *Past meetings*, where they can still be read.
- The office fits its panel without page scroll; panels become tabs in narrow views.
- The demo is only offered while Kilo Code is not connected.

## 0.1.4

- Office chat: click a character to open its conversation in a side panel, with messages, reasoning and tool calls, updated live; send it a message in its current conversation or a new one. Replaces the prompt dialog.
- Meetings: agents working in the same conversation tree (a lead and the sub-agents it started) gather around the lead's desk, with a *Meeting* marker. The meeting thread shows the briefs sent to each agent and their work; a message sent to a meeting goes to the lead, optionally after stopping the whole team.
- Stop buttons for one agent (with the sub-agents it started), a meeting, or everyone.
- Calmer office: slower walking, idle agents stay at quiet spots (coffee table, bookshelf, armchair) and move now and then; agents jump to their spot when the office becomes visible again.
- *Create a Virtual Team of Agents*: presets (*Software team*, *Kubernetes & Go*), rewritten role prompts with a shared report format, and new roles: k8s-architect, go-developer, go-tester, sre, security-reviewer. The manager must delegate with the `task` tool.
- Kilo plugin: `abort` and `messages` commands. Conversation text is only read while a chat or meeting is open in the office.
- README: English only.

## 0.1.3

- Prompts sent from the office use the same model as Kilo Code: the model picked for the agent, else the last model picked, else `model` from the Kilo config, else Kilo Code's default-model settings. Agents with their own `model` and continued conversations keep theirs. Also applies to `ask_teammate`.
- *Create a Virtual Team of Agents*: new `manager` (primary agent that dispatches work to the other agents) and `ux-designer` roles. Selected by default: manager, architect, ux-designer, developer, tester.

## 0.1.2

- README: what *Connect* and *Disconnect* change in the Kilo config folder, proxy handling, the ★ view.

## 0.1.1

- Kilo plugin: requests to the Star UI bridge use `node:http`; `127.0.0.1`, `localhost` and `::1` are added to `NO_PROXY` in the Kilo process.
- Kilo plugin: `ask_teammate` declares its arguments as JSON Schema and no longer imports `@kilocode/plugin`.
- *Connect to Kilo Code*: when Star UI's plugin is the only plugin in the Kilo config folder and `@kilocode/plugin` is not installed, records `@kilocode/plugin` in `package.json` and `package-lock.json` and creates `node_modules/`. Kilo then skips its `npm install @kilocode/plugin` step.
- ★ Star Office view in the activity bar; the office opens on first activation.
- Warning when Kilo Code is older than 7.
- Tested with Kilo Code 7.6.2 and 7.7.9.

## 0.1.0

First release: the Star-Office-UI pixel office, rebuilt as a VS Code extension for Kilo Code.

- Kilo plugin (`~/.config/kilo/plugin/star-ui-kilo.js`) that forwards a summary of Kilo Code activity to a local bridge, installed with *Connect to Kilo Code*.
- One character per Kilo agent: built-in agents, sub-agents, custom agents and cross-repo teammates, with live states (desk, bug corner, sync corner, lounge) and "needs you" alerts.
- Click a character to prompt it in Kilo Code, in a new or the current conversation; open its conversation in Kilo Code.
- *Create a Virtual Team of Agents*: ready-made Kilo agents (architect, developer, reviewer, tester, docs, devops).
- Cross-repository teammates (`~/.star-ui-kilo/team.json`) and the `ask_teammate` tool.
- Activity log, team list, Kilo link panel, status bar item, demo mode, English and French UI, "office" and "lodge" rooms.
