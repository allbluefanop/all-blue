import * as THREE from 'three'
import { noise } from './math.ts'
import type { Sculpt } from './sculpt.ts'
import type { Town } from './sites.ts'

/** Outils communs aux monuments : maisons, tours, remparts, pagodes, arbres géants, crânes, châteaux. */
export const TAU = Math.PI * 2
export const GREEN = ['#4f9a3c', '#3f8a36', '#66a843', '#357a33'], DEEP = ['#3f9040', '#328038', '#52a048', '#2b7336'], PINE = ['#5c9a68', '#4b8759', '#74ad78'], PINK = ['#ffb1cf', '#ff9cc4', '#ffc7dd']

/** Une maison, façade vers +z : murs, toit débordant, porte, fenêtres et parfois une cheminée. */
export function house(s: Sculpt, w: number, d: number, h: number, wall: string, roof: string | undefined, style: Town['style'], r: () => number) {
  const pane = (x: number, y: number, z: number, a: number, b: number, c: string, ry = 0) => s.add(new THREE.PlaneGeometry(a, b), c, [x, y, z], [0, ry, 0]), glass = r() > 0.75 ? '#ffdc8a' : '#4d6473', floors = h > w * 1.25 ? 2 : 1
  s.box(shade(wall, 0.72), 0, -0.02, 0, w * 1.04, 0.0225, d * 1.04); s.box(wall, 0, 0, 0, w, h, d)
  pane(-w * 0.22, h * (floors > 1 ? 0.19 : 0.27), d / 2 + 0.0006, w * 0.2, h * (floors > 1 ? 0.38 : 0.54), '#6b4a34')
  for (let f = 0; f < floors; f++) {
    const y = h * (floors > 1 ? 0.27 + f * 0.46 : 0.56), hh = w * 0.24
    if (style !== 'dome' || f) { pane(w * 0.2, y, d / 2 + 0.0006, w * 0.22, hh, glass); if (f) pane(-w * 0.22, y, d / 2 + 0.0006, w * 0.22, hh, glass) }
    for (const e of [-1, 1]) pane((e * w) / 2 + e * 0.0006, y, 0, d * 0.24, hh, glass, (e * Math.PI) / 2)
  }
  if (style === 'dome') { if (roof || r() > 0.62) s.add(new THREE.SphereGeometry(w * 0.44, 14, 7, 0, TAU, 0, Math.PI / 2), roof ?? '#fff3dc', [0, h, 0]); else { s.box('#e3c894', 0, h, 0, w * 1.05, w * 0.08, d * 1.05); if (r() > 0.5) s.box(wall, w * 0.16, h + w * 0.08, -d * 0.1, w * 0.5, w * 0.35, d * 0.55) } return }
  if (style === 'pagode') { s.pagoda(roof!, 0, h - 0.001, 0, w * 1.32, w * 0.42, d / w); return }
  if (floors > 1) s.box('#8a6a4c', 0, h * 0.49, 0, w * 1.03, h * 0.035, d * 1.03)
  s.gable(roof!, 0, h - 0.001, 0, d * 1.22, w * 0.52, w * 1.12, Math.PI / 2) // faîtage parallèle à la rue
  if (r() > 0.68) s.box('#9a7a64', w * 0.24, h + w * 0.18, -d * 0.16, w * 0.12, w * 0.36, w * 0.12)
}

export const shade = (c: string, k: number) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString()

/** Nervures d'écorce le long d'un tronc. */
export const bark = (s: Sculpt, c: string, y: number, profile: [r: number, h: number][], n: number) => { for (let i = 0; i < n; i++) s.tube(c, profile.map(([r, h], k) => { const a = (i / n) * TAU + Math.sin(i * 5 + k * 1.3) * 0.13; return [Math.cos(a) * r * 0.985, y + h, Math.sin(a) * r * 0.985] }), 0.011, 0.007, 20, 5) }
export const flag = (s: Sculpt, c: string, x: number, y: number, z: number, h: number) => { s.cyl('#e8e2d4', x, y, z, 0.003, 0.004, h, 6); s.box(c, x + 0.022, y + h * 0.72, z, 0.044, 0.028, 0.002) }
/** Tour ronde : base évasée, bandeaux de pierre, meurtrières, créneaux et toit conique à fanion. */
export const tower = (s: Sculpt, wall: string, roof: string, x: number, y: number, z: number, r: number, h: number) => {
  const low = shade(wall, 0.84)
  s.lathe(wall, x, y, z, [[r * 1.22, 0], [r * 1.04, h * 0.09], [r, h * 0.12], [r * 0.94, h * 0.84], [r * 1.2, h * 0.9], [r * 1.2, h * 0.97], [0, h * 0.97]], 22)
  for (const k of [0.13, 0.5]) s.lathe(low, x, y + h * k, z, [[r * 0.96, 0], [r * 1.07, 0], [r * 1.07, h * 0.025], [r * 0.96, h * 0.025]], 22)
  const n = r > 0.03 ? 10 : 7; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; s.box(wall, x + Math.cos(a) * r * 1.12, y + h * 0.96, z + Math.sin(a) * r * 1.12, r * 0.18, r * 0.3, r * 0.36, -a) }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.6; for (const k of i % 2 ? [0.3, 0.68] : [0.62]) s.box('#39424d', x + Math.cos(a) * r * 0.97, y + h * k, z + Math.sin(a) * r * 0.97, r * 0.1, Math.min(h * 0.12, r * 0.7), r * 0.24, -a) }
  s.lathe(shade(roof, 0.72), x, y + h * 0.97, z, [[r * 1.36, 0], [r * 1.4, r * 0.1], [r * 1.3, r * 0.16]], 22)
  s.lathe(roof, x, y + h * 0.97 + r * 0.14, z, [[r * 1.34, 0], [r * 0.95, r * 0.6], [r * 0.5, r * 1.5], [r * 0.12, r * 2.7], [0, r * 2.95]], 22)
  s.cyl('#e0b84a', x, y + h * 0.97 + r * 2.9, z, r * 0.03, r * 0.05, r * 0.6, 5)
}
/** Rempart crénelé qui suit le terrain, avec tours et porte tournée vers `gate`. */
export const rampart = (s: Sculpt, H: (x: number, z: number) => number, x: number, z: number, r: number, h: number, wall: string, roof: string, gate: number, towers = 8) => {
  const n = Math.round((r * TAU) / 0.026), low = shade(wall, 0.82), L = (r * TAU) / n
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, u = x + Math.cos(a) * r, v = z + Math.sin(a) * r, y = H(u, v), door = Math.abs(((a - gate + 9.4248) % TAU) - Math.PI) < 0.022 / r
    if (door) { s.box(wall, u, y + h * 0.66, v, 0.014, h * 0.34, L * 1.03, -a); continue }
    s.box(low, u, y - 0.04, v, 0.017, 0.052, L * 1.03, -a); s.box(wall, u, y + 0.01, v, 0.013, h - 0.01, L * 1.03, -a); s.box(low, u, y + h * 0.86, v, 0.0165, h * 0.05, L * 1.03, -a)
    s.box(wall, u + Math.cos(a) * 0.005, y + h, v + Math.sin(a) * 0.005, 0.004, h * 0.16, L * 0.52, -a)
  }
  for (let i = 0; i < towers; i++) { const a = gate + ((i + 0.5) / towers) * TAU, u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; tower(s, wall, roof, u, H(u, v) - 0.02, v, 0.0135, h * 1.5 + 0.02) }
  for (const d of [-1, 1]) { const a = gate + (d * 0.03) / r, u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; tower(s, wall, roof, u, H(u, v) - 0.02, v, 0.012, h * 1.4 + 0.02) }
}
/** Pagode à `n` étages : soubassement, murs à croisillons, toits relevés soulignés d'or. */
export const keep = (s: Sculpt, x: number, y: number, z: number, w: number, n: number, wall: string, roof: string, gold = '#e0b84a') => {
  for (let i = 0; i < 3; i++) s.box(i % 2 ? '#8f8678' : '#a0968a', x, y - w * 0.12 + i * w * 0.1, z, w * (1.5 - i * 0.08), w * 0.11, w * (1.3 - i * 0.08))
  let h = y + w * 0.18
  for (let i = 0; i < n; i++) {
    const a = w * (1 - (i / n) * 0.72), t = w * 0.28, m = Math.max(3, Math.round(a / w * 8))
    s.box(wall, x, h, z, a, t, a * 0.85); s.box('#5a3a2c', x, h, z, a * 1.03, t * 0.12, a * 0.88); s.box('#5a3a2c', x, h + t * 0.62, z, a * 1.02, t * 0.07, a * 0.87)
    for (let j = 0; j < m; j++) for (const e of [1, -1]) s.box(j % 2 ? '#f2c65a' : '#5a4636', x + ((j + 0.5) / m - 0.5) * a * 0.9, h + t * 0.2, z + e * a * 0.427, (a / m) * 0.5, t * 0.36, w * 0.008)
    s.pagoda(gold, x, h + t * 0.76, z, a * 1.66, w * 0.08); s.pagoda(roof, x, h + t * 0.84, z, a * 1.6, i === n - 1 ? w * 0.34 : w * 0.24)
    if (i < n - 1) s.at([x, h + t * 0.88, z + a * 0.6], 0, 1, () => { s.gable(shade(roof, 0.8), 0, 0, 0, a * 0.5, w * 0.15, w * 0.1); s.gable(wall, 0, 0.0004, w * 0.055, a * 0.34, w * 0.1, w * 0.008) })
    h += t * 1.2
  }
  s.cyl(gold, x, h + w * 0.14, z, w * 0.012, w * 0.03, w * 0.32, 8); s.ball(gold, x, h + w * 0.46, z, w * 0.035)
}
export const torii = (s: Sculpt, x: number, y: number, z: number, k: number, ry = 0) => s.at([x, y, z], ry, k, () => { for (const d of [-1, 1]) { s.cyl('#c8402f', d * 0.4, 0, 0, 0.05, 0.065, 0.95, 12); s.cyl('#3a3034', d * 0.4, 0, 0, 0.075, 0.085, 0.1, 12) } s.box('#c8402f', 0, 0.7, 0, 1.0, 0.07, 0.07); s.box('#c8402f', 0, 0.9, 0, 1.12, 0.08, 0.1); s.box('#3a3034', 0, 0.98, 0, 1.26, 0.05, 0.14); for (const d of [-1, 1]) s.box('#3a3034', d * 0.6, 1.0, 0, 0.12, 0.05, 0.14); s.box('#e0b84a', 0, 0.76, 0.02, 0.12, 0.14, 0.05) })
/** Muraille le long d'une courbe `q(a)`, entre deux angles. */
export const wallArc = (s: Sculpt, H: (x: number, z: number) => number, q: (a: number) => number, a0: number, a1: number, h: number, wall: string) => {
  const n = Math.round(((a1 - a0) * 0.9) / 0.026)
  for (let i = 0; i < n; i++) { const a = a0 + ((i + 0.5) / n) * (a1 - a0), r = q(a), x = Math.cos(a) * r, z = Math.sin(a) * r, y = Math.max(0, H(x, z)), L = ((a1 - a0) / n) * r * 1.1, slant = Math.atan2(q(a + 0.01) - q(a - 0.01), 0.02 * r); s.box(shade(wall, 0.8), x, y - 0.05, z, 0.03, 0.068, L, -a + slant); s.box(wall, x, y + 0.012, z, 0.024, h - 0.012, L, -a + slant); s.box(shade(wall, 0.86), x, y + h * 0.82, z, 0.028, h * 0.06, L, -a + slant); s.box(wall, x * 1.006, y + h, z * 1.006, 0.007, h * 0.16, L * 0.5, -a + slant) }
}
/** Phare rayé à lanterne. */
export const lighthouse = (s: Sculpt, x: number, y: number, z: number, r: number, h: number, band: string) => {
  const w = (t: number) => r * (1 - 0.42 * t); s.cyl('#b9b2a4', x, y - h * 0.06, z, r * 1.35, r * 1.5, h * 0.1, 26)
  for (let i = 0; i < 6; i++) s.cyl(i % 2 ? band : '#fbf7ee', x, y + (i / 6) * h * 0.78, z, w((i + 1) / 6), w(i / 6), h * 0.1301, 26)
  for (let i = 1; i < 5; i++) s.box('#39424d', x + Math.sin(i) * w(i / 6) * 0.99, y + (i / 6) * h * 0.78 + h * 0.04, z + Math.cos(i) * w(i / 6) * 0.99, r * 0.22, h * 0.045, r * 0.1, i)
  s.cyl('#fbf7ee', x, y + h * 0.78, z, r * 0.95, r * 0.7, h * 0.03, 26); for (let i = 0; i < 12; i++) s.cyl('#39424d', x + Math.cos((i / 12) * TAU) * r * 0.88, y + h * 0.81, z + Math.sin((i / 12) * TAU) * r * 0.88, r * 0.03, r * 0.03, h * 0.05, 5); s.add(new THREE.TorusGeometry(r * 0.88, r * 0.03, 5, 26).rotateX(Math.PI / 2), '#39424d', [x, y + h * 0.86, z])
  s.cyl('#ffe9a0', x, y + h * 0.81, z, r * 0.4, r * 0.4, h * 0.09, 18); for (let i = 0; i < 6; i++) s.cyl('#39424d', x + Math.cos((i / 6) * TAU) * r * 0.42, y + h * 0.81, z + Math.sin((i / 6) * TAU) * r * 0.42, r * 0.035, r * 0.035, h * 0.09, 5); s.lathe(band, x, y + h * 0.9, z, [[r * 0.62, 0], [r * 0.4, h * 0.05], [r * 0.06, h * 0.09], [0, h * 0.13]], 22); s.box('#6b4a34', x, y, z + r * 1.0, r * 0.4, h * 0.09, r * 0.08)
}
/** Arbre géant : tronc noueux, racines, houppier en grappes. */
export const greatTree = (s: Sculpt, x: number, y: number, z: number, r: number, h: number, crown: number, wood: string, greens: string[]) => {
  s.lathe(wood, x, y - r * 0.4, z, [[r * 2.1, 0], [r * 1.35, h * 0.08], [r, h * 0.22], [r * 0.9, h * 0.6], [r * 1.05, h * 0.8], [r * 1.5, h]], 24)
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; s.tube(shade(wood, 0.8), [[1.9, 0], [1.1, 0.12], [1.0, 0.35], [0.94, 0.65], [1.35, 0.98]].map(([q, t], k) => { const b = a + Math.sin(i * 3 + k) * 0.14; return [x + Math.cos(b) * r * q, y - r * 0.35 + t * h, z + Math.sin(b) * r * q] as [number, number, number] }), r * 0.13, r * 0.07, 14, 5) }
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.3; s.tube(wood, [[x + Math.cos(a) * r, y + h * 0.12, z + Math.sin(a) * r], [x + Math.cos(a) * r * 2.1, y + r * 0.2, z + Math.sin(a) * r * 2.1], [x + Math.cos(a + 0.2) * r * 3.3, y - r * 0.35, z + Math.sin(a + 0.2) * r * 3.3]], r * 0.34, r * 0.12, 10, 7); s.tube(wood, [[x, y + h * 0.72, z], [x + Math.cos(a) * crown * 0.45, y + h * 0.93, z + Math.sin(a) * crown * 0.45], [x + Math.cos(a) * crown * 0.75, y + h * 1.05, z + Math.sin(a) * crown * 0.75]], r * 0.3, r * 0.1, 8, 7) }
  for (let i = 0; i < 26; i++) { const a = i * 2.4, q = crown * 0.86 * Math.sqrt(i / 26); s.puff(shade(greens[0], 0.82), x + Math.cos(a) * q, y + h * 1.08 - (q * q) / crown * 0.42, z + Math.sin(a) * q, crown * 0.3, 0.72) }
  for (let i = 0; i < 84; i++) { const a = i * 2.4 + 1, q = crown * Math.sqrt(i / 84); s.puff(greens[i % greens.length], x + Math.cos(a) * q, y + h * 1.08 + crown * 0.26 - (q * q) / crown * 0.62 + (i % 3) * crown * 0.03, z + Math.sin(a) * q, crown * (0.13 + (i % 4) * 0.014), 0.82) }
}
/** Inscriptions en relief : traits de pinceau `[x, y]…` dans un carré de côté 1. */
export const KANJI: Record<string, number[][]> = {
  九: [[-0.4, 0.22, 0.24, 0.24, 0.2, -0.28, 0.32, -0.42, 0.5, -0.28], [-0.06, 0.5, -0.1, 0.05, -0.45, -0.45]],
  蛇: [[-0.5, 0.3, -0.12, 0.3, -0.12, 0, -0.5, 0, -0.5, 0.3], [-0.31, 0.5, -0.31, -0.4], [-0.52, -0.42, -0.08, -0.32], [0.26, 0.52, 0.26, 0.36], [0.02, 0.14, 0.02, 0.3, 0.52, 0.3, 0.48, 0.14], [0.44, 0.08, 0.14, -0.08], [0.13, 0.2, 0.13, -0.36, 0.5, -0.38, 0.52, -0.2]],
  海: [[-0.5, 0.42, -0.38, 0.3], [-0.55, 0.12, -0.43, 0.02], [-0.52, -0.42, -0.34, -0.08], [-0.1, 0.52, -0.22, 0.22], [-0.12, 0.34, 0.5, 0.34], [-0.05, 0.15, -0.12, -0.32, 0.42, -0.32, 0.4, 0.15, -0.05, 0.15], [-0.25, -0.08, 0.55, -0.08], [0.16, 0.12, 0.13, -0.3]],
  軍: [[-0.5, 0.24, -0.5, 0.42, 0.5, 0.42, 0.5, 0.24], [-0.35, 0.26, 0.35, 0.26], [-0.28, 0.12, 0.28, 0.12, 0.28, -0.15, -0.28, -0.15, -0.28, 0.12], [-0.28, -0.02, 0.28, -0.02], [-0.5, -0.3, 0.5, -0.3], [0, 0.36, 0, -0.55]],
}
export const LETTER: Record<string, string> = { A: '00 04 14 10|02 12', B: '00 04 14 13 02 12 10 00', E: '14 04 00 10|02 12', H: '00 04|10 14|02 12', I: 'A0 A4', K: '00 04|14 02 10', L: '04 00 10', M: '00 04 A2 14 10', N: '00 04 10 14', O: '00 04 14 10 00', R: '00 04 14 12 02 10', S: '14 04 02 12 10 00', T: '04 14|A0 A4', Y: '04 A2 14|A2 A0' }
export const stroke = (s: Sculpt, c: string, p: number[], x: number, y: number, z: (u: number, v: number) => number, k: number, r: number) => { for (let i = 2; i < p.length; i += 2) s.tube(c, [0, 0.5, 1].map((t) => { const u = x + (p[i - 2] + (p[i] - p[i - 2]) * t) * k, v = y + (p[i - 1] + (p[i + 1] - p[i - 1]) * t) * k; return [u, v, z(u, v)] as [number, number, number] }), r, r * 0.85, 3, 5) }
export const kanji = (s: Sculpt, c: string, g: string, x: number, y: number, z: (u: number, v: number) => number, k: number) => KANJI[g].forEach((p) => stroke(s, c, p, x, y, z, k, k * 0.045))
export const words = (s: Sculpt, c: string, text: string, x: number, y: number, z: (u: number, v: number) => number, k: number) => [...text].forEach((g, i) => LETTER[g]?.split('|').forEach((l) => stroke(s, c, l.split(' ').flatMap((q) => [(q[0] === 'A' ? 0.5 : +q[0]) * 0.62 + (i - text.length / 2) * 0.95, +q[1] * 0.26 - 0.5]), x, y, z, k, k * 0.085)))
/** Piton rocheux coiffé de verdure. */
export const crag = (s: Sculpt, c: string, x: number, y: number, z: number, r: number, h: number, green = '#5a9a45') => { s.lathe((_, v) => shade(c, 0.86 + 0.16 * Math.sin(v * 60 + x * 30)), x, y - r * 0.3, z, [[r * 1.35, 0], [r * 1.05, h * 0.18], [r * 0.95, h * 0.45], [r * 0.7, h * 0.7], [r * 0.62, h * 0.92], [r * 0.3, h], [0, h]], 9); for (let i = 0; i < 4; i++) s.puff(green, x + Math.cos(i * 1.7) * r * 0.35, y + h - r * 0.25, z + Math.sin(i * 1.7) * r * 0.35, r * 0.42, 0.6) }
/** Fenêtre encadrée, tournée vers +z. */
export const pane = (s: Sculpt, x: number, y: number, z: number, w: number, h: number, glass = '#4d6473', frame = '#fff8e8') => { s.box(frame, x, y - h * 0.08, z, w * 1.36, h * 1.16, w * 0.12); s.box(glass, x, y, z + w * 0.05, w, h, w * 0.1); s.box(frame, x, y, z + w * 0.09, w * 0.09, h, w * 0.08); s.box(shade(frame, 0.8), x, y - h * 0.14, z + w * 0.06, w * 1.6, h * 0.07, w * 0.26) }
export const skull = (s: Sculpt, c: string, x: number, y: number, z: number, r: number) => {
  const low = shade(c, 0.78), ink = '#1a141a'
  s.at([x, y, z], 0, r, () => {
    s.loft((_, h) => (h < 0.25 ? low : c), [[-1.02, 0.42, 0.35, 1.15], [-0.75, 0.86, 0.08, 1.56], [-0.2, 1.03, -0.05, 1.74], [0.3, 0.98, 0.02, 1.66], [0.68, 0.84, 0.16, 1.4], [0.88, 0.6, 0.34, 1.12]], 44)
    s.loft(() => c, [[0.1, 0.72, -0.12, 0.5], [0.6, 0.66, -0.12, 0.52], [0.92, 0.52, -0.06, 0.46], [1.02, 0.36, 0.0, 0.36]], 30) // mâchoire supérieure
    for (const d of [-1, 1]) {
      s.add(new THREE.SphereGeometry(0.29, 28, 20), ink, [d * 0.38, 0.72, 0.78], [0, d * 0.32, d * -0.22], [1.08, 0.92, 0.5]); s.add(new THREE.TorusGeometry(0.3, 0.062, 10, 32), c, [d * 0.385, 0.72, 0.8], [0, d * 0.34, d * -0.22], [1.08, 0.92, 1])
      s.tube(c, [[d * 0.08, 0.93, 0.98], [d * 0.36, 1.06, 0.93], [d * 0.7, 0.93, 0.66]], 0.085, 0.05, 16, 10); s.add(new THREE.SphereGeometry(0.2, 20, 14), c, [d * 0.68, 0.4, 0.5], [0, d * 0.5, 0], [0.9, 0.7, 1.25])
      s.add(new THREE.ConeGeometry(0.085, 0.24, 12), ink, [d * 0.06, 0.44, 0.985], [-0.16, 0, d * 0.16], [1, 1, 0.5]); s.tube(low, [[d * 0.2, 1.62, 0.36], [d * 0.27, 1.5, 0.52], [d * 0.2, 1.4, 0.65], [d * 0.29, 1.28, 0.75]], 0.012, 0.005, 14, 5) // nez et fêlures
    }
    for (let i = -4; i <= 4; i++) { const k = Math.abs(i) / 4, X = i * 0.118, Z = 0.99 - k * k * 0.24; s.add(new THREE.CapsuleGeometry(0.05, 0.17, 5, 12), i % 2 ? '#efe6d4' : '#e2d8c4', [X, -0.12, Z], [0.06, 0, 0], [1, 1, 0.75]); s.add(new THREE.CapsuleGeometry(0.046, 0.1, 5, 12), '#e2d8c4', [X, -0.38, Z - 0.02], [0, 0, 0], [1, 1, 0.75]) }
    s.loft(() => low, [[0.1, 0.62, -0.62, -0.36], [0.6, 0.6, -0.62, -0.4], [0.88, 0.48, -0.62, -0.42], [0.98, 0.3, -0.58, -0.44]], 26)
  })
}
export const fortress = (s: Sculpt, x: number, y: number, z: number, k: number, wall = '#f1f1ea', roof = '#4a78a6') => s.at([x, y, z], 0, k, () => {
  const low = shade(wall, 0.82)
  s.box('#b9bab2', 0, -0.05, 0, 1.6, 0.12, 1.1); s.box('#c9cbc4', 0, 0.07, 0, 1.54, 0.1, 1.04); for (const d of [-1, 1]) for (let i = 0; i < 9; i++) s.box('#a5a79f', (i / 4 - 1) * 0.74, -0.05, d * 0.535, 0.05, 0.2, 0.05) // contreforts
  for (let i = 0; i < 22; i++) for (const d of [-1, 1]) s.box('#dcded6', (i / 21 - 0.5) * 1.5, 0.17, d * 0.5, 0.04, 0.045, 0.03)
  for (const [h, w, t] of [[0.17, 1.2, 0.39], [0.68, 0.84, 0.32], [1.1, 0.5, 0.3]]) {
    const d = w * 0.62, n = Math.round(w * 9)
    s.box(wall, 0, h, 0, w, t, d); s.box(low, 0, h + t * 0.05, 0, w * 1.02, t * 0.08, d * 1.03); s.box('#d8b44a', 0, h + t * 0.88, 0, w * 1.02, t * 0.05, d * 1.03)
    s.pagoda(shade(roof, 0.75), 0, h + t - 0.025, 0, w * 1.27, 0.1, 0.66); s.pagoda(roof, 0, h + t, 0, w * 1.22, 0.18, 0.66)
    for (let i = 0; i < n; i++) for (const e of [0, Math.PI]) s.at([0, 0, 0], e, 1, () => pane(s, ((i + 0.5) / n - 0.5) * w * 0.92, h + t * 0.34, d / 2 + 0.002, 0.044, t * 0.36, i % 3 ? '#4f6070' : '#f2cf7a'))
    for (let i = 0; i < 5; i++) for (const e of [1, -1]) s.at([0, 0, 0], (e * Math.PI) / 2, 1, () => pane(s, ((i + 0.5) / 5 - 0.5) * d * 0.86, h + t * 0.34, w / 2 + 0.002, 0.044, t * 0.36))
  }
  s.pagoda(roof, 0, 1.44, 0, 0.42, 0.28, 0.66); s.cyl('#e0b84a', 0, 1.7, 0, 0.004, 0.012, 0.2, 6); s.box(roof, 0.075, 1.8, 0, 0.14, 0.08, 0.006)
  for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) tower(s, wall, roof, a * 0.76, -0.05, b * 0.5, 0.1, 0.72)
  for (let i = 0; i < 5; i++) s.box(i % 2 ? '#c9cbc4' : '#dcdcd4', 0, -0.05 + i * 0.045, 0.72 - i * 0.035, 0.36, 0.045, 0.1 + 0.0 * i) // perron
  s.box(low, 0, 0.17, 0.4, 0.3, 0.3, 0.05); s.box('#5d3f2a', 0, 0.17, 0.428, 0.2, 0.23, 0.02); for (const d of [-1, 1]) { s.cyl(wall, d * 0.15, 0.17, 0.46, 0.022, 0.026, 0.3, 10); s.box(roof, d * 0.26, 0.24, 0.385, 0.07, 0.24, 0.01) }
})
export const manor = (s: Sculpt, x: number, y: number, z: number, k: number, wall: string, roof: string) => s.at([x, y, z], 0, k, () => {
  const low = shade(wall, 0.8), dark = shade(roof, 0.74)
  s.box(shade(wall, 0.68), 0, -0.06, 0, 1.12, 0.1, 0.68) // soubassement
  s.box(wall, 0, 0, 0, 1, 0.55, 0.55); for (const h of [0.27, 0.52]) s.box(low, 0, h, 0, 1.03, 0.025, 0.58)
  s.gable(dark, 0, 0.535, 0, 0.7, 0.4, 1.1, Math.PI / 2); s.gable(roof, 0, 0.55, 0, 0.67, 0.41, 1.12, Math.PI / 2); s.box(dark, 0, 0.95, 0, 1.14, 0.02, 0.03)
  for (let i = 0; i < 7; i++) if (i !== 3) for (const h of [0.08, 0.33]) { pane(s, (i / 6 - 0.5) * 0.7, h, 0.276, 0.05, 0.12, (i + (h > 0.2 ? 1 : 0)) % 3 ? '#f2c65a' : '#4d6473'); s.at([0, 0, 0], Math.PI, 1, () => pane(s, (i / 6 - 0.5) * 0.7, h, 0.276, 0.05, 0.12)) }
  for (const d of [-0.26, 0, 0.26]) { s.box(wall, d, 0.6, 0.2, 0.11, 0.13, 0.14); s.gable(dark, d, 0.73, 0.2, 0.15, 0.09, 0.17); pane(s, d, 0.625, 0.272, 0.05, 0.075, '#f2c65a') } // lucarnes
  s.box(low, 0, 0, 0.3, 0.2, 0.28, 0.07); s.gable(roof, 0, 0.28, 0.3, 0.26, 0.09, 0.1); s.box('#5d3f2a', 0, 0, 0.338, 0.1, 0.19, 0.01); for (let i = 0; i < 3; i++) s.box('#cfc6b2', 0, -0.06 + i * 0.02, 0.44 - i * 0.03, 0.26 - i * 0.03, 0.02, 0.1)
  tower(s, wall, roof, -0.5, -0.05, 0.25, 0.14, 0.9); tower(s, wall, roof, 0.5, -0.05, 0.25, 0.14, 0.9); tower(s, wall, roof, -0.48, 0, -0.24, 0.1, 0.72); tower(s, wall, roof, 0.48, 0, -0.24, 0.1, 0.72); tower(s, wall, roof, 0, 0.3, -0.08, 0.13, 0.95)
  s.box('#8a6a58', 0.3, 0.7, -0.12, 0.06, 0.28, 0.06)
})
/** Rocher dressé aux flancs ravinés : `profile` donne le rayon à chaque hauteur (0 à 1), `grass` coiffe le sommet. */
export const spire = (s: Sculpt, c: string, x: number, y: number, z: number, r: number, h: number, profile: number[] = [1.35, 1, 0.9, 0.86, 0.74], grass = '') => {
  const seg = 22, rows = 16, pos: number[] = [], idx: number[] = [], seed = Math.abs(x * 31 + z * 57) + 5
  const at = (t: number) => { const f = Math.min(0.9999, t) * (profile.length - 1), i = Math.floor(f); return profile[i] + (profile[i + 1] - profile[i]) * (f - i) }
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= seg; j++) {
    const a = ((j % seg) / seg) * TAU, t = i / rows, u = Math.cos(a), v = Math.sin(a), k = 0.68 + 0.5 * noise(u * 2.6 + seed, v * 2.6 + t * 1.6 + seed) + 0.24 * (noise(u * 7 + seed, v * 7 + t * 5) - 0.5)
    pos.push(u * r * at(t) * k, h * t + (i === rows ? h * 0.07 * (noise(u * 3 + seed, v * 3) - 0.5) : 0), v * r * at(t) * k)
    if (i < rows && j < seg) { const q = i * (seg + 1) + j; idx.push(q, q + seg + 1, q + 1, q + 1, q + seg + 1, q + seg + 2) }
  }
  const top = pos.length / 3; pos.push(0, h * 1.02, 0); for (let j = 0; j < seg; j++) { const q = rows * (seg + 1) + j; idx.push(q, top, q + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
  s.add(g, (u, v, w) => shade(c, 0.74 + 0.34 * noise(Math.atan2(w, u) * 4 + seed, v * 16 + seed) + 0.12 * Math.min(1, v / h)), [x, y, z])
  if (grass) for (let i = 0; i < 6; i++) { const a = i * 2.4, q = r * at(1) * 0.5 * Math.sqrt(i / 6); s.puff(grass, x + Math.cos(a) * q, y + h * 1.0, z + Math.sin(a) * q, r * at(1) * 0.42, 0.5) }
}
