// Original vector scene art for Prisma Kilo Agents Anime (Phase 2).
// Three sets (office-tower, cafe-lounge, cyber-alley), each split into ordered layers
// (backdrop / room / foreground) plus one overlay image per variant (day/sunset/night/rain/snow/sakura).
// Everything is authored here as SVG and rendered to WebP by scripts/build-assets.mjs.
export const SCENE_IDS = ["office-tower", "cafe-lounge", "cyber-alley"]
export const VARIANTS = ["day", "sunset", "night", "rain", "snow", "sakura"]

const W = 1920
const H = 1080
const FLOOR_Y = 600

function svgDoc(body, defs = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>${body}</svg>`
}
const R = (x, y, w, h, rx, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`
const C = (cx, cy, r, fill, extra = "") => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`
const E = (cx, cy, rx, ry, fill, extra = "") => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`
const P = (d, fill, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`
const L = (x1, y1, x2, y2, stroke, sw, extra = "") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" ${extra}/>`
const G = (transform, body) => `<g transform="${transform}">${body}</g>`
const T = (x, y, text, size, fill, extra = "") =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="DejaVu Sans, Verdana, sans-serif" font-weight="800" font-size="${size}" fill="${fill}" ${extra}>${text}</text>`

function windowsDef(id, a, b) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`
}

function plant(x, y, s, leaf = "#4fae7f", leaf2 = "#358961", pot = "#d98f6a", outline = "#4b3b4a") {
  return G(
    `translate(${x} ${y}) scale(${s})`,
    `
    ${P("M -34 0 L 34 0 L 26 46 L -26 46 Z", pot, `stroke="${outline}" stroke-width="5" stroke-linejoin="round"`)}
    ${R(-38, -8, 76, 14, 7, pot, `stroke="${outline}" stroke-width="5"`)}
    ${P("M 0 0 C -8 -40 -26 -70 -46 -92", "none", `stroke="${leaf2}" stroke-width="8" stroke-linecap="round"`)}
    ${P("M 0 0 C 2 -46 14 -82 34 -104", "none", `stroke="${leaf2}" stroke-width="8" stroke-linecap="round"`)}
    ${E(-46, -92, 26, 16, leaf, `transform="rotate(-38 -46 -92)" stroke="${outline}" stroke-width="4"`)}
    ${E(-24, -66, 24, 15, leaf2, `transform="rotate(-58 -24 -66)" stroke="${outline}" stroke-width="4"`)}
    ${E(34, -104, 26, 16, leaf, `transform="rotate(34 34 -104)" stroke="${outline}" stroke-width="4"`)}
    ${E(40, -68, 24, 15, leaf2, `transform="rotate(62 40 -68)" stroke="${outline}" stroke-width="4"`)}
    ${E(-4, -112, 18, 26, leaf, `stroke="${outline}" stroke-width="4"`)}
    ${L(-24, 20, 0, 36, leaf2, 4)}
    ${L(22, 16, 0, 36, leaf2, 4)}
  `,
  )
}

function monitor(x, y, w, h, accent, screen = "#16324a", frame = "#2b3247", outline = "#3a3045") {
  const sx = x + w / 2
  return `
    ${R(x, y, w, h, 10, frame, `stroke="${outline}" stroke-width="5"`)}
    ${R(x + 10, y + 10, w - 20, h - 20, 6, screen)}
    ${R(x + 20, y + h * 0.28, w * 0.42, 7, 3.5, accent)}
    ${R(x + 20, y + h * 0.48, w * 0.62, 7, 3.5, "#cfe8ff", `opacity="0.85"`)}
    ${R(x + 20, y + h * 0.68, w * 0.32, 7, 3.5, accent, `opacity="0.8"`)}
    ${R(x + w - 34, y + h * 0.25, 16, 16, 4, "#ffd166", `opacity="0.9"`)}
    ${R(sx - 12, y + h, 24, 22, 4, frame, `stroke="${outline}" stroke-width="4"`)}
    ${R(sx - 40, y + h + 18, 80, 12, 6, frame, `stroke="${outline}" stroke-width="4"`)}
  `
}

function chairBack(x, y, w, h, color, outline) {
  return `
    ${R(x, y, w, h, 18, color, `stroke="${outline}" stroke-width="5"`)}
    ${R(x + w * 0.16, y + h * 0.14, w * 0.68, h * 0.55, 12, "#ffffff", `opacity="0.14"`)}
  `
}

function mug(x, y, color, outline, steam = false) {
  return `
    ${E(x + 22, y + 30, 26, 7, "#000000", `opacity="0.12"`)}
    ${R(x, y, 44, 34, 8, color, `stroke="${outline}" stroke-width="4"`)}
    ${P(`M ${x + 40} ${y + 8} Q ${x + 60} ${y + 8} ${x + 58} ${y + 22} Q ${x + 56} ${y + 32} ${x + 40} ${y + 28}`, "none", `stroke="${outline}" stroke-width="5"`)}
    ${E(x + 22, y + 3, 22, 7, "#8a5a3a", `stroke="${outline}" stroke-width="3"`)}
    ${steam ? P(`M ${x + 12} ${y - 10} Q ${x + 4} ${y - 22} ${x + 14} ${y - 32} M ${x + 28} ${y - 10} Q ${x + 20} ${y - 24} ${x + 30} ${y - 34}`, "none", `stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.6"`) : ""}
  `
}

function plantVine(x, y, len, color, outline) {
  let s = `<path d="M ${x} ${y} C ${x - 40} ${y + len * 0.35} ${x + 50} ${y + len * 0.65} ${x - 10} ${y + len}" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round"/>`
  for (let i = 1; i <= 5; i++) {
    const yy = y + (len * i) / 5.6
    const xx = x + Math.sin(i * 1.7) * 30
    s += E(xx + (i % 2 ? 22 : -22), yy, 26, 13, color, `transform="rotate(${i % 2 ? 30 : -30} ${xx} ${yy})" stroke="${outline}" stroke-width="3"`)
  }
  return s
}

// =====================================================================================
// 1. OFFICE TOWER
// =====================================================================================
function officeTower() {
  const OL = "#4b3b4a"
  const wallA = "#fbf0dd"
  const wallB = "#f0dfc2"
  const wood = "#d9ae74"
  const woodD = "#b9844e"
  let defs = `
    ${windowsDef("otWall", "#fdf3e2", "#eedcbc")}
    ${windowsDef("otSky", "#7cc6f7", "#e4f7ff")}
    ${windowsDef("otFloor", "#e6c592", "#c99a5f")}
    <pattern id="otPlanks" width="240" height="64" patternUnits="userSpaceOnUse">
      <rect width="240" height="64" fill="none"/>
      <line x1="0" y1="62" x2="240" y2="62" stroke="#a97945" stroke-width="3" opacity="0.45"/>
      <line x1="120" y1="0" x2="120" y2="62" stroke="#a97945" stroke-width="2" opacity="0.3"/>
    </pattern>
  `
  // ---------- backdrop ----------
  const city = `
    ${R(190, 320, 70, 110, 2, "#8fa9c7")}${R(275, 280, 90, 150, 2, "#7894b5")}${R(385, 330, 60, 100, 2, "#9bb5d1")}
    ${R(470, 300, 80, 130, 2, "#829ebf")}${R(565, 270, 70, 160, 2, "#7190b2")}${R(650, 340, 60, 90, 2, "#97b1cc")}
    ${R(820, 310, 80, 90, 2, "#8aa5c4")}${R(915, 270, 70, 130, 2, "#7692b3")}${R(1010, 330, 80, 70, 2, "#94aecb")}${R(1100, 290, 60, 110, 2, "#7f9cbd")}
  `
  const window1 = `
    ${R(120, 80, 620, 390, 20, "#9c7a5c", `opacity="0.25" transform="translate(8 10)"`)}
    ${R(120, 80, 620, 390, 20, "#fbf4e8", `stroke="${OL}" stroke-width="6"`)}
    ${R(142, 102, 576, 346, 10, "url(#otSky)")}
    ${E(260, 170, 60, 20, "#ffffff", `opacity="0.8"`)}${E(310, 162, 46, 18, "#ffffff", `opacity="0.8"`)}
    ${E(560, 150, 50, 16, "#ffffff", `opacity="0.7"`)}
    ${city}
    ${R(378, 102, 12, 346, 0, "#fbf4e8")}${R(520, 102, 12, 346, 0, "#fbf4e8")}${R(142, 270, 576, 10, 0, "#fbf4e8")}
    ${R(104, 468, 652, 26, 8, "#e7d2b3", `stroke="${OL}" stroke-width="5"`)}
  `
  const window2 = `
    ${R(770, 96, 430, 320, 20, "#9c7a5c", `opacity="0.25" transform="translate(8 10)"`)}
    ${R(770, 96, 430, 320, 20, "#fbf4e8", `stroke="${OL}" stroke-width="6"`)}
    ${R(790, 116, 390, 280, 10, "url(#otSky)")}
    ${E(880, 175, 44, 14, "#ffffff", `opacity="0.8"`)}
    ${R(830, 320, 70, 76, 2, "#8fa9c7")}${R(910, 280, 70, 116, 2, "#7894b5")}${R(990, 315, 60, 81, 2, "#9bb5d1")}${R(1060, 295, 70, 101, 2, "#829ebf")}
    ${R(978, 116, 12, 280, 0, "#fbf4e8")}
    ${R(756, 414, 458, 24, 8, "#e7d2b3", `stroke="${OL}" stroke-width="5"`)}
  `
  const shelf = `
    ${R(1260, 120, 300, 320, 12, wood, `stroke="${OL}" stroke-width="6"`)}
    ${R(1278, 138, 264, 284, 6, "#b9844e", `stroke="${OL}" stroke-width="4"`)}
    ${[214, 300, 386].map((y) => R(1272, y, 276, 14, 4, woodD, `stroke="${OL}" stroke-width="4"`)).join("")}
    ${R(1296, 156, 22, 54, 3, "#e87a7a")}${R(1322, 164, 20, 46, 3, "#5fb7ad")}${R(1346, 152, 24, 58, 3, "#ffd166")}${R(1374, 172, 18, 38, 3, "#8f7bd8")}
    ${G("translate(1430 140)", plant(0, 60, 0.6, "#5fb7ad", "#3c8f86", "#e8a07c", OL))}
    ${R(1300, 322, 180, 60, 6, "#f6efe0", `stroke="${OL}" stroke-width="4"`)}
    ${C(1318, 244, 20, "#ffd166", `stroke="${OL}" stroke-width="4"`)}${C(1314, 240, 4, OL)}${C(1324, 240, 4, OL)}
    ${R(1648, 142, 60, 76, 4, "#d9ae74", `stroke="${OL}" stroke-width="4"`)}${R(1660, 154, 36, 52, 2, "#f6efe0")}
  `
  const clock = `
    ${C(1620, 190, 62, "#fbf4e8", `stroke="${OL}" stroke-width="10"`)}
    ${C(1620, 190, 48, "#fffaf0", `stroke="#b9844e" stroke-width="4"`)}
    ${[0, 90, 180, 270].map((a) => G(`rotate(${a} 1620 190)`, L(1620, 152, 1620, 162, OL, 5))).join("")}
    ${L(1620, 190, 1620, 158, OL, 6)}${L(1620, 190, 1646, 200, OL, 6)}
    ${C(1620, 190, 6, "#e87a7a", `stroke="${OL}" stroke-width="3"`)}
  `
  const poster = `
    ${R(1700, 120, 140, 180, 8, "#fbf4e8", `stroke="${OL}" stroke-width="6"`)}
    ${R(1712, 132, 116, 156, 4, "#ffe1c4")}
    ${P("M 1712 240 L 1764 190 L 1800 222 L 1828 200 L 1828 288 L 1712 288 Z", "#5fb7ad")}
    ${C(1794, 166, 16, "#ffd166")}
  `
  const backdrop = svgDoc(
    `
    ${R(0, 0, W, H, 0, "url(#otWall)")}
    ${R(0, 0, W, 64, 0, "#f7ecda")}${R(0, 58, W, 14, 0, "#d8bd93", `stroke="${OL}" stroke-width="3"`)}
    ${R(0, 466, W, 134, 0, "#e9d3b0")}${R(0, 456, W, 16, 0, "#d8bd93", `stroke="${OL}" stroke-width="3"`)}
    ${[300, 700, 1100, 1500, 1850].map((x) => R(x, 480, 8, 110, 0, "#d8bd93", `opacity="0.7"`)).join("")}
    ${R(0, 588, W, 18, 0, "#c79a64", `stroke="${OL}" stroke-width="4"`)}
    ${window1}${window2}${shelf}${clock}${poster}
  `,
    defs,
  )

  // ---------- room ----------
  const desks = [120, 350, 575].map((x, i) => {
    const monitorAccent = ["#63e4d0", "#ffd166", "#ff8fa3"][i]
    const screen = ["#17324b", "#2b2a52", "#34243f"][i]
    return `
      ${chairBack(x + 46, 548, 120, 110, ["#5f7d95", "#6a7f9c", "#69869a"][i], OL)}
      ${R(x, 620, 205, 86, 10, wood, `stroke="${OL}" stroke-width="6"`)}
      ${R(x + 10, 634, 185, 12, 6, "#f3dcb8", `opacity="0.65"`)}
      ${R(x + 16, 660, 174, 36, 8, woodD, `stroke="${OL}" stroke-width="4"`)}
      ${C(x + 52, 678, 6, "#ffd166", `stroke="${OL}" stroke-width="2"`)}${C(x + 103, 678, 6, "#ffd166", `stroke="${OL}" stroke-width="2"`)}${C(x + 154, 678, 6, "#ffd166", `stroke="${OL}" stroke-width="2"`)}
      ${R(x + 16, 706, 18, 22, 4, woodD, `stroke="${OL}" stroke-width="4"`)}${R(x + 172, 706, 18, 22, 4, woodD, `stroke="${OL}" stroke-width="4"`)}
      ${monitor(x + 48, 552, 110, 68, monitorAccent, screen, "#2b3247", OL)}
      ${R(x + 24, 628, 54, 16, 5, "#f3dcb8", `stroke="${OL}" stroke-width="3"`)}${R(x + 130, 628, 54, 16, 5, "#f3dcb8", `stroke="${OL}" stroke-width="3"`)}
      ${mug(x + 160, 594, ["#fff6e6", "#ffd6a5", "#d7f0e8"][i], OL)}
    `
  }).join("")
  const racks = [1548, 1650, 1752].map((x, i) => {
    const top = 486 + (i % 2) * 16
    return `
      ${R(x, top, 88, 700 - top, 10, "#2b3550", `stroke="${OL}" stroke-width="6"`)}
      ${R(x + 10, top + 14, 68, 26, 5, "#3a4766", `stroke="${OL}" stroke-width="3"`)}
      ${Array.from({ length: 8 }, (_, k) => R(x + 12, top + 54 + k * 20, 64, 10, 3, "#1b233a")).join("")}
      ${Array.from({ length: 6 }, (_, k) => {
        const on = (k + i) % 3 !== 0
        const col = k % 3 === 0 ? "#ff7a8a" : k % 3 === 1 ? "#63e4d0" : "#ffd166"
        return C(x + 22 + (k % 2) * 26, top + 58 + Math.floor(k / 2) * 44, 5, on ? col : "#39425f")
      }).join("")}
      ${R(x + 46, top + 56, 24, 120, 4, "#141b2e", `stroke="${OL}" stroke-width="3"`)}
      ${R(x + 18, 664, 52, 12, 4, "#ffd166", `opacity="0.8"`)}
    `
  }).join("")
  const room = svgDoc(
    `
    ${R(0, FLOOR_Y, W, 480, 0, "url(#otFloor)")}
    ${R(0, FLOOR_Y, W, 480, 0, "url(#otPlanks)")}
    ${R(95, 705, 705, 310, 28, "#f6efdf", `stroke="#5fb7ad" stroke-width="10" opacity="0.92"`)}
    ${R(115, 725, 665, 270, 22, "none", `stroke="#5fb7ad" stroke-width="4" opacity="0.65" stroke-dasharray="18 14"`)}
    ${R(860, 690, 525, 265, 28, "#f4d7c8", `stroke="#d67c6c" stroke-width="10" opacity="0.92"`)}
    ${P("M 900 760 L 960 730 L 1020 760 L 960 790 Z M 1100 800 L 1160 770 L 1220 800 L 1160 830 Z M 1220 900 L 1280 870 L 1340 900 L 1280 930 Z", "#e8a894", `opacity="0.65"`)}
    ${R(1440, 700, 420, 150, 22, "#d7dee8", `stroke="#8996a8" stroke-width="8" opacity="0.9"`)}
    ${R(1370, 855, 480, 170, 26, "#d7e8ef", `stroke="#6ba7bd" stroke-width="8" opacity="0.9"`)}
    ${desks}
    ${racks}
    <!-- lounge -->
    ${R(930, 600, 310, 100, 26, "#5f9ea0", `stroke="${OL}" stroke-width="6"`)}
    ${R(946, 576, 278, 84, 24, "#7fbdbb", `stroke="${OL}" stroke-width="6"`)}
    ${R(952, 668, 120, 46, 16, "#a9d9d4", `stroke="${OL}" stroke-width="5"`)}
    ${R(1080, 668, 140, 46, 16, "#a9d9d4", `stroke="${OL}" stroke-width="5"`)}
    ${P("M 956 592 Q 984 570 1012 592 L 1000 650 Q 968 650 956 628 Z", "#f28b82", `stroke="${OL}" stroke-width="5"`)}
    ${P("M 1130 590 Q 1158 568 1186 590 L 1174 648 Q 1142 648 1130 626 Z", "#ffd166", `stroke="${OL}" stroke-width="5"`)}
    ${R(944, 700, 20, 22, 4, woodD, `stroke="${OL}" stroke-width="4"`)}${R(1206, 700, 20, 22, 4, woodD, `stroke="${OL}" stroke-width="4"`)}
    <!-- coffee table -->
    ${E(1088, 856, 92, 18, "#000000", `opacity="0.12"`)}
    ${R(1010, 786, 156, 26, 10, "#f3d6b0", `stroke="${OL}" stroke-width="5"`)}
    ${R(1030, 810, 16, 42, 4, woodD, `stroke="${OL}" stroke-width="4"`)}${R(1130, 810, 16, 42, 4, woodD, `stroke="${OL}" stroke-width="4"`)}
    ${mug(1044, 748, "#fff6e6", OL, true)}
    ${R(1096, 766, 54, 16, 4, "#5fb7ad", `stroke="${OL}" stroke-width="3"`)}
    <!-- floor lamp -->
    ${E(1322, 768, 34, 10, "#000000", `opacity="0.12"`)}
    ${L(1322, 760, 1322, 610, "#8d7a68", 10)}
    ${P("M 1284 612 L 1360 612 L 1344 558 L 1300 558 Z", "#ffe2a8", `stroke="${OL}" stroke-width="5"`)}
    ${E(1322, 614, 40, 10, "#ffe2a8", `opacity="0.8"`)}
    ${plant(838, 646, 0.95, "#5fb7ad", "#3c8f86", "#e8a07c", OL)}
    ${plant(1418, 700, 0.78, "#7fbd7a", "#578f58", "#d9956c", OL)}
    <!-- nap pod -->
    ${R(1480, 890, 340, 110, 22, "#c79a6a", `stroke="${OL}" stroke-width="6"`)}
    ${R(1494, 870, 312, 94, 22, "#f7f0e2", `stroke="${OL}" stroke-width="6"`)}
    ${R(1610, 900, 184, 76, 18, "#a9d9d4", `stroke="${OL}" stroke-width="5"`)}
    ${P("M 1620 900 Q 1710 930 1790 900", "none", `stroke="${OL}" stroke-width="4" opacity="0.5"`)}
    ${R(1512, 862, 120, 52, 18, "#ffffff", `stroke="${OL}" stroke-width="5"`)}
    ${R(1432, 916, 84, 62, 10, "#e3b787", `stroke="${OL}" stroke-width="5"`)}
    ${R(1448, 880, 52, 12, 6, "#ffe2a8", `stroke="${OL}" stroke-width="3"`)}${L(1474, 892, 1474, 916, "#8d7a68", 6)}
    ${C(1508, 866, 16, "#ffd166", `stroke="${OL}" stroke-width="3"`)}
    ${plantVine(1760, 520, 150, "#5fb7ad", OL)}
  `,
    defs,
  )
  const foreground = svgDoc(`
    ${G("translate(28 -6)", plantVine(0, 0, 240, "#5fb7ad", OL))}
    ${G("translate(1884 12) scale(-1 1)", plantVine(0, 0, 260, "#7fbd7a", OL))}
    ${P("M 20 1010 Q 90 900 170 1080 L 20 1080 Z", "#358961", `opacity="0.38"`)}
    ${P("M 1900 1030 Q 1830 930 1760 1080 L 1900 1080 Z", "#358961", `opacity="0.32"`)}
    ${P("M 140 90 L 380 90 L 760 620 L 560 620 Z", "#ffffff", `opacity="0.13"`)}
    ${P("M 420 90 L 560 90 L 940 620 L 810 620 Z", "#ffffff", `opacity="0.10"`)}
  `)
  return { backdrop, room, foreground }
}

// =====================================================================================
// 2. CAFE / LOUNGE
// =====================================================================================
function cafeLounge() {
  const OL = "#4b3b4a"
  let defs = `
    ${windowsDef("cfWall", "#fdeee1", "#f3d6c6")}
    ${windowsDef("cfSky", "#9bd8f5", "#fff1dc")}
    ${windowsDef("cfFloor", "#f7e8d4", "#eed7bd")}
    <pattern id="cfTiles" width="160" height="120" patternUnits="userSpaceOnUse">
      <rect width="80" height="60" fill="#f7e8d4"/>
      <rect x="80" width="80" height="60" fill="#dfa888"/>
      <rect y="60" width="80" height="60" fill="#dfa888"/>
      <rect x="80" y="60" width="80" height="60" fill="#f7e8d4"/>
      <rect width="160" height="120" fill="none" stroke="#c48f72" stroke-width="3" opacity="0.4"/>
      <line x1="80" y1="0" x2="80" y2="120" stroke="#c48f72" stroke-width="2" opacity="0.35"/>
      <line x1="0" y1="60" x2="160" y2="60" stroke="#c48f72" stroke-width="2" opacity="0.35"/>
    </pattern>
  `
  const awning = Array.from({ length: 9 }, (_, i) => R(88 + i * 74, 86, 74, 78, i === 0 || i === 8 ? 14 : 0, i % 2 ? "#fff4e4" : "#ef8c78", `stroke="${OL}" stroke-width="5"`)).join("")
  const window = `
    ${R(96, 150, 640, 330, 18, "#9c6a4a", `opacity="0.22" transform="translate(8 10)"`)}
    ${R(96, 150, 640, 330, 18, "#fff4e4", `stroke="${OL}" stroke-width="6"`)}
    ${R(116, 170, 600, 290, 10, "url(#cfSky)")}
    ${E(230, 230, 60, 20, "#ffffff", `opacity="0.85"`)}${E(292, 220, 44, 17, "#ffffff", `opacity="0.85"`)}
    ${R(150, 350, 110, 110, 10, "#e7b7a2")}${P("M 150 350 L 205 310 L 260 350 Z", "#cf7f72", `stroke="${OL}" stroke-width="4"`)}
    ${R(300, 378, 90, 82, 8, "#b8cfae")}${C(345, 376, 44, "#8fbc8f", `stroke="${OL}" stroke-width="4"`)}${R(338, 400, 14, 40, 3, "#8a5a3a")}
    ${C(470, 380, 52, "#8fbc8f")}${C(520, 400, 42, "#7fae7f")}${R(462, 410, 20, 50, 4, "#8a5a3a")}
    ${R(410, 250, 8, 210, 0, "#fff4e4")}${R(516, 250, 8, 210, 0, "#fff4e4")}
    ${R(84, 480, 664, 24, 8, "#e6bfa0", `stroke="${OL}" stroke-width="5"`)}
    ${awning}
  `
  const chalkboard = `
    ${R(800, 118, 330, 316, 16, "#a86f47", `stroke="${OL}" stroke-width="6"`)}
    ${R(818, 136, 294, 280, 8, "#3f5a4d", `stroke="${OL}" stroke-width="4"`)}
    ${T(965, 208, "CAFE", 58, "#f9efe2")}
    ${L(850, 230, 1080, 230, "#f9efe2", 4, `opacity="0.7"`)}
    ${P("M 852 262 L 872 262 L 866 286 L 858 286 Z M 848 288 L 876 288 L 874 310 L 850 310 Z", "none", `stroke="#f9efe2" stroke-width="4"`)}
    ${L(890, 276, 1030, 276, "#f9efe2", 4, `opacity="0.75"`)}${L(890, 296, 990, 296, "#f9efe2", 4, `opacity="0.6"`)}
    ${P("M 1040 268 Q 1058 248 1076 268 Q 1064 270 1058 284 Q 1050 270 1040 268 Z", "#f7b3c0")}
    ${L(850, 346, 1060, 346, "#f9efe2", 4, `opacity="0.7"`)}${L(850, 366, 1000, 366, "#f9efe2", 4, `opacity="0.55"`)}
    ${C(1024, 358, 16, "#f2c14e")}${C(1024, 358, 7, "#a86f47")}
  `
  const wallShelf = `
    ${[160, 268, 376].map((y) => R(1190, y, 300, 16, 5, "#b97a4e", `stroke="${OL}" stroke-width="5"`)).join("")}
    ${R(1210, 104, 22, 56, 3, "#e88a8a")}${R(1236, 112, 20, 48, 3, "#8fbc8f")}${R(1260, 100, 24, 60, 3, "#f2c14e")}
    ${C(1330, 134, 26, "#f3d9b0", `stroke="${OL}" stroke-width="4"`)}${C(1330, 134, 14, "#b97a4e")}
    ${C(1400, 132, 22, "#f3d9b0", `stroke="${OL}" stroke-width="4"`)}${C(1400, 132, 11, "#d98f6a")}
    ${G("translate(1220 190)", plant(0, 60, 0.55, "#7fae7f", "#578f58", "#e8a07c", OL))}
    ${R(1320, 214, 70, 44, 6, "#f3d9b0", `stroke="${OL}" stroke-width="4"`)}${R(1404, 214, 70, 44, 6, "#e88a8a", `stroke="${OL}" stroke-width="4"`)}
    ${C(1250, 342, 24, "#8fbc8f", `stroke="${OL}" stroke-width="4"`)}${C(1304, 346, 20, "#f2c14e", `stroke="${OL}" stroke-width="4"`)}${R(1360, 322, 96, 40, 6, "#f3d9b0", `stroke="${OL}" stroke-width="4"`)}
  `
  const bunting = Array.from({ length: 15 }, (_, i) => {
    const x = 90 + i * 122
    const y = 44 + Math.sin(i * 0.75) * 18
    const col = ["#ef8c78", "#f2c14e", "#8fbc8f", "#f7b3c0", "#6fb7b0"][i % 5]
    return P(`M ${x} ${y} L ${x + 44} ${y + 6} L ${x + 22} ${y + 44} Z`, col, `stroke="${OL}" stroke-width="3"`)
  }).join("")
  const backdrop = svgDoc(
    `
    ${R(0, 0, W, H, 0, "url(#cfWall)")}
    ${R(0, 0, W, 54, 0, "#fff5e8")}${R(0, 48, W, 12, 0, "#e6c4ad", `stroke="${OL}" stroke-width="3"`)}
    ${R(0, 448, W, 152, 0, "#a9c1a4")}${R(0, 440, W, 16, 0, "#d6b592", `stroke="${OL}" stroke-width="4"`)}
    ${[200, 520, 840, 1160, 1480, 1800].map((x) => R(x, 480, 10, 110, 0, "#8fae8c", `opacity="0.8"`)).join("")}
    ${R(0, 588, W, 18, 0, "#a86f47", `stroke="${OL}" stroke-width="4"`)}
    ${window}${chalkboard}${wallShelf}${bunting}
    ${G("translate(1170 0)", `${L(0, 50, 0, 150, OL, 4)}${P("M -46 150 L 46 150 L 30 206 L -30 206 Z", "#ef8c78", `stroke="${OL}" stroke-width="5"`)}${E(0, 208, 22, 8, "#ffe2a8")}`)}
    ${G("translate(1600 0)", `${L(0, 50, 0, 190, OL, 4)}${P("M -42 190 L 42 190 L 28 240 L -28 240 Z", "#f2c14e", `stroke="${OL}" stroke-width="5"`)}${E(0, 242, 20, 8, "#ffe2a8")}`)}
  `,
    defs,
  )

  const tableItems = [540, 660, 790].map((x, i) => {
    const accent = ["#63e4d0", "#ffd166", "#ff8fa3"][i]
    const screen = ["#17324b", "#2b2a52", "#34243f"][i]
    return `
      ${R(x, 548, 96, 62, 8, "#2b3247", `stroke="${OL}" stroke-width="5"`)}
      ${R(x + 9, 557, 78, 44, 5, screen)}
      ${R(x + 18, 568, 34, 5, 2.5, accent)}${R(x + 18, 580, 46, 5, 2.5, "#ffe7c2")}
      ${P(`M ${x - 8} 610 L ${x + 104} 610 L ${x + 92} 632 L ${x + 4} 632 Z`, "#d9dde8", `stroke="${OL}" stroke-width="4"`)}
    `
  }).join("")
  const room = svgDoc(
    `
    ${R(0, FLOOR_Y, W, 480, 0, "url(#cfFloor)")}
    ${R(0, FLOOR_Y, W, 480, 0, "url(#cfTiles)")}
    ${R(80, 720, 390, 300, 26, "#f7d7d0", `stroke="#e08f8f" stroke-width="8" opacity="0.92"`)}
    ${R(480, 700, 450, 320, 26, "#e4efe6", `stroke="#8fbc8f" stroke-width="8" opacity="0.9"`)}
    ${R(1100, 700, 360, 150, 20, "#f3e1cf", `stroke="#d6a37f" stroke-width="8" opacity="0.9"`)}
    ${R(1380, 780, 480, 245, 26, "#fbe6c2", `stroke="#e6b95f" stroke-width="8" opacity="0.92"`)}
    <!-- cafe counter -->
    ${R(110, 560, 360, 140, 16, "#b87645", `stroke="${OL}" stroke-width="6"`)}
    ${R(110, 550, 360, 34, 12, "#fff1df", `stroke="${OL}" stroke-width="6"`)}
    ${[166, 244, 322, 400].map((x) => R(x, 602, 12, 84, 6, "#8f5a34", `opacity="0.7"`)).join("")}
    ${C(290, 652, 34, "#fff1df", `stroke="${OL}" stroke-width="5"`)}
    ${P("M 272 650 L 290 650 L 286 670 L 276 670 Z M 294 650 L 306 650 L 304 668 L 296 668 Z", "#b87645", `stroke="${OL}" stroke-width="3"`)}
    ${R(220, 470, 116, 78, 12, "#cfd8e4", `stroke="${OL}" stroke-width="5"`)}
    ${R(236, 486, 84, 28, 5, "#2b3247", `stroke="${OL}" stroke-width="3"`)}
    ${C(250, 532, 8, "#ff8f8f", `stroke="${OL}" stroke-width="2"`)}${C(276, 532, 8, "#ffd166", `stroke="${OL}" stroke-width="2"`)}${C(302, 532, 8, "#8fbc8f", `stroke="${OL}" stroke-width="2"`)}
    ${L(336, 500, 360, 512, OL, 5)}${E(360, 514, 10, 6, "#ffffff", `opacity="0.6"`)}
    ${R(126, 500, 78, 50, 18, "#e8f4ff", `stroke="${OL}" stroke-width="4"`, `opacity="0.9"`)}
    ${C(146, 536, 14, "#f3c17a", `stroke="${OL}" stroke-width="3"`)}${C(172, 532, 12, "#e88a8a", `stroke="${OL}" stroke-width="3"`)}${C(188, 540, 10, "#8fbc8f", `stroke="${OL}" stroke-width="3"`)}
    ${R(356, 494, 86, 56, 8, "#e8b48f", `stroke="${OL}" stroke-width="4"`)}${R(368, 506, 62, 18, 4, "#fff1df")}
    ${mug(140, 486, "#f7b3c0", OL, true)}
    <!-- lounge armchair -->
    ${R(160, 870, 200, 100, 26, "#e58b8b", `stroke="${OL}" stroke-width="6"`)}
    ${R(172, 842, 176, 82, 24, "#f2a5a5", `stroke="${OL}" stroke-width="5"`)}
    ${R(180, 906, 74, 46, 14, "#f7c0c0", `stroke="${OL}" stroke-width="4"`)}${R(262, 906, 74, 46, 14, "#f7c0c0", `stroke="${OL}" stroke-width="4"`)}
    ${P("M 206 850 Q 226 832 246 850 L 236 894 Q 214 894 206 872 Z", "#fff1df", `stroke="${OL}" stroke-width="4"`)}
    ${R(176, 970, 16, 18, 4, "#a86f47", `stroke="${OL}" stroke-width="4"`)}${R(328, 970, 16, 18, 4, "#a86f47", `stroke="${OL}" stroke-width="4"`)}
    <!-- communal work table -->
    ${R(470, 590, 430, 44, 16, "#c98a55", `stroke="${OL}" stroke-width="6"`)}
    ${R(490, 618, 390, 22, 8, "#a86f47", `stroke="${OL}" stroke-width="4"`)}
    ${R(496, 634, 24, 66, 6, "#a86f47", `stroke="${OL}" stroke-width="5"`)}${R(850, 634, 24, 66, 6, "#a86f47", `stroke="${OL}" stroke-width="5"`)}
    ${tableItems}
    ${L(560, 600, 560, 628, "#5fb7ad", 5)}${R(536, 620, 48, 12, 4, "#5fb7ad", `stroke="${OL}" stroke-width="3"`)}
    ${mug(700, 558, "#fff1df", OL, true)}
    ${R(760, 584, 58, 14, 4, "#f2c14e", `stroke="${OL}" stroke-width="3"`)}
    ${G("translate(828 566)", plant(0, 38, 0.42, "#7fae7f", "#578f58", "#e8a07c", OL))}
    ${chairBack(486, 724, 110, 78, "#8fbc8f", OL)}${chairBack(744, 724, 110, 78, "#e8a07c", OL)}
    <!-- kitchen / error pass -->
    ${R(1150, 570, 280, 130, 14, "#c7d0db", `stroke="${OL}" stroke-width="6"`)}
    ${R(1150, 560, 280, 32, 10, "#e8eef4", `stroke="${OL}" stroke-width="6"`)}
    ${L(1150, 556, 1430, 556, OL, 6)}
    ${P("M 1210 500 L 1280 500 L 1274 540 L 1216 540 Z", "#cfd8e4", `stroke="${OL}" stroke-width="5"`)}
    ${L(1245, 500, 1245, 474, OL, 5)}${C(1245, 466, 10, "#ef8c78", `stroke="${OL}" stroke-width="3"`)}
    ${E(1236, 466, 8, 4, "#ffffff", `opacity="0.55"`)}${E(1264, 452, 10, 5, "#ffffff", `opacity="0.5"`)}
    ${R(1300, 512, 96, 54, 8, "#e8eef4", `stroke="${OL}" stroke-width="5"`)}${R(1312, 522, 72, 24, 4, "#2b3247")}
    ${C(1328, 548, 6, "#ff8f8f")}${C(1348, 548, 6, "#ffd166")}
    ${R(1166, 602, 128, 18, 6, "#e8eef4", `stroke="${OL}" stroke-width="4"`)}
    ${P("M 1204 514 L 1222 514 L 1218 534 L 1208 534 Z", "#ffd166", `stroke="${OL}" stroke-width="3"`)}
    ${P("M 1268 512 L 1290 512 L 1284 536 L 1274 536 Z", "#ffd166", `stroke="${OL}" stroke-width="3"`)}
    ${P("M 1178 640 L 1402 640 L 1394 664 L 1186 664 Z", "#ef8c78", `stroke="${OL}" stroke-width="4"`)}
    ${P("M 1270 610 L 1310 610 L 1306 626 L 1274 626 Z", "#fff1df", `stroke="${OL}" stroke-width="3"`)}
    ${P("M 1230 596 Q 1238 580 1232 566 M 1260 594 Q 1268 578 1262 562", "none", `stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.55"`)}
    <!-- window daybed -->
    ${R(1500, 830, 310, 150, 20, "#c98a55", `stroke="${OL}" stroke-width="6"`)}
    ${R(1508, 804, 294, 86, 24, "#fff1df", `stroke="${OL}" stroke-width="6"`)}
    ${R(1690, 846, 110, 88, 16, "#8fbc8f", `stroke="${OL}" stroke-width="5"`)}
    ${R(1520, 790, 110, 54, 18, "#f7b3c0", `stroke="${OL}" stroke-width="5"`)}
    ${P("M 1586 810 Q 1640 786 1694 810 Q 1700 856 1640 864 Q 1580 858 1586 810 Z", "#fff7ec", `stroke="${OL}" stroke-width="4"`)}
    ${P("M 1628 812 Q 1638 806 1648 812 L 1644 822 L 1632 822 Z", "#f2a5a5")}
    ${E(1660, 826, 8, 5, "#f2a5a5", `opacity="0.6"`)}
    ${G("translate(1740 1000)", plant(0, -30, 0.62, "#7fae7f", "#578f58", "#e8a07c", OL))}
    ${G("translate(1420 640)", plant(0, 0, 0.9, "#8fbc8f", "#6fa46f", "#e8a07c", OL))}
    ${G("translate(920 640)", plant(0, 0, 0.82, "#7fae7f", "#578f58", "#d9956c", OL))}
  `,
    defs,
  )
  const foreground = svgDoc(`
    ${G("translate(10 -4)", plantVine(0, 0, 250, "#7fae7f", OL))}
    ${G("translate(1900 -2) scale(-1 1)", plantVine(0, 0, 220, "#8fbc8f", OL))}
    ${P("M 150 160 L 650 160 L 1020 640 L 700 640 Z", "#fff3d6", `opacity="0.15"`)}
    ${P("M 300 160 L 470 160 L 840 640 L 730 640 Z", "#fff3d6", `opacity="0.10"`)}
    ${P("M 20 1020 Q 90 920 170 1080 L 20 1080 Z", "#6fa46f", `opacity="0.35"`)}
    ${P("M 1900 1040 Q 1820 930 1740 1080 L 1900 1080 Z", "#6fa46f", `opacity="0.3"`)}
  `)
  return { backdrop, room, foreground }
}

// =====================================================================================
// 3. CYBER ALLEY / NEON NIGHT
// =====================================================================================
function cyberAlley() {
  const OL = "#070b1c"
  const neon = "#63e4ff"
  const pink = "#ff6ac8"
  const yellow = "#ffd166"
  let defs = `
    ${windowsDef("cyWall", "#1c2347", "#0c1026")}
    ${windowsDef("cySky", "#2a2b72", "#7a3f9c")}
    ${windowsDef("cyFloor", "#1a2444", "#0c1226")}
    <pattern id="cyGrid" width="120" height="90" patternUnits="userSpaceOnUse">
      <rect width="120" height="90" fill="none"/>
      <path d="M 0 89 H 120 M 119 0 V 90" stroke="#2b3a63" stroke-width="3" opacity="0.8"/>
    </pattern>
    ${windowsDef("cyNeonC", "#63e4ff", "#1a7ea8")}
    ${windowsDef("cyNeonP", "#ff6ac8", "#8c2a75")}
    ${windowsDef("cyNeonY", "#ffd166", "#a8792e")}
  `
  const skyline = `
    ${R(650, 320, 80, 130, 4, "#161b3c")}${R(742, 280, 74, 170, 4, "#1c2248")}${R(828, 300, 90, 150, 4, "#141936")}
    ${R(930, 250, 70, 200, 4, "#1e254e")}${R(1012, 300, 84, 150, 4, "#161b3c")}${R(1108, 270, 76, 180, 4, "#1c2248")}${R(1196, 320, 80, 130, 4, "#141936")}
    ${R(670, 340, 12, 12, 2, neon)}${R(694, 366, 12, 12, 2, pink)}${R(760, 304, 12, 12, 2, yellow)}${R(790, 344, 12, 12, 2, neon)}
    ${R(852, 330, 12, 12, 2, pink)}${R(952, 286, 12, 12, 2, yellow)}${R(986, 360, 12, 12, 2, neon)}${R(1040, 330, 12, 12, 2, pink)}
    ${R(1140, 306, 12, 12, 2, neon)}${R(1160, 366, 12, 12, 2, yellow)}${R(1220, 350, 12, 12, 2, pink)}
  `
  const windowCity = `
    ${R(620, 96, 700, 374, 22, "#080c20", `opacity="0.6" transform="translate(8 10)"`)}
    ${R(620, 96, 700, 374, 22, "#1a2248", `stroke="${OL}" stroke-width="8"`)}
    ${R(644, 120, 652, 326, 12, "url(#cySky)")}
    ${C(1150, 190, 48, "#ffe9a8", `opacity="0.85"`)}${C(1134, 176, 42, "#2b2b6b", `opacity="0.75"`)}
    ${E(760, 190, 56, 16, "#c7b3ff", `opacity="0.4"`)}${E(860, 166, 40, 12, "#c7b3ff", `opacity="0.35"`)}
    ${skyline}
    ${R(644, 250, 652, 8, 0, "#1a2248", `opacity="0.6"`)}
    ${R(960, 120, 12, 326, 0, "#1a2248")}${R(1132, 120, 12, 326, 0, "#1a2248")}
    ${R(604, 470, 732, 22, 8, "#2b3a63", `stroke="${OL}" stroke-width="5"`)}
    ${R(620, 500, 700, 8, 4, neon, `opacity="0.35"`)}
  `
  const neonSign = (x, y, w, h, text, color, gradId, fs) => `
    ${R(x - 14, y - 14, w + 28, h + 28, 18, color, `opacity="0.10"`)}
    ${R(x, y, w, h, 14, "#0b1026", `stroke="${color}" stroke-width="7"`)}
    ${R(x + 8, y + 8, w - 16, h - 16, 10, "none", `stroke="${color}" stroke-width="2" opacity="0.6"`)}
    ${T(x + w / 2, y + h * 0.72, text, fs, color, `filter="url(#glow${gradId})"`)}
  `
  const backdrop = svgDoc(
    `
    ${R(0, 0, W, H, 0, "url(#cyWall)")}
    <!-- wall panels -->
    ${[0, 420, 840, 1260, 1680].map((x) => R(x, 0, 6, FLOOR_Y, 0, "#0a0f24", `opacity="0.8"`)).join("")}
    ${[110, 320, 500].map((y) => R(0, y, W, 4, 0, "#2b3a63", `opacity="0.55"`)).join("")}
    ${R(0, 0, W, 50, 0, "#080c1c")}${R(0, 46, W, 10, 0, "#263359")}
    <!-- pipes and cables -->
    ${R(0, 62, W, 16, 8, "#263359", `stroke="${OL}" stroke-width="4"`)}
    ${[180, 760, 1350, 1760].map((x) => R(x, 56, 30, 28, 6, "#394b78", `stroke="${OL}" stroke-width="3"`)).join("")}
    ${P("M 0 88 C 300 170 560 60 840 130 C 1120 200 1420 80 1920 160", "none", `stroke="#3d4d80" stroke-width="6" opacity="0.7"`)}
    ${windowCity}
    ${neonSign(120, 120, 250, 130, "DEV", neon, "C", 78)}
    ${neonSign(1490, 110, 300, 130, "SYNC", pink, "P", 78)}
    ${neonSign(1690, 300, 150, 90, "24H", yellow, "Y", 44)}
    <!-- wall decor: circuit lines, vent, hazard stripe -->
    ${P("M 120 330 L 320 330 L 360 370 L 520 370", "none", `stroke="${neon}" stroke-width="6" opacity="0.75"`)}
    ${C(120, 330, 9, neon)}${C(520, 370, 9, pink)}${C(320, 330, 7, yellow)}
    ${R(140, 420, 180, 80, 10, "#1a2248", `stroke="${OL}" stroke-width="5"`)}
    ${Array.from({ length: 6 }, (_, i) => R(156 + i * 26, 436, 12, 48, 4, "#0b1026")).join("")}
    ${R(1440, 430, 300, 32, 8, "#ffd166", `opacity="0.8"`)}
    ${Array.from({ length: 8 }, (_, i) => P(`M ${1446 + i * 38} 430 L ${1466 + i * 38} 430 L ${1454 + i * 38} 462 L ${1434 + i * 38} 462 Z`, OL)).join("")}
    ${R(0, 588, W, 18, 0, "#0a0f24")}
  `,
    `${defs}
     <filter id="glowC" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
     <filter id="glowP" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
     <filter id="glowY" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`,
  )

  const workDesks = [130, 350, 570].map((x, i) => {
    const accent = [neon, pink, yellow][i]
    const screen = ["#0f2b3a", "#26143c", "#302818"][i]
    return `
      ${chairBack(x + 48, 550, 118, 104, "#27355e", OL)}
      ${R(x, 620, 204, 84, 10, "#1b2545", `stroke="${OL}" stroke-width="6"`)}
      ${R(x + 8, 620, 188, 10, 4, accent, `opacity="0.9"`)}
      ${R(x + 14, 660, 176, 34, 8, "#0d1429", `stroke="${OL}" stroke-width="4"`)}
      ${Array.from({ length: 6 }, (_, k) => R(x + 28 + k * 26, 672, 16, 10, 3, k % 2 ? accent : "#4a5c8c", `opacity="0.9"`)).join("")}
      ${R(x + 18, 706, 18, 20, 4, "#10182e", `stroke="${OL}" stroke-width="4"`)}${R(x + 170, 706, 18, 20, 4, "#10182e", `stroke="${OL}" stroke-width="4"`)}
      ${monitor(x + 46, 548, 112, 70, accent, screen, "#161f3a", OL)}
      ${mug(x + 158, 592, ["#63e4ff", "#ff6ac8", "#ffd166"][i], OL)}
      ${R(x + 30, 628, 40, 16, 5, "#1b2545", `stroke="${OL}" stroke-width="3"`)}${R(x + 136, 628, 40, 16, 5, "#1b2545", `stroke="${OL}" stroke-width="3"`)}
    `
  }).join("")
  const racks = [846, 932, 1018, 1104].map((x, i) => {
    const top = 492 + (i % 2) * 14
    const warn = i === 2
    return `
      ${R(x, top, 74, 700 - top, 8, "#10182e", `stroke="${OL}" stroke-width="6"`)}
      ${R(x + 8, top + 12, 58, 20, 4, "#1b2a4c", `stroke="${OL}" stroke-width="3"`)}
      ${Array.from({ length: 8 }, (_, k) => R(x + 10, top + 48 + k * 18, 54, 9, 3, "#070c1a")).join("")}
      ${Array.from({ length: 8 }, (_, k) => {
        const col = warn && k > 4 ? "#ff6a7a" : k % 2 ? neon : k % 3 ? pink : yellow
        return C(x + 20 + (k % 3) * 16, top + 52 + Math.floor(k / 3) * 36, 4, col)
      }).join("")}
      ${R(x + 30, 656, 34, 20, 4, warn ? "#ff6a7a" : neon, `opacity="0.85"`)}
      ${warn ? P(`M ${x + 14} 476 L ${x + 62} 476 L ${x + 38} 440 Z`, yellow, `stroke="${OL}" stroke-width="4"`) + C(x + 38, 460, 5, OL) : ""}
    `
  }).join("")
  const room = svgDoc(
    `
    ${R(0, FLOOR_Y, W, 480, 0, "url(#cyFloor)")}
    ${R(0, FLOOR_Y, W, 480, 0, "url(#cyGrid)")}
    <!-- neon reflections -->
    ${E(300, 760, 220, 46, neon, `opacity="0.10"`)}${E(1000, 780, 180, 42, pink, `opacity="0.09"`)}
    ${E(1430, 760, 200, 46, yellow, `opacity="0.09"`)}${E(1660, 920, 150, 36, neon, `opacity="0.10"`)}
    ${R(100, 720, 680, 280, 24, "#1a2f4a", `stroke="${neon}" stroke-width="6" opacity="0.45"`)}
    ${R(840, 700, 380, 165, 20, "#2a1b38", `stroke="${pink}" stroke-width="6" opacity="0.5"`)}
    ${R(1200, 720, 420, 220, 24, "#2f2a1c", `stroke="${yellow}" stroke-width="6" opacity="0.45"`)}
    ${R(1400, 820, 430, 190, 24, "#162c46", `stroke="${neon}" stroke-width="6" opacity="0.5"`)}
    ${workDesks}
    ${racks}
    <!-- vending machines + noodle bar -->
    ${R(1284, 520, 120, 176, 12, "#1a2548", `stroke="${OL}" stroke-width="6"`)}
    ${R(1296, 532, 96, 28, 6, neon, `opacity="0.85"`)}
    ${Array.from({ length: 6 }, (_, i) => R(1298 + (i % 3) * 30, 576 + Math.floor(i / 3) * 44, 22, 30, 4, [neon, pink, yellow, "#8fbc8f", "#ff9f6a", "#b7a4e6"][i], `opacity="0.95"`)).join("")}
    ${R(1416, 530, 96, 166, 12, "#2a1a44", `stroke="${OL}" stroke-width="6"`)}
    ${R(1426, 542, 76, 26, 6, pink, `opacity="0.85"`)}
    ${Array.from({ length: 6 }, (_, i) => R(1430 + (i % 2) * 36, 584 + Math.floor(i / 2) * 38, 26, 24, 4, [yellow, neon, pink, "#ffffff", "#ffb36a", "#8fbc8f"][i], `opacity="0.9"`)).join("")}
    ${R(1300, 690, 250, 26, 10, "#3a3150", `stroke="${OL}" stroke-width="5"`)}
    ${R(1320, 716, 16, 60, 4, "#1c2238", `stroke="${OL}" stroke-width="4"`)}${R(1516, 716, 16, 60, 4, "#1c2238", `stroke="${OL}" stroke-width="4"`)}
    ${E(1400, 690, 48, 12, "#ffd166", `stroke="${OL}" stroke-width="4"`)}
    ${P("M 1372 690 Q 1400 666 1428 690 Z", "#ff9f6a", `stroke="${OL}" stroke-width="4"`)}
    ${P("M 1388 668 Q 1394 648 1390 630 M 1412 668 Q 1418 646 1412 628", "none", `stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.55"`)}
    ${R(1348, 636, 42, 36, 6, "#ffd166", `stroke="${OL}" stroke-width="4"`)}${R(1444, 640, 58, 30, 6, "#fff1df", `stroke="${OL}" stroke-width="4"`)}
    <!-- capsule sleep pod -->
    ${R(1600, 860, 250, 130, 30, "#16223f", `stroke="${OL}" stroke-width="6"`)}
    ${P("M 1610 870 Q 1610 824 1660 824 L 1790 824 Q 1840 824 1840 870 Z", "#22355e", `stroke="${OL}" stroke-width="6"`)}
    ${P("M 1630 870 Q 1630 844 1664 844 L 1786 844 Q 1820 844 1820 870 Z", "url(#cySky)", `opacity="0.85"`)}
    ${L(1630, 870, 1820, 870, neon, 6)}
    ${R(1650, 882, 150, 54, 16, "#f5efe2", `stroke="${OL}" stroke-width="5"`)}
    ${R(1750, 892, 70, 58, 14, "#63b7c7", `stroke="${OL}" stroke-width="5"`)}
    ${R(1640, 870, 80, 34, 14, "#ffffff", `stroke="${OL}" stroke-width="4"`)}
    ${C(1626, 910, 8, neon)}${C(1626, 932, 8, pink)}${C(1822, 900, 10, yellow)}
    ${G("translate(1560 660)", plant(0, 0, 0.7, "#4fae8f", "#2f7f6c", "#2b355e", OL))}
    ${G("translate(840 650)", plant(0, 0, 0.84, "#4fae8f", "#2f7f6c", "#2b355e", OL))}
  `,
    defs,
  )
  const foreground = svgDoc(`
    ${P("M 0 96 C 280 190 520 70 800 140 C 1100 220 1380 80 1920 170", "none", `stroke="#0a0e22" stroke-width="10" opacity="0.85"`)}
    ${P("M 0 130 C 320 230 600 110 860 180", "none", `stroke="#63e4ff" stroke-width="3" opacity="0.45"`)}
    ${G("translate(14 -4)", plantVine(0, 0, 220, "#3f9f93", OL))}
    ${G("translate(1904 0) scale(-1 1)", plantVine(0, 0, 200, "#8f5fb8", OL))}
    ${P("M 20 1030 Q 90 920 180 1080 L 20 1080 Z", "#1b3a4a", `opacity="0.6"`)}
    ${P("M 1900 1040 Q 1820 930 1740 1080 L 1900 1080 Z", "#3a1b4a", `opacity="0.55"`)}
  `)
  return { backdrop, room, foreground }
}

// =====================================================================================
// OVERLAYS + MANIFEST VISUAL SPECS
// =====================================================================================
const OVERLAY_SPECS = {
  "office-tower": {
    day: { colors: [["#fff2c6", 0.12], ["#8fd0ff", 0.10]], vignette: 0.1, glow: ["#fff1b8", 0.2, 360, 220], particles: { type: "dust", count: 14, color: "#fff3c4" } },
    sunset: { colors: [["#ffb26b", 0.28], ["#ff7f9a", 0.18]], vignette: 0.16, glow: ["#ffb36b", 0.28, 1500, 260], particles: { type: "dust", count: 14, color: "#ffd9a8" } },
    night: { colors: [["#1b2f6b", 0.5], ["#0b1238", 0.46]], vignette: 0.24, glow: ["#9fc7ff", 0.16, 400, 240], particles: { type: "fireflies", count: 10, color: "#ffe9a6" } },
    rain: { colors: [["#4f6f96", 0.4], ["#223a59", 0.36]], vignette: 0.22, glow: ["#bcd9ff", 0.12, 400, 220], particles: { type: "rain", count: 48, color: "#cfe6ff" } },
    snow: { colors: [["#e6f2ff", 0.3], ["#a9c8e8", 0.22]], vignette: 0.12, particles: { type: "snow", count: 42, color: "#ffffff" } },
    sakura: { colors: [["#ffd1df", 0.24], ["#ffb0c8", 0.16]], vignette: 0.1, particles: { type: "sakura", count: 26, color: "#ffb7d2" } },
  },
  "cafe-lounge": {
    day: { colors: [["#fff1cc", 0.14], ["#ffd7b3", 0.1]], vignette: 0.1, glow: ["#fff0bd", 0.22, 340, 240], particles: { type: "dust", count: 12, color: "#fff3c9" } },
    sunset: { colors: [["#ff9e6e", 0.28], ["#f36f8e", 0.18]], vignette: 0.16, glow: ["#ffb07a", 0.26, 360, 240], particles: { type: "dust", count: 12, color: "#ffd2aa" } },
    night: { colors: [["#232a63", 0.48], ["#0d1038", 0.44]], vignette: 0.24, glow: ["#ffd98f", 0.18, 980, 180], particles: { type: "fireflies", count: 9, color: "#ffe2a8" } },
    rain: { colors: [["#546f93", 0.4], ["#24364f", 0.34]], vignette: 0.2, glow: ["#bcd5f5", 0.1, 400, 220], particles: { type: "rain", count: 44, color: "#d6e8ff" } },
    snow: { colors: [["#fff4f1", 0.3], ["#b6cbe8", 0.2]], vignette: 0.12, particles: { type: "snow", count: 38, color: "#ffffff" } },
    sakura: { colors: [["#ffd6e4", 0.26], ["#ffb4cc", 0.16]], vignette: 0.1, particles: { type: "sakura", count: 28, color: "#ffb7d2" } },
  },
  "cyber-alley": {
    day: { colors: [["#5ed8ff", 0.16], ["#7a4bd0", 0.14]], vignette: 0.18, glow: ["#63e4ff", 0.16, 360, 200], particles: { type: "neon", count: 16, color: "#63e4ff" } },
    sunset: { colors: [["#ff7a6e", 0.3], ["#ff4fa3", 0.22]], vignette: 0.2, glow: ["#ff8a5a", 0.2, 1450, 220], particles: { type: "neon", count: 16, color: "#ff8a6b" } },
    night: { colors: [["#1b2470", 0.5], ["#070a24", 0.5]], vignette: 0.26, glow: ["#63e4ff", 0.14, 860, 220], particles: { type: "fireflies", count: 14, color: "#7beaff" } },
    rain: { colors: [["#2f6c9e", 0.4], ["#111d3b", 0.42]], vignette: 0.24, glow: ["#63e4ff", 0.16, 860, 220], particles: { type: "rain", count: 56, color: "#b8e8ff" } },
    snow: { colors: [["#bfe8ff", 0.26], ["#3a4a86", 0.3]], vignette: 0.18, particles: { type: "snow", count: 36, color: "#e8f7ff" } },
    sakura: { colors: [["#ff8fd6", 0.24], ["#5c2b7a", 0.2]], vignette: 0.16, particles: { type: "sakura", count: 26, color: "#ff9bd2" } },
  },
}

function overlaySvg(sceneId, variant) {
  const spec = OVERLAY_SPECS[sceneId][variant]
  const [c1, a1] = spec.colors[0]
  const [c2, a2] = spec.colors[1]
  const glow = spec.glow
  const vig = spec.vignette
  const defs = `
    <linearGradient id="ovGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c1}" stop-opacity="${a1}"/>
      <stop offset="1" stop-color="${c2}" stop-opacity="${a2}"/>
    </linearGradient>
    <radialGradient id="ovVig" cx="0.5" cy="0.48" r="0.72">
      <stop offset="0.55" stop-color="#000000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000000" stop-opacity="${vig}"/>
    </radialGradient>
    ${glow ? `<radialGradient id="ovGlow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${glow[0]}" stop-opacity="${glow[1]}"/><stop offset="1" stop-color="${glow[0]}" stop-opacity="0"/></radialGradient>` : ""}
  `
  const glowShape = glow ? E(glow[2], glow[3], 420, 280, "url(#ovGlow)") : ""
  const streaks =
    variant === "rain"
      ? `<g stroke="#d8ecff" stroke-width="2" opacity="0.18">${Array.from({ length: 28 }, (_, i) => `<line x1="${40 + i * 68}" y1="${-40 + (i % 4) * 130}" x2="${-20 + i * 68}" y2="${180 + (i % 4) * 130}"/>`).join("")}</g>`
      : ""
  return svgDoc(
    `
    ${R(0, 0, W, H, 0, "url(#ovGrad)")}
    ${glowShape}
    ${streaks}
    ${R(0, 0, W, H, 0, "url(#ovVig)")}
  `,
    defs,
  )
}

export function buildSceneArt(sceneId) {
  if (sceneId === "office-tower") return officeTower()
  if (sceneId === "cafe-lounge") return cafeLounge()
  if (sceneId === "cyber-alley") return cyberAlley()
  throw new Error(`unknown scene ${sceneId}`)
}

export function buildOverlayArt(sceneId, variant) {
  return overlaySvg(sceneId, variant)
}

export function overlaySpec(sceneId, variant) {
  return OVERLAY_SPECS[sceneId][variant].particles
}
export { W as SCENE_W, H as SCENE_H, FLOOR_Y }
