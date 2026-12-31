// Free art sources (AniBG + cy2026) and generation recipe.
// Raw packs live outside git (/tmp/kilo/free-assets). Only optimized derivatives are committed.
export const SRC = process.env.FREE_ASSETS_DIR || "/tmp/kilo/free-assets"

export const SCENES = [
  {
    id: "office-tower",
    title: { en: "Office Tower", it: "Torre uffici" },
    bg: "BG-331",
    bgDir: `${SRC}/media-office-tower`,
    table: { type: "meeting", depth: 2450 },
  },
  {
    id: "cafe-lounge",
    title: { en: "Café / Lounge", it: "Café / Lounge" },
    bg: "BG-005",
    bgDir: `${SRC}/media-cafe-lounge`,
    table: { type: "cafe", depth: 2450 },
  },
  {
    id: "cyber-alley",
    title: { en: "Cyber Alley", it: "Cyber Alley" },
    bg: "BG-348",
    bgDir: `${SRC}/media-cyber-alley`,
    table: { type: "neon", depth: 2450 },
  },
]

export const PROPS = {
  laptop: { file: `${SRC}/media-laptop-desk/day.jpg`, license: "AniBG" },
  mug: { file: `${SRC}/media-mug/day.jpg`, license: "AniBG" },
}

export const CAST = [
  { id: "hero", role: "hero", name: "Nova", gender: "female", displayName: "Nova — main creative developer", dir: `${SRC}/sampler/characters/03_Nova`, cutin: true },
  { id: "guest-1", role: "guest", slot: 1, name: "Kaito", gender: "male", displayName: "Kaito — frontend developer", dir: `${SRC}/mc1/Modern_City_Cast_Demo_v1.1/sprites/01_Kaito` },
  { id: "guest-2", role: "guest", slot: 2, name: "Mio", gender: "female", displayName: "Mio — UI/UX designer", dir: `${SRC}/sampler/characters/01_Mio` },
  { id: "guest-3", role: "guest", slot: 3, name: "Vittorio", gender: "male", displayName: "Vittorio — tech lead", dir: `${SRC}/sampler/characters/05_Vittorio` },
  { id: "guest-4", role: "guest", slot: 4, name: "Shun", gender: "male", displayName: "Shun — junior developer", dir: `${SRC}/sampler/characters/04_Shun` },
  { id: "guest-5", role: "guest", slot: 5, name: "Lucien", gender: "male", displayName: "Lucien — security & creative", dir: `${SRC}/sampler/characters/02_Lucien` },
  { id: "guest-6", role: "guest", slot: 6, name: "Haruka", gender: "female", displayName: "Haruka — QA & docs", dir: `${SRC}/mc2/Modern_City_Cast_Vol.2_Demo_v1.0/sprites/02_Haruka` },
]

export const EXPRESSION_MAP = {
  neutral: "neutral",
  focused: "neutral",
  happy: "happy",
  tired: "sad",
  confused: "surprised",
  panic: "surprised",
  sleepy: "sad",
}

export const FRAME_KEYS = ["neutral", "happy", "sad", "surprised", "angry", "embarrassed"]

export const LICENSES = {
  anibg: {
    id: "LicenseRef-AniBG",
    title: "AniBG Free Anime Backgrounds License",
    url: "https://anibg.com/license.md",
    notes: "Free personal/commercial use, edit/crop/repaint allowed, no attribution required. Not allowed: selling or giving away the images on their own or as a pack, building a competing image library, claiming you painted them, using them to train image models. AI-generated.",
  },
  cy2026: {
    id: "LicenseRef-cy2026",
    title: "cy2026 Free VN Sampler / Modern City Cast demo license",
    url: "https://cy2026.itch.io/free-anime-vn-sampler",
    notes: "Personal/commercial use, edit/recolour/combine/rename allowed. Do not resell/share/redistribute assets as-is or in another asset pack/raw library; do not upload raw files separately from the project; no AI training; no claiming original sprites as own artwork. AI-generated (SDXL), curated by cy2026.",
  },
}
