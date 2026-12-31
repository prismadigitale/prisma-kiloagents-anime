# Free art sources (AniBG + cy2026)

The anime backgrounds and VN character sprites come from free, commercially usable packs.
Raw packs are **not committed** (licenses forbid handing out raw assets as a pack). Only
optimized WebP derivatives and manifest data are stored in `media/`.

## Sources and licenses

| Use | Source | License | Notes |
| --- | --- | --- | --- |
| Office Tower background | AniBG **BG-331** High-Rise Meeting Room — <https://anibg.com/backgrounds/office/high-rise-meeting-room> (day/sunset/night 1920×1080) | [AniBG license](https://anibg.com/license.md) | commercial use OK, no attribution required, edits allowed; no resale as pack; AI-generated |
| Café / Lounge background | AniBG **BG-005** Corner Café — <https://anibg.com/backgrounds/cafe/corner-cafe> (day/sunset/night) | as above | used as backdrop, warm tint on table mask |
| Cyber Alley background | AniBG **BG-348** Cel-Shaded Cyber Alley — <https://anibg.com/backgrounds/cyberpunk-alley/cel-shaded-cyber-alley> (day/sunset/night) | as above | table overlay tinted neon blue |
| Table mask + props | AniBG **BG-331** conference table; **BG-374** executive office laptop; **BG-407** office break lounge mug | as above | crops/masks/tints; hidden lower bodies of VN sprites |
| Characters | cy2026 **Free Anime VN Sampler** <https://cy2026.itch.io/free-anime-vn-sampler> (Nova, Mio, Vittorio, Shun, Lucien) and **Modern City Cast** free demos <https://cy2026.itch.io/modern-city-cast> (Kaito, Haruka casual) | cy2026 pack LICENSE.txt: commercial use, edit/recolour/crop allowed; no raw redistribution / no resale as pack / no AI training; AI-generated (SDXL) | sprites 1664×2432 PNG → 900 px-high WebP derivatives |

Exact per-file records are in `assets-licenses.json` (`LicenseRef-AniBG`, `LicenseRef-cy2026`)
and `CREDITS.md`.

## Rebuilding the assets

1. Download the raw sources outside git into `/tmp/kilo/free-assets` (or set `FREE_ASSETS_DIR`):

```bash
mkdir -p /tmp/kilo/free-assets
cd /tmp/kilo/free-assets
# cy2026 packs (itch.io download buttons; demo zips)
#   Free_Anime_VN_Sampler_v1.2.zip        – https://cy2026.itch.io/free-anime-vn-sampler
#   Modern_City_Cast_Demo_v1.1.zip        – https://cy2026.itch.io/modern-city-cast (Vol.1 demo)
#   Modern_City_Cast_Vol.2_Demo_v1.0.zip  – https://cy2026.itch.io/modern-city-cast (Vol.2 demo)
unzip -q cy-sampler.zip && mv Free_Anime_VN_Sampler_v1.2 sampler
unzip -q cy-mc-demo1.zip -d mc1
unzip -q cy-mc-demo2.zip -d mc2
# AniBG 1920×1080 backgrounds
for spec in "331 media-office-tower" "005 media-cafe-lounge" "348 media-cyber-alley" "374 media-laptop-desk" "407 media-mug"; do
  set -- $spec; mkdir -p "$2"; for v in day sunset night; do
    curl -L -s -o "$2/$v.jpg" "https://anibg.com/i/s/bg-$1/$v-1920.jpg"; done; done
```

2. Run `npm run assets` (`node scripts/build-free-assets.mjs`). It regenerates:
   - `media/assets/scenes/<id>/{day,sunset,night}.webp`, `overlay-*.webp`, `table.webp`
   - `media/assets/characters/<id>/*.webp` (+ `hero/cutin_task_complete.png`)
   - `media/assets/props/{laptop,laptop-error,mug,zzz}.webp`
   - `media/scenes/*.json` and `media/characters/*.json`

3. Also regenerate weather overlays from `scripts/lib/scene-art.mjs` (called by the same script).
4. Update `assets-licenses.json` if new files are added.
