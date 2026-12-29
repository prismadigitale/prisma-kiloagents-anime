# Credits & Asset Provenance

Prisma Kilo Agents Anime is built on the work of the Star UI for Kilo and Star-Office-UI
communities. The authoritative per-file license registry is `assets-licenses.json`.

## Project lineage

| Project | Author | License | Use in this repository |
| --- | --- | --- | --- |
| [Star-Office-UI](https://github.com/ringhyacinth/Star-Office-UI) | Ring Hyacinth & Simon Lee | MIT (code); art non-commercial | Original office scene layout, gameplay logic and room art (art pending replacement) |
| [Star UI for Kilo](https://github.com/desanterre/star-ui-kilo) v0.1.7 | desanterre | MIT (code) | Base imported in Phase 0: VS Code extension, plugin, chat, meetings, dev preview |
| `prismadigitale/star-ui-kilo-cartoon` | Prisma Digitale / fork | MIT (code) | Fork used as the source snapshot for the import |

## Art (CC0 1.0)

| Assets | Source | Author |
| --- | --- | --- |
| `media/assets/star-idle-v5.png`, `star-working-spritesheet-grid.webp`, `error-bug-spritesheet-grid.webp`, `sync-animation-v3-grid.webp` | Chibi Swordman (CC0), stored in `art-sources/chibi_swordman/`, processed by `tools/generate_assets.py` | sonild (OpenGameArt) |
| `media/assets/guest_anim_1.webp` … `guest_anim_6.webp` | Kenney Toon Characters 1 (CC0), stored in `art-sources/kenney/`, processed by `tools/generate_assets.py` | Kenney (kenney.nl) |

The CC0 sources include their own license files in `art-sources/kenney/License.txt`; the Chibi
Swordman source package is kept under `art-sources/chibi_swordman/`.

Correction to the previous notice: Star UI for Kilo v0.1.7 `LICENSE` credited LimeZu for the
guest sprites, but the committed `guest_anim_*.webp` files were regenerated from **Kenney Toon
Characters 1** (verified pixel-for-pixel against `art-sources/kenney`). They are CC0.

## Fonts and runtime

| Component | Author | License |
| --- | --- | --- |
| Ark Pixel Font 12px proportional Latin (`media/fonts/ark-pixel-12px-proportional-latin.ttf.woff2`) | TakWolf | SIL Open Font License 1.1 (`media/fonts/OFL.txt`) |
| Phaser 3.80.1 (`media/vendor/phaser-3.80.1.min.js`) | Photon Storm Ltd. | MIT |

## Inline pixel props

The pixel props drawn in code (`ART` and `PALETTE` in `media/guests.js`) were authored in
Star UI for Kilo and are covered by the repository's MIT code license. They are marked for
replacement in `assets-licenses.json` as part of the anime art refresh (Phase 1).

## Pending replacement — non-commercial Star-Office-UI art

The following files come from Star-Office-UI and are licensed for **non-commercial learning,
demonstration and idea sharing only**. They are present during the Phase 0/1 migration only and
must be replaced before any public release:

- `media/assets/cats-spritesheet.webp`, `coffee-machine-shadow-v1.png`,
  `coffee-machine-v3-grid.webp`, `desk-v3.webp`, `flowers-bloom-v2.webp`, `lodge_bg.webp`,
  `memo-bg.webp`, `office_bg.webp`, `plants-spritesheet.webp`, `posters-spritesheet.webp`,
  `serverroom-spritesheet.webp`, `sofa-idle-v3.png`, `sofa-shadow-v1.png`
- `images/screenshot-meeting.png`, `images/screenshot-office.png`, `images/screenshot-profile.png`

They are flagged `"redistributable": false` in `assets-licenses.json`; `npm run validate:release`
fails while they remain. Replace them with original/CC0/CC-BY-compatible art (see
`docs/PIANO_DI_SVILUPPO.md`, Phase 1) and update this file and `assets-licenses.json`.

## Branding assets

`images/icon.png` and `images/panel-icon.svg` were created for Star UI for Kilo (MIT) and are
scheduled for a branding refresh with the product identity in Phase 5 (decision P7).

"Kilo" and "Kilo Code" are trademarks of their respective owners. This project is not affiliated
with or endorsed by Kilo Code or Star-Office-UI.
