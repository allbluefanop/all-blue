import * as THREE from 'three'
import { DEEP, GREEN, TAU, crag, flag, fortress, greatTree, house, kanji, keep, manor, pane, shade, spire, stroke, torii, tower, words } from './kit.ts'
import { clamp, fbm, noise } from './math.ts'
import type { Sculpt } from './sculpt.ts'
import { DELTA, RING, type Shape } from './shapes.ts'
import type { Waters } from './water.ts'

/** Îles resculptées d'après leur description dans l'œuvre ; chaque commentaire dit ce que l'on en sait. */
export type Build = (s: Sculpt, H: (x: number, z: number) => number, rand: () => number, w: Waters, shape: Shape) => void
type V3 = [number, number, number]

/** Murs écroulés d'une maison sans toit. */
const ruin = (s: Sculpt, x: number, y: number, z: number, w: number, d: number, h: number, ry: number, wall: string, rand: () => number) => s.at([x, y, z], ry, 1, () => {
  for (const [len, off, side] of [[w, d / 2, 0], [w, -d / 2, 0], [d, w / 2, 1], [d, -w / 2, 1]]) {
    const n = Math.max(3, Math.round(len / 0.012)), T = 0.007
    let k = 0.4 + rand() * 0.6
    for (let i = 0; i < n; i++) {
      k = clamp(k + (rand() - 0.5) * 0.55, 0.1, 1)
      const t = ((i + 0.5) / n - 0.5) * len, L = (len / n) * 1.03, c = shade(wall, 0.84 + rand() * 0.2), hole = k > 0.6 && i % 3 === 1
      const put = (from: number, to: number) => s.box(c, side ? off : t, from, side ? t : off, side ? T : L, to - from, side ? L : T)
      if (hole) { put(-0.012, h * 0.28); put(h * 0.55, h * k) } else put(-0.012, h * k)
    }
  }
  for (let i = 0; i < 7; i++) s.box(shade(wall, 0.7 + rand() * 0.25), (rand() - 0.5) * w * 1.7, -0.003, (rand() - 0.5) * d * 1.7, 0.006 + rand() * 0.009, 0.005 + rand() * 0.006, 0.007 + rand() * 0.007, rand() * 3)
})
/** Tour éventrée, plus haute d'un côté. */
const stump = (s: Sculpt, x: number, y: number, z: number, r: number, h: number, wall: string, rand: () => number) => {
  const n = 18, lean = rand() * TAU
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, k = 0.42 + 0.5 * (0.5 + 0.5 * Math.cos(a - lean)) + (rand() - 0.5) * 0.18; s.box(shade(wall, 0.84 + rand() * 0.2), x + Math.cos(a) * r, y - 0.012, z + Math.sin(a) * r, r * 0.2, h * k + 0.012, (r * TAU) / n * 1.06, -a) }
  s.cyl(shade(wall, 0.72), x, y - 0.012, z, r * 1.12, r * 1.18, 0.022, 20); s.cyl(shade(wall, 0.55), x, y, z, r * 0.9, r * 0.9, h * 0.3, 18)
}
const column = (s: Sculpt, x: number, y: number, z: number, r: number, h: number, c: string, capital = true) => { s.cyl(shade(c, 0.85), x, y - 0.006, z, r * 1.4, r * 1.5, r * 0.8, 14); s.cyl(c, x, y, z, r * 0.88, r, h, 14); if (capital) s.box(shade(c, 0.94), x, y + h - 0.002, z, r * 3, r * 0.8, r * 3) }
/** Dessous rocheux d'une terre qui flotte. */
const keel = (s: Sculpt, X: number, Y: number, Z: number, edge: (a: number) => number, depth: number, tone: string) => {
  const segs = 72, rings = 9, pos: number[] = [], idx: number[] = []
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= segs; j++) {
    const a = (j / segs) * TAU, t = i / rings, c = Math.cos(a), v = Math.sin(a), q = edge(a) * (1 - 0.94 * t ** 1.5) * (1 + (i ? 0.26 : 0) * (noise(c * 3.2 + t * 4 + X * 9 + 20, v * 3.2 + Z * 9 + 20) - 0.5))
    pos.push(X + c * q, Y - depth * t ** 0.85 * (0.75 + 0.5 * fbm(c * 1.7 + 9 + X, v * 1.7 + 9)), Z + v * q)
    if (i < rings && j < segs) { const k = i * (segs + 1) + j; idx.push(k, k + 1, k + segs + 2, k, k + segs + 2, k + segs + 1) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
  s.add(g, (_, y) => shade(tone, 0.72 + 0.2 * Math.abs(Math.sin((y - Y) * 38)) + 0.25 * clamp(1 + (y - Y) / depth, 0, 1)))
}
/** Petite île volante : prairie, falaise et quille de roche. */
const islet = (s: Sculpt, X: number, Y: number, Z: number, r: number, grass: string, rock: string, plant: (x: number, y: number, z: number, i: number) => void, n = 16) => {
  const edge = (a: number) => r * (0.86 + 0.2 * Math.sin(a * 3 + X * 7) + 0.09 * Math.sin(a * 7 + Z * 5)), g = new THREE.CylinderGeometry(1, 1.02, 0.03, 48, 1), q = g.getAttribute('position')
  for (let i = 0; i < q.count; i++) { const u = q.getX(i), v = q.getZ(i), e = edge(Math.atan2(v, u)); q.setXYZ(i, u * e, q.getY(i), v * e) }
  g.computeVertexNormals(); s.add(g, (_, y) => (y > 0.01 ? grass : shade(rock, 0.95)), [X, Y - 0.015, Z])
  keel(s, X, Y - 0.028, Z, (a) => edge(a) * 1.02, r * 1.25, rock)
  for (let i = 0; i < n; i++) { const a = i * 2.4 + X, m = edge(a) * 0.82 * Math.sqrt((i + 0.6) / n); plant(X + Math.cos(a) * m, Y, Z + Math.sin(a) * m, i) }
}
const bush = (greens: string[], k = 1) => (s: Sculpt) => (x: number, y: number, z: number, i: number) => { const t = (0.017 + (i % 4) * 0.004) * k; s.cyl('#6b4a2e', x, y - 0.004, z, 0.003 * k, 0.004 * k, t * 1.2, 5); s.puff(greens[i % greens.length], x, y + t * 1.5, z, t, 0.95) }
const fir = (s: Sculpt, c: string, x: number, y: number, z: number, h: number) => { s.cyl('#5d4430', x, y - 0.004, z, h * 0.05, h * 0.07, h * 0.3, 5); for (let i = 0; i < 3; i++) s.add(new THREE.ConeGeometry(h * (0.3 - i * 0.07), h * 0.45, 9), i % 2 ? shade(c, 1.08) : c, [x, y + h * (0.38 + i * 0.25), z]) }
/** Iceberg à facettes, au ras de l'eau. */
const berg = (s: Sculpt, x: number, z: number, r: number, h: number, seed: number) => {
  const g = new THREE.IcosahedronGeometry(1, 1), a = g.getAttribute('position')
  for (let i = 0; i < a.count; i++) { const k = 0.7 + 0.6 * noise(a.getX(i) * 2 + seed * 3 + 30, a.getZ(i) * 2 + a.getY(i) + 30); a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k) }
  g.computeVertexNormals(); s.add(g, (_, y) => (y > 0.45 ? '#ffffff' : y > 0 ? '#dff1fa' : '#a5d6ec'), [x, h * 0.18, z], [0, seed, 0], [r, h, r * 0.8])
}
/** Tour en forme de glace à l'eau : corps droit, sommet arrondi. */
const popsicle = (s: Sculpt, x: number, y: number, z: number, w: number, h: number, c: string, ry = 0) => s.at([x, y, z], ry, 1, () => {
  const d = w * 0.62, trim = shade(c, 0.82), body = h - w / 2
  s.box(trim, 0, -0.012, 0, w * 1.1, 0.02, d * 1.15); s.box(c, 0, 0, 0, w, body, d); s.add(new THREE.CylinderGeometry(w / 2, w / 2, d, 28, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), c, [0, body, 0])
  for (const e of [-0.2, 0.2]) s.box(trim, e * w, w * 0.4, 0, w * 0.1, body - w * 0.35, d * 1.04) // rainures du bâtonnet glacé
  const n = Math.max(1, Math.floor(body / (w * 0.8))); for (let i = 0; i < n; i++) for (const e of [0, Math.PI]) s.at([0, 0, 0], e, 1, () => pane(s, 0, w * 0.5 + i * w * 0.75, d / 2 + 0.0008, w * 0.16, w * 0.3, i % 2 ? '#f2cf7a' : '#4d6473'))
  s.box('#6b4a34', 0, 0, d / 2, w * 0.24, w * 0.34, 0.003)
})
/** Coffre ouvert, et vide. */
const chest = (s: Sculpt, x: number, y: number, z: number, k: number, ry: number) => s.at([x, y, z], ry, k, () => {
  const W = '#8a5a34', G = '#d9a93a'
  s.box(W, 0, 0, 0, 1, 0.5, 0.62); s.box('#2a1a12', 0, 0.44, 0, 0.88, 0.065, 0.5); s.add(new THREE.CylinderGeometry(0.31, 0.31, 1, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), W, [0, 0.62, -0.42], [-1.25, 0, 0])
  for (const d of [-0.4, 0, 0.4]) { s.box(G, d, -0.01, 0, 0.09, 0.52, 0.65); s.add(new THREE.CylinderGeometry(0.325, 0.325, 0.09, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), G, [d, 0.62, -0.42], [-1.25, 0, 0]) } s.box(G, 0, 0.3, 0.32, 0.16, 0.18, 0.04)
})
/** Volume tubulaire effilé aux deux bouts. */
const horn = (s: Sculpt, c: string, pts: V3[], r: number, tip = 0.12) => { const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), at = (a: number, b: number) => Array.from({ length: 6 }, (_, i) => curve.getPoint(a + ((b - a) * i) / 5).toArray() as V3); s.tube(c, at(0, 0.45), r * 0.92, r, 12, 12); s.tube(c, at(0.45, 1), r, r * tip, 14, 12); s.ball(c, ...pts.at(-1)!, r * tip * 1.05) }

export const ISLES: Record<string, Build> = {
  /** Ville en ruine sur une île du ciel, retenue par une foule de ballons collés sous elle (ch. 795, SBS tome 80). */
  balloon(s, H, rand, _, shape) {
    const W = ['#d8b98c', '#c99f78', '#e6cfa4', '#b98f70', '#d9c4a8'], T = ['#a5523a', '#7f6a58', '#8a4634']
    for (let ring = 0; ring < 4; ring++) { const q = 0.21 + ring * 0.125, n = 6 + ring * 4; for (let i = 0; i < n; i++) {
      const a = ((i + (ring % 2) * 0.5) / n) * TAU, x = Math.cos(a) * q, z = Math.sin(a) * q - 0.03, y = H(x, z), c = W[(i * 3 + ring) % 5]; if (q > shape.coast(a) - 0.09 || y < 0.03) continue
      const w = 0.062 + rand() * 0.03, kind = (i + ring * 2) % 5
      if (kind === 3) stump(s, x, y, z, 0.028 + rand() * 0.012, 0.18 + rand() * 0.13, c, rand)
      else if (kind === 1) s.at([x, y, z], Math.PI / 2 - a, 1, () => { // immeuble encore debout, toit à demi crevé
        const h = 0.1 + rand() * 0.09, d = w * 0.78; s.box(shade(c, 0.8), 0, -0.015, 0, w * 1.08, 0.025, d * 1.08); s.box(c, 0, 0, 0, w, h, d); s.box(shade(c, 0.82), 0, h * 0.48, 0, w * 1.04, 0.006, d * 1.04)
        for (let f = 0; f < 3; f++) for (const e of [-0.28, 0.02, 0.3]) for (const g of [1, -1]) s.box('#2f2a2a', e * w, h * (0.12 + f * 0.3), g * (d / 2 + 0.0004), w * 0.15, h * 0.15, 0.001)
        s.gable(T[i % 3], -w * 0.16, h, 0, d * 1.15, w * 0.42, w * 0.72, Math.PI / 2); for (let k = 0; k < 4; k++) s.box(shade(c, 0.9), w * 0.3 + (k % 2) * w * 0.14, h, (k - 1.5) * d * 0.24, w * 0.12, 0.006 + rand() * 0.02, d * 0.16) })
      else ruin(s, x, y, z, w, w * 0.8, 0.075 + rand() * 0.07, Math.PI / 2 - a, c, rand)
    } }
    const y = H(0, -0.05), C = '#ecd9b2' // le grand bâtiment central, éventré
    for (let i = 0; i < 3; i++) s.cyl(i % 2 ? '#cdb48c' : '#dcc7a0', 0, y - 0.02 + i * 0.014, -0.05, 0.15 - i * 0.012, 0.155 - i * 0.012, 0.016, 40)
    stump(s, 0, y + 0.02, -0.05, 0.09, 0.36, C, rand); stump(s, 0.045, y + 0.02, -0.03, 0.045, 0.5, shade(C, 0.94), rand); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; column(s, Math.cos(a) * 0.124, y + 0.018, -0.05 + Math.sin(a) * 0.124, 0.0085, 0.06 + ((i * 7) % 5) * 0.022, C, i % 3 !== 1) }
    for (const [x, z, a] of [[0.3, 0.24, 0.5], [-0.34, 0.2, -0.6], [0.05, 0.42, 0.1]]) { const b = H(x, z); s.at([x, b, z], a, 1.3, () => { for (const d of [-1, 1]) s.box(C, d * 0.035, -0.01, 0, 0.016, 0.085, 0.018); s.add(new THREE.TorusGeometry(0.035, 0.008, 8, 18, a > 0 ? Math.PI : Math.PI * 0.6), C, [0, 0.074, 0]) }) } // arches
    for (let i = 0; i < 60; i++) { const a = rand() * TAU, q = 0.12 + rand() * 0.5, x = Math.cos(a) * q, z = Math.sin(a) * q; if (H(x, z) > 0.03) s.box(shade(W[i % 5], 0.85), x, H(x, z) - 0.003, z, 0.014 + rand() * 0.016, 0.009 + rand() * 0.012, 0.014, a * 3) }
    // Sous les nuages, des centaines de ballons entassés soutiennent l'île
    const POP = ['#e8483f', '#f7c23a', '#3f9be0', '#6cc24a', '#f285b8', '#9a6fd8', '#ff8f3a', '#4fc7c0'], ball = new THREE.SphereGeometry(1, 14, 10), knot = new THREE.ConeGeometry(0.2, 0.26, 6)
    ;[[56, 1.15, -0.2], [58, 1.14, -0.32], [52, 1.05, -0.43], [44, 0.9, -0.53], [34, 0.71, -0.61], [22, 0.48, -0.67], [10, 0.22, -0.71]].forEach(([n, k, Y0], ring) => { for (let i = 0; i < n; i++) {
      const a = ((i + (ring % 2) * 0.5 + rand() * 0.4) / n) * TAU, q = (0.78 * 0.6 + shape.coast(a) * 0.4) * k, r = 0.056 + rand() * 0.026, Y = Y0 - rand() * 0.045, c = POP[Math.floor(rand() * 8)], x = Math.cos(a) * q, z = Math.sin(a) * q
      s.add(ball, (u, v, w) => (u * -0.4 + v * 0.75 + w * 0.5 > 0.86 ? shade(c, 1.5) : c), [x, Y, z], [0, 0, 0], [r, r * 1.2, r]); s.add(knot, shade(c, 0.8), [x, Y - r * 1.28, z], [0, 0, 0], [r, r, r])
      if (i % 3 === 0) s.tube('#efe9dc', [[x, Y - r * 1.35, z], [x + 0.008, Y - r * 1.9, z], [x - 0.005, Y - r * 2.7, z + 0.004]], 0.0012, 0.0012, 4, 3)
    } })
  },
  /** Un haut rocher presque à pic, cinq coffres vides à son sommet, et la forêt tout autour (ch. 22). */
  rare(s, H) {
    const y = H(0, -0.05), R = '#a08e74', h = 0.52
    spire(s, R, 0, y - 0.04, -0.05, 0.12, h + 0.04, [1.5, 1.12, 0.98, 0.95, 1.05, 1.12])
    s.cyl('#8f9a5c', 0, y + h - 0.012, -0.05, 0.1, 0.09, 0.016, 20); for (let i = 0; i < 9; i++) { const a = i * 0.7; s.puff(shade(R, 0.95), Math.cos(a) * 0.12, y + 0.0 + (i % 3) * 0.02, -0.05 + Math.sin(a) * 0.12, 0.04, 1.2, 0.6, 0.6) }
    for (let i = 0; i < 10; i++) { const a = i * 2.4, q = 0.098; s.puff(DEEP[i % 4], Math.cos(a) * q, y + h, -0.05 + Math.sin(a) * q, 0.018, 0.6) }
    for (const [x, z, a] of [[0, -0.09, 0], [-0.055, -0.055, 0.5], [0.055, -0.055, -0.5], [-0.032, 0.0, 0.25], [0.034, 0.0, -0.2]]) chest(s, x, y + h + 0.003, z, 0.046, a)
  },
  /** Royaume tropical aux tours en forme de glaces, château au nord, église de Kuma au sud-est (ch. 1096). */
  sorbet(s, H, rand) {
    const Y = H(0, -0.32), P = ['#f4b8c4', '#a9dcd0', '#f7e2a6', '#c9b8e6', '#f3c9a0', '#b8d8f0']
    s.box('#e3dccb', 0, Y - 0.03, -0.32, 0.3, 0.045, 0.17); for (const [x, z, w, h, c] of [[0, -0.33, 0.075, 0.36, 0], [-0.075, -0.32, 0.055, 0.26, 1], [0.075, -0.32, 0.055, 0.27, 3], [-0.128, -0.3, 0.044, 0.18, 2], [0.128, -0.3, 0.044, 0.17, 4], [-0.04, -0.265, 0.04, 0.14, 5], [0.04, -0.265, 0.04, 0.15, 0]] as const) popsicle(s, x, Y + 0.012, z, w, h, P[c])
    flag(s, '#d9574a', 0, Y + 0.37, -0.33, 0.06)
    const spots: number[][] = []; for (let i = 0; i < 90 && spots.length < 34; i++) { const a = rand() * TAU, q = 0.23 * Math.sqrt(rand()) , x = -0.02 + Math.cos(a) * q * 1.25, z = 0.0 + Math.sin(a) * q * 0.8, y = H(x, z); if (y < 0.04 || spots.some(([u, v]) => Math.hypot(u - x, v - z) < 0.05)) continue; spots.push([x, z]); popsicle(s, x, y - 0.004, z, 0.028 + rand() * 0.01, 0.06 + rand() * 0.075, P[spots.length % 6], (rand() - 0.5) * 0.7) }
    s.at([0.42, H(0.42, 0.36), 0.36], -0.3, 1.1, () => { const W = '#efe7d6', R = '#7a5a48'; s.box(W, 0, -0.01, 0, 0.07, 0.065, 0.11); s.gable(R, 0, 0.054, 0, 0.086, 0.05, 0.12); s.box(W, 0, -0.01, 0.062, 0.036, 0.12, 0.034); s.lathe(R, 0, 0.11, 0.062, [[0.028, 0], [0.012, 0.03], [0, 0.062]], 4); s.box('#e0b84a', 0, 0.17, 0.062, 0.003, 0.026, 0.003); s.box('#e0b84a', 0, 0.183, 0.062, 0.013, 0.003, 0.003); s.box('#5d3f2a', 0, -0.005, 0.0795, 0.016, 0.03, 0.002); pane(s, 0, 0.065, 0.0795, 0.009, 0.018, '#f2cf7a'); for (let i = 0; i < 3; i++) for (const d of [-1, 1]) s.at([d * 0.0352, 0.02, -0.035 + i * 0.03], (d * Math.PI) / 2, 1, () => pane(s, 0, 0, 0, 0.008, 0.02, '#f2cf7a')) })
    for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, x = 0.42 + Math.cos(a) * 0.105, z = 0.36 + Math.sin(a) * 0.105; if (i !== 7) s.box('#8a6a4c', x, H(x, z) - 0.004, z, 0.003, 0.02, 0.017, -a) } // clôture
  },
  /** Village fantôme sous la neige ; le manoir de Barrels coiffe la colline (ch. 765). */
  minion(s, H) { manor(s, 0, H(0, -0.2), -0.2, 0.19, '#8f8d8c', '#5a6270'); for (let i = 0; i < 7; i++) s.puff('#ffffff', (i - 3) * 0.026, H(0, -0.2) + 0.158 + (i % 2) * 0.012, -0.19, 0.022, 0.4, 0.4, 0.92) },
  /** Architecture chinoise ancienne au milieu de hauts pitons rocheux (ch. 704). */
  kano(s, H) {
    const y = H(0, -0.1); keep(s, 0, y, -0.1, 0.17, 5, '#c84a3a', '#2f6f5a'); torii(s, 0, H(0, 0.09), 0.09, 0.09); for (const d of [-1, 1]) keep(s, d * 0.16, H(d * 0.16, -0.06), -0.06, 0.05, 3, '#c84a3a', '#2f6f5a')
    for (const [x, z, r, h] of [[0.68, -0.2, 0.066, 0.52], [0.6, 0.35, 0.055, 0.36], [-0.66, -0.12, 0.074, 0.58], [-0.5, 0.48, 0.05, 0.3], [0.32, -0.64, 0.072, 0.62], [-0.3, -0.62, 0.066, 0.5], [0.02, -0.74, 0.05, 0.7], [0.76, 0.05, 0.036, 0.3], [-0.74, 0.14, 0.04, 0.34], [-0.52, -0.46, 0.042, 0.42]]) if (H(x, z) > 0.02) spire(s, '#a39584', x, H(x, z) - 0.03, z, r * 1.25, h, [1.4, 1, 0.8, 0.66, 0.5, 0.3, 0.12], ''); for (const [x, z, r, h] of [[0.68, -0.2, 0.066, 0.52], [-0.66, -0.12, 0.074, 0.58], [0.32, -0.64, 0.072, 0.62], [-0.3, -0.62, 0.066, 0.5]]) for (let i = 0; i < 5; i++) s.puff(DEEP[i % 4], x + Math.cos(i * 2.4) * r * 0.62, H(x, z) + h * (0.3 + i * 0.09), z + Math.sin(i * 2.4) * r * 0.62, 0.02, 0.6)
  },
  /** Ville au décor de western au fond du ravin (ch. 957 et 1154). */
  godvalley(s, H, rand) {
    const at = (u: number, v: number) => [(u + v) * Math.SQRT1_2, (u - v) * Math.SQRT1_2] as const // u le long du ravin, v en travers
    for (let i = 0; i < 9; i++) for (const d of [-1, 1]) { const [x, z] = at(-0.4 + i * 0.1, d * 0.058), y = H(x, z); if (y < 0.03) continue; s.at([x, y, z], Math.PI / 4 + (d > 0 ? Math.PI : 0), 1, () => { const h = 0.036 + rand() * 0.018, c = ['#a9794c', '#8f6440', '#b98d5e'][i % 3]; house(s, 0.05, 0.036, h, c, '#6f4a30', undefined, () => 0.5); s.box(shade(c, 1.15), 0, 0, 0.0195, 0.054, h * 1.5, 0.004); s.box('#5a3d28', 0, h * 1.5, 0.0195, 0.058, 0.004, 0.007); s.box('#6b4a34', 0, h * 0.62, 0.03, 0.054, 0.003, 0.02); for (const e of [-0.024, 0.024]) s.box('#6b4a34', e, 0, 0.038, 0.003, h * 0.62, 0.003); s.box('#4a3626', 0, 0, 0.022, 0.012, 0.024, 0.002) }) }
    for (let i = 0; i < 10; i++) { const [x, z] = at(-0.42 + i * 0.095, (i % 2 ? 1 : -1) * 0.12); s.puff('#a39a80', x, H(x, z), z, 0.028, 0.9, 0.6, 0.6) }
  },
  /** Dix îles en anneau, arbres et animaux démesurément longs (ch. 304). */
  longring(s, H, rand, w) {
    w.round(0, 0, [[0, 0.0045], [0.3, 0.0045], [0.7, 0.0045]], { color: '#39b8d0', seg: 72 })
    RING.forEach(([cx, cz, r], n) => { for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + n, q = r * 0.74 * Math.sqrt((i + 0.4) / 6), x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q, h = H(x, z), T = 0.22 + rand() * 0.2; if (h < 0.03) continue
      s.tube('#8a7a5c', [[x, h - 0.01, z], [x + 0.004, h + T, z]], 0.0052, 0.003, 4, 6); s.lathe(DEEP[i % 4], x + 0.004, h + T * 0.72, z, [[0.004, 0], [0.019, 0.03], [0.021, 0.07], [0.013, 0.12], [0, 0.16]], 10); for (let k = 0; k < 3; k++) s.puff(DEEP[k], x + Math.cos(k * 2.1) * 0.008, h + T * 0.72 + 0.03 + k * 0.032, z + Math.sin(k * 2.1) * 0.008, 0.017, 1.3)
    } })
    for (const [n, c, t] of [[1, '#fbf8f0', 1.2], [2, '#c98f5a', 0.4], [7, '#fbf8f0', 2.2]] as const) { const [x, z] = RING[n], h = H(x, z); s.at([x, h, z], t, 1, () => { s.loft(c, [[-0.12, 0.006, 0.02, 0.032], [-0.08, 0.012, 0.014, 0.036], [0.08, 0.012, 0.014, 0.036], [0.11, 0.008, 0.02, 0.034]], 14); s.ball(c, 0, 0.036, 0.118, 0.011); for (const [u, v] of [[-1, -0.08], [1, -0.08], [-1, 0.08], [1, 0.08]]) s.cyl(c, u * 0.008, 0, v, 0.0024, 0.0024, 0.018, 6) }) }
  },
  /** Collines aux sommets recourbés, ruines partout, et le château intact au bord d'un petit lac (ch. 524). */
  kuraigana(s, H, rand, w) {
    const y = H(0, -0.1), R = '#5f5a66'; manor(s, -0.03, y, -0.14, 0.27, '#77727c', '#3f3d48')
    w.round(0.13, 0.02, [[0, y + 0.004], [0.05, y + 0.004], [0.095, y + 0.005]], { color: '#3f6f8f', seg: 40 })
    for (const [x, z, k] of [[0.52, -0.3, 1], [-0.52, -0.25, 1.15], [0.5, 0.3, 0.9], [-0.48, 0.32, 0.85], [0.05, -0.62, 1.05]]) { const b = H(x, z) - 0.05, a = Math.atan2(-z, -x), c = Math.cos(a), v = Math.sin(a), p = (q: number, h: number): V3 => [x + c * q * k, b + h * k, z + v * q * k]; spire(s, R, x, b - 0.02, z, 0.13 * k, 0.24 * k, [1.4, 1, 0.8, 0.72]); horn(s, R, [p(0, 0.1), p(-0.015, 0.2), p(0.005, 0.32), p(0.07, 0.39), p(0.145, 0.375), p(0.175, 0.31)], 0.088 * k, 0.12); for (let i = 0; i < 7; i++) s.puff(shade(R, 0.9), x + Math.cos(i) * 0.09 * k, b + 0.05, z + Math.sin(i) * 0.09 * k, 0.05 * k, 0.9, 0.6, 0.6) }
    for (let i = 0; i < 15; i++) { const a = i * 2.4 + 0.5, q = 0.32 + (i % 4) * 0.07, x = Math.cos(a) * q, z = Math.sin(a) * q; if (H(x, z) < 0.04) continue; if (i % 4 === 2) stump(s, x, H(x, z), z, 0.024, 0.12, '#837d86', rand); else ruin(s, x, H(x, z), z, 0.06, 0.045, 0.06, a, '#837d86', rand) }
  },
  /** Fleurs carnivores géantes que l'on prend pour des îles ; au centre pousse une forêt comestible (ch. 524). */
  boin(s, H) {
    for (const [n, L, r0, lift, c, o] of [[8, 0.4, 0.62, 0.62, '#e274ac', Math.PI / 8], [8, 0.3, 0.58, 1.15, '#f7a6cb', 0]] as const) for (let i = 0; i < n; i++) {
      const g = new THREE.PlaneGeometry(1, 1, 14, 10).rotateX(-Math.PI / 2).translate(0.5, 0, 0), a = g.getAttribute('position'), t = (i / n) * TAU + o
      for (let k = 0; k < a.count; k++) { const u = a.getX(k), v = a.getZ(k), W = Math.sin(Math.min(1, u * 0.86 + 0.14) * Math.PI) ** 0.6; a.setXYZ(k, r0 + u * L * (1 - 0.22 * u * lift), 0.05 + L * (lift * u * u * 0.95 + 0.5 * v * v * W), v * W * L * 1.15) }
      g.computeVertexNormals(); const back = g.clone(); back.setIndex([...g.index!.array].reverse()); back.computeVertexNormals()
      s.add(g, (x, _, z) => (Math.sin(x * 60) * Math.sin(z * 60) > 0.84 ? '#fff0b8' : x > r0 + L * 0.7 ? shade(c, 1.12) : c), [0, 0, 0], [0, t, 0]); s.add(back, shade(c, 0.88), [0, 0, 0], [0, t, 0])
      if (o) for (let k = 0; k < 3; k++) s.add(new THREE.ConeGeometry(0.011, 0.05, 8), '#fff8e6', [Math.cos(t + (k - 1) * 0.12) * 0.6, 0.15, -Math.sin(t + (k - 1) * 0.12) * 0.6]) // les dents du calice
    }
    for (const [x, z] of [[0.3, -0.14], [0.36, 0.02], [0.24, -0.3], [-0.12, -0.36]]) { const y = H(x, z); s.tube('#5f9a3f', [[x, y - 0.01, z], [x + 0.005, y + 0.22, z]], 0.008, 0.005, 5, 7); for (const d of [-1, 1]) { s.lathe('#f7cf4a', x + d * 0.017, y + 0.1 + d * 0.03, z, [[0.006, 0], [0.014, 0.018], [0.012, 0.045], [0, 0.062]], 12); s.tube('#6fae48', [[x, y + 0.07, z], [x + d * 0.045, y + 0.13, z + 0.01], [x + d * 0.08, y + 0.09, z + 0.015]], 0.006, 0.002, 7, 5) } } // épis de maïs géants
    const y = H(-0.24, 0.16); greatTree(s, -0.24, y, 0.16, 0.026, 0.17, 0.13, '#7a5a3a', DEEP); for (let i = 0; i < 12; i++) s.ball('#9a4a8f', -0.24 + Math.cos(i * 2.4) * 0.11, y + 0.17 + (i % 3) * 0.02, 0.16 + Math.sin(i * 2.4) * 0.11, 0.016) // prunier
  },
  /** Terre aride, masures à la japonaise, bouquets de rochers déchiquetés (ch. 524). */
  namakura(s, H, rand) {
    for (const [X, Z] of [[0.5, -0.2], [-0.5, 0.1], [-0.2, -0.5], [0.45, 0.35], [0.15, 0.6], [-0.4, 0.45], [0.62, 0.08]]) for (let i = 0; i < 7; i++) { const a = i * 2.4 + X, q = 0.02 + rand() * 0.055, x = X + Math.cos(a) * q, z = Z + Math.sin(a) * q, y = H(x, z), h = 0.09 + rand() * 0.15; if (y > 0.025) s.add(new THREE.ConeGeometry(0.02 + rand() * 0.012, h, 5), (_, v) => (v > h * 0.1 ? '#a79a86' : '#7f7466'), [x, y + h * 0.42, z], [(rand() - 0.5) * 0.5, a, (rand() - 0.5) * 0.5]) }
  },
  /** Donjon rond à étages marqué « 海軍 MARINE », deux arches géantes, tours à toit de pagode et pont à arcades (épisode 881). */
  newmarineford(s, H) {
    const y = H(0, 0), W = '#c3ced2', L = '#dfe6e6', D = '#94a3aa', INK = '#33475c', RED = '#a8483c'
    const tiers: [number, number, number][] = [[0.43, 0, 0.235], [0.375, 0.235, 0.375], [0.325, 0.375, 0.48], [0.275, 0.48, 0.56]]
    const stone = (_: number, v: number) => shade(W, 0.93 + 0.05 * (Math.floor(v * 55) % 2) + v * 0.12)
    s.cyl('#9aa69f', 0, y - 0.05, 0, 0.5, 0.54, 0.055, 56)
    tiers.forEach(([r, h, top], k) => {
      s.lathe((u, v) => stone(u, v + h), 0, y + h, 0, [[r * 1.05, -0.02], [r, 0.03], [r * 0.985, top - h - 0.02], [r * 1.035, top - h - 0.012], [r * 1.035, top - h + 0.006], [0, top - h + 0.006]], 64)
      const n = Math.round(r * 88); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; s.box(L, Math.cos(a) * r * 1.02, y + top + 0.003, Math.sin(a) * r * 1.02, 0.012, 0.018, ((r * TAU) / n) * 0.55, -a) }
      const m = Math.round(r * 40); for (let i = 0; i < m; i++) { const a = (i / m) * TAU, front = Math.abs(((a - Math.PI / 2 + 9.4248) % TAU) - Math.PI); if (front < (k < 2 ? 0.75 : 0.2)) continue; const v = y + h + (top - h) * 0.42; s.at([Math.cos(a) * r * 0.99, v, Math.sin(a) * r * 0.99], Math.PI / 2 - a, 1, () => { s.box(INK, 0, 0, 0, 0.026, 0.03, 0.006); s.add(new THREE.CylinderGeometry(0.013, 0.013, 0.006, 14).rotateX(Math.PI / 2), INK, [0, 0.03, 0]); s.add(new THREE.TorusGeometry(0.0145, 0.003, 6, 14, Math.PI), L, [0, 0.03, 0.003]) }) }
    })
    const face = (r: number) => (u: number) => Math.sqrt(Math.max(0, r * r - u * u)) + 0.004
    words(s, INK, 'MARINE', 0, y + 0.185, face(0.43), 0.068); for (const [g, x] of [['海', -0.12], ['軍', 0.12]] as const) kanji(s, INK, g, x, y + 0.305, face(0.376), 0.115)
    stroke(s, INK, [-0.5, 0.25, -0.2, 0.42, 0, 0.1, 0.2, 0.42, 0.5, 0.25], 0, y + 0.295, face(0.376), 0.055, 0.0035) // la mouette entre les deux signes
    s.at([0, y, 0.427], 0, 1, () => { s.box(L, 0, -0.02, 0, 0.115, 0.1, 0.03); s.add(new THREE.CylinderGeometry(0.0575, 0.0575, 0.03, 26, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI), L, [0, 0.08, 0]); s.box('#7f8a6a', 0, -0.015, 0.016, 0.075, 0.09, 0.004); s.add(new THREE.CylinderGeometry(0.0375, 0.0375, 0.004, 22).rotateX(Math.PI / 2), '#7f8a6a', [0, 0.075, 0.016]); s.box(INK, 0, -0.015, 0.0185, 0.003, 0.12, 0.002); for (let i = 0; i < 4; i++) s.box(D, 0, -0.045 + i * 0.008, 0.075 - i * 0.012, 0.13, 0.01, 0.05) }) // le grand portail
    for (const [a, r, h] of [[0.95, 0.47, 0.27], [2.19, 0.47, 0.27], [0.35, 0.5, 0.2], [2.79, 0.5, 0.2], [-0.5, 0.5, 0.2], [3.64, 0.5, 0.2], [-1.3, 0.48, 0.24], [4.44, 0.48, 0.24]]) { // tours évasées, coiffées de petites pagodes
      const x = Math.cos(a) * r, z = Math.sin(a) * r; s.lathe(stone, x, y - 0.05, z, [[0.09, 0], [0.062, 0.05], [0.048, 0.13], [0.046, h], [0.06, h + 0.014], [0.06, h + 0.036], [0, h + 0.036]], 24)
      s.box('#e9e4d6', x, y + h - 0.016, z, 0.04, 0.026, 0.04); s.pagoda(D, x, y + h + 0.01, z, 0.084, 0.032); s.cyl('#e8e2d4', x, y + h + 0.03, z, 0.0018, 0.0022, 0.075, 6); s.box('#ffffff', x + 0.025, y + h + 0.075, z, 0.048, 0.026, 0.002); s.box('#3f72a3', x + 0.025, y + h + 0.084, z, 0.03, 0.006, 0.003); for (let i = 0; i < 6; i++) { const b = (i / 6) * TAU; s.box(INK, x + Math.cos(b) * 0.047, y + h * 0.55, z + Math.sin(b) * 0.047, 0.005, 0.024, 0.011, -b) }
    }
    s.box(RED, 0, y + 0.566, -0.03, 0.2, 0.03, 0.13); for (const d of [-0.075, 0.075]) { s.box('#e9e4d6', d, y + 0.596, -0.02, 0.042, 0.03, 0.05); s.pagoda(D, d, y + 0.622, -0.02, 0.075, 0.03) } keep(s, 0, y + 0.596, -0.03, 0.068, 3, '#e9e4d6', D, RED) // le bâtiment du sommet
    for (const e of [-1, 1]) { // les arches : jambes grises, voûte blanche, qui retombent sur le donjon
      const curve = new THREE.CatmullRomCurve3([[0.77, -0.12], [0.745, 0.12], [0.7, 0.4], [0.62, 0.62], [0.48, 0.77], [0.33, 0.76], [0.22, 0.65], [0.165, 0.5]].map(([x, h]) => new THREE.Vector3(x, h, -0.09))), n = 64
      for (let i = 0; i < n; i++) { const q = curve.getPoint((i + 0.5) / n), v = curve.getTangent((i + 0.5) / n), w = 0.125 - 0.045 * (i / n); s.add(new THREE.BoxGeometry(w, curve.getLength() / n * 1.18, w * 0.95), i < 25 ? '#8fa0aa' : i === 25 ? '#6f8290' : '#eef1ef', [q.x * e, y + q.y, q.z], [0, 0, (Math.atan2(v.y, v.x) - Math.PI / 2) * e]); if (i === 27) for (let j = 0; j < 4; j++) s.box(INK, q.x * e + (j - 1.5) * 0.02, y + q.y, q.z + 0.053, 0.007, 0.013, 0.004) }
      s.cyl('#8f9f94', 0.77 * e, y - 0.09, -0.09, 0.09, 0.105, 0.09, 22); s.box('#8fa0aa', 0.45 * e, y + 0.83, -0.09, 0.022, 0.03, 0.022)
    }
    for (let i = 0; i < 8; i++) { const x = 0.55 + i * 0.105, z = 0.12; s.box(W, x, -0.06, z, 0.026, y + 0.145, 0.05); if (i < 7) { s.add(new THREE.TorusGeometry(0.0415, 0.011, 8, 18, Math.PI), D, [x + 0.0525, y + 0.075, z], [0, 0, 0], [1, 1, 3]); s.box(W, x + 0.0525, y + 0.118, z, 0.108, 0.026, 0.05) } } s.box(L, 0.92, y + 0.142, 0.12, 0.79, 0.012, 0.062); for (let i = 0; i < 26; i++) for (const d of [-1, 1]) s.box(L, 0.54 + i * 0.0302, y + 0.152, 0.12 + d * 0.028, 0.016, 0.014, 0.006) // le pont à arcades file vers l'est
  },
  /** Formations rocheuses aux bosses rondes, quelques arbres dessus, forêt dense au ras de la mer (ch. 1063). */
  winner(s, H) {
    for (const [x, z, k] of [[-0.05, -0.2, 1.15], [0.4, -0.02, 0.85], [-0.45, 0.1, 0.8], [0.1, 0.32, 0.6], [-0.3, -0.5, 0.66]]) s.at([x, H(x, z) - 0.03, z], x * 5, k, () => {
      const C = '#bd7f62', tone = (_: number, v: number) => shade(C, 0.82 + 0.24 * clamp(v * 2.4, 0, 1) + 0.05 * Math.sin(v * 70))
      s.lathe(tone, 0, 0, 0, [[0.15, 0], [0.12, 0.06], [0.1, 0.14], [0.098, 0.3], [0.092, 0.4], [0.07, 0.46], [0.036, 0.49], [0, 0.5]], 28)
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.2, c = Math.cos(a), v = Math.sin(a), h = 0.05 + (i % 3) * 0.02; horn(s, shade(C, 0.92 + (i % 2) * 0.1), [[c * 0.05, h + 0.09, v * 0.05], [c * 0.13, h + 0.07, v * 0.13], [c * 0.185, h + 0.02, v * 0.185], [c * 0.215, h + 0.05 + (i % 2) * 0.03, v * 0.215]], 0.036, 0.8) }
      for (let i = 0; i < 5; i++) { const a = i * 2.4, q = 0.025 * Math.sqrt(i); bush(GREEN, 1.1)(s)(Math.cos(a) * q, 0.478 - q * 0.3, Math.sin(a) * q, i) } for (const [a, h] of [[0.9, 0.3], [3.3, 0.24], [5, 0.36]]) s.puff(C, Math.cos(a) * 0.086, h, Math.sin(a) * 0.086, 0.042, 0.9, 0.2, 0.75)
    })
  },
  /** Terre blanche battue par le vent, hauts piliers de roche et ruines où logeaient les révolutionnaires (ch. 593). */
  baltigo(s, H, rand) {
    const W = '#ece4d2', y = H(0, -0.05), D = '#cfc2a4'
    for (let i = 0; i < 24; i++) { const a = i * 2.4 + 0.3, q = 0.36 + (i % 5) * 0.085, x = Math.cos(a) * q, z = Math.sin(a) * q, h = 0.16 + rand() * 0.38, r = 0.022 + rand() * 0.026, b = H(x, z); if (b < 0.03 || (z > 0.1 && Math.abs(x) < 0.2)) continue; spire(s, W, x, b - 0.03, z, r * 1.35, h, [1.5, 1.05, 0.9, 0.95, 1, 0.9]) }
    for (let i = 0; i < 4; i++) s.box(i % 2 ? D : W, 0, y - 0.03 + i * 0.014, -0.05, 0.42 - i * 0.03, 0.016, 0.3 - i * 0.03) // temple ruiné sur son socle
    for (let i = 0; i < 8; i++) for (const z of [0.05, -0.15]) column(s, (i / 7 - 0.5) * 0.3, y + 0.025, z, 0.0095, (i * 5 + (z > 0 ? 0 : 3)) % 4 === 1 ? 0.05 + rand() * 0.04 : 0.125, W, (i * 5 + (z > 0 ? 0 : 3)) % 4 !== 1)
    s.box(W, -0.075, y + 0.15, 0.05, 0.14, 0.018, 0.026); s.box(W, 0.06, y + 0.15, -0.15, 0.19, 0.018, 0.026); s.box(shade(W, 0.94), 0, y + 0.02, -0.05, 0.2, 0.1, 0.12); s.box(D, 0, y + 0.12, -0.05, 0.215, 0.012, 0.135); s.box('#4a4238', 0, y + 0.02, 0.0105, 0.03, 0.055, 0.003); for (const d of [-1, 1]) for (const k of [0.045, 0.078]) s.box('#4a4238', d * k, y + 0.06, 0.0105, 0.01, 0.024, 0.003)
    for (const [x, z] of [[-0.27, 0.06], [0.28, 0.02], [-0.24, -0.24], [0.22, -0.26]]) stump(s, x, H(x, z), z, 0.034, 0.17, W, rand); for (const [x, z] of [[-0.12, 0.2], [0.14, 0.22], [0.32, 0.18], [-0.32, 0.2]]) ruin(s, x, H(x, z), z, 0.07, 0.05, 0.06, x * 3, W, rand); flag(s, '#3f8a5a', 0, y + 0.13, -0.05, 0.1)
  },
  /** Très grand château au-dessus du port, chaîne de montagnes déchiquetée et forêt de pins (ch. 904). */
  lulusia(s, H) { manor(s, 0.02, H(0.02, -0.12), -0.12, 0.33, '#e9e2d0', '#5f7a8f') },
  /** Rocher en forme de navire de guerre dressé au-dessus du village (anime). */
  warship(s, H) {
    const R = '#9a9790'
    const y0 = H(-0.12, 0); for (const [x, z, r, h] of [[-0.12, 0, 0.17, 0.14], [-0.14, 0.01, 0.13, 0.25], [-0.15, 0, 0.085, 0.36], [-0.155, 0, 0.034, 0.5], [0.0, 0, 0.075, 0.1], [-0.3, 0, 0.09, 0.11]]) spire(s, R, x, y0 - 0.02, z, r, h, [1.2, 1.06, 1.02, 1, 0.96], r > 0.06 ? '#6f9a4f' : '')
    for (const [x, k] of [[0.2, 1], [0.38, 0.85], [-0.5, 0.95]]) { const y = H(x, 0) - 0.01; s.puff(R, x, y + 0.02, 0, 0.075 * k, 0.8, 0.5, 0.66); for (const d of [-0.022, 0.022]) horn(s, shade(R, 0.92), [[x, y + 0.05, d], [x + Math.sign(x) * 0.08 * k, y + 0.065, d], [x + Math.sign(x) * 0.17 * k, y + 0.085, d * 1.1]], 0.016 * k, 0.6) } // rochers en guise de tourelles
    for (let i = 0; i < 13; i++) { const x = -0.7 + ((i * 37) % 13) * 0.11, z = (i % 2 ? 1 : -1) * (0.19 + (i % 3) * 0.03), y = H(x, z); if (y > 0.1) s.at([x, y, z], z > 0 ? 0 : Math.PI, 1, () => house(s, 0.036, 0.028, 0.028, '#f1e6cf', ['#b9653a', '#4f86b5'][i % 2], undefined, () => ((i * 3) % 10) / 10)) }
  },
  /** La base G-8 : une baie ceinte de falaises, une seule porte, la forteresse creusée dans le rocher central (anime). */
  navarone(s, H) {
    const y = H(0, 0), W = '#d9d6cb', B = '#4a78a6'; fortress(s, 0, y, -0.02, 0.24, '#eceae0', B)
    for (let k = 0; k < 2; k++) for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU + k * 0.12; s.at([Math.cos(a) * 0.272, y - 0.07 - k * 0.055, Math.sin(a) * 0.272], Math.PI / 2 - a, 1, () => { s.box('#4a443c', 0, -0.012, 0, 0.026, 0.024, 0.02); s.add(new THREE.CylinderGeometry(0.0055, 0.0075, 0.045, 10).rotateX(Math.PI / 2), '#2f343a', [0, 0, 0.028]) }) } // les canons du « hérisson »
    for (let i = 0; i < 20; i++) { const a = Math.PI / 2 + 0.35 + (i / 19) * (TAU - 0.7), x = Math.cos(a) * 0.545, z = Math.sin(a) * 0.545, h = H(x, z); s.at([x, Math.max(0.002, h) - 0.01, z], -Math.PI / 2 - a, 1, () => { if (i % 3) house(s, 0.05, 0.034, 0.045 + (i % 4) * 0.008, W, B, undefined, () => ((i * 7) % 10) / 10); else { s.box(W, 0, 0, 0, 0.06, 0.05, 0.05); s.add(new THREE.CylinderGeometry(0.03, 0.03, 0.052, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), B, [0, 0.05, 0]); s.box('#4f5963', 0, 0, 0.0255, 0.036, 0.04, 0.002) } }) }
    for (const d of [-1, 1]) { tower(s, W, B, d * 0.115, -0.02, 0.78, 0.034, 0.34); tower(s, W, B, d * 0.115, -0.02, 0.66, 0.028, 0.26) } s.box('#6f7a84', 0, -0.03, 0.78, 0.18, 0.2, 0.02); for (let i = 0; i < 7; i++) s.box('#4f5963', (i / 6 - 0.5) * 0.17, -0.03, 0.792, 0.006, 0.2, 0.006); s.box(W, 0, 0.17, 0.78, 0.2, 0.035, 0.04); s.add(new THREE.TorusGeometry(0.03, 0.006, 8, 24), '#e8e4d8', [0, 0.09, 0.796]) // la seule entrée
    for (let i = 0; i < 26; i++) { const x = -0.28 - i * 0.0115, t = i / 25; s.box(i % 2 ? '#b98a54' : '#a5764a', x, 0.05 + 0.02 * Math.sin(t * Math.PI), 0.02, 0.0105, 0.005, 0.03) } for (const d of [-1, 1]) s.tube('#c9a86a', [[-0.27, 0.075, 0.02 + d * 0.014], [-0.42, 0.09, 0.02 + d * 0.014], [-0.57, 0.075, 0.02 + d * 0.014]], 0.002, 0.002, 12, 5) // le pont suspendu
    for (const [x, z, a] of [[0.42, 0.12, 0.3], [-0.36, 0.3, -0.5], [0.36, -0.26, 2.1]]) s.at([x, 0.002, z], a, 1.1, () => { s.loft((_, v) => (v > 0.012 ? '#efe8d6' : '#3f5f7a'), [[-0.05, 0.003, 0, 0.022], [-0.035, 0.012, -0.004, 0.017], [0.02, 0.014, -0.005, 0.016], [0.045, 0.01, 0, 0.02]], 12); s.cyl('#6b4a2e', 0, 0.012, 0, 0.0016, 0.002, 0.07, 5); s.box('#fbf7ee', 0, 0.036, 0.002, 0.036, 0.03, 0.002) })
  },
  /** Château d'or Art nouveau dans une jungle tropicale, au milieu des glaces (anime). */
  lovely(s, H, rand) {
    const y = H(0, -0.02), G = '#f0c23f', D = '#c9942a'; manor(s, 0, y, -0.02, 0.24, G, D)
    for (const [x, z, k] of [[-0.17, 0.05, 1], [0.17, 0.05, 1], [-0.15, -0.13, 0.85], [0.15, -0.13, 0.85]]) s.at([x, y - 0.01, z], 0, k, () => { s.lathe(G, 0, 0, 0, [[0.04, 0], [0.032, 0.02], [0.027, 0.2], [0.038, 0.22], [0, 0.22]], 24); s.lathe('#f7d768', 0, 0.22, 0, [[0.03, 0], [0.046, 0.024], [0.042, 0.05], [0.018, 0.078], [0.004, 0.12], [0, 0.13]], 24); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; s.tube(D, [0, 0.35, 0.7, 1].map((t) => [Math.cos(a + t * 1.4) * 0.0315, 0.02 + t * 0.19, Math.sin(a + t * 1.4) * 0.0315] as V3), 0.0028, 0.0028, 14, 5) } }) // volutes
    for (let i = 0; i < 34; i++) { const a = i * 2.4, q = 0.66 + (i % 5) * 0.06, x = Math.cos(a) * q, z = Math.sin(a) * q, h = H(x, z), k = 0.09 + rand() * 0.15; if (h > 0.02) s.add(new THREE.ConeGeometry(0.03 + rand() * 0.02, k, 5), (_, v) => (v > 0 ? '#f4fbff' : '#b9def0'), [x, h + k * 0.38, z], [(rand() - 0.5) * 0.3, a, (rand() - 0.5) * 0.3]) }
    for (let i = 0; i < 17; i++) { const a = (i / 17) * TAU, q = 1.16 + (i % 4) * 0.1; berg(s, Math.cos(a) * q, Math.sin(a) * q, 0.05 + (i % 3) * 0.022, 0.07 + (i % 5) * 0.018, i) }
  },
  /** L'archipel volant de Shiki : chaque îlot a son climat, l'île principale porte le plus haut pic (film Strong World). */
  merveille(s, H, _, w, shape) {
    keel(s, 0, -0.012, 0, (a) => shape.coast(a) * 1.05, 0.62, '#8d8272')
    keep(s, 0.2, H(0.2, 0.2), 0.2, 0.085, 4, '#f3ead8', '#a5392f')
    const kinds: [string, string, (x: number, y: number, z: number, i: number) => void][] = [
      ['#6fb04c', '#8d7a62', bush(DEEP, 1.25)(s)], ['#eef6fb', '#8f9aa5', (x, y, z, i) => fir(s, '#a9c3ba', x, y, z, 0.045 + (i % 3) * 0.012)], ['#e6c27a', '#b9855a', (x, y, z, i) => { if (i % 3) return; s.tube('#8a6a44', [[x, y - 0.005, z], [x + 0.008, y + 0.05, z]], 0.004, 0.003, 4, 5); for (let k = 0; k < 6; k++) s.tube('#5f9a45', [[x + 0.008, y + 0.05, z], [x + 0.008 + Math.cos(k) * 0.02, y + 0.056, z + Math.sin(k) * 0.02], [x + 0.008 + Math.cos(k) * 0.034, y + 0.042, z + Math.sin(k) * 0.034]], 0.0035, 0.0012, 5, 4) }],
      ['#c9a04a', '#8d7a62', bush(['#e0822f', '#d95f2f', '#e8b23a'], 1.2)(s)], ['#8fc45a', '#7f7466', (x, y, z, i) => { if (i % 4 === 0) crag(s, '#9a8f80', x, y - 0.01, z, 0.018, 0.09 + (i % 3) * 0.03); else bush(GREEN)(s)(x, y, z, i) }]]
    ;([[0.86, -0.16, 0.12, 0.2, 0], [0.62, 0.1, -0.56, 0.17, 1], [-0.1, 0.02, -0.86, 0.18, 4], [-0.76, -0.1, -0.42, 0.21, 3], [-0.88, 0.14, 0.22, 0.15, 2], [-0.44, -0.2, 0.72, 0.19, 0], [0.34, -0.06, 0.82, 0.15, 3], [0.98, 0.22, -0.32, 0.1, 4], [-0.52, 0.3, -0.72, 0.09, 1], [0.74, -0.34, 0.62, 0.12, 2]] as const).forEach(([x, y, z, r, k]) => { const [g, c, plant] = kinds[k]; islet(s, x, y, z, r, g, c, plant, Math.round(r * 100)) })
    w.ribbon([[0.8, 0], [0.98, 0], [1.05, -0.012], [1.08, -0.05], [1.1, -0.14], [1.12, -0.26], [1.14, -0.4]].map(([k, v]) => { const e = shape.coast(0.35); return [Math.cos(0.35) * e * k, (k < 1 ? Math.max(0.01, H(Math.cos(0.35) * e * k, Math.sin(0.35) * e * k)) : 0.004) + 0.006 + v, Math.sin(0.35) * e * k] as V3 }), 0.05, { side: [-Math.sin(0.35), Math.cos(0.35)] })
  },
  /** Trois terres séparées par trois fleuves, un lac rond cerné de falaises et de gradins, le port tout autour (film Stampede). */
  delta(s, H, rand, w) {
    w.round(0, 0, [[0, 0.004], [0.12, 0.004], [0.262, 0.004]], { seg: 60 })
    for (const a of DELTA) w.ribbon(Array.from({ length: 30 }, (_, i) => { const q = 0.2 + i * 0.03; return [Math.cos(a) * q, 0.005, Math.sin(a) * q] as V3 }), (t) => 0.09 + t * 0.055)
    for (const a of DELTA) for (let k = 0; k < 9; k++) { const b = a + 0.42 + k * 0.158; for (let r = 0; r < 3; r++) { const q = 0.285 + r * 0.02, x = Math.cos(b) * q, z = Math.sin(b) * q; s.box(['#c9a878', '#b98d5e', '#d9bc8c'][r], x, H(x, z) - 0.012, z, 0.02, 0.03 + r * 0.012, 0.046, -b) } } // tribunes au bord du lac
    for (const [b, k] of [[1.15, 1], [2.95, 0.85], [5.2, 1.1]] as const) { const p = (q: number): [number, number] => [Math.cos(b + 0.9) * q, Math.sin(b + 0.9) * q], [x, z] = p(0.4), [u, v] = p(0.17), y = H(x, z); horn(s, '#8f8272', [[x, y - 0.04, z], [x * 0.94, y + 0.14 * k, z * 0.94], [(x + u) / 2, y + 0.27 * k, (z + v) / 2], [u, y + 0.31 * k, v]], 0.05 * k, 0.08) } // pointes au-dessus du lac
    const PAL = ['#d9653f', '#4f86b5', '#e0a63f', '#5f9a7a']; let n = 0
    const lodge = (x: number, z: number, ry: number) => { const y = H(x, z); if (y < 0.018 || y > 0.16) return; n++; s.at([x, y - 0.004, z], ry, 1, () => house(s, 0.034, 0.027, 0.028 + rand() * 0.018, n % 3 ? '#f1e6cf' : '#d9c3a0', PAL[n % 4], undefined, rand)) }
    for (const a of DELTA) for (const d of [-1, 1]) for (let i = 0; i < 12; i++) { const q = 0.42 + i * 0.042, off = d * (0.066 + q * 0.03); lodge(Math.cos(a) * q - Math.sin(a) * off, Math.sin(a) * q + Math.cos(a) * off, Math.atan2(Math.sin(a) * d, -Math.cos(a) * d)) }
    for (let i = 0; i < 64; i++) { const a = (i / 64) * TAU; for (let q = 0.98; q > 0.6; q -= 0.01) { const x = Math.cos(a) * q, z = Math.sin(a) * q; if (H(x, z) > 0.03) { lodge(x * 0.955, z * 0.955, Math.PI / 2 - a); break } } }
    for (const a of DELTA) for (const d of [-0.16, 0.16]) s.at([Math.cos(a + d) * 0.95, 0.006, Math.sin(a + d) * 0.95], -a, 1, () => { s.box('#a87848', 0, 0, 0, 0.13, 0.008, 0.026); for (const e of [-0.05, 0, 0.05]) s.cyl('#6b4a2e', e, -0.03, 0.012, 0.004, 0.004, 0.045, 6) }) // pontons
  },
  /** Trois terres : salle de concert à ciel ouvert ouverte sur la mer, ville portuaire, îlot à la tour (film Red). */
  elegia(s, H, rand, w) {
    const X = -0.22, W = '#d5cfc2', y = 0.075
    w.round(X, 0.02, [[0, 0.004], [0.1, 0.004], [0.205, 0.004]], { seg: 48 }); w.ribbon([[X, 0.005, 0.0], [X, 0.005, 0.2], [X, 0.005, 0.4], [X, 0.005, 0.62]], (t) => 0.4 + t * 0.06)
    for (let r = 0; r < 7; r++) { const q = 0.225 + r * 0.021, n = 34; for (let i = 0; i < n; i++) { const a = -Math.PI * 1.12 + (i / (n - 1)) * Math.PI * 1.24, x = X + Math.cos(a) * q, z = 0.03 + Math.sin(a) * q * 1.18; s.box(r % 2 ? W : shade(W, 0.88), x, y - 0.03, z, 0.0225, 0.04 + r * 0.013, (q * 1.24 * Math.PI) / n * 1.16, -a) } } // gradins en fer à cheval
    s.cyl('#8f8578', X, -0.01, -0.13, 0.085, 0.095, 0.07, 40); s.cyl('#5a4a6a', X, 0.06, -0.13, 0.07, 0.074, 0.016, 40); s.cyl('#ff8fb0', X, 0.076, -0.13, 0.06, 0.06, 0.002, 40); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; s.ball(i % 2 ? '#fff3b8' : '#ffc0d6', X + Math.cos(a) * 0.069, 0.079, -0.13 + Math.sin(a) * 0.069, 0.0045) } // la scène ronde
    for (const [x, z, h] of [[-0.31, 0.1, 0.09], [-0.14, 0.16, 0.12], [-0.27, 0.26, 0.07], [-0.13, 0.03, 0.06]]) crag(s, '#9a8f80', x, -0.01, z, 0.02, h, '#7f9a68')
    for (const [z, h] of [[-0.1, 0.36], [0.08, 0.42], [0.26, 0.33]]) horn(s, '#a39786', [[X - 0.4, 0.04, z], [X - 0.33, h * 0.72, z + 0.01], [X - 0.05, h, z], [X + 0.24, h * 0.86, z - 0.01], [X + 0.38, 0.05, z]], 0.021, 0.95); for (const [z, h] of [[-0.1, 0.36], [0.08, 0.42], [0.26, 0.33]]) for (let i = 0; i < 17; i++) { const t = i / 16, e = t * 2 - 1; s.puff('#a39786', X + e * 0.375, 0.04 + (h - 0.05) * Math.sqrt(1 - e ** 4 * 0.98), z, 0.026 + ((i * 7) % 4) * 0.004, 0.9, 0.35, 0.75) } // arches de roche au-dessus des gradins
    for (let i = 0; i < 15; i++) { const a = -Math.PI * 0.8 + (i / 14) * Math.PI * 0.6, x = X + Math.cos(a) * 0.42, z = 0.02 + Math.sin(a) * 0.47, h = 0.09 + ((i * 7) % 5) * 0.026, b = H(x, z); s.add(new THREE.ConeGeometry(0.02, h, 6), (_, v) => (v > 0 ? '#a5f0c4' : '#4fc08f'), [x, b + h * 0.42, z], [(rand() - 0.5) * 0.5, i, (rand() - 0.5) * 0.5]) } // cristaux verts
    const B = '#8a6f58', brown = (x: number, z: number, r: number, h: number) => { const b = H(x, z); s.lathe((_, v) => shade(B, 0.88 + 0.12 * Math.sin(v * 80)), x, b - 0.02, z, [[r * 1.3, 0], [r, 0.03], [r * 0.86, h * 0.9], [r * 1.12, h * 0.94], [r * 1.12, h], [0, h]], 18); for (let i = 0; i < 4; i++) s.box('#3f3630', x + Math.cos(i * 1.57 + 0.6) * r * 0.9, b + h * 0.6, z + Math.sin(i * 1.57 + 0.6) * r * 0.9, r * 0.2, h * 0.1, r * 0.3, -i * 1.57 - 0.6) }
    for (const [x, z, r, h] of [[-0.68, -0.05, 0.028, 0.26], [-0.62, 0.24, 0.022, 0.18], [0.2, -0.26, 0.026, 0.3], [0.24, 0.1, 0.02, 0.16], [-0.56, -0.42, 0.026, 0.34], [0.68, -0.42, 0.05, 0.44], [0.72, 0.32, 0.024, 0.22]]) brown(x, z, r, h)
    const bridge = (a: number[], b: number[]) => { const n = 26, ry = -Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]) / n; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, h = 0.07 + 0.03 * Math.sin(t * Math.PI); s.box(i % 2 ? '#bdb7aa' : '#cfcabf', x, h, z, L * 1.05, 0.012, 0.034, ry); if (i % 6 === 3) s.box('#a9a396', x, -0.03, z, 0.018, h + 0.03, 0.028, ry) } }
    bridge([0.28, -0.24], [0.56, -0.38]); bridge([0.63, -0.28], [0.58, 0.2]); bridge([0.22, 0.2], [0.34, 0.32])
  },
  /** Un village caché dans les montagnes derrière une cascade ; les ruines de l'ancien sont sur le rivage (ch. 909). */
  sphinx(s, H, rand, w) {
    const pts: V3[] = []; for (let i = 0; i < 40; i++) { const z = 0.3 + i * 0.012, h = H(0, z); pts.push([0, Math.max(0.004, h) + 0.006, z]); if (h < -0.01) break }
    w.ribbon(pts, 0.085, { side: [1, 0] }); for (const d of [-1, 1]) for (let i = 0; i < 5; i++) s.puff('#8f8676', d * (0.062 + (i % 2) * 0.014), H(d * 0.06, 0.4 + i * 0.05), 0.4 + i * 0.05, 0.03, 1, 0.6, 0.6)
    for (const [x, z, a] of [[0.3, 0.6, 0.2], [0.4, 0.55, 1.1], [0.24, 0.69, 2.2], [0.36, 0.68, 0.7]]) if (H(x, z) > 0.02) ruin(s, x, H(x, z), z, 0.065, 0.05, 0.055, a, '#b9b0a0', rand)
  },
  /** « Banana Rocks » : d'énormes rochers courbes pointés dans tous les sens, près d'un bourg du Far West (ch. 440). */
  banaro(s, H, rand) {
    for (const [X, Z, k, n] of [[0.38, -0.25, 1, 5], [-0.45, -0.32, 0.8, 4], [0.45, 0.3, 0.6, 3]] as const) { const y = H(X, Z) - 0.05; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + X * 3, c = Math.cos(a), v = Math.sin(a), h = (0.27 + ((i * 7) % 4) * 0.05) * k, p = (q: number, t: number): V3 => [X + c * q * k, y + h * t, Z + v * q * k]; horn(s, ['#cf9358', '#bd7f48', '#dba465'][i % 3], [p(0.03, 0), p(0.09, 0.3), p(0.16, 0.62), p(0.2, 0.86), p(0.19, 1.02)], 0.066 * k, 0.42) } for (let i = 0; i < 8; i++) s.puff('#b06f45', X + Math.cos(i * 0.8) * 0.12 * k, y + 0.06, Z + Math.sin(i * 0.8) * 0.12 * k, 0.034 * k, 0.8, 0.6, 0.6) }
    for (const [x, z] of [[-0.3, 0.32], [0.15, 0.5], [0.2, 0.25], [-0.55, 0.05], [0.05, -0.45], [-0.2, -0.5], [0.6, 0.02], [-0.42, 0.45]]) { const y = H(x, z); if (y < 0.03) continue; s.tube('#5f9a55', [[x, y - 0.01, z], [x, y + 0.075, z]], 0.0085, 0.008, 4, 8); for (const d of [-1, 1]) s.tube('#5f9a55', [[x, y + 0.03, z], [x + d * 0.022, y + 0.033, z], [x + d * 0.024, y + 0.058, z]], 0.006, 0.0055, 8, 7) }
    for (let i = 0; i < 26; i++) { const a = rand() * TAU, q = 0.05 + rand() * 0.1; s.box(i % 2 ? '#5a4636' : '#8a6a4c', -0.05 + Math.cos(a) * q, H(-0.05 + Math.cos(a) * q, 0.1 + Math.sin(a) * q), 0.1 + Math.sin(a) * q, 0.022, 0.006, 0.005, a * 3) } // décombres du duel
  },
  /** Falaises abruptes, nature sauvage et silhouettes qui ressemblent à des bâtiments : on n'en sait pas plus (ch. 967). */
  laughtale(s, H, rand) {
    for (const [x, z, w, h] of [[0.08, -0.22, 0.09, 0.22], [0.2, -0.14, 0.06, 0.13], [-0.06, -0.14, 0.05, 0.15], [-0.34, 0.12, 0.05, 0.11], [0.36, 0.18, 0.06, 0.12]]) { const y = H(x, z); s.box('#8d877c', x, y - 0.03, z, w, h * 0.6 + 0.03, w * 0.9, x); s.box('#9a9488', x, y + h * 0.55, z, w * 0.7, h * 0.3, w * 0.64, x); s.box('#857f75', x, y + h * 0.83, z, w * 0.36, h * 0.24, w * 0.34, x); for (let i = 0; i < 9; i++) s.puff(DEEP[i % 4], x + (rand() - 0.5) * w * 1.2, y + rand() * h * 0.75, z + (rand() - 0.5) * w * 1.2, 0.022, 0.8) }
  },
}
