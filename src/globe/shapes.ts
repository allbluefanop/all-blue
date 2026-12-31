import type { Biome, Place } from '../data/types.ts'
import type { Look } from './materials.ts'
import { clamp, fbm, noise, rng, smooth } from './math.ts'
import { roomFor } from './sites.ts'

/**
 * Forme des îles. Tout est exprimé en rayons d'île : x vers l'est, z vers le sud, hauteur vers le haut.
 * Les lieux connus ont leur propre relief ; les autres suivent leur biome.
 */
export interface Shape {
  look: Look
  /** Distance du rivage dans la direction `a`. */
  coast(a: number): number
  h(x: number, z: number): number
  paint?(x: number, z: number, h: number): [color: string, alpha: number] | null
}

const LOOK: Record<Biome, Look> = {
  plaine: { shore: '#ecd9a4', low: '#7cba4a', high: '#4b9440', rock: '#94836a', peak: '#a39a7c', peakAt: 9, beach: 0.03 },
  ville: { shore: '#e4d2a4', low: '#9db968', high: '#7ba553', rock: '#a5947a', peak: '#cdbd9c', peakAt: 9, beach: 0.03 },
  jungle: { shore: '#ead7a0', low: '#4a9a3f', high: '#256b32', rock: '#79705c', peak: '#7d8a5a', peakAt: 9, beach: 0.028 },
  desert: { shore: '#f0dcaa', low: '#e6c27a', high: '#d8a75c', rock: '#bd8150', peak: '#d89a62', peakAt: 9, beach: 0.02 },
  neige: { shore: '#b9c7cc', low: '#eef5fa', high: '#ffffff', rock: '#7d8791', peak: '#ffffff', peakAt: 0.2, beach: 0.02 },
  roche: { shore: '#b3a286', low: '#8d8a62', high: '#6f7250', rock: '#82776a', peak: '#a59c90', peakAt: 0.42, beach: 0.02 },
  volcan: { shore: '#54474a', low: '#5b4a46', high: '#443738', rock: '#4a3b3a', peak: '#6b4438', peakAt: 0.5, beach: 0.02 },
  nuage: { shore: '#ffffff', low: '#6fb84f', high: '#2f7f3c', rock: '#9a8a6a', peak: '#d9c27a', peakAt: 9, beach: 0.02 },
  gateau: { shore: '#ffe7c4', low: '#ffc4da', high: '#ff9fc4', rock: '#9a5a3c', peak: '#fff4e8', peakAt: 9, beach: 0.03 },
  mangrove: { shore: '#c8d59a', low: '#86b85e', high: '#5e9a4c', rock: '#8a7a55', peak: '#86b85e', peakAt: 9, beach: 0.012 },
  arbre: { shore: '#ddd0a0', low: '#76ab55', high: '#477f43', rock: '#857c6c', peak: '#eef4f7', peakAt: 0.3, beach: 0.025 },
  elephant: { shore: '#999', low: '#999', high: '#999', rock: '#999', peak: '#999', peakAt: 9, beach: 0.01 },
  navire: { shore: '#999', low: '#999', high: '#999', rock: '#999', peak: '#999', peakAt: 9, beach: 0.01 },
  forteresse: { shore: '#c4bba4', low: '#a3a595', high: '#8b9088', rock: '#84827c', peak: '#c4c6c4', peakAt: 9, beach: 0.02 },
  japon: { shore: '#a08e74', low: '#83b552', high: '#4c8a44', rock: '#7d7064', peak: '#f6f9fc', peakAt: 0.4, beach: 0.006 },
  bulle: { shore: '#ffe3bd', low: '#ffd9b0', high: '#f2b7b0', rock: '#d78f9c', peak: '#7fd6c8', peakAt: 9, beach: 0.02 },
  techno: { shore: '#c3d2da', low: '#e9f1f5', high: '#d5e3ea', rock: '#8e9aa4', peak: '#ffffff', peakAt: 0.2, beach: 0.02 },
  brume: { shore: '#6f6d78', low: '#5a6156', high: '#454b48', rock: '#57525e', peak: '#7a7484', peakAt: 9, beach: 0.02 },
}

const bump = (x: number, z: number, cx: number, cz: number, r: number, p = 1) => {
  const t = Math.max(0, 1 - Math.hypot(x - cx, z - cz) / r)
  return Math.pow(t * t * (3 - 2 * t), p)
}
const mesa = (x: number, z: number, cx: number, cz: number, r: number, edge = 0.03) =>
  1 - smooth(r - edge, r + edge, Math.hypot(x - cx, z - cz))
/** Distance à une ligne brisée : rivières et canaux. */
export const pathDist = (x: number, z: number, pts: number[][]) => {
  let d = 9
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1)
    d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t))
  }
  return d
}

/** Contour tracé point par point, pour les îles dont la silhouette est connue. */
const outline = (pts: number[][]) => (a: number) => {
  const c = Math.cos(a), s = Math.sin(a)
  let far = 0
  pts.forEach(([px, pz], i) => {
    const [qx, qz] = pts[(i + 1) % pts.length], dx = qx - px, dz = qz - pz, u = (pz * c - px * s) / (dx * s - dz * c)
    if (u >= 0 && u <= 1) far = Math.max(far, (px + u * dx) * c + (pz + u * dz) * s)
  })
  return far
}
const mirror = (half: number[][]) => [...half, ...half.map(([x, z]) => [-x, z]).reverse()]
/** Plusieurs terres dans un même cadre : le contour suit la plus éloignée, la mer remplit l'intérieur. */
const group = (discs: number[][], least = 0.3) => (a: number) => {
  let far = least
  for (const [x, z, r] of discs) { const along = Math.cos(a) * x + Math.sin(a) * z, off = Math.cos(a) * z - Math.sin(a) * x; if (Math.abs(off) < r) far = Math.max(far, along + Math.sqrt(r * r - off * off)) }
  return far
}
/** Hirondelle vue du ciel : bec au nord, ailes en flèche, queue fourchue au sud. */
const SWALLOW = outline(mirror([[0.02, -0.82], [0.1, -0.62], [0.17, -0.43], [0.56, -0.5], [1, -0.16], [0.46, 0.04], [0.2, 0.17], [0.15, 0.42], [0.32, 0.94], [0.02, 0.52]]))
const JAYA = outline([[0, -0.13], [0.06, -0.17], [0.2, -0.45], [0.42, -0.86], [0.72, -0.72], [0.9, -0.2], [0.86, 0.25], [0.55, 0.62], [0.1, 0.74], [-0.4, 0.7], [-0.78, 0.4], [-0.92, -0.05], [-0.8, -0.62], [-0.44, -0.86], [-0.22, -0.46], [-0.06, -0.17]])
const HULLISLE = outline([[0.98, 0], [0.7, 0.24], [0.2, 0.36], [-0.5, 0.36], [-0.88, 0.24], [-0.92, 0], [-0.88, -0.24], [-0.5, -0.36], [0.2, -0.36], [0.7, -0.24]])
/** Dix îles en anneau, reliées par un gué qui n'émerge qu'une fois par an. */
export const RING: [number, number, number][] = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + 0.2, q = 0.7 + (i % 3) * 0.02; return [Math.cos(a) * q, Math.sin(a) * q, 0.165 + ((i * 7) % 4) * 0.011] })
/** Les trois terres d'Elegia : la salle de concert, la ville et son port, l'îlot à la tour. */
export const ELEGIA: [number, number, number][] = [[-0.24, -0.1, 0.62], [0.55, 0.46, 0.33], [0.68, -0.42, 0.18]]
/** Les trois fleuves de Delta partent du lac central. */
export const DELTA = [90, 210, 330].map((d) => (d * Math.PI) / 180)
const riverDelta = (x: number, z: number) => Math.min(...DELTA.map((a) => { const along = x * Math.cos(a) + z * Math.sin(a); return along > 0 ? Math.abs(x * Math.sin(a) - z * Math.cos(a)) - 0.03 - along * 0.03 : 9 }), Math.hypot(x, z) - 0.24)
/** Punk Hazard : le feu au sud-ouest, la glace au nord-est. `u` va vers le feu, `v` suit la frontière. */
export const punkAxes = (x: number, z: number): [u: number, v: number] => [(z - x) * Math.SQRT1_2, (-x - z) * Math.SQRT1_2]
export const punkSpot = (u: number, v: number): [x: number, z: number] => [(-u - v) * Math.SQRT1_2, (u - v) * Math.SQRT1_2]

type Def = {
  look?: Partial<Look>
  coast?: (a: number, n: number) => number
  /** `e` : 0 au rivage, croît vers l'intérieur ; `n` : bruit doux 0-1. */
  h?: (x: number, z: number, e: number, n: number) => number
  paint?: Shape['paint']
}

const RIVER_ALABASTA = [[-0.55, -0.55], [-0.2, -0.3], [0.05, 0.05], [-0.05, 0.4], [-0.1, 0.9]]
const RIVER_WANO = [[0, -0.2], [0.05, 0.12], [-0.2, 0.35], [-0.35, 0.85]]
const RIVER_CAKE = [[0, 0], [0.35, 0.35], [0.5, 0.95]]
const WATER = '#3aa7d8'

/** Tracé net d'une rivière, avec les mêmes méandres que le lit creusé dans le maillage. */
export function riverOf(id: string) {
  const all: Record<string, { pts: number[][]; f: number; k: number; width: number; bank: string; edge: string; color: string; light: string }> = {
    alabasta: { pts: RIVER_ALABASTA, f: 9, k: 0.06, width: 0.024, bank: '#7fae4e', edge: '#5c8f46', color: WATER, light: '#6cc6ea' },
    wano: { pts: [[0.04, 0.07], ...RIVER_WANO.slice(1)], f: 6, k: 0.12, width: 0.021, bank: '#8f9a72', edge: '#5f7f5a', color: WATER, light: '#6cc6ea' },
    wholecake: { pts: RIVER_CAKE, f: 7, k: 0.1, width: 0.03, bank: '#fff0dc', edge: '#c9802a', color: '#f7b23c', light: '#ffd676' },
  }, r = all[id]
  if (!r) return null
  const points: number[][] = []
  for (let i = 1; i < r.pts.length; i++) for (let j = 0; j < 12; j++) {
    const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], t = j / 12, X = ax + (bx - ax) * t, z = az + (bz - az) * t
    let x = X
    for (let n = 0; n < 3; n++) x = X - (noise(x * r.f, z * r.f) - 0.5) * r.k
    points.push([x, z])
  }
  points.push(r.pts.at(-1)!)
  return { ...r, points }
}

const DEFS: Record<string, Def> = {
  dawn: {
    h: (x, z, e, n) => 0.05 * smooth(0, 0.1, e) + n * 0.09 * smooth(0, 0.4, e) + bump(x, z, 0.32, -0.28, 0.52) * (0.34 + n * 0.12),
    paint: (x, z) => (Math.hypot(x + 0.34, z - 0.02) < 0.24 ? ['#d8c9a4', 0.85] : null),
  },
  shells: { coast: (_, n) => 0.72 + n * 0.14, h: (x, z, e) => 0.05 * smooth(0, 0.08, e) + mesa(x, z, 0, -0.05, 0.56, 0.05) * 0.1 + mesa(x, z, 0, -0.08, 0.4, 0.04) * 0.1 + mesa(x, z, 0, -0.1, 0.24, 0.035) * 0.11 },
  loguetown: { h: (_, z, e, n) => 0.05 * smooth(0, 0.08, e) + smooth(-0.2, 0.9, -z + 0.2) * 0.2 * smooth(0, 0.3, e) + n * 0.03 },
  twincape: {
    coast: (a, n) => 0.34 + 0.55 * Math.pow(Math.abs(Math.cos(a - 0.5)), 1.6) + n * 0.08,
    h: (x, z, e, n) => smooth(0, 0.1, e) * (0.2 + n * 0.12 + bump(x, z, -0.45, -0.2, 0.4) * 0.12),
  },
  littlegarden: { h: (x, z, e, n) => 0.045 * smooth(0, 0.08, e) + n * 0.11 * smooth(0, 0.4, e) + bump(x, z, -0.12, -0.18, 0.6) * 0.06 },
  drum: { look: { peakAt: 0.02, rock: '#8b8f98' }, h: (x, z, e, n) => {
    let h = 0.05 * smooth(0, 0.1, e) + n * 0.1 * smooth(0, 0.4, e)
    for (const [cx, cz, r, k] of [[0, -0.1, 0.13, 0.86], [-0.34, -0.22, 0.1, 0.55], [0.32, -0.3, 0.11, 0.6], [0.3, 0.18, 0.09, 0.42], [-0.28, 0.24, 0.1, 0.48], [0.04, -0.52, 0.09, 0.5]])
      h = Math.max(h, mesa(x, z, cx, cz, r, 0.035) * k + n * 0.02)
    return h
  } },
  alabasta: {
    coast: (_, n) => 0.74 + n * 0.3,
    h: (x, z, e, n) => {
      const dunes = Math.abs(Math.sin(x * 15 + n * 6 + z * 5)) * 0.018
      return 0.035 * smooth(0, 0.08, e) + (dunes + n * 0.05) * smooth(0.03, 0.3, e) + mesa(x, z, 0.36, -0.12, 0.17, 0.025) * 0.13 + bump(x, z, -0.55, -0.1, 0.3) * 0.12
    },
    paint: (x, z, h) => {
      const d = pathDist(x + (noise(x * 9, z * 9) - 0.5) * 0.06, z, RIVER_ALABASTA)
      if (h < 0.005) return null
      if (d < 0.022) return [WATER, 1]
      return d < 0.07 ? ['#7fae4e', 1 - smooth(0.03, 0.07, d)] : null
    },
  },
  // La mâchoire du crâne : un U déchiqueté ouvert au nord, là où le reste de l'île s'est envolé
  jaya: { coast: (a, n) => JAYA(a) * (0.94 + n * 0.1), h: (x, z, e, n) => smooth(0, 0.045, e) * (0.07 + 0.07 * (1 - smooth(-0.3, 0.1, z))) + n * 0.1 * smooth(0, 0.25, e) + bump(x, z, 0.35, 0.3, 0.4) * 0.1 },
  // Upper Yard d'après la carte de l'anime : large plateau et grande baie ronde au sud
  skypiea: { coast: (a, n) => { const c = 0.86 + n * 0.12, dx = Math.cos(a), dz = Math.sin(a), along = dz * 0.78 + dx * 0.02, off = Math.abs(dx * 0.78 - dz * 0.02); return off < 0.36 && along > 0 ? Math.min(c, along - Math.sqrt(0.1296 - off * off)) : c },
    h: (x, z, e, n) => 0.06 * smooth(0, 0.05, e) + n * 0.1 * smooth(0, 0.3, e) + mesa(x, z, 0.05, -0.05, 0.16, 0.05) * 0.08 + mesa(x, z, -0.42, -0.45, 0.07, 0.04) * 0.13 + mesa(x, z, 0.62, -0.3, 0.07, 0.04) * 0.12 + mesa(x, z, -0.6, 0.12, 0.06, 0.05) * 0.1 + mesa(x, z, 0.58, 0.28, 0.06, 0.04) * 0.1 },
  longring: { coast: group(RING, 0.68), h: (x, z) => { let h = Math.abs(Math.hypot(x, z) - 0.71) < 0.05 ? -0.006 : -0.05; for (const [cx, cz, r] of RING) h = Math.max(h, 0.065 * mesa(x, z, cx, cz, r - 0.018, 0.022) - 0.006); return h } },
  water7: {
    coast: (_, n) => 0.86 + n * 0.08,
    h: (x, z, e) => { const q = Math.hypot(x, z), s = (r: number, k: number) => (1 - smooth(r - 0.015, r + 0.015, q)) * k; return 0.04 * smooth(0, 0.05, e) + s(0.72, 0.09) + s(0.52, 0.12) + s(0.33, 0.14) + s(0.17, 0.12) },
    paint: (x, z, h) => {
      if (h < 0.02) return ['#c9b898', 0.8]
      const a = Math.atan2(z, x), q = Math.hypot(x, z), canal = Math.abs(((a / (Math.PI * 2)) * 8 + 8.5) % 1 - 0.5) * q * 0.78
      return canal < 0.014 || Math.abs(q - 0.62) < 0.018 || Math.abs(q - 0.425) < 0.014 ? [WATER, 1] : ['#dccbab', 0.92]
    },
  },
  enies: {
    coast: () => 1, look: { shore: '#3b93c4', beach: 0.001 },
    // L'eau du pourtour est surélevée : la mer tombe dans le gouffre qui entoure l'île
    h: (x, z, e) => { const q = Math.hypot(x, z); return smooth(0, 0.36, e) * 0.17 * smooth(0.66, 0.7, q) + (1 - smooth(0.46, 0.49, q)) * 0.2 + 0.004 },
    paint: (x, z) => { const q = Math.hypot(x, z); return q > 0.7 ? [q < 0.73 ? '#8fd4f0' : '#2f8fc6', 1] : q > 0.66 ? ['#e6f7ff', 1] : q > 0.49 ? ['#0a1c33', 1] : ['#d9d3c2', 0.8] },
  },
  thriller: { coast: (a, n) => 0.55 + 0.4 * Math.abs(Math.sin(a)) ** 1.5 + n * 0.05, h: (x, z, e, n) => 0.09 * smooth(0, 0.05, e) + n * 0.09 * smooth(0, 0.3, e) + bump(x, z, 0, -0.3, 0.4) * 0.12 },
  sabaody: { coast: () => 1, h: (x, z) => {
    let h = -0.05
    for (const [cx, cz, r] of GROVES) h = Math.max(h, 0.035 * mesa(x, z, cx, cz, r, 0.04) - 0.006)
    return h
  } },
  marineford: {
    coast: (_, n) => 0.9 + n * 0.05,
    h: (x, z, e) => { const bay = 1 - smooth(0.36, 0.4, Math.hypot(x, z - 0.42)), mouth = Math.abs(x) < 0.24 && z > 0.5 ? 1 : 0; return bay || mouth ? 0.06 * (1 - Math.max(bay, mouth)) - 0.02 : 0.075 * smooth(0, 0.05, e) + mesa(x, z, 0, -0.32, 0.36, 0.05) * 0.08 },
    paint: (_, __, h) => (h > 0.03 ? ['#cfcabd', 0.85] : null),
  },
  impeldown: { coast: (_, n) => 0.4 + n * 0.1, h: (_, __, e) => 0.06 * smooth(0, 0.06, e) },
  // Plateau aux falaises rouges, pitons tout autour et la grande montagne de Kuja au centre
  amazonlily: { look: { rock: '#c77f66' }, h: (x, z, e, n) => {
    let k = 0.12 * smooth(0, 0.05, e) + n * 0.05 * smooth(0, 0.2, e) + mesa(x, z, 0, -0.08, 0.34, 0.09) * 0.4 - mesa(x, z, 0, -0.1, 0.2, 0.04) * 0.2
    for (const [cx, cz, r, t] of [[-0.55, 0.15, 0.09, 0.26], [-0.42, -0.42, 0.08, 0.32], [0.56, 0.1, 0.1, 0.28], [0.45, -0.4, 0.08, 0.3], [0.4, 0.42, 0.06, 0.16], [-0.38, 0.45, 0.06, 0.17]]) k = Math.max(k, 0.12 + mesa(x, z, cx, cz, r, 0.05) * t * smooth(0.01, 0.06, e))
    return k
  } },
  ohara: { h: (x, z, e, n) => 0.05 * smooth(0, 0.1, e) + n * 0.06 * smooth(0, 0.3, e) + bump(x, z, 0, 0, 0.5) * 0.08 },
  // Un seul massif fendu en deux par un ravin, du nord-ouest au sud-est ; la ville est au fond
  godvalley: { look: { low: '#8f8a5c', high: '#6e7048' }, h: (x, z, e, n) => {
    const gap = Math.abs(x - z) * Math.SQRT1_2 + (n - 0.5) * 0.06, q = Math.hypot(x, z * 1.05)
    return 0.05 * smooth(0, 0.08, e) + (1 - smooth(0.42, 0.6, q)) * smooth(0.13, 0.19, gap) * (0.42 + n * 0.16) + smooth(0.55, 0.66, q) * smooth(0.02, 0.16, e) * smooth(0.12, 0.22, gap) * Math.abs(fbm(x * 5, z * 5) - 0.5) * 0.7 + n * 0.02
  } },
  punk: {
    look: { peak: '#6b4438' },
    h: (X, Z, e, n) => {
      const [x, z] = punkAxes(X, Z)
      const gap = pathDist(x + (noise(x * 7, z * 7) - 0.5) * 0.07, z, [[-0.12, -1], [-0.02, 0], [0.02, 1]]), lake = Math.max(1 - smooth(0.2, 0.27, Math.hypot(x, z)), 1 - smooth(0.03, 0.075, gap)), ridge = Math.abs(fbm(x * 4 + 3, z * 4) - 0.5) * 2
      const fire = Math.min(bump(x, z, 0.45, -0.12, 0.46, 1.5) * 0.62, 0.44) - bump(x, z, 0.45, -0.12, 0.12) * 0.1 + ridge * 0.05 * bump(x, z, 0.45, -0.12, 0.45), ice = smooth(0, -0.3, x) * (0.34 - ridge * 0.3) * smooth(0, 0.25, e)
      return Math.max(-0.02, 0.05 * smooth(0, 0.08, e) + n * 0.05 * (1 - lake) + (fire + Math.max(0, ice)) * (1 - lake) - lake * 0.09)
    },
    paint: (X, Z, h) => {
      if (h < 0) return null
      const [x, z] = punkAxes(X, Z)
      if (x < -0.02 + (noise(x * 8, z * 8) - 0.5) * 0.12) return ['#eef6fb', 0.9]
      const v = Math.hypot(x - 0.45, z + 0.12)
      return v < 0.085 ? ['#5a2a1c', 1] : [noise(x * 9, z * 9) > 0.52 ? '#b5542a' : '#7a3a26', 0.62]
    },
  },
  dressrosa: {
    coast: (_, n) => 0.76 + n * 0.16,
    h: (x, z, e, n) => 0.045 * smooth(0, 0.06, e) + n * 0.03 + mesa(x, z, 0, -0.12, 0.26, 0.04) * 0.13 + mesa(x, z, 0, -0.15, 0.15, 0.03) * 0.13 + bump(x, z, -0.5, -0.35, 0.3) * 0.1,
    paint: (x, z, h) => { const f = Math.hypot(x + 0.5, z + 0.32); if (f < 0.2) return [noise(x * 30, z * 30) > 0.5 ? '#f3c62f' : '#e87a9d', 0.85]; return h > 0.03 && Math.hypot(x, z) < 0.62 ? ['#e2cfa4', 0.6] : null },
  },
  wholecake: {
    coast: (_, n) => 0.8 + n * 0.18, h: (_, __, e, n) => 0.05 * smooth(0, 0.06, e) + n * 0.05 * smooth(0, 0.3, e),
    paint: (x, z, h) => { const d = pathDist(x + (noise(x * 7, z * 7) - 0.5) * 0.1, z, RIVER_CAKE); return h < 0.005 ? null : d < 0.03 ? ['#f7b23c', 1] : noise(x * 5 + 8, z * 5) > 0.62 ? ['#8fd07a', 0.7] : null },
  },
  cacao: { look: { shore: '#d9a066', low: '#8a5232', high: '#6e3d24', rock: '#5a301c' } },
  wano: {
    coast: (_, n) => 0.88 + n * 0.12,
    h: (x, z, e, n) => {
      const q = Math.hypot(x, z + 0.22), rib = 1 + 0.07 * Math.sin(Math.atan2(z + 0.22, x) * 11 + q * 9) // mont Fuji : pente concave et ravines
      const fuji = Math.pow(Math.max(0, 1 - (q * rib) / 0.5), 1.7) * 0.66 - bump(x, z, 0, -0.22, 0.05) * 0.05
      const wall = smooth(0, 0.035, e) * 0.17 - smooth(0.05, 0.12, e) * 0.07
      const hills = smooth(0.1, 0.3, e) * (n * n * 0.17 + bump(x, z, 0.55, -0.35, 0.25) * 0.14 + bump(x, z, -0.55, 0.1, 0.22) * 0.1)
      return wall + hills + fuji
    },
    paint: (x, z, h) => {
      if (h < 0.05 || h > 0.3) return null
      if (pathDist(x + (noise(x * 6, z * 6) - 0.5) * 0.12, z, RIVER_WANO) < 0.02) return [WATER, 1]
      const s = noise(x * 6 + 3, z * 6) * 0.2
      if (Math.hypot(x + 0.45, z + 0.45) < 0.26 + s * 0.5) return ['#f2f7fa', 0.9] // Ringo, la région enneigée
      if (Math.hypot(x - 0.55, z - 0.3) < 0.2 + s * 0.5) return ['#cfae72', 0.8] // Udon, l'arrière-pays minier
      if (Math.hypot(x - 0.12, z - 0.24) < 0.17) return ['#d8c39c', 0.8] // Capitale des Fleurs
      return null
    },
  },
  onigashima: { look: { low: '#6e6a63', high: '#58544f', rock: '#5d5752' }, h: (x, z, e, n) => 0.05 * smooth(0, 0.06, e) + Math.abs(fbm(x * 5, z * 5) - 0.5) * 0.7 * smooth(0, 0.3, e) * smooth(0.25, 0.6, Math.hypot(x, z)) + n * 0.03 },
  hachinosu: { h: (x, z, e, n) => 0.05 * smooth(0, 0.08, e) + n * 0.12 * smooth(0, 0.3, e) + bump(x, z, 0, -0.1, 0.6) * 0.18 },
  baltigo: { look: { shore: '#f4efe4', low: '#f7f3ea', high: '#eee8da', rock: '#cfc5b2' }, h: (_, __, e, n) => 0.05 * smooth(0, 0.08, e) + n * 0.07 * smooth(0, 0.3, e) },
  flevance: { look: { low: '#f3f4f2', high: '#e6e9e6', shore: '#ecebe4', peakAt: 9 }, h: (x, z, e, n) => 0.05 * smooth(0, 0.08, e) + n * 0.06 + bump(x, z, 0.1, -0.3, 0.5) * 0.12 },
  // Île hivernale chauffée par la climatisation de Vegapunk : verte au milieu d'une mer glacée
  egghead: { look: { shore: '#e6ddc0', low: '#8cc466', high: '#69a84f' }, h: (_, __, e, n) => 0.05 * smooth(0, 0.08, e) + Math.max(0, n - 0.45) * 0.45 * smooth(0, 0.35, e) },
  elbaph: {
    h: (x, z, e, n) => 0.05 * smooth(0, 0.08, e) + smooth(0.05, 0.35, e) * (Math.abs(fbm(x * 3.4 + 5, z * 3.4) - 0.5) * 0.75 + n * 0.08) * smooth(0.1, 0.45, Math.hypot(x, z)) + bump(x, z, 0, 0, 0.35) * 0.1,
  },
  // On n'en a vu que des falaises abruptes, beaucoup de nature et des formes qui rappellent des bâtiments
  laughtale: { look: { low: '#5f8a52', high: '#477548', rock: '#7a7068' }, h: (x, z, e, n) => 0.2 * smooth(0, 0.035, e) + n * 0.2 * smooth(0.04, 0.35, e) + bump(x, z, 0.1, -0.2, 0.45) * 0.16 },
  kuraigana: { h: (x, z, e, n) => 0.05 * smooth(0, 0.1, e) + n * 0.16 * smooth(0, 0.4, e) + mesa(x, z, 0, -0.1, 0.22, 0.08) * 0.12 },
  gyojin: { coast: (_, n) => 0.8 + n * 0.1, h: (x, z, e, n) => 0.04 * smooth(0, 0.08, e) + n * 0.07 + bump(x, z, 0, -0.25, 0.4) * 0.12 },
  // Hérissée d'un seul haut rocher presque à pic, coffres au sommet
  rare: { h: (_, __, e, n) => 0.05 * smooth(0, 0.08, e) + n * 0.14 * smooth(0, 0.4, e) },
  minion: { h: (x, z, e, n) => 0.05 * smooth(0, 0.08, e) + n * 0.12 * smooth(0, 0.35, e) + bump(x, z, 0, -0.12, 0.5) * 0.26 + bump(x, z, -0.5, 0.25, 0.3) * 0.16 + bump(x, z, 0.5, 0.2, 0.28) * 0.14 },
  // L'île et la montagne qui la domine ont toutes deux la forme d'une hirondelle
  swallow: { coast: (a, n) => SWALLOW(a) * (0.96 + n * 0.06), h: (x, z, e, n) => { const k = Math.hypot(x, z) / Math.max(0.05, SWALLOW(Math.atan2(z, x))); return 0.045 * smooth(0, 0.05, e) + n * 0.02 + (1 - smooth(0.25, 0.8, k)) * (0.24 + n * 0.12) * (1 - smooth(0.12, 0.42, z)) } },
  sorbet: { h: (_, __, e, n) => 0.05 * smooth(0, 0.08, e) + n * 0.16 * smooth(0, 0.4, e) },
  kano: { h: (_, __, e, n) => 0.05 * smooth(0, 0.08, e) + n * 0.06 * smooth(0, 0.3, e) },
  // Une fleur géante : les pétales font la côte, la forêt pousse au fond du calice
  boin: { look: { shore: '#f7c9de', rock: '#b9558f' }, coast: (a, n) => 0.7 + 0.28 * Math.sqrt(Math.abs(Math.sin(a * 4))) + n * 0.02, h: (x, z, e, n) => { const q = Math.hypot(x, z); return 0.04 * smooth(0, 0.05, e) + smooth(0.52, 0.72, q) * 0.1 * smooth(0, 0.12, e) + n * 0.07 * (1 - smooth(0.4, 0.55, q)) },
    paint: (x, z, h) => { const q = Math.hypot(x, z), a = Math.atan2(z, x); if (h < 0.004) return null; if (q > 0.55) return [Math.abs(((a * 8) / Math.PI + 32) % 2 - 1) < 0.1 || noise(x * 26, z * 26) > 0.84 ? '#ffe6a8' : q > 0.8 ? '#f28dbd' : '#d9629f', 0.96]; return pathDist(x + (noise(x * 8, z * 8) - 0.5) * 0.12, z, [[-0.4, -0.2], [0, 0.02], [0.2, 0.3], [0.12, 0.5]]) < 0.022 ? ['#e9b866', 1] : null } },
  namakura: { h: (_, __, e, n) => 0.05 * smooth(0, 0.08, e) + n * 0.09 * smooth(0, 0.3, e) },
  momoiro: { look: { low: '#f7b8d2', high: '#ee93bb', rock: '#b98a94' } },
  newmarineford: { look: { low: '#8fae72', high: '#7f9f66' }, coast: (a, n) => 0.86 + 0.05 * Math.cos(a * 2) + n * 0.14, h: (_, __, e, n) => 0.06 * smooth(0, 0.06, e) + n * 0.06 * smooth(0, 0.2, e) },
  winner: { look: { shore: '#c9b48c', rock: '#a87a5e' }, h: (_, __, e, n) => 0.05 * smooth(0, 0.08, e) + n * 0.08 * smooth(0, 0.3, e) },
  karaibari: { h: (_, __, e, n) => 0.05 * smooth(0, 0.08, e) + n * 0.05 * smooth(0, 0.3, e) },
  // Un cirque de montagnes cache le village ; on n'y entre que par la cascade
  sphinx: { look: { rock: '#8f8676' }, h: (x, z, e, n) => { const q = Math.hypot(x, z + 0.06); return 0.05 * smooth(0, 0.08, e) + smooth(0.25, 0.37, q) * (1 - smooth(0.46, 0.68, q)) * (0.27 + n * 0.22) } },
  lulusia: { h: (x, z, e, n) => 0.05 * smooth(0, 0.08, e) + n * 0.03 + smooth(-0.22, -0.5, z) * smooth(0.02, 0.2, e) * (0.12 + Math.abs(fbm(x * 6 + 4, z * 4) - 0.5) * 1.5 + n * 0.12) },
  // Ville en ruine posée sur le ciel : un sol clair et pelé, presque plat
  balloon: { look: { shore: '#f3efe4', low: '#cfcf9c', high: '#a9ba7a', rock: '#c2bcae' }, coast: (_, n) => 0.7 + n * 0.2, h: (x, z, e, n) => 0.05 * smooth(0, 0.05, e) + n * 0.05 * smooth(0, 0.3, e) + bump(x, z, 0, -0.1, 0.35) * 0.05 },
  warship: { look: { rock: '#93908a' }, coast: (a, n) => HULLISLE(a) * (0.94 + n * 0.1), h: (x, z, e, n) => 0.17 * smooth(0, 0.035, e) + n * 0.03 + smooth(0.55, 0.9, x) * 0.08 * smooth(0, 0.05, e) + mesa(x, z, -0.12, 0, 0.24, 0.04) * 0.07 },
  // Une ceinture de falaises, une baie fermée par une seule porte, et la forteresse sur son rocher
  navarone: { look: { low: '#93a068', high: '#7a8a5c', rock: '#8f8578' }, coast: (_, n) => 0.92 + n * 0.06, h: (x, z, e, n) => {
    const q = Math.hypot(x, z), door = z > 0 && Math.abs(x) < 0.1 ? 1 : 0
    return Math.max(-0.035, (smooth(0.57, 0.63, q) * (0.2 + n * 0.16) * smooth(0, 0.05, e) + 0.03 * smooth(0.5, 0.54, q)) * (1 - door) - (q > 0.3 ? 0.03 : 0) + mesa(x, z, 0, 0, 0.29, 0.03) * 0.17)
  } },
  omatsuri: { h: (x, z, e, n) => { const q = Math.hypot(x - 0.05, z + 0.32); return 0.05 * smooth(0, 0.08, e) + n * 0.09 * smooth(0, 0.35, e) + Math.pow(Math.max(0, 1 - q / 0.5), 1.4) * 0.62 - bump(x, z, 0.05, -0.32, 0.09) * 0.14 } },
  // La jungle créée par la chaleur de Don Accino, au milieu de la glace
  lovely: { look: { shore: '#cfe6f2', low: '#5aa648', high: '#37803a', rock: '#9fc4d8', peakAt: 9 }, h: (x, z, e, n) => { const q = Math.hypot(x, z); return 0.05 * smooth(0, 0.05, e) + n * 0.08 * smooth(0, 0.3, e) + smooth(0.52, 0.66, q) * smooth(0.02, 0.14, e) * Math.abs(fbm(x * 7, z * 7) - 0.5) * 0.9 },
    paint: (x, z) => (Math.hypot(x, z) + (noise(x * 9, z * 9) - 0.5) * 0.12 > 0.54 ? [noise(x * 6, z * 6) > 0.6 ? '#d3ebf7' : '#f2f9fd', 0.97] : null) },
  // L'île principale de l'archipel volant, dont le pic perce les nuages ; les autres sont sculptées autour
  merveille: { look: { shore: '#7f9a5c', peak: '#f7fbff', peakAt: 0.42, rock: '#8d8272' }, coast: (_, n) => 0.46 + n * 0.12, h: (x, z, e, n) => 0.05 * smooth(0, 0.05, e) + n * 0.06 * smooth(0, 0.2, e) + Math.pow(Math.max(0, 1 - (Math.hypot(x + 0.08, z + 0.12) * (1 + 0.16 * Math.sin(Math.atan2(z + 0.12, x + 0.08) * 7 + n * 6) + (n - 0.5) * 0.5)) / 0.31), 1.35) * 0.85 },
  delta: { look: { low: '#7cb552', high: '#5c9a45', rock: '#8f8272' }, coast: (_, n) => 0.84 + n * 0.14, h: (x, z, e, n) => { const q = Math.hypot(x, z), d = riverDelta(x, z); return Math.max(-0.035, smooth(0, 0.03, d) * (0.035 + 0.045 * smooth(0, 0.06, e) + n * 0.05 + 0.2 * (1 - smooth(0.26, 0.85, q))) - (d < 0 ? 0.035 : 0)) } },
  elegia: { look: { low: '#93a878', high: '#7a8f68', rock: '#9a8f80' }, coast: group(ELEGIA), h: (x, z, _, n) => {
    let h = -0.04
    ELEGIA.forEach(([cx, cz, r]) => { h = Math.max(h, (0.09 + n * 0.02) * mesa(x, z, cx, cz, r - 0.03 + (n - 0.5) * 0.05, 0.03) - 0.012) })
    const pool = Math.hypot((x + 0.22) / 0.21, Math.min(0, z - 0.1) / 0.26) // le bassin s'ouvre sur la mer, au sud
    return x > -0.46 && x < 0.02 && pool < 1 && z > -0.2 ? -0.03 : h + bump(x, z, -0.32, -0.56, 0.3) * 0.34 + bump(x, z, -0.02, -0.55, 0.2) * 0.2
  } },
}

export const GROVES: [number, number, number][] = [
  [0, 0, 0.17], [0.34, 0.06, 0.15], [-0.33, 0.1, 0.15], [0.1, 0.36, 0.14], [-0.17, -0.35, 0.15], [0.24, -0.33, 0.15], [-0.55, -0.22, 0.13],
  [0.6, -0.22, 0.13], [0.48, 0.42, 0.13], [-0.3, 0.48, 0.13], [-0.66, 0.24, 0.12], [0.02, -0.68, 0.13], [0.72, 0.18, 0.1], [0.12, 0.7, 0.12],
]

const HEIGHT: Partial<Record<Biome, [hills: number, cone: number]>> = {
  plaine: [0.16, 0.08], ville: [0.08, 0.05], jungle: [0.22, 0.16], desert: [0.1, 0.05], neige: [0.17, 0.2], roche: [0.24, 0.2],
  volcan: [0.2, 0.4], nuage: [0.12, 0.05], gateau: [0.06, 0], mangrove: [0.05, 0], arbre: [0.1, 0.05], forteresse: [0.05, 0.03], japon: [0.18, 0.1], techno: [0.1, 0], brume: [0.18, 0.1], bulle: [0.08, 0],
}

/** Sols taillés par l'homme (ou par Oda) : pas de relief naturel ajouté. */
const BUILT = new Set(['water7', 'enies', 'marineford', 'impeldown', 'sabaody', 'alabasta', 'dressrosa', 'drum', 'wano', 'tequila', 'longring', 'delta', 'elegia', 'navarone', 'swallow'])

/** Îles dont l'histoire fixe le contour : rondes, bâties sur un plan régulier ou coupées net. */
const FIXED = new Set(['jaya', 'skypiea', 'thriller', 'water7', 'enies', 'sabaody', 'impeldown', 'marineford', 'gyojin', 'longring', 'swallow', 'boin', 'warship', 'navarone', 'delta', 'elegia', 'merveille', 'balloon'])

/** Trait de côte : une île plus ou moins allongée, entaillée de baies et prolongée de caps. */
function coastline(id: string, seed: number, own?: (a: number, n: number) => number): { coast(a: number): number; inland(a: number): number } {
  const N = 720, r = rng(id + 'cote'), room = roomFor(id), round = FIXED.has(id), big = own ? 0.6 : 1
  const turn = r() * Math.PI, flat = 1 - (own ? 0.12 + r() * 0.12 : 0.2 + r() * 0.26)
  const gulf = Array.from({ length: 3 + Math.floor(r() * 3) }, () => [r() * 6.283, 0.13 + r() * 0.2, (0.14 + r() * 0.24) * big])
  const cape = Array.from({ length: 2 + Math.floor(r() * 3) }, () => [r() * 6.283, 0.07 + r() * 0.13, (0.1 + r() * 0.2) * big])
  const bell = (a: number, [c, w]: number[]) => { const d = Math.abs(((a - c + 9.4248) % 6.2832) - 3.1416); return Math.exp(-((d / w) ** 2)) }
  const at = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    const n = fbm(c * 1.6 + seed, s * 1.6 + seed * 1.7), fine = (noise(c * 9 + seed, s * 9) - 0.5) * 0.07 + (noise(c * 22 + seed, s * 22) - 0.5) * 0.035
    let q = own ? own(a, n) : 0.72 + 0.3 * n
    if (round) return Math.min(1.02, q + (id === 'enies' || id === 'sabaody' || id === 'longring' ? 0 : id === 'boin' ? fine * 0.4 : fine))
    q *= flat / Math.sqrt((flat * Math.cos(a - turn)) ** 2 + Math.sin(a - turn) ** 2)
    for (const g of gulf) q -= g[2] * bell(a, g)
    for (const k of cape) q += k[2] * bell(a, k)
    return Math.min(1.02, Math.max(q, room(a)) + fine)
  })
  // Le minimum exigé par les villes crée des cassures : on les arrondit
  const soft = at.map((_, i) => { let t = 0; for (let k = -4; k <= 4; k++) t += at[(i + k + N) % N]; return round ? at[i] : t / 9 })
  // Contour très adouci : les reliefs de l'intérieur ne gardent pas la trace de chaque crique
  const wide = Array.from({ length: N }, (_, i) => { let t = 0, w = 0; for (let k = -90; k <= 90; k += 3) { const g = Math.exp(-((k / 45) ** 2)); t += soft[(i + k + N) % N] * g; w += g } return t / w })
  const read = (l: number[]) => (a: number) => { const f = ((((a / (Math.PI * 2)) % 1) + 1) % 1) * N, i = Math.floor(f) % N; return l[i] + (l[(i + 1) % N] - l[i]) * (f - Math.floor(f)) }
  return { coast: read(soft), inland: read(wide) }
}

export function shapeOf(p: Pick<Place, 'id' | 'biome'>): Shape {
  const def = DEFS[p.id] ?? {}, seed = rng(p.id)() * 60
  const [hills, cone] = HEIGHT[p.biome] ?? [0.1, 0]
  const { coast, inland } = coastline(p.id, seed, def.coast)
  const base = def.h ?? ((x: number, z: number, e: number, n: number) => {
    const ridge = 1 - Math.abs(fbm(x * 3.1 + seed, z * 3.1) - 0.5) * 2
    return 0.045 * smooth(0, 0.08, e) + smooth(0.05, 0.4, e) * 1.4 * (hills * (n * 0.6 + ridge * ridge * 0.7) + bump(x, z, 0, 0, 0.6) * cone)
  })
  return {
    look: { ...LOOK[p.biome], ...def.look },
    coast,
    h(x, z) {
      const a = Math.atan2(z, x), d = Math.hypot(x, z), shore = coast(a) - d
      if (shore < 0) return Math.max(-0.06, shore * 0.35)
      const k = smooth(0.02, 0.3, shore) * (FIXED.has(p.id) ? 0 : 1), e = shore + Math.max(-shore * 0.7, inland(a) * (1 - 0.35 * (1 - smooth(0, 0.35, d))) - d - shore) * k
      const h = base(x, z, e, fbm(x * 2.6 + seed * 3, z * 2.6 + seed))
      if (BUILT.has(p.id)) return h
      // Vallons et ravines : le relief se creuse là où il monte, les plaines restent douces
      const cut = Math.abs(fbm(x * 8.5 + seed, z * 8.5) - 0.5) * 2, rise = smooth(0.06, 0.24, h)
      return h + smooth(0.03, 0.16, e) * ((noise(x * 13 + seed, z * 13) - 0.5) * 0.012 + rise * (cut * 0.075 - 0.03))
    },
    paint: def.paint,
  }
}
