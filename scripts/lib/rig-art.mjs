// Original anime chibi vector art generator for Prisma Kilo Agents Anime.
// Every character is built from shared parametric parts (rig) rendered from SVG.
// The shapes are original to this repository (no CC0/cartoon pack is reused).

export const RASTER = 2
export const LINE = "#3a3045"

export const FACE_VIEWBOX = [-34, -18, 68, 48]

export function geometryFor(role) {
  if (role === "hero") {
    return {
      headCy: -158,
      headRx: 30,
      headRy: 28.5,
      torsoTop: -124,
      torsoLen: 68,
      hipY: -58,
      legLen: 58,
      shoulderX: 24,
      shoulderY: -118,
      armLen: 46,
      legOffX: 12.5,
      handR: 5.8,
    }
  }
  return {
    headCy: -148,
    headRx: 33,
    headRy: 30.5,
    torsoTop: -108,
    torsoLen: 58,
    hipY: -50,
    legLen: 50,
    shoulderX: 26,
    shoulderY: -102,
    armLen: 44,
    legOffX: 13,
    handR: 6.2,
  }
}

function hexToRgb(hex) {
  const h = hex.replace("#", "")
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}
export function shade(hex, amount) {
  const rgb = hexToRgb(hex)
  const target = amount < 0 ? 0 : 255
  const p = Math.min(1, Math.abs(amount))
  return (
    "#" +
    rgb
      .map((c) => Math.round(c + (target - c) * p).toString(16).padStart(2, "0"))
      .join("")
  )
}
export function alpha(hex, a) {
  return `rgba(${hexToRgb(hex).join(",")},${a})`
}

export function starPath(cx, cy, outer, inner, points = 5, rot = -Math.PI / 2) {
  const pts = []
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = rot + (i * Math.PI) / points
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r])
  }
  return pts.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`).join(" ") + " Z"
}

export function gearPath(cx, cy, outer, inner, teeth = 8) {
  const pts = []
  for (let i = 0; i < teeth * 2; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a0 = (i * Math.PI) / teeth
    const a1 = ((i + 0.72) * Math.PI) / teeth
    pts.push([cx + Math.cos(a0) * r, cy + Math.sin(a0) * r])
    pts.push([cx + Math.cos(a1) * r, cy + Math.sin(a1) * r])
  }
  return pts.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`).join(" ") + " Z"
}

function frame(name, viewBox, body) {
  const [x, y, w, h] = viewBox
  return {
    name,
    viewBox,
    body,
    width: w,
    height: h,
    originX: (0 - x) / w,
    originY: (0 - y) / h,
  }
}

function svgDocument(viewBox, body, scale = 1) {
  const [x, y, w, h] = viewBox
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w * scale)}" height="${Math.round(h * scale)}" viewBox="${x} ${y} ${w} ${h}">${body}</svg>`
}
export function sourceSvg(fr) {
  return svgDocument(fr.viewBox, fr.body, 1)
}
export function renderSvg(fr) {
  return svgDocument(fr.viewBox, fr.body, RASTER)
}

// ---------- body ----------
function headFrame(cfg, geo) {
  const p = cfg.palette
  const { headRx: rx, headRy: ry, headCy } = geo
  const neckBottom = geo.torsoTop - headCy + 6
  const vx = -(rx + 8)
  const vy = -(ry + 7)
  const vw = 2 * (rx + 8)
  const vh = ry + 7 + neckBottom + 4
  const body = `
    <rect x="-6" y="${ry - 5}" width="12" height="${neckBottom - (ry - 5)}" rx="4" fill="${p.skin}" stroke="${LINE}" stroke-width="2"/>
    <path d="M -6 ${ry + 2} Q 0 ${ry + 7} 6 ${ry + 2} L 6 ${neckBottom - 4} L -6 ${neckBottom - 4} Z" fill="${p.skinShade}" opacity="0.55"/>
    <circle cx="${-(rx - 1)}" cy="4" r="6.2" fill="${p.skin}" stroke="${LINE}" stroke-width="2.2"/>
    <circle cx="${rx - 1}" cy="4" r="6.2" fill="${p.skin}" stroke="${LINE}" stroke-width="2.2"/>
    <path d="M ${-(rx - 1)} 2 Q ${-(rx - 4)} 5 ${-(rx - 1)} 8" fill="none" stroke="${p.skinShade}" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M ${rx - 1} 2 Q ${rx - 4} 5 ${rx - 1} 8" fill="none" stroke="${p.skinShade}" stroke-width="1.8" stroke-linecap="round"/>
    <ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="${p.skin}" stroke="${LINE}" stroke-width="2.4"/>
    <ellipse cx="${rx * 0.2}" cy="${ry * 0.35}" rx="${rx * 0.45}" ry="${ry * 0.36}" fill="${p.skinShade}" opacity="0.36"/>
    <path d="M ${-rx * 0.62} ${ry * 0.45} Q ${-rx * 0.35} ${ry * 0.78} 0 ${ry * 0.86}" fill="none" stroke="${p.skinShade}" stroke-width="1.2" opacity="0.4" stroke-linecap="round"/>
  `
  return frame("head", [vx, vy, vw, vh], body)
}

function faceFrame(cfg, geo, expr) {
  const p = cfg.palette
  const ex = +(geo.headRx * 0.42).toFixed(1)
  const ey = 1.5
  const skinShade = p.skinShade
  const openEye = (x, y, o = {}) => {
    const rx = o.rx ?? 6.3
    const ry = o.ry ?? 7.7
    const irisRx = o.irisRx ?? 4.6
    const irisRy = o.irisRy ?? 5.9
    const upper = o.upper ?? -3.3
    return `
      <ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#ffffff" stroke="${LINE}" stroke-width="1.9"/>
      <ellipse cx="${x}" cy="${y + 0.2}" rx="${irisRx}" ry="${irisRy}" fill="${p.eyes}"/>
      <ellipse cx="${x}" cy="${y + 2.8}" rx="${Math.max(1.4, irisRx - 1.2)}" ry="${Math.max(1.7, irisRy - 2.7)}" fill="${p.eyesDark}" opacity="0.55"/>
      <ellipse cx="${x}" cy="${y + 0.7}" rx="${o.pupilRx ?? 2.05}" ry="${o.pupilRy ?? 2.85}" fill="#261e33"/>
      <circle cx="${x - 2.05}" cy="${y - 2.75}" r="1.7" fill="#ffffff"/>
      <circle cx="${x + 2.15}" cy="${y + 3.05}" r="0.9" fill="#ffffff" opacity="0.85"/>
      <path d="M ${x - rx - 0.5} ${y + upper} Q ${x} ${y - ry - 2.5} ${x + rx + 0.5} ${y + upper}" fill="none" stroke="${LINE}" stroke-width="2.4" stroke-linecap="round"/>
    `
  }
  const closedEye = (x, y, upward = false) =>
    upward
      ? `<path d="M ${x - 6} ${y + 2.5} Q ${x} ${y - 4.5} ${x + 6} ${y + 2.5}" fill="none" stroke="${LINE}" stroke-width="2.7" stroke-linecap="round"/>`
      : `<path d="M ${x - 6} ${y + 1.5} Q ${x} ${y + 6} ${x + 6} ${y + 1.5}" fill="none" stroke="${LINE}" stroke-width="2.5" stroke-linecap="round"/>`
  const browL = (d) => `<path d="${d}" fill="none" stroke="${shade(p.hair, -0.12)}" stroke-width="2.5" stroke-linecap="round"/>`
  const browsNeutral = `${browL(`M ${-ex - 5} -10.4 Q ${-ex} -12.2 ${-ex + 5} -10.8`)}${browL(`M ${ex - 5} -10.8 Q ${ex} -12.2 ${ex + 5} -10.4`)}`
  const browsFocused = `${browL(`M ${-ex - 6} -11.6 L ${-ex + 5} -8.3`)}${browL(`M ${ex + 6} -11.6 L ${ex - 5} -8.3`)}`
  const browsHappy = `${browL(`M ${-ex - 5} -11.4 Q ${-ex} -13.2 ${-ex + 5} -11.6`)}${browL(`M ${ex - 5} -11.6 Q ${ex} -13.2 ${ex + 5} -11.4`)}`
  const browsTired = `${browL(`M ${-ex - 5} -8.8 L ${-ex + 5} -10.6`)}${browL(`M ${ex + 5} -8.8 L ${ex - 5} -10.6`)}`
  const browsConfused = `${browL(`M ${-ex - 5} -10.4 L ${-ex + 5} -9.2`)}${browL(`M ${ex - 5} -13.2 L ${ex + 5} -11`)}`
  const browsPanic = `${browL(`M ${-ex - 5} -13.6 L ${-ex + 5} -11.4`)}${browL(`M ${ex + 5} -13.6 L ${ex - 5} -11.4`)}`
  const browsSleepy = `${browL(`M ${-ex - 5} -9.8 Q ${-ex} -11 ${-ex + 5} -10`)}${browL(`M ${ex - 5} -10 Q ${ex} -11 ${ex + 5} -9.8`)}`
  const blush = (o = 0.42) =>
    `<ellipse cx="${-18}" cy="12" rx="6.4" ry="3.1" fill="${p.blush}" opacity="${o}"/><ellipse cx="18" cy="12" rx="6.4" ry="3.1" fill="${p.blush}" opacity="${o}"/>`
  const freckles = cfg.freckles
    ? `<g fill="${shade(p.skin, -0.28)}" opacity="0.7">${[
        [-18, 8.6],
        [-14.8, 10.2],
        [18, 8.6],
        [14.8, 10.2],
      ]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="0.85"/>`)
        .join("")}</g>`
    : ""

  let body = ""
  switch (expr) {
    case "happy":
      body = `
        ${blush(0.62)}
        ${closedEye(-ex, ey, true)}${closedEye(ex, ey, true)}
        ${browsHappy}
        <path d="M -5 15.2 Q 0 23.4 5 15.2 Z" fill="#c95767" stroke="${LINE}" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M -2 20 Q 0 18.4 2 20" fill="none" stroke="#ffb3bd" stroke-width="1.3" stroke-linecap="round"/>
      `
      break
    case "focused":
      body = `
        ${blush(0.25)}
        ${openEye(-ex, ey, { ry: 6.9, irisRy: 5.2, upper: -2.4 })}${openEye(ex, ey, { ry: 6.9, irisRy: 5.2, upper: -2.4 })}
        ${browsFocused}
        <path d="M -2.8 18.2 L 2.8 18.2" fill="none" stroke="${LINE}" stroke-width="1.9" stroke-linecap="round"/>
      `
      break
    case "tired":
      body = `
        ${blush(0.2)}
        ${openEye(-ex, ey, { ry: 5.8, irisRy: 4.8, upper: -1.4 })}${openEye(ex, ey, { ry: 5.8, irisRy: 4.8, upper: -1.4 })}
        <path d="M ${-ex - 5} -2.2 L ${-ex + 5} -1.4" fill="none" stroke="${LINE}" stroke-width="2.1" stroke-linecap="round"/>
        <path d="M ${ex - 5} -1.4 L ${ex + 5} -2.2" fill="none" stroke="${LINE}" stroke-width="2.1" stroke-linecap="round"/>
        <path d="M ${-ex - 4} 10 Q ${-ex} 11.2 ${-ex + 4} 10 M ${ex - 4} 10 Q ${ex} 11.2 ${ex + 4} 10" fill="none" stroke="${skinShade}" stroke-width="1.3" opacity="0.8" stroke-linecap="round"/>
        ${browsTired}
        <ellipse cx="0" cy="18.6" rx="2.2" ry="1.8" fill="#b75866" stroke="${LINE}" stroke-width="1.4"/>
      `
      break
    case "confused":
      body = `
        ${blush(0.3)}
        ${openEye(-ex, ey, {})}${openEye(ex, ey, { ry: 6.3, rx: 5.8 })}
        ${browsConfused}
        <path d="M -4.2 18.4 Q -2.1 16.5 0 18.4 T 4.2 18.4" fill="none" stroke="${LINE}" stroke-width="1.8" stroke-linecap="round"/>
      `
      break
    case "panic":
      body = `
        ${blush(0.32)}
        ${openEye(-ex, ey, { rx: 6.8, ry: 8.9, irisRx: 2.7, irisRy: 3.4, pupilRx: 1.5, pupilRy: 2, upper: -3.8 })}${openEye(ex, ey, { rx: 6.8, ry: 8.9, irisRx: 2.7, irisRy: 3.4, pupilRx: 1.5, pupilRy: 2, upper: -3.8 })}
        ${browsPanic}
        <path d="M -5 14.6 Q -2.5 20.4 0 16.8 T 5 19.4 Q 3.2 24 0 21.4 Q -3.2 24 -5 19.4 Z" fill="#b2435a" stroke="${LINE}" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M 23 -8 C 26.2 -1.5 27.2 3 23.2 5 C 19.2 3 20.2 -1.5 23 -8 Z" fill="#8fdcff" stroke="#3a7fb5" stroke-width="1.5"/>
      `
      break
    case "sleepy":
      body = `
        ${blush(0.3)}
        ${closedEye(-ex, ey, false)}${closedEye(ex, ey, false)}
        ${browsSleepy}
        <ellipse cx="0" cy="18.4" rx="2.3" ry="2.8" fill="#b75866" stroke="${LINE}" stroke-width="1.5"/>
      `
      break
    case "blink":
      body = `
        ${blush(0.3)}
        <path d="M ${-ex - 6} 3.3 Q ${-ex} 6.5 ${-ex + 6} 3.3" fill="none" stroke="${LINE}" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M ${ex - 6} 3.3 Q ${ex} 6.5 ${ex + 6} 3.3" fill="none" stroke="${LINE}" stroke-width="2.5" stroke-linecap="round"/>
        ${browsNeutral}
        <path d="M -3 17 Q 0 19.6 3 17" fill="none" stroke="${LINE}" stroke-width="1.8" stroke-linecap="round"/>
      `
      break
    case "neutral":
    default:
      body = `
        ${blush(0.36)}
        ${openEye(-ex, ey, {})}${openEye(ex, ey, {})}
        ${browsNeutral}
        <path d="M -3 17 Q 0 19.8 3 17" fill="none" stroke="${LINE}" stroke-width="1.8" stroke-linecap="round"/>
      `
  }
  return frame(`face_${expr}`, FACE_VIEWBOX, `${body}${freckles}`)
}

// ---------- hair ----------
function hairBackFrame(cfg, geo) {
  const p = cfg.palette
  const { headRx: rx, headRy: ry } = geo
  const style = cfg.hairStyle
  const base = `<ellipse cx="0" cy="-1" rx="${rx + 4.5}" ry="${ry + 5.5}" fill="${p.hairShade}" stroke="${LINE}" stroke-width="2.4"/>`
  let extras = ""
  let bounds = [-(rx + 9), -(ry + 12), 2 * (rx + 9), ry + 12 + ry + 12]
  if (style === "long") {
    extras = `
      <path d="M ${-rx - 3} ${-ry * 0.25} C ${-rx - 11} ${ry * 0.7} ${-rx - 10} ${ry * 2.2} ${-rx - 3} ${ry * 2.95} Q ${-rx * 0.4} ${ry * 3.12} 0 ${ry * 2.98} Q ${rx * 0.4} ${ry * 3.12} ${rx + 3} ${ry * 2.95} C ${rx + 10} ${ry * 2.2} ${rx + 11} ${ry * 0.7} ${rx + 3} ${-ry * 0.25} Z" fill="${p.hairShade}" stroke="${LINE}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M ${-rx * 0.55} ${ry * 0.7} C ${-rx * 0.5} ${ry * 1.7} ${-rx * 0.42} ${ry * 2.4} ${-rx * 0.18} ${ry * 2.75}" fill="none" stroke="${p.hair}" stroke-width="2.1" opacity="0.65" stroke-linecap="round"/>
      <path d="M ${rx * 0.55} ${ry * 0.7} C ${rx * 0.5} ${ry * 1.7} ${rx * 0.42} ${ry * 2.4} ${rx * 0.18} ${ry * 2.75}" fill="none" stroke="${p.hair}" stroke-width="2.1" opacity="0.65" stroke-linecap="round"/>
    `
    bounds = [-(rx + 12), -(ry + 12), 2 * (rx + 12), ry + 12 + ry * 3.15]
  } else if (style === "bob") {
    extras = `<path d="M ${-rx - 3} ${-ry * 0.35} C ${-rx - 9} ${ry * 0.35} ${-rx - 7} ${ry * 0.95} ${-rx + 1} ${ry * 1.05} Q 0 ${ry * 1.14} ${rx - 1} ${ry * 1.05} C ${rx + 7} ${ry * 0.95} ${rx + 9} ${ry * 0.35} ${rx + 3} ${-ry * 0.35} Z" fill="${p.hairShade}" stroke="${LINE}" stroke-width="2.4" stroke-linejoin="round"/>`
    bounds = [-(rx + 10), -(ry + 12), 2 * (rx + 10), ry + 12 + ry * 1.2]
  } else if (style === "ponytail") {
    const tieX = rx * 0.5
    const tieY = -ry * 0.2
    extras = `
      <path d="M ${tieX} ${tieY} C ${rx + 10} ${-ry * 0.75} ${rx + 26} ${-ry * 0.35} ${rx + 24} ${ry * 0.55} C ${rx + 23} ${ry * 1.2} ${rx + 12} ${ry * 1.65} ${rx + 2} ${ry * 1.5} C ${rx + 12} ${ry * 1.0} ${rx + 13} ${ry * 0.35} ${rx + 6} ${-ry * 0.08} Z" fill="${p.hair}" stroke="${LINE}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M ${rx + 8} ${ry * 0.1} C ${rx + 17} ${ry * 0.4} ${rx + 17} ${ry * 0.95} ${rx + 9} ${ry * 1.25}" fill="none" stroke="${p.hairHighlight}" stroke-width="2.2" opacity="0.8" stroke-linecap="round"/>
      <circle cx="${tieX}" cy="${tieY}" r="5" fill="${p.hairTie || p.outfitAccent}" stroke="${LINE}" stroke-width="2"/>
    `
    bounds = [-(rx + 10), -(ry + 12), rx + 28 + (rx + 10), ry + 12 + ry * 1.75]
  } else if (style === "bun") {
    extras = `
      <circle cx="0" cy="${-ry - 13}" r="11.5" fill="${p.hair}" stroke="${LINE}" stroke-width="2.4"/>
      <path d="M -5.5 ${-ry - 13.5} Q 0 ${-ry - 19} 5.5 ${-ry - 13}" fill="none" stroke="${p.hairHighlight}" stroke-width="2.2" opacity="0.8" stroke-linecap="round"/>
      <rect x="-8" y="${-ry - 6.5}" width="16" height="5" rx="2.5" fill="${p.hairTie || p.outfitAccent}" stroke="${LINE}" stroke-width="1.8"/>
    `
    bounds = [-(rx + 10), -(ry + 28), 2 * (rx + 10), ry + 28 + ry + 10]
  } else {
    extras = `
      <path d="M ${-rx - 2} ${ry * 0.68} L ${-rx + 1} ${ry * 1.02} L ${-rx + 7} ${ry * 0.8} Z" fill="${p.hairShade}" stroke="${LINE}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M ${rx + 2} ${ry * 0.68} L ${rx - 1} ${ry * 1.02} L ${rx - 7} ${ry * 0.8} Z" fill="${p.hairShade}" stroke="${LINE}" stroke-width="2" stroke-linejoin="round"/>
    `
    bounds = [-(rx + 10), -(ry + 10), 2 * (rx + 10), ry + 10 + ry * 1.1]
  }
  return frame("hair_back", bounds, base + extras)
}

function hairFrontFrame(cfg, geo) {
  const p = cfg.palette
  const { headRx: rx, headRy: ry } = geo
  const style = cfg.hairStyle
  const topCap = `M ${-rx - 2} ${-ry * 0.12} C ${-rx - 5} ${-ry * 0.55} ${-rx * 0.62} ${-ry - 13} 0 ${-ry - 11} C ${rx * 0.62} ${-ry - 13} ${rx + 5} ${-ry * 0.55} ${rx + 2} ${-ry * 0.12}`
  let fringe
  if (style === "messy") {
    fringe = `
      L ${rx * 0.98} ${-ry * 0.22}
      L ${rx * 0.82} ${-ry * 0.34}
      L ${rx * 0.66} ${-ry * 0.48}
      L ${rx * 0.52} ${-ry * 0.3}
      L ${rx * 0.34} ${-ry * 0.5}
      L ${rx * 0.14} ${-ry * 0.3}
      L ${-rx * 0.06} ${-ry * 0.5}
      L ${-rx * 0.26} ${-ry * 0.3}
      L ${-rx * 0.46} ${-ry * 0.49}
      L ${-rx * 0.66} ${-ry * 0.31}
      L ${-rx * 0.84} ${-ry * 0.44}
      L ${-rx * 0.98} ${-ry * 0.22} Z
    `
  } else if (style === "short") {
    fringe = `
      L ${rx + 1} ${-ry * 0.22}
      C ${rx * 0.88} ${-ry * 0.5} ${rx * 0.6} ${-ry * 0.64} ${rx * 0.3} ${-ry * 0.44}
      C ${rx * 0.14} ${-ry * 0.34} ${-rx * 0.12} ${-ry * 0.3} ${-rx * 0.34} ${-ry * 0.4}
      C ${-rx * 0.55} ${-ry * 0.5} ${-rx * 0.78} ${-ry * 0.48} ${-rx - 1} ${-ry * 0.22} Z
    `
  } else {
    fringe = `
      L ${rx * 0.98} ${-ry * 0.24}
      C ${rx * 0.86} ${-ry * 0.48} ${rx * 0.7} ${-ry * 0.55} ${rx * 0.52} ${-ry * 0.4}
      C ${rx * 0.43} ${-ry * 0.6} ${rx * 0.3} ${-ry * 0.6} ${rx * 0.22} ${-ry * 0.37}
      C ${rx * 0.12} ${-ry * 0.56} ${-rx * 0.08} ${-ry * 0.56} ${-rx * 0.2} ${-ry * 0.39}
      C ${-rx * 0.31} ${-ry * 0.62} ${-rx * 0.46} ${-ry * 0.62} ${-rx * 0.58} ${-ry * 0.41}
      C ${-rx * 0.73} ${-ry * 0.53} ${-rx * 0.9} ${-ry * 0.47} ${-rx * 0.98} ${-ry * 0.24} Z
    `
  }
  const factor = style === "long" ? 1.95 : style === "bob" ? 1.03 : style === "short" || style === "messy" ? 0.6 : 0.95
  const sideLock = (s) =>
    `<path d="M ${s * (rx + 1)} ${-ry * 0.28} C ${s * (rx + 5)} ${ry * 0.15} ${s * (rx + 4)} ${ry * 0.65} ${s * (rx - 1)} ${ry * factor} C ${s * (rx - 8)} ${ry * 0.68} ${s * (rx - 8)} ${ry * 0.28} ${s * (rx - 5)} ${-ry * 0.2} Z" fill="${p.hair}" stroke="${LINE}" stroke-width="2.4" stroke-linejoin="round"/>`
  const accent = p.hairAccent
    ? `<path d="M ${rx * 0.14} ${-ry - 8} C ${rx * 0.36} ${-ry * 0.6} ${rx * 0.42} ${-ry * 0.36} ${rx * 0.54} ${-ry * 0.22}" fill="none" stroke="${p.hairAccent}" stroke-width="4" stroke-linecap="round" opacity="0.95"/>`
    : ""
  const highlight = `
    <path d="M ${-rx * 0.55} ${-ry * 0.58} Q ${-rx * 0.28} ${-ry * 0.86} ${rx * 0.05} ${-ry * 0.82}" fill="none" stroke="${p.hairHighlight}" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
    <path d="M ${-rx * 0.2} ${-ry * 0.7} Q ${rx * 0.02} ${-ry * 0.84} ${rx * 0.22} ${-ry * 0.76}" fill="none" stroke="${p.hairHighlight}" stroke-width="2" stroke-linecap="round" opacity="0.55"/>
  `
  const body = `
    <path d="${topCap} ${fringe}" fill="${p.hair}" stroke="${LINE}" stroke-width="2.4" stroke-linejoin="round"/>
    ${accent}
    ${sideLock(-1)}
    ${sideLock(1)}
    ${highlight}
  `
  const x0 = -(rx + 9)
  const y0 = -(ry + 17)
  const h = ry + 17 + ry * Math.max(factor, 1.05) + 6
  return frame("hair_front", [x0, y0, 2 * (rx + 9), h], body)
}

// ---------- outfit ----------
function torsoFrame(cfg, geo) {
  const p = cfg.palette
  const w = geo.shoulderX
  const h = geo.torsoLen
  const cardigan = cfg.outfitStyle === "cardigan"
  const hood = cardigan
    ? ""
    : `<path d="M -16 2 Q -14 9 0 10 Q 14 9 16 2 Q 8 5 0 5 Q -8 5 -16 2 Z" fill="${p.outfitShade}" stroke="${LINE}" stroke-width="2.1" stroke-linejoin="round"/>`
  const bodyPath = `M ${-w + 2} 1 Q ${-w} 1 ${-w} 7 L ${-w - 1} ${h - 10} Q ${-w - 1} ${h - 2} ${-w + 8} ${h - 2} L ${w - 8} ${h - 2} Q ${w + 1} ${h - 2} ${w + 1} ${h - 10} L ${w} 7 Q ${w} 1 ${w - 2} 1 Z`
  const inner = cardigan
    ? `
      <path d="M -8 1 Q 0 5 8 1 L 7 ${h - 4} L -7 ${h - 4} Z" fill="${p.shirt}" stroke="${LINE}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M -8 1 Q -3 10 0 14 M 8 1 Q 3 10 0 14" fill="none" stroke="${p.outfitShade}" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="9.5" cy="${h * 0.38}" r="1.9" fill="${p.outfitAccent}" stroke="${LINE}" stroke-width="1.2"/>
      <circle cx="10" cy="${h * 0.55}" r="1.9" fill="${p.outfitAccent}" stroke="${LINE}" stroke-width="1.2"/>
      <circle cx="10.5" cy="${h * 0.72}" r="1.9" fill="${p.outfitAccent}" stroke="${LINE}" stroke-width="1.2"/>
    `
    : `
      <path d="M -8 1 Q 0 5 8 1 L 0 12 Z" fill="${p.shirt}" stroke="${LINE}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M -4 8 L -5 23 M 4 8 L 5 23" fill="none" stroke="${p.outfitAccent}" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="-5" cy="24" r="1.7" fill="${p.outfitAccent}" stroke="${LINE}" stroke-width="1"/>
      <circle cx="5" cy="24" r="1.7" fill="${p.outfitAccent}" stroke="${LINE}" stroke-width="1"/>
      <path d="M -13 ${h - 15} Q 0 ${h - 10} 13 ${h - 15}" fill="none" stroke="${p.outfitShade}" stroke-width="2.2" stroke-linecap="round"/>
    `
  const lanyardY = cardigan ? 26 : 22
  const lanyard = `
    <path d="M -11 3 L -4 ${lanyardY + 6} L 4 ${lanyardY + 6} L 11 3" fill="none" stroke="${p.lanyard}" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"/>
    <rect x="-5" y="${lanyardY + 4}" width="10" height="12" rx="2.2" fill="${p.badge}" stroke="${LINE}" stroke-width="1.6"/>
    <circle cx="0" cy="${lanyardY + 9}" r="2.2" fill="${p.outfitAccent}" opacity="0.9"/>
    <path d="M -2.5 ${lanyardY + 13.5} H 2.5" stroke="${LINE}" stroke-width="1.1" stroke-linecap="round"/>
  `
  const body = `
    ${hood}
    <path d="${bodyPath}" fill="${p.outfit}" stroke="${LINE}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M ${w - 7} 5 L ${w - 1} 8 L ${w} ${h - 10} Q ${w} ${h - 2} ${w - 8} ${h - 2} L ${w - 16} ${h - 2} Q ${w - 5} ${h * 0.55} ${w - 7} 5 Z" fill="${p.outfitShade}" opacity="0.55"/>
    <path d="M -18 ${h - 8} Q 0 ${h - 4} 18 ${h - 8}" fill="none" stroke="${p.outfitShade}" stroke-width="2.1" opacity="0.7" stroke-linecap="round"/>
    ${inner}
    ${lanyard}
  `
  return frame("torso", [-(w + 5), -5, 2 * (w + 5), h + 9], body)
}

function armFrame(cfg, geo, side) {
  const p = cfg.palette
  const len = geo.armLen
  const s = side === "l" ? -1 : 1
  const handY = len - 2
  const sleeveEnd = len - 9
  const body = `
    <path d="M -7 -2 Q 0 -6 7 -2 L 7 ${sleeveEnd} Q 0 ${sleeveEnd + 3.5} -7 ${sleeveEnd} Z" fill="${p.outfit}" stroke="${LINE}" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M ${s * 3.5} 0 L 7 0 L 7 ${sleeveEnd} Q ${s * 4} ${sleeveEnd + 2} ${s * 2.5} ${sleeveEnd + 1} Z" fill="${p.outfitShade}" opacity="0.5"/>
    <path d="M -7 ${sleeveEnd - 3} Q 0 ${sleeveEnd} 7 ${sleeveEnd - 3}" fill="none" stroke="${p.outfitShade}" stroke-width="2" stroke-linecap="round"/>
    <circle cx="${s * 0.6}" cy="${handY}" r="${geo.handR}" fill="${p.skin}" stroke="${LINE}" stroke-width="2.1"/>
    <path d="M ${s * 0.6 - 3} ${handY + 1} Q ${s * 0.6} ${handY + 3.4} ${s * 0.6 + 3} ${handY + 1}" fill="none" stroke="${p.skinShade}" stroke-width="1.2" stroke-linecap="round"/>
  `
  return frame(`arm_${side}`, [-12, -7, 24, len + 13], body)
}

function legFrame(cfg, geo, side) {
  const p = cfg.palette
  const len = geo.legLen
  const s = side === "l" ? -1 : 1
  const shoeTop = len - 11
  const toe = s * 1.8
  const body = `
    <path d="M -7.4 0 L 7.4 0 L 6.8 ${shoeTop + 2} L -6.8 ${shoeTop + 2} Z" fill="${p.pants}" stroke="${LINE}" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M ${s * 2.6} 0 L 7.4 0 L 6.8 ${shoeTop + 2} L ${s * 2.6} ${shoeTop + 2} Z" fill="${p.pantsShade}" opacity="0.55"/>
    <path d="M -10 ${shoeTop + 1} Q -10.5 ${shoeTop - 2.5} -5 ${shoeTop - 2.5} L 5 ${shoeTop - 2.5} Q 10.5 ${shoeTop - 2.5} 10.5 ${shoeTop + 1} L 10.5 ${len - 4} Q 10.5 ${len + 1} 5 ${len + 1} L -5 ${len + 1} Q -10.5 ${len + 1} -10.5 ${len - 4} Z" fill="${p.shoe}" stroke="${LINE}" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M -9.5 ${len - 3.2} H 9.5" stroke="${p.shoeAccent}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M -3.5 ${shoeTop + 3.5} L 3.5 ${shoeTop + 3.5} M -3 ${shoeTop + 6.5} L 3 ${shoeTop + 6.5}" stroke="${p.shoeAccent}" stroke-width="1.6" stroke-linecap="round" opacity="0.9"/>
    <path d="M ${toe} ${shoeTop + 9} Q ${s * 6} ${shoeTop + 9.5} ${s * 8.5} ${shoeTop + 7.5}" fill="none" stroke="${p.shoeAccent}" stroke-width="1.3" opacity="0.6" stroke-linecap="round"/>
  `
  return frame(`leg_${side}`, [-13, -4, 26, len + 8], body)
}

function accessoryFrame(cfg, geo) {
  const p = cfg.palette
  const type = cfg.accessory
  if (!type) return null
  const { headRx: rx, headRy: ry } = geo
  if (type === "glasses") {
    const ex = +(rx * 0.42).toFixed(1)
    const y = 1.5
    const lens = p.accessoryLens || "#bfe7ff"
    const body = `
      <rect x="${-ex - 10}" y="${y - 8.4}" width="20" height="16.8" rx="7" fill="${lens}" fill-opacity="0.26" stroke="${p.accessory}" stroke-width="2.7"/>
      <rect x="${ex - 10}" y="${y - 8.4}" width="20" height="16.8" rx="7" fill="${lens}" fill-opacity="0.26" stroke="${p.accessory}" stroke-width="2.7"/>
      <path d="M ${-ex + 10} ${y - 1} Q 0 ${y - 4} ${ex - 10} ${y - 1}" fill="none" stroke="${p.accessory}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M ${-ex - 10} ${y - 2} L ${-rx + 1} ${y - 1} M ${ex + 10} ${y - 2} L ${rx - 1} ${y - 1}" fill="none" stroke="${p.accessory}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M ${-ex - 6} ${y - 5} L ${-ex - 2} ${y - 5} M ${ex - 6} ${y - 5} L ${ex - 2} ${y - 5}" stroke="#ffffff" stroke-width="1.5" opacity="0.8" stroke-linecap="round"/>
    `
    return frame("accessory", [-(rx + 3), -11, 2 * (rx + 3), 25], body)
  }
  if (type === "headphones") {
    const accent = p.accessoryAccent || p.outfitAccent
    const body = `
      <path d="M ${-rx - 4} 2 C ${-rx - 6} ${-ry - 20} ${rx + 6} ${-ry - 20} ${rx + 4} 2" fill="none" stroke="${LINE}" stroke-width="8" stroke-linecap="round"/>
      <path d="M ${-rx - 4} 2 C ${-rx - 6} ${-ry - 20} ${rx + 6} ${-ry - 20} ${rx + 4} 2" fill="none" stroke="${p.accessory}" stroke-width="5" stroke-linecap="round"/>
      <path d="M ${-rx - 5} ${-ry * 0.5} Q 0 ${-ry - 17} ${rx + 5} ${-ry * 0.5}" fill="none" stroke="${accent}" stroke-width="1.8" stroke-linecap="round" opacity="0.85"/>
      <ellipse cx="${-rx - 3}" cy="4" rx="8" ry="11.5" fill="${p.accessory}" stroke="${LINE}" stroke-width="2.4"/>
      <ellipse cx="${rx + 3}" cy="4" rx="8" ry="11.5" fill="${p.accessory}" stroke="${LINE}" stroke-width="2.4"/>
      <ellipse cx="${-rx - 3}" cy="4" rx="4.4" ry="7.2" fill="${accent}" stroke="${LINE}" stroke-width="1.4"/>
      <ellipse cx="${rx + 3}" cy="4" rx="4.4" ry="7.2" fill="${accent}" stroke="${LINE}" stroke-width="1.4"/>
      <path d="M ${-rx - 7} -2 Q ${-rx - 8} 2 ${-rx - 6} 5 M ${rx + 1} -2 Q ${rx} 2 ${rx + 2} 5" fill="none" stroke="#ffffff" stroke-width="1.5" opacity="0.55" stroke-linecap="round"/>
    `
    return frame("accessory", [-(rx + 13), -(ry + 24), 2 * (rx + 13), ry + 24 + ry + 16], body)
  }
  if (type === "beanie") {
    const accent = p.accessoryAccent || p.outfitAccent
    const body = `
      <path d="M ${-rx - 3} ${-ry * 0.28} C ${-rx - 5} ${-ry - 14} ${rx + 5} ${-ry - 14} ${rx + 3} ${-ry * 0.28} Z" fill="${p.accessory}" stroke="${LINE}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M ${-rx - 1} ${-ry * 0.55} Q 0 ${-ry - 3} ${rx + 1} ${-ry * 0.55}" fill="none" stroke="${accent}" stroke-width="2" opacity="0.75" stroke-linecap="round"/>
      <path d="M ${-rx - 5} ${-ry * 0.42} Q 0 ${-ry * 0.24} ${rx + 5} ${-ry * 0.42} L ${rx + 4} ${-ry * 0.12} Q 0 ${-ry + 2} ${-rx - 4} ${-ry * 0.12} Z" fill="${shade(p.accessory, 0.12)}" stroke="${LINE}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M ${-rx + 3} ${-ry * 0.28} L ${-rx + 2} ${-ry * 0.05} M ${-rx * 0.3} ${-ry * 0.18} L ${-rx * 0.3} ${-ry * 0.01} M ${rx * 0.3} ${-ry * 0.18} L ${rx * 0.3} ${-ry * 0.01} M ${rx - 3} ${-ry * 0.28} L ${rx - 2} ${-ry * 0.05}" fill="none" stroke="${shade(p.accessory, -0.24)}" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="0" cy="${-ry - 16}" r="7.2" fill="${accent}" stroke="${LINE}" stroke-width="2.2"/>
      <path d="M -3 ${-ry - 18} Q 0 ${-ry - 21} 3 ${-ry - 18}" fill="none" stroke="#ffffff" stroke-width="1.5" opacity="0.7" stroke-linecap="round"/>
    `
    return frame("accessory", [-(rx + 9), -(ry + 27), 2 * (rx + 9), ry + 27 + 8], body)
  }
  if (type === "hairclip") {
    const cx = rx * 0.56
    const cy = -ry * 0.48
    const outer = rx * 0.27
    const x0 = 0
    const x1 = cx + outer + rx * 0.24 + outer * 0.5 + 4
    const y0 = cy - outer - 4
    const y1 = cy + ry * 0.28 + outer * 0.6 + 4
    const body = `
      <path d="${starPath(cx, cy, outer, outer * 0.46)}" fill="${p.accessory}" stroke="${LINE}" stroke-width="1.8" stroke-linejoin="round"/>
      <circle cx="${cx - outer * 0.25}" cy="${cy - outer * 0.28}" r="1.4" fill="#ffffff" opacity="0.8"/>
      <path d="${starPath(cx + rx * 0.22, cy + ry * 0.28, outer * 0.42, outer * 0.2)}" fill="${p.accessory}" stroke="${LINE}" stroke-width="1.3" stroke-linejoin="round"/>
    `
    return frame("accessory", [x0, y0, x1 - x0, y1 - y0], body)
  }
  return null
}

export function buildCharacterFrames(cfg) {
  const geo = geometryFor(cfg.role)
  const frames = {}
  frames.hair_back = hairBackFrame(cfg, geo)
  frames.leg_l = legFrame(cfg, geo, "l")
  frames.leg_r = legFrame(cfg, geo, "r")
  frames.torso = torsoFrame(cfg, geo)
  frames.head = headFrame(cfg, geo)
  const faceNames = ["neutral", "focused", "happy", "tired", "confused", "panic", "sleepy", "blink"]
  for (const name of faceNames) frames[`face_${name}`] = faceFrame(cfg, geo, name)
  frames.hair_front = hairFrontFrame(cfg, geo)
  frames.arm_l = armFrame(cfg, geo, "l")
  frames.arm_r = armFrame(cfg, geo, "r")
  const accent = accessoryFrame(cfg, geo)
  if (accent) frames.accessory = accent

  const face = frames.face_neutral
  const part = (frameName, x, y, depth) => {
    const f = frames[frameName]
    return { frame: frameName, x, y, depth, originX: +f.originX.toFixed(5), originY: +f.originY.toFixed(5) }
  }
  const parts = {
    hair_back: part("hair_back", 0, geo.headCy, 0),
    leg_l: part("leg_l", -geo.legOffX, geo.hipY, 1),
    leg_r: part("leg_r", geo.legOffX, geo.hipY, 2),
    torso: part("torso", 0, geo.torsoTop, 3),
    head: part("head", 0, geo.headCy, 4),
    face: {
      frames: Object.fromEntries(faceNames.map((n) => [n, `face_${n}`])),
      x: 0,
      y: geo.headCy,
      depth: 5,
      originX: +face.originX.toFixed(5),
      originY: +face.originY.toFixed(5),
    },
    hair_front: part("hair_front", 0, geo.headCy, 6),
    arm_l: part("arm_l", -geo.shoulderX, geo.shoulderY, 7),
    arm_r: part("arm_r", geo.shoulderX, geo.shoulderY, 8),
  }
  if (accent) parts.accessory = part("accessory", 0, geo.headCy, 9)

  const groups = {
    headGroup: ["hair_back", "head", "face", "hair_front", ...(accent ? ["accessory"] : [])],
  }
  const sockets = {
    head: [0, Math.round(geo.headCy - geo.headRy - 14)],
    front: [0, Math.round(geo.torsoTop + geo.torsoLen * 0.55)],
    chest: [0, Math.round(geo.torsoTop + geo.torsoLen * 0.55)],
    back: [0, Math.round(geo.torsoTop + geo.torsoLen * 0.45)],
    handL: [-Math.round(geo.shoulderX + 4), Math.round(geo.shoulderY + geo.armLen)],
    handR: [Math.round(geo.shoulderX + 4), Math.round(geo.shoulderY + geo.armLen)],
    sideR: [Math.round(geo.shoulderX + Math.sin((68 * Math.PI) / 180) * geo.armLen), Math.round(geo.shoulderY + Math.cos((68 * Math.PI) / 180) * geo.armLen)],
    earR: [Math.round(geo.headRx * 0.92), geo.headCy + 2],
  }
  return { geo, frames, parts, groups, sockets }
}

// ---------- props (original vector icons, atlas frames) ----------
function propFrame(name, w, h, body) {
  return frame(name, [-w / 2, -h / 2, w, h], body)
}

export function buildPropFrames() {
  const prop = {}
  prop.prop_laptop = propFrame(
    "prop_laptop",
    54,
    38,
    `
      <rect x="-19" y="-18" width="38" height="24" rx="3" fill="#2b3247" stroke="${LINE}" stroke-width="2.2"/>
      <rect x="-15.5" y="-14.5" width="31" height="17" rx="1.8" fill="#17324b"/>
      <rect x="-12" y="-11" width="12" height="2.2" rx="1.1" fill="#63e6d2"/>
      <rect x="-12" y="-7" width="21" height="2.2" rx="1.1" fill="#9fe8ff"/>
      <rect x="-12" y="-3" width="16" height="2.2" rx="1.1" fill="#63e6d2" opacity="0.8"/>
      <rect x="5" y="-11" width="7" height="10" rx="1.5" fill="#ffcf66" opacity="0.9"/>
      <path d="M -25 7 L 25 7 L 21 17 L -21 17 Z" fill="#d9dde8" stroke="${LINE}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M -17 11 H 17 M -15 14 H 15" stroke="#9aa4ba" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M 14 -15 L 15.7 -11 L 19.5 -11 L 16.4 -8.6 L 17.6 -4.8 L 14 -7.2 L 10.4 -4.8 L 11.6 -8.6 L 8.5 -11 L 12.3 -11 Z" fill="#ffd166"/>
    `,
  )
  prop.prop_terminal = propFrame(
    "prop_terminal",
    56,
    42,
    `
      <rect x="-22" y="-19" width="44" height="28" rx="3.5" fill="#23283b" stroke="${LINE}" stroke-width="2.2"/>
      <rect x="-18" y="-15.5" width="36" height="21" rx="2" fill="#10231d"/>
      <rect x="-15" y="-12" width="10" height="2.1" rx="1" fill="#7bf1a8"/>
      <rect x="-15" y="-8" width="22" height="2.1" rx="1" fill="#52d98a"/>
      <rect x="-15" y="-4" width="17" height="2.1" rx="1" fill="#7bf1a8" opacity="0.85"/>
      <rect x="-15" y="0" width="9" height="2.1" rx="1" fill="#b7ffd1"/>
      <rect x="10" y="-12" width="5" height="5" rx="1" fill="#ffcf66" opacity="0.85"/>
      <path d="M -9 9 H 9 L 12 15 H -12 Z" fill="#3a4258" stroke="${LINE}" stroke-width="2.1" stroke-linejoin="round"/>
      <rect x="-19" y="15" width="38" height="5" rx="2.2" fill="#2b3247" stroke="${LINE}" stroke-width="2"/>
    `,
  )
  prop.prop_tablet = propFrame(
    "prop_tablet",
    34,
    27,
    `
      <rect x="-17" y="-13.5" width="34" height="27" rx="4.2" fill="#31384d" stroke="${LINE}" stroke-width="2.2"/>
      <rect x="-13.8" y="-10.5" width="27.6" height="20.6" rx="2" fill="#e6f8ff"/>
      <rect x="-10.5" y="-7.5" width="9" height="3" rx="1.2" fill="#5ce1d0"/>
      <rect x="-10.5" y="-2.8" width="18" height="2" rx="1" fill="#93a8c4"/>
      <rect x="-10.5" y="0.4" width="13" height="2" rx="1" fill="#93a8c4" opacity="0.8"/>
      <circle cx="5" cy="6" r="2.6" fill="#ffd166"/>
      <circle cx="0" cy="-11.7" r="0.8" fill="#8f97aa"/>
    `,
  )
  prop.prop_phone = propFrame(
    "prop_phone",
    17,
    29,
    `
      <rect x="-8.5" y="-14" width="17" height="28" rx="3.8" fill="#2b3044" stroke="${LINE}" stroke-width="2"/>
      <rect x="-6.2" y="-11.4" width="12.4" height="21.4" rx="1.8" fill="#d7f5ff"/>
      <rect x="-4.4" y="-9" width="8.8" height="5" rx="1.2" fill="#ff9ac4"/>
      <rect x="-4.4" y="-2.8" width="6.4" height="1.8" rx="0.9" fill="#5b7fc7"/>
      <rect x="-4.4" y="0.2" width="8.4" height="1.8" rx="0.9" fill="#9fb4d4"/>
      <rect x="-4.4" y="3.2" width="5" height="1.8" rx="0.9" fill="#9fb4d4" opacity="0.8"/>
      <circle cx="0" cy="-12.8" r="0.7" fill="#6d7488"/>
    `,
  )
  prop.prop_book = propFrame(
    "prop_book",
    37,
    28,
    `
      <path d="M -18 -10 Q -9 -13 0 -10 L 0 12 Q -9 9 -18 12 Z" fill="#d65c6a" stroke="${LINE}" stroke-width="2.1" stroke-linejoin="round"/>
      <path d="M 18 -10 Q 9 -13 0 -10 L 0 12 Q 9 9 18 12 Z" fill="#d65c6a" stroke="${LINE}" stroke-width="2.1" stroke-linejoin="round"/>
      <path d="M -15.5 -8.4 Q -8 -10.6 0 -8.2 L 0 10.2 Q -8 8 -15.5 10 Z" fill="#fff6df" stroke="${LINE}" stroke-width="1.4"/>
      <path d="M 15.5 -8.4 Q 8 -10.6 0 -8.2 L 0 10.2 Q 8 8 15.5 10 Z" fill="#fff6df" stroke="${LINE}" stroke-width="1.4"/>
      <path d="M -12 -4.6 Q -7 -5.8 -2.5 -4.6 M -12 -1.6 Q -7 -2.8 -2.5 -1.6 M -12 1.4 Q -7 0.2 -2.5 1.4 M 2.5 -4.6 Q 7 -5.8 12 -4.6 M 2.5 -1.6 Q 7 -2.8 12 -1.6 M 2.5 1.4 Q 7 0.2 10 1.4" fill="none" stroke="#b6a183" stroke-width="1.15" stroke-linecap="round"/>
      <path d="M 0 -10 Q 0 1 0 12" stroke="${LINE}" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M 9 -10 L 9 -3.5 L 11 -5 L 13 -3.5 L 13 -10 Z" fill="#5ce1d0" stroke="${LINE}" stroke-width="1.2" stroke-linejoin="round"/>
    `,
  )
  prop.prop_magnifier = propFrame(
    "prop_magnifier",
    30,
    32,
    `
      <path d="M 4 7 L 12 15" stroke="#8a5f3d" stroke-width="5" stroke-linecap="round"/>
      <path d="M 4 7 L 12 15" stroke="#c6915d" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="-5" cy="-5" r="10" fill="#cfefff" fill-opacity="0.72" stroke="#3d5878" stroke-width="3"/>
      <path d="M -10 -9 Q -8 -13 -3 -13" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.9"/>
      <path d="M -2 -3 Q 1 0 -1 3" fill="none" stroke="#7bc7f0" stroke-width="1.5" stroke-linecap="round" opacity="0.75"/>
    `,
  )
  prop.prop_mug = propFrame(
    "prop_mug",
    24,
    26,
    `
      <path d="M 9 -3 Q 17 -3 16 3 Q 15 8 8 6" fill="none" stroke="${LINE}" stroke-width="4.6" stroke-linecap="round"/>
      <path d="M 9 -3 Q 17 -3 16 3 Q 15 8 8 6" fill="none" stroke="#fff6e6" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M -10 -7 L 8 -7 L 7 10 Q 6.5 12 4 12 L -6 12 Q -8.5 12 -9 10 Z" fill="#fff6e6" stroke="${LINE}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M -10 -3 H 8" stroke="#5ce1d0" stroke-width="3.4"/>
      <ellipse cx="-1" cy="-7" rx="9" ry="2.4" fill="#8a5a3a" stroke="${LINE}" stroke-width="1.6"/>
      <path d="M -3 -13 Q -6 -17 -3 -21 M 3 -13 Q 0 -17 3 -21" fill="none" stroke="#c9d4e6" stroke-width="2" stroke-linecap="round" opacity="0.85"/>
    `,
  )
  prop.prop_gear = propFrame(
    "prop_gear",
    28,
    28,
    `
      <path d="${gearPath(0, 0, 13, 9.6, 8)}" fill="#b7c2d6" stroke="${LINE}" stroke-width="2.1" stroke-linejoin="round"/>
      <circle cx="0" cy="0" r="4" fill="#7d8ba6" stroke="${LINE}" stroke-width="1.8"/>
      <circle cx="0" cy="0" r="1.6" fill="#eef4ff"/>
      <path d="M -7 -6 Q -4 -9 0 -9.5" fill="none" stroke="#ffffff" stroke-width="1.6" opacity="0.8" stroke-linecap="round"/>
    `,
  )
  prop.prop_thought = propFrame(
    "prop_thought",
    36,
    28,
    `
      <path d="M -13 3 Q -18 0 -15 -5 Q -14 -10 -8 -10 Q -5 -15 1 -13 Q 6 -16 11 -12 Q 17 -11 16 -5 Q 19 0 14 4 Q 10 8 4 6 Q 0 9 -5 7 Q -10 8 -13 3 Z" fill="#ffffff" stroke="${LINE}" stroke-width="2.1" stroke-linejoin="round"/>
      <circle cx="-7" cy="-2.5" r="2" fill="#5b7fc7" opacity="0.85"/>
      <circle cx="0" cy="-3.5" r="2" fill="#5b7fc7" opacity="0.85"/>
      <circle cx="7" cy="-2.5" r="2" fill="#5b7fc7" opacity="0.85"/>
      <circle cx="-15" cy="9" r="2" fill="#ffffff" stroke="${LINE}" stroke-width="1.5"/>
      <circle cx="-19" cy="13.5" r="1.2" fill="#ffffff" stroke="${LINE}" stroke-width="1.2"/>
    `,
  )
  prop.prop_spark = propFrame(
    "prop_spark",
    28,
    28,
    `
      <path d="${starPath(0, 0, 12.5, 4.6, 4, -Math.PI / 2)}" fill="#ffd166" stroke="#b98218" stroke-width="2" stroke-linejoin="round"/>
      <path d="${starPath(10, -9, 5.5, 2, 4, -Math.PI / 4)}" fill="#fff2b8" stroke="#b98218" stroke-width="1.2" stroke-linejoin="round"/>
      <circle cx="-3" cy="-3" r="1.8" fill="#ffffff" opacity="0.9"/>
      <circle cx="10" cy="8" r="1.5" fill="#fff2b8"/>
    `,
  )
  prop.prop_drop = propFrame(
    "prop_drop",
    14,
    20,
    `
      <path d="M 0 -9 C 5 -2 6.5 2.5 4.5 6 Q 3 8.5 0 8.5 Q -3 8.5 -4.5 6 C -6.5 2.5 -5 -2 0 -9 Z" fill="#8fdcff" stroke="#3679a8" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M -2.2 1 Q -2.8 3.2 -1 5" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" opacity="0.9"/>
    `,
  )
  prop.prop_question = propFrame(
    "prop_question",
    18,
    26,
    `
      <path d="M -5 -5 C -5 -11 5 -11 5 -5 C 5 -1 0 0 0 4" fill="none" stroke="#fff8d9" stroke-width="7" stroke-linecap="round"/>
      <path d="M -5 -5 C -5 -11 5 -11 5 -5 C 5 -1 0 0 0 4" fill="none" stroke="#3a3045" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="0" cy="9.5" r="2.1" fill="#3a3045"/>
    `,
  )
  prop.prop_zzz = propFrame(
    "prop_zzz",
    28,
    28,
    `
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M -12 -10 L -3 -10 L -12 0 L -3 0" stroke="#5c7aa8" stroke-width="5.5"/>
        <path d="M -12 -10 L -3 -10 L -12 0 L -3 0" stroke="#e8f6ff" stroke-width="2.8"/>
        <path d="M 2 -3 L 8 -3 L 2 4 L 8 4" stroke="#5c7aa8" stroke-width="4.6"/>
        <path d="M 2 -3 L 8 -3 L 2 4 L 8 4" stroke="#e8f6ff" stroke-width="2.2"/>
        <path d="M 6 7 L 11 7 L 6 12 L 11 12" stroke="#5c7aa8" stroke-width="3.8"/>
        <path d="M 6 7 L 11 7 L 6 12 L 11 12" stroke="#e8f6ff" stroke-width="1.8"/>
      </g>
    `,
  )
  prop.prop_clipboard = propFrame(
    "prop_clipboard",
    28,
    34,
    `
      <rect x="-12" y="-15" width="24" height="31" rx="3" fill="#b98252" stroke="${LINE}" stroke-width="2.1"/>
      <rect x="-9" y="-10.5" width="18" height="23" rx="1.6" fill="#fff8e7" stroke="${LINE}" stroke-width="1.4"/>
      <rect x="-6" y="-17" width="12" height="6" rx="2.4" fill="#c9d4e6" stroke="${LINE}" stroke-width="1.8"/>
      <path d="M -6 -5.5 H 4 M -6 -1.5 H 6 M -6 2.5 H 5 M -6 6.5 H 3" stroke="#9a8f7c" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M -5.5 9.5 L -3.5 11.5 L 1 7" fill="none" stroke="#4fae7f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    `,
  )
  return prop
}

// Hero cut-in sprite sheet (4 frames, 192x224 logical each, 2x raster).
export function buildHeroCutinSheet(cfg) {
  const geo = geometryFor("hero")
  const frames = []
  const base = buildCharacterFrames(cfg)
  const f = base.frames
  // build 4 expression/pose variants as full bust portraits
  const variants = ["happy", "happy", "focused", "happy"]
  for (let i = 0; i < 4; i++) {
    const faceFrameName = `face_${i === 2 ? "focused" : "happy"}`
    const armL = [-150, -162, -150, -138][i]
    const armR = [150, 138, 150, 162][i]
    const bob = [0, -6, -2, 0][i]
    const sparkOuter = 24 + i * 3
    const rays = Array.from({ length: 12 }, (_, k) => {
      const a = (k / 12) * Math.PI * 2 + i * 0.25
      const r1 = 48 + (k % 2) * 12
      const r2 = 92
      const sx = 96 + Math.cos(a) * r1
      const sy = 108 + Math.sin(a) * r1
      const ex = 96 + Math.cos(a) * r2
      const ey = 108 + Math.sin(a) * r2
      return `<path d="M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="${k % 2 ? "#ffd166" : "#ff9ac4"}" stroke-width="3" opacity="0.5" stroke-linecap="round"/>`
    }).join("")
    const partAt = (frameName, x, y, rot = 0) => {
      const fr = f[frameName]
      const [vx, vy] = fr.viewBox
      return `<g transform="translate(${x} ${y}) rotate(${rot}) translate(${-vx} ${-vy})">${fr.body}</g>`
    }
    const px = 96
    const py = 310
    const scale = 1.38
    const body = `
      <rect x="0" y="0" width="192" height="224" fill="#26224a"/>
      <circle cx="96" cy="108" r="94" fill="#3a2f68"/>
      ${rays}
      <circle cx="96" cy="108" r="62" fill="#4b3d86" opacity="0.65"/>
      <g transform="translate(${px} ${py + bob}) scale(${scale})">
        ${partAt("hair_back", 0, geo.headCy)}
        ${partAt("torso", 0, geo.torsoTop)}
        ${partAt("leg_l", -geo.legOffX, geo.hipY)}
        ${partAt("leg_r", geo.legOffX, geo.hipY)}
        ${partAt("head", 0, geo.headCy)}
        ${partAt(faceFrameName, 0, geo.headCy)}
        ${partAt("hair_front", 0, geo.headCy)}
        ${partAt("accessory", 0, geo.headCy)}
        <g transform="translate(${-geo.shoulderX} ${geo.shoulderY}) rotate(${armL})">
          ${(() => {
            const fr = f.arm_l
            const [vx, vy] = fr.viewBox
            return `<g transform="translate(${-vx} ${-vy})">${fr.body}</g>`
          })()}
        </g>
        <g transform="translate(${geo.shoulderX} ${geo.shoulderY}) rotate(${armR})">
          ${(() => {
            const fr = f.arm_r
            const [vx, vy] = fr.viewBox
            return `<g transform="translate(${-vx} ${-vy})">${fr.body}</g>`
          })()}
        </g>
      </g>
      <path d="${starPath(30 + i * 4, 36, sparkOuter, sparkOuter * 0.42, 4)}" fill="#ffd166" stroke="#b98218" stroke-width="2"/>
      <path d="${starPath(164 - i * 3, 164, 18, 7.6, 4)}" fill="#fff2b8" stroke="#b98218" stroke-width="1.6"/>
      <path d="${starPath(158, 44, 12, 5, 4)}" fill="#5ce1d0"/>
      <circle cx="40" cy="170" r="4" fill="#ff9ac4"/>
      <circle cx="72" cy="26" r="3" fill="#fff2b8"/>
    `
    frames.push(body)
  }
  const frameW = 192
  const frameH = 224
  const totalW = frameW * 4
  const strip = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW * RASTER}" height="${frameH * RASTER}" viewBox="0 0 ${totalW} ${frameH}">${frames
    .map((b, i) => `<g transform="translate(${i * frameW} 0)">${b}</g>`)
    .join("")}</svg>`
  return {
    name: "cutin_task_complete",
    svg: strip,
    sourceSvg: `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${frameH}" viewBox="0 0 ${totalW} ${frameH}">${frames
      .map((b, i) => `<g transform="translate(${i * frameW} 0)">${b}</g>`)
      .join("")}</svg>`,
    frameWidth: frameW * RASTER,
    frameHeight: frameH * RASTER,
    frames: 4,
    originX: 0.5,
    originY: 208 / 224,
  }
}
