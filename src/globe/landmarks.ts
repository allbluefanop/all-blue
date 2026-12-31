import * as THREE from 'three'
import type { Place } from '../data/types.ts'
import { noise, rng } from './math.ts'
import { Sculpt } from './sculpt.ts'
import { GROVES, punkSpot, riverOf, type Shape } from './shapes.ts'
import { portAngle } from './layout.ts'
import { KEEP, TOWN } from './sites.ts'
import type { Stamp } from './decal.ts'
import { Waters } from './water.ts'
import { ISLES, type Build } from './isles.ts'
import { house, shade, bark, flag, tower, rampart, keep, torii, wallArc, lighthouse, greatTree, stroke, kanji, words, crag, pane, skull, fortress, manor, TAU, GREEN, DEEP, PINE, PINK, spire } from './kit.ts'
import type { TreeKind } from './flora.ts'

export interface Grove { kind: TreeKind; colors: string[]; count: number; size: number; cover?: boolean; ok?(x: number, z: number, h: number): boolean }


const FLORA: Record<string, Grove[]> = {
  plaine: [{ kind: 'feuillu', colors: GREEN, count: 110, size: 0.05 }],
  ville: [{ kind: 'feuillu', colors: GREEN, count: 45, size: 0.045 }],
  jungle: [{ kind: 'feuillu', colors: DEEP, count: 260, size: 0.062 }, { kind: 'palmier', colors: ['#4d9a3f', '#3f8a38'], count: 60, size: 0.075 }],
  desert: [{ kind: 'palmier', colors: ['#5f9a45', '#4f8a3f'], count: 40, size: 0.055 }],
  neige: [{ kind: 'sapin', colors: ['#8fb0a4', '#6f978a', '#a9c3ba'], count: 120, size: 0.055 }],
  roche: [{ kind: 'feuillu', colors: ['#6f8a45', '#5d7a3f'], count: 40, size: 0.04 }],
  nuage: [{ kind: 'feuillu', colors: DEEP, count: 150, size: 0.07 }],
  arbre: [{ kind: 'sapin', colors: PINE, count: 200, size: 0.05 }],
  forteresse: [{ kind: 'feuillu', colors: GREEN, count: 20, size: 0.035 }],
  japon: [{ kind: 'feuillu', colors: PINK, count: 60, size: 0.05 }, { kind: 'sapin', colors: PINE, count: 90, size: 0.05 }],
  brume: [{ kind: 'mort', colors: ['#4b4348', '#3b353c'], count: 90, size: 0.065 }],
  bulle: [{ kind: 'corail', colors: ['#ff7f96', '#ffb35c', '#b57fe0', '#ff9fd0'], count: 80, size: 0.045 }],
  gateau: [{ kind: 'feuillu', colors: ['#ffb1cf', '#ff8fbc', '#c9efb0'], count: 130, size: 0.045 }],
}
const notCity = (x: number, z: number) => Math.hypot(x, z) > 0.25
const FLORA_BY_ID: Record<string, Grove[]> = {
  wano: [
    { kind: 'feuillu', colors: PINK, count: 170, size: 0.036, ok: (x, z, h) => h < 0.24 && Math.hypot(x + 0.45, z + 0.45) > 0.28 && Math.hypot(x - 0.55, z - 0.3) > 0.24 && Math.hypot(x - 0.12, z - 0.24) > 0.17 },
    { kind: 'sapin', colors: PINE, count: 260, size: 0.036, ok: (x, z, h) => h < 0.34 && Math.hypot(x - 0.55, z - 0.3) > 0.24 && Math.hypot(x - 0.12, z - 0.24) > 0.17 },
  ],
  dawn: [{ kind: 'feuillu', colors: DEEP, count: 260, size: 0.045, ok: (x, z) => Math.hypot(x + 0.34, z - 0.02) > 0.27 }],
  shimotsuki: [{ kind: 'feuillu', colors: [...PINK, ...GREEN], count: 90, size: 0.05 }],
  dressrosa: [{ kind: 'feuillu', colors: GREEN, count: 60, size: 0.032, ok: (x, z) => Math.hypot(x, z) > 0.6 }],
  minion: [{ kind: 'sapin', colors: ['#8fb0a4', '#6f978a', '#a9c3ba'], count: 130, size: 0.055, ok: (x, z) => Math.hypot(x, z - 0.2) > 0.33 }],
  swallow: [{ kind: 'sapin', colors: ['#7fa596', '#5f8a7c', '#93b3a6'], count: 330, size: 0.05 }],
  rare: [{ kind: 'feuillu', colors: DEEP, count: 230, size: 0.06 }, { kind: 'palmier', colors: ['#4d9a3f', '#3f8a38'], count: 50, size: 0.07 }],
  sorbet: [{ kind: 'palmier', colors: ['#4d9a3f', '#5fa845'], count: 80, size: 0.07 }, { kind: 'feuillu', colors: GREEN, count: 60, size: 0.045 }],
  momoiro: [{ kind: 'feuillu', colors: [...PINK, '#ff7fb5', '#f7a0ff'], count: 170, size: 0.052 }],
  lvneel: [{ kind: 'sapin', colors: ['#4f8f52', '#3f7d48', '#66a35e'], count: 190, size: 0.055 }],
  lulusia: [{ kind: 'sapin', colors: ['#4f8f52', '#3f7d48', '#66a35e'], count: 230, size: 0.052 }],
  sphinx: [{ kind: 'sapin', colors: ['#4f8f52', '#3f7d48', '#66a35e'], count: 170, size: 0.055 }, { kind: 'feuillu', colors: ['#ff9cc4', '#ffd0e0', '#66a843'], count: 40, size: 0.034 }],
  karaibari: [{ kind: 'palmier', colors: ['#4d9a3f', '#5fa845'], count: 110, size: 0.075 }],
  kuraigana: [{ kind: 'mort', colors: ['#4b4348', '#3b353c'], count: 90, size: 0.065 }, { kind: 'sapin', colors: ['#3f5a4a', '#34493f', '#4a6655'], count: 150, size: 0.06 }],
  laughtale: [{ kind: 'feuillu', colors: DEEP, count: 260, size: 0.055 }],
  egghead: [{ kind: 'feuillu', colors: GREEN, count: 60, size: 0.045, ok: (x, z) => Math.hypot(x, z) > 0.3 }, { kind: 'palmier', colors: ['#4d9a3f', '#5fa845'], count: 30, size: 0.06, ok: (x, z) => Math.hypot(x, z) > 0.45 }],
  winner: [{ kind: 'feuillu', colors: DEEP, count: 300, size: 0.045, ok: (_, __, h) => h > 0.06 }],
  omatsuri: [{ kind: 'feuillu', colors: DEEP, count: 230, size: 0.055 }, { kind: 'palmier', colors: ['#4d9a3f', '#3f8a38'], count: 60, size: 0.07 }],
  lovely: [{ kind: 'feuillu', colors: DEEP, count: 150, size: 0.055, ok: (x, z) => Math.hypot(x, z) < 0.5 }, { kind: 'palmier', colors: ['#4d9a3f', '#5fa845'], count: 50, size: 0.075, ok: (x, z) => Math.hypot(x, z) < 0.5 }],
  merveille: [{ kind: 'feuillu', colors: DEEP, count: 70, size: 0.05 }],
  delta: [{ kind: 'feuillu', colors: GREEN, count: 260, size: 0.045, ok: (x, z, h) => h > 0.07 && Math.hypot(x, z) > 0.36 }],
  elegia: [{ kind: 'feuillu', colors: GREEN, count: 90, size: 0.04 }],
  balloon: [{ kind: 'mort', colors: ['#9a8a72', '#8a7a64'], count: 14, size: 0.06 }, { kind: 'buisson', colors: ['#8fa066', '#a3b074'], count: 60, size: 0.032 }],
  boin: [{ kind: 'feuillu', colors: DEEP, count: 150, size: 0.055, ok: (x, z) => Math.hypot(x, z) < 0.52 }, { kind: 'palmier', colors: ['#4d9a3f', '#3f8a38'], count: 40, size: 0.07, ok: (x, z) => Math.hypot(x, z) < 0.5 }],
  banaro: [], namakura: [{ kind: 'mort', colors: ['#7a6a54', '#6a5c4a'], count: 14, size: 0.065 }, { kind: 'feuillu', colors: ['#7d8a45', '#6a783c'], count: 22, size: 0.045 }],
  water7: [], enies: [], impeldown: [], marineford: [], newmarineford: [], whisky: [], punk: [], onigashima: [], sabaody: [],
  cocoyasi: [{ kind: 'palmier', colors: ['#4d9a3f', '#5fa845'], count: 40, size: 0.06, ok: (_, __, h) => h < 0.1 }, { kind: 'feuillu', colors: GREEN, count: 90, size: 0.04 }, { kind: 'feuillu', colors: ['#f0a030', '#5a9a3c'], count: 60, size: 0.026, ok: (x, z) => x < -0.1 && z < 0.2 }],
  alabasta: [{ kind: 'palmier', colors: ['#5f9a45', '#4f8a3f'], count: 90, size: 0.03, ok: (_, __, h) => h < 0.09 }],
  drum: [{ kind: 'sapin', colors: ['#8fb0a4', '#6f978a', '#a9c3ba'], count: 240, size: 0.036, ok: (_, __, h) => h < 0.2 }],
  amazonlily: [{ kind: 'feuillu', colors: DEEP, count: 330, size: 0.048, ok: (x, z) => Math.hypot(x, z + 0.08) > 0.27 }],
  elbaph: [{ kind: 'sapin', colors: PINE, count: 420, size: 0.03, ok: notCity }],
  weatheria: [{ kind: 'feuillu', colors: GREEN, count: 22, size: 0.05, ok: (x, z) => Math.hypot(x, z) > 0.45 }],
  longring: [],
  hachinosu: [{ kind: 'palmier', colors: ['#4d9a3f', '#3f8a38'], count: 46, size: 0.075 }],
  punkhazard: [], baltigo: [], flevance: [], godvalley: [{ kind: 'feuillu', colors: ['#7d8a45', '#6a783c'], count: 90, size: 0.035 }],
  zou: [], cacao: [{ kind: 'feuillu', colors: ['#8a5232', '#ffb1cf'], count: 40, size: 0.045 }],
}
/** Sous-bois, fleurs et pierres : ce qui remplit l'espace entre les arbres. */
function coverOf(p: Place): Grove[] {
  const c = (kind: TreeKind, colors: string[], count: number, size: number): Grove => ({ kind, colors, count, size, cover: true }), k = p.size > 1.8 ? 1.7 : 1
  if (p.id === 'momoiro') return [c('buisson', ['#ff9cc4', '#ffc7dd', '#f58fb8'], 150, 0.034), c('herbe', ['#ff9fc8', '#ffc0da'], 210, 0.03), c('fleur', ['#ffffff', '#ff6fae', '#ffd84a'], 130, 0.03)]
  if (p.id === 'boin' || p.id === 'balloon' || p.id === 'lovely') return []
  const rock = c('roc', p.biome === 'neige' ? ['#aab4bd', '#dfe7ec'] : p.biome === 'desert' ? ['#c98f5c', '#b87c4c'] : ['#a39a8a', '#8f8779', '#b3aa98'], 46 * k, 0.03)
  if (['ville', 'plaine', 'jungle', 'arbre', 'japon', 'nuage'].includes(p.biome)) return [rock, c('buisson', p.biome === 'jungle' ? DEEP : GREEN, 130 * k, 0.034), c('herbe', ['#8fc04a', '#6fae3f', '#a8cc58'], 210 * k, 0.03), c('fleur', ['#ffffff', '#ffd84a', '#ff8fb0', '#c9a0ff'], 90 * k, 0.03)]
  if (p.biome === 'gateau') return [c('fleur', ['#ffffff', '#ff6f9c', '#ffd84a', '#7fd6ff'], 200 * k, 0.032), c('buisson', ['#ffc0d6', '#c9efb0'], 90 * k, 0.03)]
  if (p.biome === 'brume') return [rock, c('herbe', ['#5a6150', '#4a5148'], 140 * k, 0.034)]
  if (p.biome === 'desert') return [rock, c('herbe', ['#a8a452', '#8f9a4a'], 80 * k, 0.026)]
  if (p.biome === 'roche') return [{ ...rock, count: 110 * k }, c('herbe', ['#8f9a4a', '#7a8a45'], 90 * k, 0.03)]
  return ['neige', 'volcan', 'forteresse'].includes(p.biome) ? [rock] : []
}
const BARE = new Set(['water7', 'enies', 'marineford', 'sabaody', 'impeldown', 'gyojin', 'egghead'])
export const floraOf = (p: Place): Grove[] => [...(FLORA_BY_ID[p.id] ?? FLORA[p.biome] ?? []), ...(BARE.has(p.id) ? [] : coverOf(p))]

const WET = ['#3aa7d8', '#f7b23c', '#0a1c33', '#2f8fc6']
const NO_PAVING = new Set(['water7', 'enies', 'wano', 'gyojin', 'wholecake', 'elbaph', 'alabasta', 'thriller', 'skypiea', 'egghead', 'marineford'])

/** Pavés et terre battue sous les villes. */
export function paved(p: Place, shape: Shape): Shape {
  const list = NO_PAVING.has(p.id) ? undefined : TOWN[p.id]
  if (!list?.length) return shape
  const street = p.biome === 'neige' ? '#dcdad6' : p.biome === 'gateau' ? '#f3d2b0' : '#d6c49c'
  return { ...shape, paint(x, z, h) {
    const own = shape.paint?.(x, z, h)
    if (own || h < 0.03) return own ?? null
    let k = 0
    for (const t of list) { const q = Math.hypot(x - (t.cx ?? 0), z - (t.cz ?? 0)) / t.spread; k = Math.max(k, (t.n >= 40 ? 0.8 : 0.45) * Math.min(1, Math.max(0, (1.08 - q) * 4))) }
    return k ? [street, k] : null
  } }
}

function towns(s: Sculpt, p: Place, shape: Shape, unit: number, stamps: Stamp[]) {
  const rand = rng(p.id + 'ville'), keep = KEEP[p.id] ?? []
  for (const t of TOWN[p.id] ?? []) {
    const size = 0.03 * unit * (t.big ?? 1), cx = t.cx ?? 0, cz = t.cz ?? 0, spots: [x: number, z: number, ry: number, core: number][] = []
    if (t.n >= 40) { // une ville : des rues en anneaux coupées d'avenues
      const gap = size * 1.75, avenues = t.spread > 0.4 ? 8 : 5
      for (let q = gap * 0.8, k = 0; q < t.spread; q += gap, k++) {
        const n = Math.max(3, Math.floor((q * TAU) / (size * 1.3)))
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + k * 0.7, lane = Math.abs((((a / TAU) * avenues + 100.5) % 1) - 0.5) * (TAU / avenues) * q
          if (lane < size * 0.85 && q > gap) continue
          if (rand() < 0.07) continue
          const b = q * (1 + 0.16 * (noise(Math.cos(a) * 1.7 + 9, Math.sin(a) * 1.7 + 4) - 0.5)) + (rand() - 0.5) * size * 0.2
          spots.push([cx + Math.cos(a) * b, cz + Math.sin(a) * b, Math.PI / 2 - a + (k % 2 ? Math.PI : 0) + (rand() - 0.5) * 0.12, 1 - q / t.spread])
        }
      }
    } else for (let i = 0; i < t.n * 7 && spots.length < t.n; i++) { // un village : des maisons espacées, tournées vers la place
      const a = rand() * TAU, q = (0.25 + 0.75 * Math.sqrt(rand())) * t.spread, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q
      if (spots.every(([u, v]) => Math.hypot(u - x, v - z) > size * 1.7)) spots.push([x, z, Math.PI * 1.5 - a + (rand() - 0.5) * 0.5, 0])
    }
    for (const [x, z, ry, core] of spots) {
      const y = shape.h(x, z), d = size * 0.55
      if (y < 0.022 || Math.max(Math.abs(shape.h(x + d, z) - y), Math.abs(shape.h(x - d, z) - y), Math.abs(shape.h(x, z + d) - y), Math.abs(shape.h(x, z - d) - y)) > 0.014) continue
      if (keep.some(([u, v, r]) => Math.hypot(x - u, z - v) < r + size * 0.5)) continue
      const wet = (u: number, v: number) => { const k = shape.paint?.(x + u, z + v, y); return !!k && WET.includes(k[0]) }
      if (wet(0, 0) || wet(d, 0) || wet(-d, 0) || wet(0, d) || wet(0, -d)) continue // pas de maison dans l'eau
      const w = size * (0.88 + rand() * 0.26), h = w * (0.75 + rand() * 0.55 + core * 0.75 * rand())
      stamps.push([x, z, w * 1.05, 0.62])
      s.at([x, y, z], ry, 1, () => house(s, w, w * (0.72 + rand() * 0.16), h, rand() > 0.7 ? shade(t.wall, 0.92) : t.wall, t.roofs[Math.floor(rand() * t.roofs.length)], t.style, rand))
    }
  }
}

/** Ponton de bois, caisses et barques de pêche au bord de la ville. */
function harbour(s: Sculpt, p: Place, shape: Shape, unit: number, sea: number) {
  const a = portAngle(p)
  if (a === null) return
  const q = shape.coast(a), k = unit * 0.9
  s.at([Math.cos(a) * q, sea, Math.sin(a) * q], Math.PI / 2 - a, k, () => {
    const plank = (x: number, z: number, w: number, d: number) => { const n = Math.round(d / 0.014); for (let i = 0; i < n; i++) s.box(i % 3 ? '#a87848' : '#94683c', x, 0.02, z + (i + 0.5) * (d / n), w, 0.005, (d / n) * 0.86); for (const e of [-1, 1]) for (let i = 0; i <= Math.round(d / 0.05); i++) s.cyl('#6b4a2e', x + (e * w) / 2, -0.03, z + (i * d) / Math.round(d / 0.05), 0.004, 0.004, 0.062, 6) }
    plank(0, -0.09, 0.034, 0.25); plank(-0.055, 0.105, 0.075, 0.03); plank(0.055, 0.02, 0.075, 0.03)
    for (const [x, z] of [[-0.075, 0.12], [-0.06, 0.114], [0.08, 0.034]]) s.box('#b98a54', x, 0.025, z, 0.012, 0.012, 0.012, x * 9)
    s.cyl('#8a5f38', 0.066, 0.025, 0.036, 0.006, 0.006, 0.014, 10)
    for (const [x, z, ry, c, sail] of [[0.06, 0.1, 0.25, '#b5533a', '#fbf5e4'], [-0.065, 0.045, -0.2, '#3f7f96', ''], [-0.1, 0.19, 0.9, '#8a5f38', '#f2d9a0']] as const) s.at([x, 0, z], ry, 1, () => {
      s.loft((_, y) => (y > 0.008 ? '#f1e6cf' : c), [[-0.036, 0.002, 0.0, 0.017], [-0.026, 0.009, -0.004, 0.013], [0, 0.0125, -0.006, 0.0115], [0.022, 0.011, -0.005, 0.012], [0.03, 0.008, -0.002, 0.013]], 12); s.box('#6b4a2e', 0, 0.0115, 0.002, 0.014, 0.001, 0.036)
      if (sail) { s.cyl('#6b4a2e', 0, 0.01, -0.006, 0.0011, 0.0014, 0.062, 5); for (const f of [-1, 1]) s.add(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.018, -0.004), new THREE.Vector3(0.004 * f, 0.018, 0.03), new THREE.Vector3(0, 0.068, -0.004)]).setAttribute('normal', new THREE.Float32BufferAttribute([f, 0, 0, f, 0, 0, f, 0, 0], 3)).setIndex(f > 0 ? [0, 2, 1] : [0, 1, 2]), sail) }
    })
  })
}
/** Rivière posée sur le terrain, prolongée jusqu'à la mer. */
function river(w: Waters, p: Place, shape: Shape) {
  const r = riverOf(p.id)
  if (!r) return
  const pts = r.points.slice(), [a, b] = [pts.at(-4)!, pts.at(-1)!], l = Math.hypot(b[0] - a[0], b[1] - a[1])
  for (let i = 1; i < 40 && shape.h(pts.at(-1)![0], pts.at(-1)![1]) > -0.012; i++) pts.push([b[0] + ((b[0] - a[0]) / l) * i * 0.012, b[1] + ((b[1] - a[1]) / l) * i * 0.012])
  const fine: [number, number, number][] = []
  for (let i = 1; i < pts.length; i++) for (let k = 0; k < 3; k++) { const t = k / 3, x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, z = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t; fine.push([x, shape.h(x, z) + 0.004, z]) }
  w.ribbon(fine, (t) => r.width * 2 * Math.min(1, 0.35 + t * 5), { drape: (x, z) => shape.h(x, z) + 0.005, color: p.id === 'wholecake' ? '#f0a52a' : undefined })
}
/** Rochers épars sur le rivage. */
function rocks(s: Sculpt, p: Place, shape: Shape, unit: number, sea: number) {
  if (p.level || ['enies', 'wano', 'sabaody', 'gateau', 'water7'].includes(p.id) || p.biome === 'gateau') return
  const r = rng(p.id + 'roc')
  for (let i = 0; i < 9; i++) {
    const a = r() * TAU, q = shape.coast(a) * (0.985 + r() * 0.07)
    for (let k = 0, n = 2 + Math.floor(r() * 3); k < n; k++) { const b = a + (r() - 0.5) * 0.09, m = q + (r() - 0.4) * 0.05, z = (0.009 + r() * 0.017) * unit; s.puff(shade(shape.look.rock, 0.95 + r() * 0.3), Math.cos(b) * m, sea + z * 0.25, Math.sin(b) * m, z, 0.7 + r() * 0.5, 0.75, 0.55) }
  }
}

/** Monuments propres à chaque lieu, en rayons d'île. */
const HULL: [number, number, number, number][] = [[-1.0, 0.03, 0.1, 0.24], [-0.85, 0.17, -0.04, 0.2], [-0.45, 0.35, -0.08, 0.15], [0.1, 0.4, -0.08, 0.13], [0.6, 0.33, -0.08, 0.15], [0.85, 0.22, -0.03, 0.2]] // coque du Gran Tesoro
const BUILD: Record<string, Build> = {
  ...ISLES,
  dawn(s, H) {
    const y = H(-0.34, 0.02)
    rampart(s, H, -0.34, 0.02, 0.25, 0.05, '#ddd2ba', '#5b7fa5', 0.35, 10); rampart(s, H, -0.34, 0.02, 0.112, 0.036, '#efe7d6', '#4a78a6', 1.2, 4); manor(s, -0.34, y, 0.0, 0.105, '#f7f2e6', '#4a78a6')
    for (const d of [-0.05, 0.05]) { const b = H(0.62 + d, 0.3); s.lathe('#efe5d0', 0.62 + d, b - 0.02, 0.3, [[0.021, 0], [0.019, 0.05], [0.015, 0.095], [0.016, 0.1]], 16); s.lathe('#b9472f', 0.62 + d, b + 0.08, 0.3, [[0.019, 0], [0.012, 0.014], [0, 0.022]], 16); s.box('#6b4a34', 0.62 + d, b, 0.3185, 0.009, 0.02, 0.002); pane(s, 0.62 + d, b + 0.04, 0.3165, 0.006, 0.009) }
  },
  shells(s, H) { // cité en terrasses et base de la Marine aux tours bleues torsadées
    const y = H(0, -0.1), W = '#e6e2c8'
    for (const [r, cz, h] of [[0.57, -0.05, 0.02], [0.41, -0.08, 0.02], [0.25, -0.1, 0.018]]) for (let i = 0, n = Math.round(r * 150); i < n; i++) { const a = (i / n) * TAU, x = Math.cos(a) * r, z = cz + Math.sin(a) * r, i2 = Math.cos(a) * (r - 0.05), t = H(i2, cz + Math.sin(a) * (r - 0.05)); if (H(x, z) < 0.012) continue; s.box(i % 5 ? W : '#d3cfb4', x, t - 0.115, z, 0.022, 0.115 + h, ((r * TAU) / n) * 1.06, -a); if (i % 2) s.box('#b9b498', x * 1.004, t - 0.05, z + Math.sin(a) * 0.01, 0.022, 0.022, 0.012, -a) }
    for (const [x, z, r, h] of [[-0.035, -0.12, 0.085, 0.42], [0.075, -0.09, 0.062, 0.29]]) { const q = (t: number) => r * (1.12 - 0.42 * t); s.lathe('#5f9ac0', x, y - 0.01, z, [[r * 1.2, 0], [q(0.1), h * 0.1], [q(0.5), h * 0.5], [q(0.96), h * 0.96], [q(0.96) * 1.12, h * 0.97], [q(0.96) * 1.12, h], [0, h]], 32); for (const o of [0, 1.57, 3.14, 4.71]) s.tube('#2f6a96', Array.from({ length: 14 }, (_, i) => { const t = i / 13, a = o + t * 4.2; return [x + Math.cos(a) * q(t) * 1.005, y + t * h * 0.94, z + Math.sin(a) * q(t) * 1.005] as [number, number, number] }), 0.0055, 0.0045, 40, 5); for (let i = 0; i < 9; i++) { const a = i * 2.4, t = 0.15 + (i / 9) * 0.7; s.box('#f2e6b0', x + Math.cos(a) * q(t), y + t * h, z + Math.sin(a) * q(t), 0.005, 0.018, 0.01, -a) } for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; s.box('#4a86ac', x + Math.cos(a) * q(1) * 1.05, y + h - 0.012, z + Math.sin(a) * q(1) * 1.05, 0.008, 0.016, 0.012, -a) } }
    flag(s, '#ffffff', -0.035, y + 0.4, -0.12, 0.12); for (const [x, z] of [[-0.44, 0.1], [0.3, 0.28], [-0.2, 0.36]]) { const b = H(x, z); s.lathe('#6fa3c2', x, b - 0.01, z, [[0.034, 0], [0.026, 0.1], [0.03, 0.104], [0.03, 0.112], [0, 0.112]], 20) }
  },
  shimotsuki(s, H) {
    const y = H(0, -0.2) // le dojo : véranda, cloisons de papier, double toit de tuiles
    s.box('#8f8678', 0, y - 0.02, -0.2, 0.3, 0.03, 0.2); s.box('#8a5f3c', 0, y + 0.01, -0.2, 0.28, 0.01, 0.18); s.box('#f6efdd', 0, y + 0.02, -0.2, 0.23, 0.07, 0.13)
    for (let i = 0; i < 12; i++) for (const d of [-1, 1]) { const X = ((i + 0.5) / 12 - 0.5) * 0.23; s.box('#5a3a2c', X - 0.0095, y + 0.02, -0.2 + d * 0.066, 0.003, 0.07, 0.003); if (i % 3 !== 1) { s.box('#5a3a2c', X, y + 0.045, -0.2 + d * 0.066, 0.018, 0.0018, 0.002); s.box('#5a3a2c', X, y + 0.062, -0.2 + d * 0.066, 0.018, 0.0018, 0.002) } else s.box('#7a4f34', X, y + 0.02, -0.2 + d * 0.0655, 0.017, 0.06, 0.002) }
    for (let i = 0; i < 7; i++) for (const d of [-1, 1]) s.cyl('#5a3a2c', (i / 6 - 0.5) * 0.265, y + 0.018, -0.2 + d * 0.084, 0.0028, 0.0028, 0.07, 6)
    s.pagoda('#4c5160', 0, y + 0.085, -0.2, 0.25, 0.05, 0.7); s.gable('#424756', 0, y + 0.112, -0.2, 0.13, 0.062, 0.2, Math.PI / 2); for (const d of [-1, 1]) s.gable('#f6efdd', d * 0.1005, y + 0.114, -0.2, 0.09, 0.043, 0.001, Math.PI / 2); s.box('#5c6272', 0, y + 0.17, -0.2, 0.215, 0.009, 0.013)
    torii(s, -0.04, H(-0.04, 0.12), 0.12, 0.13); for (let i = 0; i < 6; i++) for (const d of [-1, 1]) { const X = -0.04 + d * 0.035 + i * 0.004, Z = 0.075 - i * 0.03, h = H(X, Z); s.box('#a59c8e', X, h, Z, 0.009, 0.016, 0.009); s.pagoda('#7d766c', X, h + 0.016, Z, 0.013, 0.007) }
  },
  syrup(s, H) { manor(s, 0.25, H(0.25, -0.25), -0.25, 0.15, '#f3dcc0', '#8a7f96') },
  baratie(s) { s.at([0, 0, 0], 0.75, 1, () => {
    // Coque ronde en brique, maison verte à étages, tête de poisson et voiles rayées (d'après la maquette officielle)
    const G = '#8fc9a0', ring = (r: number, y: number, h: number) => { s.lathe('#4a3428', 0, y, 0, [[r, 0], [r, 0.012], [r - 0.02, 0.012]], 44); s.lathe('#4a3428', 0, y + h, 0, [[r - 0.008, 0], [r, 0], [r, 0.012], [r - 0.008, 0.012]], 44); for (let i = 0; i < 40; i++) s.box('#4a3428', Math.cos((i / 40) * TAU) * (r - 0.004), y, Math.sin((i / 40) * TAU) * (r - 0.004), 0.007, h, 0.007) }
    for (let k = 0; k < 7; k++) { const y0 = -0.06 + k * 0.045, w = (y: number) => 0.4 + 0.12 * Math.sin(Math.min(1, (y + 0.08) / 0.32) * 1.5); s.lathe(k % 2 ? '#b5523a' : '#a5472f', 0, 0, 0, [[w(y0), y0], [w(y0 + 0.045), y0 + 0.045]], 52); s.add(new THREE.TorusGeometry(w(y0 + 0.045), 0.004, 5, 52).rotateX(Math.PI / 2), '#7a3322', [0, y0 + 0.045, 0]) }
    s.cyl('#d9b98a', 0, 0.245, 0, 0.52, 0.52, 0.012, 52); ring(0.52, 0.257, 0.05)
    for (const [q, y, h] of [[0.41, 0.257, 0.15], [0.33, 0.42, 0.12]]) {
      s.cyl(G, 0, y, 0, q, q, h, 44); s.cyl('#fbf6e8', 0, y + h * 0.86, 0, q + 0.006, q + 0.006, h * 0.12, 44)
      const n = Math.round(q * 40); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, X = Math.cos(a) * (q + 0.002), Z = Math.sin(a) * (q + 0.002); s.box('#fbf6e8', X, y + h * 0.26, Z, 0.008, h * 0.5, 0.05, -a); s.box('#5d9cc0', X * 1.008, y + h * 0.3, Z * 1.008, 0.008, h * 0.42, 0.036, -a) }
    }
    s.cyl('#d9b98a', 0, 0.407, 0, 0.43, 0.43, 0.012, 44); ring(0.43, 0.419, 0.045)
    s.box(G, 0, 0.54, 0, 0.3, 0.09, 0.3); s.gable('#6aa984', 0, 0.63, 0, 0.34, 0.15, 0.34); s.box('#fbf6e8', 0, 0.565, 0.152, 0.22, 0.045, 0.006); for (const x of [-0.07, 0, 0.07]) s.box('#5d3a28', x, 0.572, 0.156, 0.045, 0.03, 0.004); s.cyl('#a5472f', 0.08, 0.68, -0.06, 0.028, 0.03, 0.13, 14); s.cyl('#fbf6e8', 0.08, 0.81, -0.06, 0.034, 0.034, 0.018, 14)
    // Tête de poisson
    s.ball('#fbf6ea', -0.52, 0.2, 0, 0.18, 0.92, 0.95); s.add(new THREE.TorusGeometry(0.1, 0.042, 14, 34), '#ef8a2e', [-0.655, 0.165, 0], [0, Math.PI / 2, 0], [1.15, 0.72, 1]); s.add(new THREE.SphereGeometry(0.1, 24, 16), '#3a1c1a', [-0.645, 0.165, 0], [0, 0, 0], [0.24, 0.62, 1])
    for (const d of [-1, 1]) { s.ball('#ffffff', -0.6, 0.285, d * 0.105, 0.047); s.ball('#17151c', -0.632, 0.292, d * 0.122, 0.021); s.add(new THREE.TorusGeometry(0.17, 0.016, 8, 30, Math.PI), '#e8b23a', [-0.4, 0.2, d * 0.02], [0, Math.PI / 2, 0], [1, 1.05, 1]) }
    for (const d of [-1, 1]) { s.add(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 44, 1, false, d > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI), '#cfa878', [0, 0.0, d * 0.34]); s.add(new THREE.TorusGeometry(0.42, 0.013, 8, 44, Math.PI).rotateX(d > 0 ? Math.PI / 2 : -Math.PI / 2), '#b5523a', [0, 0.012, d * 0.34]) } // nageoires-terrasses
    for (const [x, h, w] of [[-0.24, 0.92, 0.5], [0.24, 1.08, 0.56]]) {
      s.cyl('#5d4430', x, 0.3, 0, 0.014, 0.02, h - 0.24, 12); s.cyl('#5d4430', x, h + 0.02, 0, 0.004, 0.005, 0.12, 6); s.box('#c9352f', x + 0.045, h + 0.085, 0, 0.085, 0.052, 0.005)
      for (const [y, k] of [[h, 0.92], [h - 0.23, 1.05]]) { s.add(new THREE.CylinderGeometry(0.012, 0.012, w * k * 1.12, 8), '#6b452b', [x - 0.012, y, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 14; i++) { const g = new THREE.PlaneGeometry((w * k) / 14, 0.21, 1, 10), a = g.getAttribute('position'), z0 = ((i + 0.5) / 14 - 0.5) * w * k; for (let j = 0; j < a.count; j++) { const v = 0.5 - a.getY(j) / 0.21, z = z0 + a.getX(j); a.setXYZ(j, x - 0.016 - 0.075 * Math.sin(Math.min(1, v * 0.85) * Math.PI) * Math.cos((z / (w * k)) * 2.2), y - v * 0.21, z) } g.computeVertexNormals(); s.add(g, i % 2 ? '#f0ae35' : '#fdf6e4'); const back = g.clone(); back.setIndex([...g.index!.array].reverse()); back.computeVertexNormals(); s.add(back, i % 2 ? '#d99a2c' : '#e9e0cc') } }
    }
  })
  },
  cocoyasi(s, H, _, w) {
    const x = 0.28, z = 0.5, y = Math.max(0.03, H(x, z))
    s.box('#d9cbb0', x, y - 0.03, z, 0.42, 0.05, 0.36); w.ribbon([[x - 0.1, y + 0.024, z + 0.1], [x, y + 0.024, z + 0.1], [x + 0.1, y + 0.024, z + 0.1]], 0.12)
    for (let i = 0; i < 5; i++) { const q = 0.2 - i * 0.03, b = y + 0.02 + i * 0.075, m = Math.max(3, Math.round(q * 36)); s.box(i ? '#f0cf4f' : '#fbf6ea', x, b, z - 0.06, q, 0.06, q * 0.8); s.box('#c9a878', x, b + 0.052, z - 0.06, q * 1.03, 0.006, q * 0.83); for (let k = 0; k < m; k++) if (i || Math.abs(k - (m - 1) / 2) > 0.6) pane(s, x + ((k + 0.5) / m - 0.5) * q * 0.92, b + 0.02, z - 0.06 + q * 0.4 + 0.0008, 0.011, 0.02, k % 3 ? '#4d6473' : '#f2cf7a'); s.pagoda('#8f3328', x, b + 0.056, z - 0.06, q * 1.05, 0.02, 0.86); s.pagoda('#b8493a', x, b + 0.06, z - 0.06, q * 1.0, 0.03, 0.86) } s.box('#6a4a32', x, y + 0.02, z + 0.0205, 0.03, 0.036, 0.003); for (const d of [-1, 1]) for (let k = 0; k < 9; k++) s.box(k % 2 ? '#a5583f' : '#94492f', x + d * 0.205, y + 0.02, z - 0.17 + k * 0.042, 0.012, 0.05 + (k % 2) * 0.007, 0.041)
    s.box('#d64a3f', x, y + 0.42, z - 0.06, 0.012, 0.09, 0.012); for (const d of [-0.16, 0.16]) s.lathe('#e9d3a8', x + d, y + 0.02, z + 0.15, [[0.02, 0], [0.016, 0.12], [0.024, 0.13], [0, 0.16]], 14)
  },
  loguetown(s, H) {
    const y = H(0, 0.1)
    for (const [q, h] of [[0.12, 0], [0.108, 0.006], [0.096, 0.012]]) s.cyl(h === 0.006 ? '#cbbd9f' : '#dccfb4', 0, y - 0.03 + h, 0.1, q, q * 1.02, 0.034, 44); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; s.cyl('#4a4a52', Math.cos(a) * 0.115, y, 0.1 + Math.sin(a) * 0.115, 0.0015, 0.002, 0.034, 6); s.ball('#ffe3a0', Math.cos(a) * 0.115, y + 0.037, 0.1 + Math.sin(a) * 0.115, 0.0042) } for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) s.box('#7a5636', x * 0.022, y, 0.1 + z * 0.022, 0.006, 0.17, 0.006); for (let i = 1; i < 5; i++) s.box('#8a643f', 0, y + i * 0.036, 0.1, 0.05, 0.004, 0.05); s.box('#7a5636', 0, y + 0.17, 0.1, 0.066, 0.008, 0.066)
    fortress(s, 0.35, H(0.35, -0.3), -0.3, 0.09); lighthouse(s, -0.52, H(-0.52, 0.4), 0.4, 0.028, 0.22, '#d9453a')
  },
  tequila(s, _, rand) { // pont sans fin : arches, corniches, baraquements et chantier sous la neige
    for (let i = -7; i <= 7; i++) {
      const x = i * 0.14; s.box('#9a9c98', x, -0.08, 0, 0.042, 0.24, 0.15); s.box('#83867f', x, -0.08, 0, 0.056, 0.06, 0.18); for (const d of [-1, 1]) s.lathe('#a9aba6', x, -0.08, d * 0.08, [[0.022, 0], [0.018, 0.22], [0.026, 0.24], [0, 0.24]], 10)
      s.add(new THREE.TorusGeometry(0.05, 0.012, 6, 18, Math.PI), '#b9bbb5', [x + 0.07, 0.14, 0], [0, 0, 0], [1, 1, 11]); s.box('#aeb0ab', x + 0.07, 0.186, 0, 0.14, 0.02, 0.17)
    }
    s.box('#c3c5c1', 0, 0.203, 0, 2.1, 0.022, 0.2); s.box('#eef4f7', 0, 0.225, 0, 2.08, 0.004, 0.15); for (const d of [-1, 1]) { s.box('#b3b5b0', 0, 0.225, d * 0.094, 2.1, 0.012, 0.01); for (let i = 0; i < 100; i++) s.box('#d5d7d2', (i / 99 - 0.5) * 2.08, 0.237, d * 0.094, 0.009, 0.013, 0.01); s.box('#f6fafc', 0, 0.249, d * 0.094, 2.1, 0.003, 0.012) }
    for (let i = 0; i < 16; i++) { const x = (i / 15 - 0.5) * 1.95; s.cyl('#4a4f55', x, 0.229, 0.072, 0.0015, 0.002, 0.05, 6); s.ball('#ffe3a0', x, 0.282, 0.072, 0.005) }
    for (let i = 0; i < 22; i++) { const x = (rand() - 0.5) * 1.9, d = i % 2 ? -1 : 1; if (d > 0 && i % 3) { s.box('#a5764a', x, 0.229, 0.045, 0.02, 0.014, 0.014, rand()); continue } s.at([x, 0.229, -0.05], 0, 1, () => house(s, 0.05, 0.036, 0.034 + rand() * 0.012, '#b5aa9a', '#eef4f7', undefined, rand)) }
    s.at([0.55, 0.229, 0], 0, 1, () => { for (const d of [-1, 1]) s.tube('#8a5f3c', [[d * 0.03, 0, 0.05], [0, 0.17, 0]], 0.004, 0.003, 4, 6); s.tube('#8a5f3c', [[0, 0.17, -0.03], [0, 0.185, 0.13]], 0.004, 0.003, 4, 6); s.cyl('#4a4a4a', 0, 0.08, 0.125, 0.0008, 0.0008, 0.105, 4); s.box('#a9aaa6', 0, 0.055, 0.125, 0.03, 0.025, 0.025) })
  },
  spidermiles(s, H, rand) { // cité portuaire et montagnes de ferraille
    for (const [x, z, r] of [[0.3, -0.2, 0.14], [0.45, 0.05, 0.1], [0.2, 0.1, 0.09]]) { const y = H(x, z); for (let i = 0; i < 70; i++) { const a = rand() * TAU, q = r * Math.sqrt(rand()), h = (1 - q / r) * r * 0.75 * (0.5 + rand() * 0.5), c = ['#7a5a48', '#8f8a84', '#5f6a70', '#a5664a', '#6b6258'][i % 5], X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (i % 3 === 0) s.add(new THREE.CylinderGeometry(0.011, 0.011, 0.03, 9), c, [X, y + h, Z], [rand() * 3, rand() * 3, 0]); else if (i % 3 === 1) s.add(new THREE.BoxGeometry(0.03, 0.018, 0.024), c, [X, y + h, Z], [rand(), rand() * 3, rand()]); else s.add(new THREE.TorusGeometry(0.012, 0.004, 6, 12), c, [X, y + h, Z], [rand() * 3, rand() * 3, 0]) } s.puff('#6b5f54', x, y - r * 0.12, z, r * 0.92, 0.6, 0.5) }
    for (const [x, z, h] of [[-0.3, -0.2, 0.24], [-0.24, -0.23, 0.18]]) { const y = H(x, z); s.lathe('#8a7a70', x, y - 0.01, z, [[0.034, 0], [0.022, h * 0.9], [0.027, h * 0.92], [0.027, h], [0, h]], 18); for (let k = 1; k < 5; k++) s.cyl('#a5523a', x, y + (h * k) / 5, z, 0.031 - k * 0.0022, 0.031 - k * 0.0022, 0.006, 18) }
  },
  flevance(s, H) { manor(s, 0.1, H(0.1, -0.3), -0.3, 0.2, '#ffffff', '#eef1f1') },
  lvneel(s, H) { manor(s, 0, H(0, -0.1), -0.1, 0.22, '#e9e2d0', '#a5523a') },
  germa(s) { // royaume flottant : châteaux portés par des escargots géants
    for (const [x, z, k] of [[0, 0, 1], [-0.68, 0.35, 0.62], [0.66, 0.3, 0.62], [0.5, -0.5, 0.55], [-0.5, -0.45, 0.55]] as const) s.at([x, 0, z], 0, k, () => {
      const skin = '#e6dabc', fold = '#cbbd97'
      s.loft((_, y) => (y < 0.02 ? fold : skin), [[-0.5, 0.05, -0.06, 0.0], [-0.34, 0.16, -0.07, 0.07], [-0.05, 0.215, -0.07, 0.14], [0.22, 0.19, -0.07, 0.17], [0.4, 0.13, -0.05, 0.27], [0.5, 0.115, 0.05, 0.36], [0.6, 0.085, 0.15, 0.36], [0.655, 0.04, 0.2, 0.31]], 32)
      for (let i = 0; i < 9; i++) for (const d of [-1, 1]) s.ball(fold, d * (0.17 + 0.04 * Math.sin(i / 2.6)), -0.045, -0.3 + i * 0.075, 0.035, 0.5)
      for (const d of [-1, 1]) { s.add(new THREE.SphereGeometry(0.255, 40, 28), (_x, y, q) => (Math.sin(Math.hypot(y, q) * 62) > 0.2 ? '#b8875a' : '#d9b483'), [d * 0.055, 0.2, -0.02], [0, 0, 0], [0.8, 0.98, 1]); s.tube('#8f6640', Array.from({ length: 34 }, (_, i) => { const t = i / 33, a = t * 13, q = 0.215 * (1 - t); return [d * (0.06 + 0.2 * Math.sqrt(1 - (q / 0.25) ** 2)), 0.2 + Math.sin(a) * q, -0.02 + Math.cos(a) * q] as [number, number, number] }), 0.011, 0.006, 90, 6) }
      for (const d of [-1, 1]) { s.tube(skin, [[d * 0.05, 0.33, 0.52], [d * 0.075, 0.42, 0.56], [d * 0.085, 0.5, 0.575]], 0.024, 0.017, 8, 10); s.ball('#ffffff', d * 0.086, 0.525, 0.58, 0.038); s.ball('#1a1a22', d * 0.088, 0.527, 0.606, 0.018); s.tube('#8f7a55', [[d * 0.05, 0.215, 0.645], [d * 0.02, 0.2, 0.662]], 0.005, 0.004, 4, 5); s.ball('#d98f7a', d * 0.066, 0.24, 0.625, 0.018, 0.7) }
      const st = '#959bab', rf = '#3f4a78', Y = 0.4
      s.lathe('#7f8594', 0, Y, -0.02, [[0.2, 0], [0.27, 0.035], [0.28, 0.06], [0, 0.06]], 40); for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; s.box(st, Math.cos(a) * 0.268, Y + 0.055, -0.02 + Math.sin(a) * 0.268, 0.014, 0.028, 0.036, -a) }
      s.box(st, 0, Y + 0.06, -0.02, 0.27, 0.15, 0.22); s.box('#7f8594', 0, Y + 0.2, -0.02, 0.285, 0.014, 0.235); s.box(st, 0, Y + 0.21, -0.03, 0.17, 0.12, 0.14); s.gable(rf, 0, Y + 0.33, -0.03, 0.15, 0.07, 0.18, Math.PI / 2)
      for (let i = 0; i < 5; i++) if (i !== 2) for (const h of [0.085, 0.145]) pane(s, (i / 4 - 0.5) * 0.2, Y + h, 0.091, 0.018, 0.034, '#f2c65a'); for (let i = 0; i < 3; i++) pane(s, (i - 1) * 0.05, Y + 0.24, 0.041, 0.018, 0.04, '#f2c65a')
      s.box('#4a3626', 0, Y + 0.06, 0.092, 0.05, 0.07, 0.006); s.box('#f1f1f4', 0, Y + 0.145, 0.0925, 0.05, 0.055, 0.004); s.box('#3f4a78', 0, Y + 0.15, 0.0945, 0.034, 0.044, 0.002)
      for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) tower(s, st, rf, a * 0.15, Y + 0.04, -0.02 + b * 0.125, 0.036, 0.3); tower(s, '#a3a9b8', rf, 0, Y + 0.3, -0.04, 0.052, 0.26); tower(s, '#a3a9b8', rf, -0.09, Y + 0.2, -0.05, 0.024, 0.22); tower(s, '#a3a9b8', rf, 0.09, Y + 0.2, -0.05, 0.024, 0.22)
    })
  },
  torino(s, H) { greatTree(s, 0, H(0, 0), 0, 0.07, 0.5, 0.4, '#7a5a3a', ['#3f9040', '#52a048', '#328038', '#66b04e']); for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4, x = Math.cos(a) * 0.3, z = Math.sin(a) * 0.3, y = H(x, z); s.cyl('#c9a878', x, y - 0.01, z, 0.026, 0.028, 0.034, 14); s.lathe('#c98f3f', x, y + 0.022, z, [[0.042, 0], [0.024, 0.02], [0, 0.042]], 14); s.box('#4a3626', x + Math.cos(a) * 0.027, y, z + Math.sin(a) * 0.027, 0.003, 0.02, 0.012, -a) } },
  ohara(s, H) {
    const y = H(0, 0) // l'Arbre de la Connaissance et sa bibliothèque
    greatTree(s, 0, y, 0, 0.15, 0.62, 0.62, '#a08a68', ['#6fb85a', '#86c96c', '#5fa850', '#79bf62'])
    s.at([0, y - 0.01, 0.168], 0, 1, () => { s.box('#c9b48a', 0, 0, 0, 0.1, 0.1, 0.05); s.gable('#a5603c', 0, 0.1, 0, 0.13, 0.045, 0.07); s.box('#4a3020', 0, 0, 0.026, 0.045, 0.07, 0.003); s.add(new THREE.CylinderGeometry(0.0225, 0.0225, 0.003, 16), '#4a3020', [0, 0.07, 0.026], [Math.PI / 2, 0, 0]); for (const d of [-1, 1]) { s.cyl('#efe4c8', d * 0.042, 0, 0.032, 0.005, 0.006, 0.1, 10); pane(s, d * 0.033, 0.045, 0.026, 0.01, 0.022, '#f7d27a') } for (let i = 0; i < 4; i++) s.box('#d8c9a4', 0, -0.012 + i * 0.004, 0.06 - i * 0.008, 0.08 - i * 0.006, 0.004, 0.012) })
    for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + 0.2, h = 0.17 + (i % 3) * 0.085, r = 0.15 * (h < 0.2 ? 1.0 : 0.95); if (Math.abs(((a + 7.85) % TAU) - Math.PI) < 0.3 && h < 0.2) continue; s.at([Math.cos(a) * r, y + h, Math.sin(a) * r], Math.PI / 2 - a, 1, () => { pane(s, 0, 0, 0, 0.02, 0.03, '#ffdc8a', '#c9a878'); if (i % 4 === 0) { s.box('#a5764a', 0, -0.01, 0.014, 0.045, 0.004, 0.024); s.box('#a5764a', 0, -0.002, 0.025, 0.045, 0.002, 0.002) } }) }
  },
  twincape(s, H) { const y = H(0.45, 0.3); lighthouse(s, 0.45, y, 0.3, 0.05, 0.4, '#d9453a'); s.at([0.36, H(0.36, 0.34), 0.34], 0.3, 1, () => house(s, 0.07, 0.05, 0.045, '#f3e8cf', '#c8553a', undefined, () => 0.9)) },
  whisky(s, H) { for (const [x, z, k] of [[-0.45, -0.25, 1], [0.42, -0.35, 1.25], [0.55, 0.25, 0.8], [-0.55, 0.3, 0.75], [0, -0.6, 0.9]]) { // montagnes-cactus : côtes, épines et fleurs
    const y = H(x, z) - 0.02, g = new THREE.SphereGeometry(0.17 * k, 88, 26), a = g.getAttribute('position'), W = (h: number) => Math.sqrt(Math.max(0, 1 - h * h))
    for (let i = 0; i < a.count; i++) { const X = a.getX(i), Z = a.getZ(i), q = 1 + 0.075 * Math.cos(Math.atan2(Z, X) * 11); a.setXYZ(i, X * q, a.getY(i) * 1.32, Z * q) } g.computeVertexNormals()
    s.add(g, (X, _, Z) => (Math.cos(Math.atan2(Z, X) * 11) > 0.1 ? '#6fae5c' : '#4a8548'), [x, y + 0.14 * k, z])
    for (let i = 0; i < 11; i++) for (let j = 0; j < 7; j++) { const b = (i / 11) * TAU, h = -0.55 + j * 0.24, q = 0.17 * k * 1.075 * W(h); for (const o of [-0.5, 0.5]) s.add(new THREE.ConeGeometry(0.0016, 0.022 * k, 4), '#fbf6dc', [x + Math.cos(b) * q * 1.04, y + 0.14 * k + h * 0.224 * k, z + Math.sin(b) * q * 1.04], [Math.sin(b) * 1.3, 0, -Math.cos(b) * 1.3 + o * 0.5]) }
    for (let i = 0; i < 5; i++) { const b = i * 1.3, X = x + Math.cos(b) * 0.05 * k, Z = z + Math.sin(b) * 0.05 * k; s.puff('#ff7fa8', X, y + 0.36 * k, Z, 0.016 * k, 0.7); s.ball('#ffd84a', X, y + 0.372 * k, Z, 0.006 * k) }
  } },
  littlegarden(s, H, rand) { // deux crêtes moussues percées d'orbites, un chapelet de petits volcans, des dinosaures
    for (const [cx, cz, L, W, T] of [[-0.3, -0.08, 0.36, 0.17, 0.4], [0.16, -0.32, 0.42, 0.19, 0.46]]) { const b = H(cx, cz) - 0.03, at = (t: number) => Math.sin(Math.min(1, 0.32 + t * 0.7) * Math.PI) ** 0.7
      s.at([cx, b, cz], -0.42, 1, () => { s.at([0, 0, 0], Math.PI / 2, 1, () => s.loft((x, y) => (y < T * 0.2 || x < -0.02 && y < T * 0.6 ? '#d9d3bd' : '#6fae3a'), [0, 0.12, 0.35, 0.6, 0.85, 1].map((t) => [(t - 0.42) * L * 1.5, W * (0.55 + 0.45 * at(t)) * (t === 1 ? 0.3 : 1), -0.02, Math.max(0.05, T * at(t))] as [number, number, number, number]), 30))
        for (let i = 0; i < 6; i++) { const t = 0.08 + i * 0.15, X = (t - 0.42) * L * 1.5, h = T * at(t), Z = W * (0.5 + 0.38 * at(t)); s.add(new THREE.SphereGeometry(1, 18, 14), '#2a2238', [X, h * 0.4, Z], [-0.3, 0, 0], [L * 0.085, h * 0.3, 0.04]); s.add(new THREE.TorusGeometry(1, 0.17, 7, 22), '#eee9d8', [X, h * 0.4, Z + 0.012], [-0.3, 0, 0], [L * 0.09, h * 0.31, 0.06]) }
        for (let i = 0; i < 110; i++) { const t = rand(), h = T * at(t), a = (rand() - 0.62) * 2.5; s.puff(['#6fb53a', '#82c645', '#5aa032', '#94d054'][i % 4], (t - 0.42) * L * 1.45, h * (0.52 + 0.46 * Math.cos(a)), W * 0.72 * Math.sin(a), 0.036 + rand() * 0.02, 0.75) } }) }
    for (const [x, z, r, k] of [[0.28, 0.32, 0.1, 0.17], [0.1, 0.44, 0.055, 0.085], [-0.08, 0.36, 0.05, 0.08], [0.56, 0.12, 0.1, 0.18], [0.44, 0.02, 0.05, 0.1]]) { const b = H(x, z) - 0.02; s.lathe((_, y) => (y > k * 0.72 ? '#7a3f2a' : y > k * 0.45 ? '#c08a62' : '#ecdcc0'), x, b, z, [[r * 1.15, 0], [r * 0.72, k * 0.28], [r * 0.45, k * 0.6], [r * 0.3, k * 0.97], [r * 0.25, k], [r * 0.16, k * 0.9], [0, k * 0.86]], 22); s.ball('#ff7a2a', x, b + k * 0.86, z, r * 0.13, 0.3) }
    for (let i = 0; i < 14; i++) { const x = -0.2 + rand() * 0.7, z = 0.15 + rand() * 0.35; s.puff('#c9dbe6', x, H(x, z), z, 0.013 + rand() * 0.008, 0.8, 0.3) }
    for (const [x, z, k, ry, c] of [[-0.3, 0.42, 0.11, 2, '#7f9f62'], [-0.48, 0.2, 0.09, -0.6, '#8f8f5a'], [-0.1, 0.52, 0.075, 3.4, '#6f8f7a']] as const) s.at([x, H(x, z) - 0.004, z], ry, k, () => {
      const under = '#c9c79a', tone = (_: number, y: number) => (y < 0.42 ? under : c)
      s.loft(tone, [[-0.62, 0.08, 0.42, 0.58], [-0.4, 0.2, 0.34, 0.72], [0, 0.29, 0.28, 0.86], [0.36, 0.22, 0.34, 0.8], [0.6, 0.1, 0.5, 0.74]], 26)
      s.tube(c, [[0, 0.62, 0.5], [0, 0.82, 0.78], [0, 1.2, 0.95], [0, 1.56, 1.02], [0, 1.68, 1.12]], 0.13, 0.055, 26, 14); s.at([0, 1.69, 1.12], 0, 1, () => { s.loft(c, [[-0.06, 0.04, -0.05, 0.06], [0.04, 0.075, -0.06, 0.08], [0.15, 0.055, -0.055, 0.03], [0.22, 0.03, -0.045, 0.005]], 18); for (const d of [-1, 1]) s.ball('#1a1a1a', d * 0.066, 0.03, 0.05, 0.014) })
      s.tube(c, [[0, 0.5, -0.5], [0, 0.38, -0.85], [0.1, 0.24, -1.2], [0.3, 0.2, -1.5]], 0.11, 0.012, 24, 12)
      for (const [a, e] of [[-0.3, -1], [-0.3, 1], [0.32, -1], [0.32, 1]]) s.lathe(c, e * 0.17, 0, a, [[0.085, 0], [0.075, 0.06], [0.07, 0.25], [0.11, 0.45], [0.04, 0.58]], 14)
    })
  },
  drum(s, H, rand) { // les Drum Rockies, coiffées de neige, et le château au sommet
    for (const [x, z, r] of [[-0.34, -0.22, 0.1], [0.32, -0.3, 0.11], [0.3, 0.18, 0.09], [-0.28, 0.24, 0.1], [0.04, -0.52, 0.09]]) { const y = H(x, z) - 0.012; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; s.puff('#f6fafc', x + Math.cos(a) * r * 0.82, y, z + Math.sin(a) * r * 0.82, r * 0.3, 0.42, 0.42, 0.86) } s.puff('#ffffff', x, y, z, r * 0.88, 0.3, 0.3, 0.9); for (let i = 0; i < 5; i++) { const a = rand() * TAU, q = r * 0.5 * rand(); for (let k = 0; k < 3; k++) s.add(new THREE.ConeGeometry(0.014 - k * 0.0035, 0.018, 9), k === 2 ? '#eef5f8' : '#6f978a', [x + Math.cos(a) * q, y + r * 0.26 + 0.006 + k * 0.0105, z + Math.sin(a) * q]) } }
    const y = H(0, -0.1); for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; s.puff('#f6fafc', Math.cos(a) * 0.112, y - 0.014, -0.1 + Math.sin(a) * 0.112, 0.034, 0.5, 0.42, 0.86) } s.cyl('#eef4f7', 0, y - 0.01, -0.1, 0.112, 0.118, 0.014, 40); manor(s, 0, y + 0.006, -0.1, 0.15, '#f1f4f6', '#3f8f96')
    // Téléphérique et son câble, du village à la cime
    const [ax, az, bx, bz] = [0.1, 0.34, 0.05, 0.005], ay = H(ax, az) + 0.055, by = y + 0.02; s.cyl('#6b4a2e', ax, H(ax, az) - 0.01, az, 0.005, 0.006, 0.07, 8); const at = (t: number) => [ax + (bx - ax) * t, ay + (by - ay) * t - Math.sin(t * Math.PI) * 0.05, az + (bz - az) * t] as [number, number, number]; s.tube('#4a4a4a', Array.from({ length: 9 }, (_, i) => at(i / 8)), 0.0011, 0.0011, 24, 4); const c = at(0.45); s.box('#b5523a', c[0], c[1] - 0.024, c[2], 0.02, 0.014, 0.014); s.cyl('#4a4a4a', c[0], c[1] - 0.01, c[2], 0.0008, 0.0008, 0.011, 4)
  },
  alabasta(s, H) {
    const [x, z] = [0.36, -0.12], y = H(x, z), W = '#f7ecd0', S = '#e3c98f', O = '#e0b84a'
    // Alubarna : rempart, grand escalier et palais royal à coupoles
    for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU; s.box(i % 2 ? '#d9b880' : '#cfab70', x + Math.cos(a) * 0.17, y - 0.02, z + Math.sin(a) * 0.17, 0.014, i % 2 ? 0.034 : 0.042, 0.0245, -a) }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.4; tower(s, '#e6cb93', '#58b0a4', x + Math.cos(a) * 0.17, y - 0.02, z + Math.sin(a) * 0.17, 0.011, 0.062) }
    for (let i = 0; i < 16; i++) s.box(i % 2 ? '#efdcae' : '#dcc288', x, y - 0.13 + i * 0.0082, z + 0.262 - i * 0.0058, 0.036, 0.0085, 0.016)
    for (const [w, h, b] of [[0.17, 0.02, 0], [0.15, 0.02, 0.02]]) s.box(S, x, y + b, z, w, h, w * 0.82)
    const Y = y + 0.04; s.box(W, x, Y, z, 0.1, 0.055, 0.075); s.box(W, x, Y + 0.055, z, 0.064, 0.036, 0.052); s.box(O, x, Y + 0.052, z, 0.104, 0.005, 0.079); s.box(O, x, Y + 0.088, z, 0.067, 0.004, 0.055)
    s.lathe('#e8b93f', x, Y + 0.092, z, [[0.022, 0], [0.028, 0.012], [0.027, 0.024], [0.016, 0.038], [0.004, 0.05], [0, 0.066]], 24)
    for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { s.cyl(W, x + a * 0.062, Y - 0.01, z + b * 0.05, 0.0075, 0.0095, 0.115, 14); s.cyl(O, x + a * 0.062, Y + 0.075, z + b * 0.05, 0.011, 0.011, 0.004, 14); s.lathe('#e8b93f', x + a * 0.062, Y + 0.105, z + b * 0.05, [[0.009, 0], [0.012, 0.006], [0.007, 0.018], [0, 0.03]], 14); s.lathe('#e8b93f', x + a * 0.036, Y + 0.055, z + b * 0.026, [[0.012, 0], [0.014, 0.006], [0.007, 0.017], [0, 0.026]], 14) }
    for (let i = 0; i < 7; i++) { s.cyl('#fffaf0', x + (i / 6 - 0.5) * 0.088, Y, z + 0.042, 0.0022, 0.0026, 0.04, 8); s.box('#5f5a6a', x + (i / 6 - 0.5) * 0.074, Y + 0.008, z + 0.0382, 0.006, 0.022, 0.001) } s.box(O, x, Y + 0.04, z + 0.042, 0.096, 0.005, 0.008)
    s.box('#f3e3be', x + 0.105, y, z + 0.07, 0.016, 0.1, 0.016); s.cyl('#fffdf4', x + 0.105, y + 0.082, z + 0.0785, 0.006, 0.006, 0.001, 14); s.gable('#c98a4a', x + 0.105, y + 0.1, z + 0.07, 0.022, 0.018, 0.022) // tour de l'horloge
    const ry = H(-0.32, 0.12); for (let i = 0; i < 7; i++) s.box(i % 2 ? '#e8c35a' : '#d9b04a', -0.32, ry + i * 0.012, 0.12, 0.094 - i * 0.012, 0.012, 0.094 - i * 0.012); s.loft((_, h) => (h > ry + 0.1 ? '#6f9a52' : '#58803f'), [[0.075, 0.004, ry + 0.09, ry + 0.094], [0.1, 0.016, ry + 0.084, ry + 0.104], [0.14, 0.018, ry + 0.082, ry + 0.108], [0.175, 0.006, ry + 0.088, ry + 0.096]], 14) // Rainbase, casino au bananawani
    // Pyramides et colonnes ensablées du désert
    for (const [u, v, k] of [[0.02, -0.5, 1], [0.13, -0.56, 0.62], [-0.55, 0.32, 0.7]]) { const b = H(u, v) - 0.008; for (let i = 0; i < 10; i++) s.box(i % 2 ? '#e2bd78' : '#d3aa64', u, b + i * 0.0095 * k, v, (0.13 - i * 0.0125) * k, 0.0098 * k, (0.13 - i * 0.0125) * k, 0.5) }
    for (let i = 0; i < 9; i++) { const u = 0.3 + (i % 5) * 0.034, v = 0.33 + Math.floor(i / 5) * 0.05, b = H(u, v); s.cyl('#dcc08a', u, b - 0.01, v, 0.0055, 0.0065, 0.03 + ((i * 7) % 5) * 0.009, 10) }
  },
  jaya(s, H) { // la maison de Cricket : une façade de château peinte sur des planches, et derrière, une simple cabane
    s.at([0.7, H(0.7, 0.05), 0.05], 1.25, 1.15, () => {
      s.box('#c9a068', 0.015, 0, -0.035, 0.085, 0.05, 0.05); s.gable('#7a4a34', 0.015, 0.05, -0.035, 0.1, 0.032, 0.058); s.cyl('#8f8678', 0.04, 0.06, -0.045, 0.006, 0.007, 0.04, 8); s.box('#8a6a4c', 0, -0.012, 0.0, 0.17, 0.014, 0.1)
      const F = '#ead9b0', E = '#b9945f', Z = 0.0; s.box(F, 0, 0, Z, 0.12, 0.1, 0.007); for (const [x, w, h] of [[-0.062, 0.034, 0.15], [0.062, 0.034, 0.13], [0.012, 0.04, 0.17]]) { s.box(F, x, 0, Z + 0.001, w, h, 0.008); s.box(E, x, h - 0.004, Z + 0.001, w * 1.12, 0.006, 0.011); s.add(new THREE.ConeGeometry(w * 0.66, 0.048, 3).scale(1, 1, 0.16), '#a5472f', [x, h + 0.026, Z + 0.001], [0, 0, 0]); pane(s, x, h - 0.036, Z + 0.0055, 0.011, 0.02, '#5a7f9a', E) }
      for (let i = 0; i < 6; i++) s.box(F, -0.05 + i * 0.02, 0.1, Z, 0.01, 0.01, 0.007); for (const x of [-0.034, 0.038]) pane(s, x, 0.045, Z + 0.004, 0.012, 0.02, '#5a7f9a', E); s.box('#6b4a34', 0.002, 0, Z + 0.005, 0.022, 0.036, 0.003); s.add(new THREE.CylinderGeometry(0.011, 0.011, 0.003, 14), '#6b4a34', [0.002, 0.036, Z + 0.005], [Math.PI / 2, 0, 0]); for (const x of [-0.06, 0.06]) s.tube('#8a6a4c', [[x, 0.09, Z - 0.004], [x, 0, Z - 0.045]], 0.002, 0.002, 3, 5)
      for (let i = 0; i < 5; i++) s.cyl('#a5764a', -0.075 + (i % 3) * 0.014, 0, 0.04 + Math.floor(i / 3) * 0.012, 0.0055, 0.0055, 0.014, 10)
    })
  },
  skypiea(s, H, rand) {
    const base = H(0.05, -0.05), pts: [number, number, number][] = [[0.05, base - 0.03, -0.05]]
    for (let i = 1; i < 14; i++) pts.push([0.05 + Math.cos(i * 1.1) * 0.05, base + i * 0.1, -0.05 + Math.sin(i * 1.1) * 0.05]) // Giant Jack
    s.tube('#4f9a3c', pts, 0.05, 0.014, 110, 14); const twin = (o: number, c: string, r: number) => s.tube(c, Array.from({ length: 60 }, (_, i) => { const t = (i / 59) * 12.6, k = Math.min(12, Math.floor(t)), f = t - k, a = pts[k], b = pts[k + 1], q = 0.052 - t * 0.0027; return [a[0] + (b[0] - a[0]) * f + Math.cos(t * 2.3 + o) * q, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f + Math.sin(t * 2.3 + o) * q] as [number, number, number] }), r, r * 0.4, 200, 6)
    twin(0, '#3f8433', 0.011); twin(3.1, '#6fb552', 0.008)
    for (let i = 2; i < 13; i++) { const a = i * 2.4, q = 0.1 + (i % 3) * 0.02; s.add(new THREE.SphereGeometry(0.065, 18, 8), '#5fae48', [pts[i][0] + Math.cos(a) * q, pts[i][1] + 0.01, pts[i][2] + Math.sin(a) * q], [0, -a, 0.35], [1.15, 0.1, 0.62]); s.tube('#4f9a3c', [[pts[i][0], pts[i][1], pts[i][2]], [pts[i][0] + Math.cos(a) * q * 0.7, pts[i][1], pts[i][2] + Math.sin(a) * q * 0.7]], 0.008, 0.005, 4, 6) }
    const top = pts[12][1]; for (let i = 0; i < 12; i++) { const a = i * 2.4, q = 0.1 * Math.sqrt(i / 12); s.puff('#ffffff', -0.02 + Math.cos(a) * q, top - 0.01, -0.05 + Math.sin(a) * q, 0.055, 0.45, 0.42, 0.88) }
    s.box('#d9b45a', -0.02, top + 0.02, -0.05, 0.075, 0.012, 0.06); for (const d of [-1, 1]) { s.box('#e2c06a', -0.02 + d * 0.028, top + 0.03, -0.05, 0.01, 0.1, 0.014) } s.box('#e2c06a', -0.02, top + 0.125, -0.05, 0.078, 0.013, 0.022)
    s.lathe('#ffcf33', -0.02, top + 0.05, -0.05, [[0.025, 0], [0.019, 0.01], [0.0165, 0.04], [0.011, 0.055], [0, 0.06]], 24); s.ball('#e0a820', -0.02, top + 0.05, -0.05, 0.007) // la cloche d'or
    // Shandora : pyramide à degrés envahie par la végétation
    const step = (x: number, z: number, k: number, n: number) => { const y = H(x, z) - 0.012; for (let i = 0; i < n; i++) { const w = k * (1 - i / (n + 0.6)), h = k * 0.17; s.box(i % 2 ? '#d8c896' : '#cbb983', x, y + i * h, z, w, h * 0.88, w); s.box('#a3b86a', x, y + i * h + h * 0.86, z, w * 1.02, h * 0.1, w * 1.02); const m = Math.round(w / k * 7); for (let j = 0; j < m; j++) for (const e of [0, 1, 2, 3]) s.at([x, y + i * h, z], (e * Math.PI) / 2, 1, () => s.box('#4f4a3a', ((j + 0.5) / m - 0.5) * w * 0.86, h * 0.22, w / 2, k * 0.045, h * 0.45, 0.002)) } for (let j = 0; j < n * 3; j++) s.box('#e6d9ac', x, y + (j * k * 0.17) / 3, z + k * 0.53 - (j * k * 0.5) / (n * 3), k * 0.13, k * 0.058, k * 0.05); for (let j = 0; j < 7; j++) { const a = rand() * TAU, q = k * (0.2 + rand() * 0.38); s.puff(GREEN[j % 4], x + Math.cos(a) * q, y + (0.5 - q / k) * k * 1.4 + 0.012, z + Math.sin(a) * q, k * 0.075, 0.7) } }
    step(0.3, -0.45, 0.17, 6); step(0.17, -0.37, 0.07, 3); step(0.42, -0.37, 0.075, 3); step(0.62, -0.3, 0.09, 4)
    for (let i = 0; i < 44; i++) { const a = i * 2.4, q = 0.24 + (i % 4) * 0.022, x = 0.3 + Math.cos(a) * q * 1.12, z = -0.45 + Math.sin(a) * q * 0.86; if (H(x, z) > 0.02) s.puff('#ffffff', x, H(x, z) + 0.012, z, 0.042 + (i % 3) * 0.01, 0.6, 0.42, 0.9) } // l'anneau de nuages autour de la cité d'or
    for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 0.17 * Math.sqrt(i / 26); s.puff('#ffffff', 0.78 + Math.cos(a) * q, 0.0, 0.74 + Math.sin(a) * q * 0.7, 0.07, 0.5, 0.42, 0.9) } for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.12 * Math.sqrt(i / 9); s.at([0.78 + Math.cos(a) * q, 0.03, 0.74 + Math.sin(a) * q * 0.7], i, 1, () => house(s, 0.032, 0.028, 0.03, '#fffaf0', ['#f3a7b8', '#f0c25a', '#fff4dc'][i % 3], undefined, () => 0.5)) } // Angel Island
    for (let i = 0; i < 12; i++) { const a = i * 2.4, x = 0.3 + Math.cos(a) * 0.17, z = -0.45 + Math.sin(a) * 0.14, y = H(x, z); if (y > 0.03) s.cyl('#d5c590', x, y - 0.005, z, 0.0058, 0.007, 0.024 + rand() * 0.03, 10) }
  },
  baltimore(s, H) { const y = H(0, -0.1) // laboratoire de jeunesse de Vegapunk
    s.lathe('#8f9aa3', 0, y - 0.02, -0.1, [[0.13, 0], [0.125, 0.03], [0.105, 0.04], [0.1, 0.17], [0.112, 0.18], [0.112, 0.195], [0, 0.195]], 36); s.dome('#c9d3da', 0, y + 0.175, -0.1, 0.098, 0.72); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.tube('#8f9aa3', Array.from({ length: 6 }, (_, k) => { const e = (k / 5) * 1.5; return [Math.cos(a) * Math.cos(e) * 0.1, y + 0.175 + Math.sin(e) * 0.072, -0.1 + Math.sin(a) * Math.cos(e) * 0.1] as [number, number, number] }), 0.003, 0.003, 10, 5); s.at([Math.cos(a) * 0.101, y + 0.075, -0.1 + Math.sin(a) * 0.101], Math.PI / 2 - a, 1, () => pane(s, 0, 0, 0, 0.022, 0.035, '#9fe0f2', '#6a747c')) }
    for (const [d, r] of [[-1, 0.042], [1, 0.034]]) { const x = d * 0.165, h = y + 0.045; for (let i = 0; i < 12; i++) s.add(new THREE.BoxGeometry(0.013, 0.018, 0.016), '#b0774a', [x + Math.cos((i / 12) * TAU) * r * 1.18, h + Math.sin((i / 12) * TAU) * r * 1.18, -0.06], [0, 0, (i / 12) * TAU]); s.add(new THREE.CylinderGeometry(r * 1.05, r * 1.05, 0.014, 26), '#c98a58', [x, h, -0.06], [Math.PI / 2, 0, 0]); s.add(new THREE.CylinderGeometry(r * 0.35, r * 0.35, 0.02, 14), '#6a5a4c', [x, h, -0.06], [Math.PI / 2, 0, 0]) }
    for (const [x, h] of [[0.13, 0.27], [0.155, 0.21]]) { s.cyl('#7f8a93', x, y, -0.16, 0.013, 0.017, h, 14); s.cyl('#b0774a', x, y + h * 0.92, -0.16, 0.017, 0.017, 0.012, 14) } s.box('#6b4a34', 0, y, 0.004, 0.04, 0.06, 0.008)
  },
  water7(s, H, _, w) {
    const y = H(0, 0), W = '#efe6d2', T = '#b5533a'
    // Grande fontaine
    s.lathe(W, 0, y - 0.01, 0, [[0.14, 0], [0.135, 0.02], [0.12, 0.024], [0.118, 0.05], [0.056, 0.066], [0.04, 0.1], [0.036, 0.19], [0.05, 0.205], [0.095, 0.222], [0.098, 0.236], [0.085, 0.24], [0.034, 0.244], [0.024, 0.28], [0.022, 0.335], [0.05, 0.352], [0.052, 0.362], [0, 0.365]], 40)
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; s.box('#d8cbae', Math.cos(a) * 0.119, y, Math.sin(a) * 0.119, 0.008, 0.05, 0.012, -a); s.box('#4d6473', Math.cos(a + 0.196) * 0.117, y + 0.012, Math.sin(a + 0.196) * 0.117, 0.004, 0.022, 0.014, -a - 0.196) }
    w.round(0, 0, [[0.03, y + 0.232], [0.088, y + 0.232], [0.1, y + 0.226], [0.104, y + 0.2], [0.108, y + 0.12], [0.112, y + 0.03]], { seg: 64 }) // vasque qui déborde
    w.round(0, 0, [[0.112, y + 0.008], [0.156, y + 0.008]], { seg: 64 }); s.lathe('#f3e9d2', 0, y, 0, [[0.156, 0], [0.156, 0.013], [0.163, 0.013], [0.164, 0]], 64)
    s.lathe('#eefaff', 0, y + 0.355, 0, [[0.009, 0], [0.004, 0.07], [0.008, 0.115], [0, 0.13]], 12)
    for (let i = 0; i < 12; i++) for (const [o, r0, r1, h0, up, h1] of [[0, 0.01, 0.078, 0.37, 0.07, 0.236], [0.26, 0.096, 0.146, 0.235, 0.02, 0.01]]) { const a = (i / 12) * TAU + o; w.ribbon(Array.from({ length: 13 }, (_, k) => { const t = k / 12, q = r0 + (r1 - r0) * t; return [Math.cos(a) * q, y + h0 + (h1 - h0) * t * t + up * 4 * t * (1 - t) * 0.6, Math.sin(a) * q] as [number, number, number] }), 0.006, { side: [-Math.sin(a), Math.cos(a)], color: '#9fdcf2' }) }
    // Terrasses : murs de pierre, arcades, corniche et garde-corps
    for (const [q, hi, lo] of [[0.72, 0.13, 0.04], [0.52, 0.25, 0.13], [0.33, 0.39, 0.25], [0.17, 0.51, 0.39]] as const) {
      const n = Math.round((q * TAU) / 0.042), h = hi - lo, open = (a: number, m: number) => Math.abs((((a / TAU) * 8 + 0.5) % 1) - 0.5) * (TAU / 8) * q < m
      s.lathe('#e3d6b8', 0, 0, 0, [[q + 0.022, lo - 0.02], [q + 0.02, lo + 0.012], [q + 0.018, lo + 0.012], [q + 0.018, hi - 0.012]], 160); s.lathe('#f4ead4', 0, 0, 0, [[q + 0.018, hi - 0.012], [q + 0.024, hi - 0.008], [q + 0.024, hi + 0.0025], [q - 0.02, hi + 0.0025]], 160)
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n) * TAU
        if (open(a, 0.026)) continue
        s.at([Math.cos(a) * (q + 0.0185), lo, Math.sin(a) * (q + 0.0185)], Math.PI / 2 - a, 1, () => {
          const w = 0.0095, top = h * 0.52; s.box('#7d6f5c', 0, 0, 0, w * 2, top, 0.0016); s.add(new THREE.CylinderGeometry(w, w, 0.0016, 14), '#7d6f5c', [0, top, 0], [Math.PI / 2, 0, 0]); s.add(new THREE.TorusGeometry(w * 1.12, 0.0016, 5, 14, Math.PI), '#f4ead4', [0, top, 0.001]); s.box('#f4ead4', 0, top + w, 0.001, 0.004, 0.005, 0.003)
          s.box('#d3c4a2', 0.021, 0, 0, 0.007, h - 0.012, 0.005); if (h > 0.1) { s.box('#d3c4a2', 0, h * 0.72, 0, 0.04, 0.003, 0.003); s.box('#5f6f7a', 0, h * 0.77, 0, 0.007, h * 0.1, 0.0014) }
        })
      }
      for (let i = 0, m = Math.round((q * TAU) / 0.012); i < m; i++) { const a = (i / m) * TAU; if (!open(a, 0.017)) s.box('#f4ead4', Math.cos(a) * (q + 0.021), hi + 0.002, Math.sin(a) * (q + 0.021), 0.003, 0.008, 0.003, -a) }
      for (let i = 0; i < 8; i++) { const m = 0.018 / q; s.add(new THREE.TorusGeometry(q + 0.021, 0.0021, 5, 26, TAU / 8 - 2 * m).rotateX(-Math.PI / 2), '#fbf3e0', [0, hi + 0.011, 0], [0, -((i + 1) / 8) * TAU + m, 0]) }
    }
    // Canaux : deux anneaux, huit bras qui dévalent les terrasses en cascade
    for (const q of [0.62, 0.425]) { const b = H(q, 0) + 0.0035; w.round(0, 0, [[q - 0.016, b], [q - 0.006, b], [q + 0.006, b], [q + 0.016, b]], { seg: 128 }) }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU, c = Math.cos(a), d = Math.sin(a), pts: [number, number, number][] = [], put = (q: number, h: number) => pts.push([c * q, h, d * q])
      let from = 0.15
      for (const [q, hi, lo] of [[0.17, 0.51, 0.39], [0.33, 0.39, 0.25], [0.52, 0.25, 0.13], [0.72, 0.13, 0.04]] as const) { for (let k = 0; k <= 5; k++) put(from + ((q + 0.018 - from) * k) / 5, hi + 0.0045); put(q + 0.026, hi + 0.001); for (let k = 1; k <= 5; k++) put(q + 0.028 + k * 0.0016, hi - ((hi - lo) * k) / 5 + 0.004); from = q + 0.043; s.puff('#ffffff', c * (q + 0.04), lo + 0.002, d * (q + 0.04), 0.011, 0.45, 0.42, 0.92) }
      for (let k = 0; k <= 12; k++) { const q = from + ((1.0 - from) * k) / 12, h = H(c * q, d * q); if (h < -0.012) break; put(q, h + 0.004) }
      w.ribbon(pts, 0.026, { side: [-d, c] })
    }
    // Ponts en dos d'âne au-dessus des anneaux
    for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * TAU; for (const q of [0.62, 0.425]) { const x = Math.cos(a) * q, z = Math.sin(a) * q; s.at([x, H(x, z) + 0.002, z], -a, 1, () => { for (let k = -4; k <= 4; k++) { const e = k / 4, h = 0.011 * (1 - e * e); s.box(k % 2 ? '#e6d9ba' : '#f0e5cb', k * 0.0062, h, 0, 0.0064, 0.0036, 0.017); for (const f of [-1, 1]) s.box('#fbf3e0', k * 0.0062, h + 0.0036, f * 0.008, 0.0064, 0.0045, 0.0016) } }) } }
    // Palais à coupoles de terre cuite, comme sur la grande place
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.19, q = [0.24, 0.45, 0.66][i % 3], x = Math.cos(a) * q, z = Math.sin(a) * q; s.at([x, H(x, z) - 0.004, z], Math.PI / 2 - a, 1, () => { s.box(W, 0, 0, 0, 0.05, 0.05, 0.04); s.box('#d8cbae', 0, 0.048, 0, 0.054, 0.004, 0.044); for (let k = -1; k <= 1; k++) for (const h of [0.008, 0.028]) pane(s, k * 0.015, h, 0.0205, 0.007, 0.013); s.lathe(T, 0, 0.052, 0, [[0.02, 0], [0.021, 0.006], [0.017, 0.018], [0.008, 0.027], [0, 0.03]], 20); s.cyl(W, 0, 0.08, 0, 0.004, 0.005, 0.009, 8); s.ball(T, 0, 0.091, 0, 0.0045); for (const d of [-1, 1]) { s.cyl(W, d * 0.026, 0, 0.018, 0.006, 0.0065, 0.056, 10); s.lathe(T, d * 0.026, 0.056, 0.018, [[0.0085, 0], [0.004, 0.009], [0, 0.017]], 10) } }) }
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.2, x = Math.cos(a) * 0.86, z = Math.sin(a) * 0.86; s.at([x, H(x, z), z], Math.PI / 2 - a, 1, () => { s.box('#a5764a', 0, 0, 0, 0.062, 0.034, 0.046); s.gable('#7f8f9c', 0, 0.034, 0, 0.066, 0.018, 0.05); s.box('#4a3626', 0, 0, 0.0232, 0.034, 0.024, 0.001); for (const d of [-1, 1]) s.cyl('#8a5a3a', 0.04, 0, d * 0.012, 0.003, 0.0045, 0.115, 6); s.tube('#8a5a3a', [[0.04, 0.115, -0.03], [0.04, 0.12, 0.03], [0.04, 0.108, 0.085]], 0.0045, 0.003, 6, 6); s.cyl('#4a4a4a', 0.04, 0.045, 0.08, 0.0008, 0.0008, 0.062, 4); s.box('#b98a54', 0.04, 0.035, 0.08, 0.016, 0.009, 0.009) }) } // docks et grues
  },
  enies(s, H, _, w) {
    { const W = '#fbfaf4', G = '#6fae7f', Z = -0.02, t = (w: number, h: number, d: number, b: number, c = W) => s.box(c, 0, 0.2 + b, Z, w, h, d) // le palais de justice, blanc et vert
      t(0.26, 0.07, 0.16, 0); t(0.27, 0.008, 0.17, 0.068); t(0.18, 0.09, 0.13, 0.076); t(0.19, 0.008, 0.14, 0.162); t(0.15, 0.1, 0.11, 0.17); t(0.2, 0.014, 0.15, 0.268, '#e6e8e0'); t(0.19, 0.022, 0.14, 0.282); t(0.12, 0.075, 0.095, 0.304); t(0.128, 0.008, 0.102, 0.378)
      s.box(G, 0, 0.21, Z + 0.081, 0.13, 0.045, 0.002); s.gable(W, 0, 0.268, Z + 0.078, 0.15, 0.03, 0.014); s.box(G, 0, 0.29, Z + 0.066, 0.15, 0.06, 0.002); s.box(G, 0, 0.382, Z + 0.056, 0.11, 0.075, 0.002); s.box(G, 0, 0.512, Z + 0.048, 0.105, 0.022, 0.002); for (let i = 0; i < 5; i++) s.cyl(W, (i - 2) * 0.026, 0.38, Z + 0.06, 0.0042, 0.005, 0.082, 10)
      for (let i = 0; i < 14; i++) for (const e of [1, -1]) s.box(W, (i / 13 - 0.5) * 0.185, 0.504, Z + e * 0.068, 0.008, 0.012, 0.006); for (let i = 0; i < 3; i++) { s.box('#4f7a9a', (i - 1) * 0.034, 0.2, Z + 0.084, 0.02, 0.026, 0.003); s.add(new THREE.CylinderGeometry(0.01, 0.01, 0.003, 14), '#4f7a9a', [(i - 1) * 0.034, 0.226, Z + 0.0855], [Math.PI / 2, 0, 0]) }
      words(s, '#3f5a4a', 'ENIES LOBBY', 0, 0.557, () => Z + 0.0485, 0.0108); for (const d of [-1, 1]) for (const e of [-1, 1]) s.box(W, d * 0.12, 0.2, Z + e * 0.07, 0.022, 0.1, 0.022); flag(s, '#ffffff', 0, 0.582, Z, 0.09) }
    for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU + 0.1; if (Math.abs(a - 1.57) < 0.25) continue; const x = Math.cos(a) * 0.435, z = Math.sin(a) * 0.435; s.cyl('#7a5a3a', x, 0.19, z, 0.004, 0.005, 0.03, 6); s.puff(GREEN[i % GREEN.length], x, 0.235, z, 0.025, 0.95) }
    s.lathe('#f4f0e4', 0, 0.19, -0.32, [[0.1, 0], [0.092, 0.014], [0.08, 0.02], [0.07, 0.3], [0.086, 0.312], [0.086, 0.326], [0.055, 0.326], [0.05, 0.4], [0.06, 0.405], [0, 0.41]], 32); s.lathe('#c9b27a', 0, 0.595, -0.32, [[0.066, 0], [0.03, 0.03], [0, 0.085]], 32); for (let f = 0; f < 6; f++) { s.add(new THREE.TorusGeometry(0.08 - f * 0.0017, 0.0024, 5, 32).rotateX(Math.PI / 2), '#c9b27a', [0, 0.222 + f * 0.045, -0.32]); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r = 0.079 - f * 0.0017; s.box('#4d6473', Math.cos(a) * r, 0.23 + f * 0.045, -0.32 + Math.sin(a) * r, 0.003, 0.022, 0.009, -a) } }
    s.cyl('#9a927f', 0, 0.5, -0.2, 0.004, 0.004, 0.0, 4); for (let i = 0; i < 9; i++) s.box(i % 2 ? '#d9d2c0' : '#c9c1ac', 0, 0.3 - Math.abs(i - 4) * 0.004, -0.13 - i * 0.0135, 0.02, 0.006, 0.0138) // tour de Justice
    s.box('#b9b3a2', 0, 0.17, 0.6, 0.07, 0.02, 0.28); for (const x of [-0.13, 0.13]) tower(s, '#e4dfd0', '#7f8aa0', x, 0.17, 0.78, 0.035, 0.17); s.box('#e4dfd0', 0, 0.3, 0.78, 0.26, 0.03, 0.03)
    { const pro: [number, number][] = []; for (let q = 1.03; q > 0.715; q -= 0.02) pro.push([q, Math.max(H(q, 0), 0) + 0.006]); pro.push([0.7, 0.176], [0.685, 0.172], [0.672, 0.155], [0.665, 0.12], [0.661, 0.07], [0.658, 0.0], [0.656, -0.05]); w.round(0, 0, pro, { seg: 160 }) } // la mer entière tombe dans le gouffre
    s.cyl('#8f897a', 0, 0, 0, 0.465, 0.4, 0.185, 60); for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU; s.box('#d6cfbd', Math.cos(a) * 0.478, -0.02, Math.sin(a) * 0.478, 0.02, 0.215, 0.012, -a); s.box('#7a7466', Math.cos(a + 0.052) * 0.474, 0.02, Math.sin(a + 0.052) * 0.474, 0.012, 0.11, 0.022, -a - 0.052); s.box('#e9e3d3', Math.cos(a) * 0.48, 0.196, Math.sin(a) * 0.48, 0.022, 0.022, 0.032, -a) }
    s.at([0, 0, -0.86], 0, 0.62, () => { for (const d of [-1, 1]) { s.box('#b9bcb9', d * 0.52, -0.05, 0, 0.13, 1.02, 0.12); s.box('#9a9e9b', d * 0.52, 0.97, 0, 0.17, 0.05, 0.16); s.pagoda('#7f8aa0', d * 0.52, 1.02, 0, 0.17, 0.08); s.box('#59646d', d * 0.225, -0.05, 0, 0.44, 0.88, 0.05); for (let k = 0; k < 5; k++) s.box('#454f57', d * 0.225, 0.04 + k * 0.17, 0.028, 0.43, 0.022, 0.012); for (let k = 0; k < 4; k++) s.box('#454f57', d * (0.06 + k * 0.11), -0.05, 0.028, 0.014, 0.88, 0.01) } s.add(new THREE.TorusGeometry(0.1, 0.014, 8, 30), '#e3e8e9', [0, 0.45, 0.036]); s.box('#e3e8e9', 0, 0.36, 0.034, 0.016, 0.19, 0.008); s.box('#e3e8e9', 0, 0.44, 0.034, 0.19, 0.016, 0.008) }) // Porte de la Justice, au large
  },
  thriller(s, H, rand) {
    const y = H(0, -0.3); manor(s, 0, y - 0.02, -0.3, 0.42, '#7d7488', '#3f3650')
    const q = (a: number) => 0.96 * (0.57 + 0.42 * Math.abs(Math.sin(a)) ** 1.5), n = 150
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, r = q(a), sl = Math.atan2(q(a + 0.01) - q(a - 0.01), 0.02 * r), L = (TAU / n) * r * 1.25; s.box(['#5a4638', '#4c3a2f', '#654f3e'][i % 3], Math.cos(a) * r, -0.03, Math.sin(a) * r, 0.022, 0.19 + rand() * 0.02, L, -a + sl); if (i % 10 === 0) s.box('#3a2c24', Math.cos(a) * r * 1.01, -0.03, Math.sin(a) * r * 1.01, 0.03, 0.25, 0.02, -a + sl) }
    for (const h of [0.03, 0.13]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU, r = q(a) * 1.014, sl = Math.atan2(q(a + 0.01) - q(a - 0.01), 0.02 * r); s.box('#3a2c24', Math.cos(a) * r, h, Math.sin(a) * r, 0.018, 0.013, (TAU / n) * r * 1.3, -a + sl) }
    for (const [mx, z, k] of [[0, 0.04, 1], [-0.4, 0.12, 0.72], [0.4, 0.12, 0.72]]) {
      const b = Math.max(0, H(mx, z)) - 0.02, main = !mx; s.tube('#8f7a58', [[mx, b, z], [mx, b + 1.05 * k, z]], 0.02, 0.012, 4, 12); for (const h of [0.15, 0.3, 0.45, 0.6]) s.cyl('#6b5840', mx, b + h * k, z, 0.0215, 0.0215, 0.012, 12); s.cyl('#a58e68', mx, b + 1.02 * k, z, 0.042, 0.03, 0.04, 14); flag(s, '#1b1722', mx, b + 1.05 * k, z, 0.12)
      for (const [h, w, H2] of main ? [[0.62, 0.52, 0.34], [0.92, 0.32, 0.13]] : [[0.5, 0.44, 0.27], [0.83, 0.36, 0.2]]) {
        const W = w * k, T = H2 * k, black = main && h < 0.8, bow = (x: number, y: number) => 0.06 * Math.cos((x / W) * 2.6) * Math.cos((y / T) * 2.2), g = new THREE.PlaneGeometry(W, T, 26, 12), a = g.getAttribute('position'); for (let i = 0; i < a.count; i++) { const X = a.getX(i) / W, Y = a.getY(i) / T; a.setXYZ(i, a.getX(i), a.getY(i) + (Y < -0.45 ? Math.abs(Math.sin(X * 17)) * 0.03 * k : 0), bow(a.getX(i), a.getY(i))) } g.computeVertexNormals()
        const cy = b + (h + 0.0) * k, Z = z + 0.014, on = (o: number) => (u: number, v: number) => Z + bow(u - mx, v - cy) + o
        s.add(g.clone(), (x: number) => (black ? '#241f2a' : Math.abs(((x / W) * 8 + 100.5) % 1 - 0.5) < 0.05 ? '#8f8a92' : '#c3bdc2'), [mx, cy, Z]); s.add(g.scale(-1, 1, 1), black ? '#1b1722' : '#96909a', [mx, cy, Z]); s.add(new THREE.CylinderGeometry(0.009, 0.009, W * 1.1, 8), '#6b5840', [mx, cy + T * 0.5, z], [0, 0, Math.PI / 2])
        if (black) { const c = '#d9d0dc', f = on(0.004); s.add(new THREE.SphereGeometry(0.048, 20, 14), c, [mx, cy + 0.02, f(mx, cy + 0.02)], [0, 0, 0], [1, 1, 0.2]); s.add(new THREE.SphereGeometry(0.026, 16, 10), c, [mx, cy - 0.035, f(mx, cy)], [0, 0, 0], [1.1, 1, 0.3]); for (const d of [-1, 1]) { s.add(new THREE.ConeGeometry(0.014, 0.05, 8), c, [mx + d * 0.035, cy + 0.072, f(mx, cy + 0.06)], [0, 0, -d * 0.5]); s.add(new THREE.SphereGeometry(0.013, 12, 8), '#241f2a', [mx + d * 0.018, cy + 0.024, f(mx, cy) + 0.009], [0, 0, d * 0.4], [1.2, 0.8, 0.4])
          const shape = new THREE.Shape([[0.05, 0.0], [0.09, 0.07], [0.16, 0.11], [0.225, 0.085], [0.2, 0.03], [0.205, -0.05], [0.165, -0.02], [0.135, -0.07], [0.105, -0.03], [0.07, -0.06]].map(([u, v]) => new THREE.Vector2(d * u, v))), wing = new THREE.ShapeGeometry(shape), q = wing.getAttribute('position'); for (let i = 0; i < q.count; i++) q.setZ(i, bow(q.getX(i), q.getY(i)) + 0.006); s.add(wing, '#a88fc0', [mx, cy, Z]) } }
        if (!main && h < 0.6) { words(s, '#4a4450', 'THRILLER', mx, cy + 0.045 * k, on(0.003), 0.046 * k); words(s, '#4a4450', 'BARK', mx, cy - 0.045 * k, on(0.003), 0.058 * k) }
      }
      for (const [u, v] of [[-0.25, 0.3], [0.25, 0.3], [-0.25, -0.2], [0.25, -0.2]]) if (main) s.tube('#3a3024', [[mx, b + 0.85, z], [mx + u, H(u, z + v) + 0.02, z + v]], 0.0025, 0.0025, 3, 4)
    }
    // Porte-gueule à l'avant, crocs et tours
    s.box('#8f3f44', 0, -0.02, 0.955, 0.2, 0.15, 0.04); s.box('#2a1a20', 0, 0.0, 0.977, 0.15, 0.085, 0.004); for (let i = -3; i <= 3; i++) for (const d of [1, -1]) s.add(new THREE.ConeGeometry(0.011, 0.034, 7), '#f0e9da', [i * 0.021, d > 0 ? 0.07 : 0.014, 0.985], [d > 0 ? Math.PI : 0, 0, 0]); for (const d of [-1, 1]) { s.ball('#f2e38a', d * 0.055, 0.108, 0.978, 0.017, 0.7, 0.4); tower(s, '#7d7488', '#3f3650', d * 0.18, -0.02, 0.9, 0.034, 0.27) }
    for (let i = 0; i < 15; i++) { const x = (rand() - 0.5) * 0.7, z = 0.1 + rand() * 0.45, h = H(x, z); if (h > 0.03) { s.box('#a59fae', x, h - 0.004, z, 0.015, 0.024, 0.005, rand()); s.box('#8f8a99', x, h - 0.004, z + 0.006, 0.013, 0.005, 0.01) } }
  },
  momoiro(s, H) { manor(s, 0, H(0, -0.15), -0.15, 0.2, '#ffe3ef', '#ff6fae') },
  weatheria(s, H) { // l'île des météorologues : observatoire et ateliers à coupole
    const y = H(0, 0), W = '#f6f3ea', G = '#e8b84a', B = '#7fb8d8'
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.35, x = Math.cos(a) * 0.32, z = Math.sin(a) * 0.32, b = H(x, z); s.at([x, b, z], Math.PI / 2 - a, 1, () => {
      s.lathe(W, 0, -0.012, 0, [[0.07, 0], [0.066, 0.016], [0.058, 0.018], [0.055, 0.08], [0.062, 0.084], [0.062, 0.092], [0, 0.092]], 28); s.dome(i % 2 ? B : G, 0, 0.078, 0, 0.056, 0.8); for (let k = 0; k < 8; k++) s.tube('#ffffff', [0, 0.5, 1, 1.45].map((e) => [Math.cos((k / 8) * TAU) * Math.cos(e) * 0.0565, 0.078 + Math.sin(e) * 0.0455, Math.sin((k / 8) * TAU) * Math.cos(e) * 0.0565] as [number, number, number]), 0.0016, 0.0016, 8, 4)
      s.box('#6b4a34', 0, 0, 0.056, 0.02, 0.036, 0.004); s.box(W, 0, 0.036, 0.058, 0.028, 0.005, 0.01); for (const e of [-0.8, 0.8, 1.7, -1.7]) s.at([Math.sin(e) * 0.057, 0.036, Math.cos(e) * 0.057], e, 1, () => pane(s, 0, 0, 0, 0.012, 0.02, '#8fd0e8')); s.cyl('#8a9098', 0, 0.12, 0, 0.0014, 0.0014, 0.045, 5); s.box(i % 2 ? G : '#d9574a', 0.008, 0.155, 0, 0.018, 0.006, 0.0015, i)
    }) }
    s.lathe(W, 0, y - 0.015, 0, [[0.19, 0], [0.185, 0.02], [0.17, 0.022], [0.165, 0.075], [0.175, 0.08], [0.175, 0.092], [0, 0.092]], 48); s.dome('#dfeef7', 0, y + 0.075, 0, 0.15, 0.95); for (let k = 0; k < 14; k++) s.tube('#9fb9c9', [0, 0.35, 0.7, 1.05, 1.4].map((e) => [Math.cos((k / 14) * TAU) * Math.cos(e) * 0.151, y + 0.075 + Math.sin(e) * 0.1435, Math.sin((k / 14) * TAU) * Math.cos(e) * 0.151] as [number, number, number]), 0.0022, 0.0022, 14, 5); s.add(new THREE.TorusGeometry(0.153, 0.005, 6, 48).rotateX(Math.PI / 2), G, [0, y + 0.08, 0])
    for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; s.at([Math.cos(a) * 0.168, y + 0.024, Math.sin(a) * 0.168], Math.PI / 2 - a, 1, () => pane(s, 0, 0, 0, 0.02, 0.026, '#8fd0e8')) }
    for (const [x, z, k] of [[0.5, 0.08, 1], [-0.48, 0.2, 0.9], [0.3, -0.5, 0.95]]) { const b = H(x, z); if (b > 0.03) s.at([x, b, z], 0, k, () => { s.lathe('#e9d8b4', 0, -0.01, 0, [[0.045, 0], [0.036, 0.06], [0.03, 0.13], [0.034, 0.136], [0, 0.136]], 20); s.dome('#b98a5a', 0, 0.126, 0, 0.034, 0.9); s.box('#6b4a34', 0, 0, 0.043, 0.018, 0.034, 0.004); s.ball('#6b4a34', 0, 0.135, 0.04, 0.007); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.4; s.add(new THREE.BoxGeometry(0.004, 0.1, 0.003), '#6b4a34', [Math.cos(a) * 0.05, 0.135 + Math.sin(a) * 0.05, 0.043], [0, 0, a - 1.5708]); s.add(new THREE.BoxGeometry(0.024, 0.076, 0.0015), '#fbf6e8', [Math.cos(a) * 0.058 - Math.sin(a) * 0.012, 0.135 + Math.sin(a) * 0.058 + Math.cos(a) * 0.012, 0.042], [0, 0, a - 1.5708]) } }) }
    s.cyl('#ffffff', 0, y + 0.21, 0, 0.012, 0.018, 0.16, 16); s.ball(G, 0, y + 0.4, 0, 0.034); s.add(new THREE.TorusGeometry(0.055, 0.004, 6, 40), '#d9574a', [0, y + 0.4, 0], [1.2, 0.3, 0]); s.add(new THREE.TorusGeometry(0.064, 0.003, 6, 40), B, [0, y + 0.4, 0], [0.4, 0.9, 0])
  },
  amazonlily(s, H) { // la montagne de Kuja : serpents de pierre dressés en couronne, village dans le cratère
    const y = H(0, -0.1), R = '#c84a3f', T = '#8a3040', c = '#a9a9b8', dk = '#8a8a9c', top = 0.12 + 0.4
    keep(s, 0, y, -0.14, 0.09, 4, R, T); for (const d of [-1, 1]) keep(s, d * 0.075, y, -0.12, 0.03, 2, R, T)
    for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, q = 0.13 + (i % 2) * 0.02, x = Math.cos(a) * q, z = -0.1 + Math.sin(a) * q; if (z > -0.16) s.at([x, H(x, z), z], Math.PI * 1.5 - a, 1, () => house(s, 0.024, 0.02, 0.02, '#e6c08a', '#a5523a', 'pagode', () => 0.6)) }
    const head = (x: number, h: number, z: number, ry: number, k: number) => s.at([x, h, z], ry, k, () => { s.loft((_, v) => (v > 0.012 ? c : dk), [[-0.045, 0.02, -0.02, 0.02], [-0.01, 0.044, -0.022, 0.034], [0.035, 0.038, -0.01, 0.028], [0.075, 0.024, -0.002, 0.018], [0.095, 0.011, 0.002, 0.01]], 22); s.loft(() => dk, [[-0.03, 0.022, -0.05, -0.02], [0.02, 0.03, -0.064, -0.034], [0.065, 0.016, -0.07, -0.05]], 18); for (const d of [-1, 1]) { s.ball('#3a3244', d * 0.03, 0.02, 0.036, 0.008); s.add(new THREE.ConeGeometry(0.005, 0.03, 6), '#fbf6e8', [d * 0.016, -0.018, 0.07], [Math.PI, 0, 0]) } })
    s.tube(c, [[0, top - 0.06, 0.19], [0, top + 0.12, 0.22], [0, top + 0.26, 0.17], [0, top + 0.34, 0.1]], 0.05, 0.03, 40, 16); head(0, top + 0.17, 0.235, 0, 1.5)
    for (const d of [-1, 1]) { s.tube(c, [[0, top + 0.33, 0.1], [d * 0.1, top + 0.3, 0.09], [d * 0.21, top + 0.2, 0.08], [d * 0.24, top + 0.04, 0.09], [d * 0.21, top - 0.06, 0.12]], 0.036, 0.045, 50, 14)
      for (const [x, h, z, r] of [[0.11, 0.05, 0.24, 0.35], [0.25, 0.03, 0.17, 0.9], [0.31, 0.0, 0.03, 1.4]]) { s.tube(c, [[d * x * 0.85, top - 0.07, z - 0.06], [d * x * 0.95, top + h * 0.5, z - 0.03], [d * x, top + h, z]], 0.034, 0.027, 14, 12); head(d * x, top + h + 0.01, z, d * r, 0.95) }
      for (let i = 0; i < 7; i++) s.puff('#5f9f4a', d * (0.03 + i * 0.03), top + 0.36 - i * i * 0.0035, 0.09, 0.024, 0.6) }
    const face = (u: number, v: number) => { let z = 0.5; while (z > 0.1 && H(u, z) < v) z -= 0.004; return z + 0.004 } // l'inscription suit la paroi
    kanji(s, '#7a3a34', '九', -0.085, 0.36, face, 0.13); kanji(s, '#7a3a34', '蛇', 0.085, 0.36, face, 0.13)
  },
  impeldown(s) {
    const st = '#7d858b', dark = '#5d666d', roof = '#3f4d5c', TAUn = (n: number, fn: (a: number) => void) => { for (let i = 0; i < n; i++) fn((i / n) * TAU) }
    TAUn(20, (a) => s.puff('#6a6f70', Math.cos(a) * 0.45, -0.01, Math.sin(a) * 0.45, 0.075, 0.7, 0.75, 0.5)) // socle rocheux
    const tier = (y: number, r: number, h: number, n: number) => { s.lathe(st, 0, y, 0, [[r * 1.05, 0], [r, h * 0.12], [r * 0.97, h * 0.86], [r * 1.05, h * 0.92], [r * 1.05, h], [0, h]], 48); s.add(new THREE.TorusGeometry(r * 0.995, 0.007, 6, 48).rotateX(Math.PI / 2), dark, [0, y + h * 0.5, 0]); TAUn(n, (a) => s.box('#8f979c', Math.cos(a) * r * 1.02, y + h, Math.sin(a) * r * 1.02, 0.03, 0.03, (r * TAU) / n * 0.55, -a)); TAUn(Math.round(n * 0.6), (a) => { s.box('#20262b', Math.cos(a) * r * 0.985, y + h * 0.58, Math.sin(a) * r * 0.985, 0.012, h * 0.2, 0.022, -a) }) }
    tier(0, 0.42, 0.2, 34); tier(0.2, 0.32, 0.2, 26); tier(0.4, 0.21, 0.22, 18)
    for (const a of [0.78, 2.36, 3.93, 5.5]) tower(s, '#8a9298', roof, Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4, 0.06, 0.42)
    tower(s, '#8a9298', roof, 0, 0.6, 0, 0.12, 0.3); flag(s, '#f4f6f6', 0, 1.18, 0, 0.16)
    s.box(dark, 0, 0, 0.41, 0.2, 0.17, 0.05); s.add(new THREE.CylinderGeometry(0.065, 0.065, 0.02, 24, 1, false, 0, Math.PI), '#20262b', [0, 0.085, 0.438], [Math.PI / 2, 0, Math.PI / 2]); s.box('#20262b', 0, 0, 0.432, 0.13, 0.09, 0.02)
    s.box('#8f8a80', 0, 0.0, 0.62, 0.09, 0.022, 0.36); for (let i = 0; i < 5; i++) for (const d of [-1, 1]) { s.cyl(dark, d * 0.05, -0.05, 0.48 + i * 0.075, 0.008, 0.01, 0.1, 8); s.ball('#ffdf8a', d * 0.05, 0.062, 0.48 + i * 0.075, 0.008) }
    // Portes de la Justice, à l'arrière-plan
    for (const d of [-1, 1]) { s.box('#a9adab', d * 0.52, -0.05, -0.78, 0.15, 0.98, 0.13); s.box('#8f9492', d * 0.52, 0.93, -0.78, 0.18, 0.05, 0.16); s.box('#4f5a63', d * 0.225, -0.05, -0.78, 0.44, 0.86, 0.05); for (let k = 0; k < 4; k++) s.box('#3f4951', d * 0.225, 0.06 + k * 0.2, -0.752, 0.43, 0.024, 0.012); s.box('#dfe5e6', d * 0.1, 0.4, -0.75, 0.12, 0.03, 0.008); s.add(new THREE.TorusGeometry(0.075, 0.015, 8, 24, Math.PI * 0.8), '#dfe5e6', [d * 0.1, 0.42, -0.75], [0, 0, 0.3]) }
  },
  marineford(s, H) {
    const y = H(0, -0.32), W = '#e9e9e2'; const block = (w: number, w2: number, h: number, b: number, c: string) => s.add(new THREE.CylinderGeometry(w2 * 0.7071, w * 0.7071, h, 4, 1).rotateY(Math.PI / 4), c, [0, y + b + h / 2, -0.34], [0, 0, 0], [1, 1, 0.72])
    block(0.5, 0.46, 0.06, -0.02, '#c9cbc4'); block(0.42, 0.34, 0.24, 0.03, '#f4f5f1'); block(0.37, 0.37, 0.014, 0.27, '#b5524a'); block(0.3, 0.28, 0.05, 0.284, '#f4f5f1'); block(0.31, 0.31, 0.008, 0.332, '#b5524a')
    const front = (_: number, v: number) => -0.34 + (0.21 - ((v - y - 0.03) / 0.24) * 0.04) * 0.72 + 0.002
    kanji(s, '#2f4a78', '海', -0.105, y + 0.165, front, 0.11); kanji(s, '#2f4a78', '軍', 0.105, y + 0.165, front, 0.11); stroke(s, '#2f4a78', [-0.3, -0.1, -0.3, 0.12, -0.15, 0.2, 0, 0.1, 0.15, 0.2, 0.3, 0.12, 0.3, -0.1], 0, y + 0.165, front, 0.075, 0.004)
    for (let i = 0; i < 21; i++) for (const d of [1, -1]) s.box('#f4f5f1', (i / 20 - 0.5) * 0.35, y + 0.284, -0.34 + d * 0.132, 0.009, 0.014, 0.006); s.box('#5b6b7a', 0, y + 0.03, front(0, y + 0.03) - 0.002, 0.04, 0.05, 0.006)
    keep(s, 0, y + 0.345, -0.34, 0.16, 4, '#f4f1e6', '#2f4f66', '#7fa5b5'); for (const d of [-1, 1]) { tower(s, '#f4f5f1', '#2f4f66', d * 0.165, y + 0.27, -0.24, 0.016, 0.07); tower(s, '#f4f5f1', '#2f4f66', d * 0.165, y + 0.27, -0.44, 0.016, 0.07) }
    wallArc(s, H, () => 0.88, 2.02, TAU + 1.12, 0.055, W); for (let i = 0; i < 9; i++) { const a = 2.02 + (i / 8) * (TAU - 0.9); tower(s, W, '#3f72a3', Math.cos(a) * 0.88, H(Math.cos(a) * 0.88, Math.sin(a) * 0.88) - 0.01, Math.sin(a) * 0.88, 0.026, 0.1) }
    // Quai en croissant et canons
    for (let i = 0; i < 46; i++) { const a = Math.PI * 0.93 + (i / 45) * Math.PI * 1.14, x = Math.cos(a) * 0.405, z = 0.42 + Math.sin(a) * 0.405, h = Math.max(H(x * 1.05, 0.42 + Math.sin(a) * 0.43), 0.05); s.box(i % 2 ? '#d5d3c6' : '#c4c1b2', x, -0.03, z, 0.03, h + 0.036, 0.0305, -a); if (i % 5 === 2) { s.box('#5a4636', Math.cos(a) * 0.425, h, 0.42 + Math.sin(a) * 0.425, 0.022, 0.007, 0.014, -a); s.at([Math.cos(a) * 0.42, h + 0.012, 0.42 + Math.sin(a) * 0.42], -a - Math.PI / 2, 1, () => s.add(new THREE.CylinderGeometry(0.004, 0.0055, 0.03, 10), '#2f343a', [0, 0, 0], [1.45, 0, 0])) } }
    // Échafaud d'exécution
    s.box(W, 0, H(0, 0.0), 0.0, 0.07, 0.09, 0.05); s.box('#d5d3c6', 0, H(0, 0) + 0.09, 0, 0.09, 0.01, 0.07); for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) s.cyl('#8a6a4c', a * 0.034, H(0, 0) + 0.1, b * 0.025, 0.003, 0.003, 0.05, 6); s.box('#a5764a', 0, H(0, 0) + 0.15, 0, 0.086, 0.006, 0.064); for (let i = 0; i < 8; i++) s.box('#c4c1b2', 0, H(0, 0) + i * 0.011, 0.075 - i * 0.006, 0.03, 0.0115, 0.012)
    for (const [x, z, k] of [[-0.33, 0.7, 1], [0.33, 0.7, 1], [-0.36, -0.24, 0.8], [0.36, -0.24, 0.8]]) { const b = Math.max(0.02, H(x, z)); crag(s, '#b9a88c', x, b, z, 0.065 * k, 0.3 * k, '#4f8f45'); tower(s, '#f1ead6', '#7a3f3a', x, b + 0.27 * k, z, 0.022 * k, 0.1 * k); flag(s, '#ffffff', x, b + 0.42 * k, z, 0.1 * k) } // pitons à fanal
  },
  sabaody(s) {
    GROVES.forEach(([x, z, r], i) => {
      const h = 0.42 + ((i * 37) % 10) * 0.026, t = r * 0.3
      s.lathe((_, y) => (Math.floor(y * 26) % 2 ? '#b99a70' : '#a88457'), x, -0.03, z, [[t * 1.25, 0.05], [t, 0.12], [t * 0.86, 0.2], [t * 0.8, 0.26], [t * 0.76, 0.32], [t * 0.8, h * 0.9], [t * 1.3, h]], 20)
      for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + i; s.tube('#a88457', [[x + Math.cos(a) * t * 0.7, 0.16, z + Math.sin(a) * t * 0.7], [x + Math.cos(a) * r * 0.75, 0.09, z + Math.sin(a) * r * 0.75], [x + Math.cos(a) * r * 1.12, -0.04, z + Math.sin(a) * r * 1.12]], t * 0.3, t * 0.16, 9, 7) }
      for (let k = 0; k < 9; k++) { const a = k * 2.4 + i, q = r * 0.95 * Math.sqrt(k / 9); s.puff('#3f8a3a', x + Math.cos(a) * q, h - 0.012, z + Math.sin(a) * q, r * 0.52, 0.5) }
      for (let k = 0; k < 26; k++) { const a = k * 2.4 + i, q = r * 1.12 * Math.sqrt(k / 26); s.puff(['#5aa84a', '#6cb856', '#4a983f', '#7cc462'][(k + i) % 4], x + Math.cos(a) * q, h + 0.055 - (q * q) / r * 0.5, z + Math.sin(a) * q, r * (0.3 + (k % 3) * 0.03), 0.72) }
      const ry = (k: number) => k * 1.05 + i // boutiques, auberges et chantiers au pied de l'arbre
      for (let k = 0; k < 6; k++) { const a = ry(k) + 0.45, q = r * (0.68 + (k % 2) * 0.12); s.at([x + Math.cos(a) * q, 0.027, z + Math.sin(a) * q], Math.PI / 2 - a, 1, () => house(s, 0.026, 0.022, 0.024 + (k % 3) * 0.006, ['#f3e8cf', '#e9d3c4', '#dfe6e0'][k % 3], ['#e0705a', '#5a9ac0', '#e0b04a', '#8a6fb0'][(k + i) % 4], undefined, () => ((k * 7 + i) % 10) / 10)) }
      const near = GROVES.slice(i + 1).find(([u, v, w]) => Math.hypot(u - x, v - z) - r - w < 0.12 && Math.hypot(u - x, v - z) > r) // pont vers la mangrove voisine
      if (near) { const [u, v, w] = near, d = Math.hypot(u - x, v - z), g = Math.max(0.03, d - r - w), at = (r + g / 2) / d, X = x + (u - x) * at, Z = z + (v - z) * at; s.at([X, 0.03, Z], -Math.atan2(v - z, u - x), 1, () => { const L = g + 0.06, n = Math.ceil(L / 0.009); for (let k = 0; k < n; k++) { const t = (k / (n - 1)) * 2 - 1; s.box(k % 2 ? '#b98a5a' : '#a5764a', (t * L) / 2, (1 - t * t) * 0.014, 0, 0.0085, 0.004, 0.026) } for (const e of [-1, 1]) s.tube('#8a5f3c', [-1, -0.5, 0, 0.5, 1].map((t) => [(t * L) / 2, 0.016 + (1 - t * t) * 0.014, e * 0.012] as [number, number, number]), 0.0016, 0.0016, 10, 5) }) }
    })
    s.at([0.34, 0.33, 0.55], 0, 0.1, () => { s.add(new THREE.TorusGeometry(1, 0.05, 8, 40), '#f3c23f', [0, 0, 0]); for (let i = 0; i < 6; i++) s.box('#e8e2d4', 0, -1, 0, 0.03, 2, 0.03) }) // la grande roue
  },
  punk(s, H, rand, w) {
    const y = H(0.32, 0.3), M = '#a5adb5', D = '#7a828a' // laboratoire de Caesar, au bord des deux climats
    s.at([0.32, y - 0.01, 0.3], 0.35, 1, () => {
      s.box('#8d949c', 0.05, 0, 0, 0.17, 0.075, 0.1); s.box(D, 0.05, 0.073, 0, 0.178, 0.008, 0.108); s.box(M, 0.07, 0.08, -0.01, 0.09, 0.045, 0.07); s.box(D, 0.07, 0.125, -0.01, 0.096, 0.006, 0.076)
      s.lathe(M, -0.075, 0, 0, [[0.056, 0], [0.052, 0.012], [0.05, 0.12], [0.055, 0.126], [0.055, 0.134], [0, 0.134]], 32); s.dome('#c3cad0', -0.075, 0.133, 0, 0.049, 0.85); for (let i = 0; i < 6; i++) s.add(new THREE.TorusGeometry(0.0495, 0.002, 5, 20, Math.PI), D, [-0.075, 0.133, 0], [0, (i / 6) * Math.PI, 0], [1, 0.85, 1]); s.add(new THREE.TorusGeometry(0.0515, 0.003, 5, 32).rotateX(Math.PI / 2), '#d9a03a', [-0.075, 0.065, 0])
      for (let i = 0; i < 6; i++) pane(s, -0.015 + i * 0.026, 0.035, 0.0505, 0.011, 0.016, '#ffd88a', '#5f676e'); for (let i = 0; i < 3; i++) pane(s, 0.042 + i * 0.027, 0.095, 0.0255, 0.011, 0.014, '#9fe0f2', '#5f676e'); s.box('#3f474e', 0.115, 0, 0.051, 0.026, 0.026, 0.002); s.box('#d9a03a', 0.115, 0.027, 0.052, 0.03, 0.004, 0.003)
      for (const [x, z, h] of [[0.105, -0.05, 0.2], [0.13, -0.045, 0.165], [0.155, -0.035, 0.18]]) { s.lathe(D, x, 0, z, [[0.012, 0], [0.0085, h * 0.92], [0.0115, h * 0.94], [0.0115, h], [0, h]], 14); for (const t of [0.6, 0.75]) s.cyl('#c8503a', x, h * t, z, 0.0102, 0.0105, 0.009, 14) }
      for (const d of [-1, 1]) s.tube('#b0774a', [[-0.035, 0.03, 0.03 * d], [0.0, 0.045, 0.062 * d], [0.05, 0.03, 0.062 * d], [0.05, 0.0, 0.062 * d]], 0.0055, 0.0055, 14, 8); s.cyl('#c9ced3', 0.17, 0, 0.03, 0.02, 0.02, 0.045, 18); s.dome('#dfe4e8', 0.17, 0.045, 0.03, 0.02, 0.6)
    })
    for (let i = 0; i < 26; i++) { const [x, z] = punkSpot(-0.16 - rand() * 0.42, -0.4 + rand() * 0.85), h = H(x, z), k = 0.5 + rand() * 0.8; if (h < 0.05) continue; for (let j = 0; j < 3; j++) s.add(new THREE.ConeGeometry(0.0145 * k * (1 - j * 0.2), 0.1 * k * (1 - j * 0.25), 6), j ? '#d6eef8' : '#a9d8ee', [x + j * 0.013 * k, h + 0.034 * k, z + (j % 2) * 0.012 * k], [0.3 * (j - 1), j, 0.24 * (j - 1)]) }
    w.round(0, 0, [[0, 0.012], [0.12, 0.012], [0.25, 0.012]], { seg: 48 })
    // Cratère et coulées de lave
    const [X, Z] = punkSpot(0.45, -0.12), top = H(X, Z); w.round(X, Z, [[0.0, top + 0.03], [0.03, top + 0.03], [0.07, top + 0.028]], { color: '#ff5a14', seg: 40 })
    for (const [a0, b] of [[0.7, 0.012], [1.5, 0.017], [2.3, 0.011], [3.4, 0.013], [5.2, 0.01]]) { const pts: [number, number, number][] = []; for (let i = 0; i < 40; i++) { const q = 0.06 + i * 0.0085, a = a0 + 0.35 * Math.sin(i * 0.22 + a0 * 5), x = X + Math.cos(a) * q, z = Z + Math.sin(a) * q; if (H(x, z) < 0.012) break; pts.push([x, H(x, z) + 0.006, z]) } if (pts.length > 4) w.ribbon(pts, (t) => b * (1.2 - t * 0.4), { drape: (x, z) => H(x, z) + 0.006, color: '#ff5a14' }) }
    for (let i = 0; i < 9; i++) { const [x, z] = punkSpot(-1.02 - ((i * 5) % 7) * 0.05, -0.7 + i * 0.17); s.puff('#e9f6fc', x, 0.01, z, 0.045 + (i % 3) * 0.014, 1.1, 0.7, 0.78) } // icebergs au nord-est
  },
  dressrosa(s, H, _, __, shape) {
    const y = H(0, -0.15), W = '#f7ecd2', P = '#d9507a', T = '#d97a4a'
    // Palais royal au sommet du plateau
    s.box('#e2cda0', 0, y - 0.01, -0.17, 0.21, 0.03, 0.15); s.box('#f3e3c0', 0, y + 0.02, -0.17, 0.17, 0.08, 0.1); s.box('#d8b44a', 0, y + 0.094, -0.17, 0.175, 0.006, 0.105); s.gable(T, 0, y + 0.1, -0.17, 0.12, 0.045, 0.18, Math.PI / 2)
    for (let i = 0; i < 9; i++) if (i !== 4) { pane(s, (i / 8 - 0.5) * 0.14, y + 0.058, -0.119, 0.0075, 0.018); pane(s, (i / 8 - 0.5) * 0.14, y + 0.03, -0.119, 0.0075, 0.016, '#f2cf7a') } s.box('#6a4a32', 0, y + 0.02, -0.119, 0.02, 0.034, 0.004)
    for (const [x, z] of [[-0.1, -0.11], [0.1, -0.11], [-0.1, -0.23], [0.1, -0.23]]) tower(s, W, P, x, y - 0.01, z, 0.023, 0.16); tower(s, W, P, 0, y + 0.08, -0.18, 0.03, 0.17); tower(s, W, P, -0.05, y + 0.08, -0.17, 0.016, 0.1); tower(s, W, P, 0.05, y + 0.08, -0.17, 0.016, 0.1)
    for (let i = 0; i < 20; i++) s.box(i % 2 ? '#efdfb8' : '#dcc592', 0, y - 0.125 + i * 0.0066, 0.075 - i * 0.0088, 0.04, 0.0068, 0.014) // grand escalier
    // Colisée Corrida : trois étages d'arcades, gradins et piste entourée d'eau
    const c = H(-0.34, 0.28) - 0.004
    s.at([-0.34, c, 0.28], 0, 1, () => {
      for (const [f, q, h] of [[0, 0.132, 0.03], [1, 0.128, 0.026], [2, 0.125, 0.02]]) { const b = [0, 0.03, 0.056][f], n = 36; s.lathe(f % 2 ? '#ecdab2' : '#e4cfa0', 0, b, 0, [[q - 0.004, 0], [q - 0.004, h - 0.004], [q + 0.003, h - 0.004], [q + 0.003, h], [q - 0.01, h]], 60); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; s.box('#5f4a32', Math.cos(a) * (q - 0.003), b + 0.003, Math.sin(a) * (q - 0.003), 0.004, h * 0.6, 0.011, -a); s.box('#f6e8c6', Math.cos(a + 0.087) * q, b, Math.sin(a + 0.087) * q, 0.004, h - 0.003, 0.005, -a - 0.087) } }
      s.lathe('#d9c08c', 0, 0, 0, Array.from({ length: 13 }, (_, i) => [0.121 - Math.floor((i + 1) / 2) * 0.007, 0.072 - Math.floor(i / 2) * 0.0085] as [number, number]), 60) // gradins
      s.cyl('#2f9bd6', 0, 0, 0, 0.082, 0.082, 0.016, 48); s.cyl('#d9b070', 0, 0.01, 0, 0.042, 0.042, 0.012, 40); s.cyl('#eac98c', 0, 0.022, 0, 0.038, 0.038, 0.0015, 40); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; s.box('#4f6a80', Math.cos(a) * 0.061, 0.0145, Math.sin(a) * 0.061, 0.04, 0.003, 0.009, -a) }
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; s.cyl('#e8e2d4', Math.cos(a) * 0.122, 0.074, Math.sin(a) * 0.122, 0.0007, 0.0009, 0.026, 5); s.box(i % 2 ? P : '#f3c23f', Math.cos(a) * 0.122 + 0.006, 0.091, Math.sin(a) * 0.122, 0.012, 0.008, 0.0008) }
    })
    for (let i = 0; i < 15; i++) { const a = 1.5 + (i / 15) * TAU, q = shape.coast(a) - 0.05, x = Math.cos(a) * q, z = Math.sin(a) * q; if (Math.abs(a - 4.712) < 0.18 || Math.abs(a - 7.433) < 0.2) continue; spire(s, i % 2 ? '#bfa67e' : '#ab916c', x, H(x, z) - 0.03, z, 0.055 + (i % 3) * 0.01, 0.11 + ((i * 5) % 4) * 0.026, [1.3, 1, 0.95, 0.8, 0.6], '#7fa04f') } // les grands rochers qui bordent l'île, ports entre eux
    s.at([0, 0, -0.97], 0, 1, () => { for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 0.075 * Math.sqrt(i / 26); s.puff(DEEP[i % 4], Math.cos(a) * q, 0.022 - q * 0.16, Math.sin(a) * q, 0.026, 0.95) } s.puff('#c9b27a', 0, -0.006, 0, 0.098, 0.18, 0.4, 0.8) }); for (let i = 0; i < 9; i++) s.box(i % 2 ? '#6f7a84' : '#5f6a74', 0, 0.026, -0.75 - i * 0.022, 0.018, 0.008, 0.02); for (let i = 0; i < 4; i++) s.box('#4f5963', 0, -0.03, -0.77 - i * 0.045, 0.012, 0.058, 0.01) // Green Bit et son pont de fer
  },
  zou(s, _, rand) {
    // Zunesha : corps lisse, longues jambes, la ville de Mokomo sur le dos
    const skin = (_x: number, y: number) => (y < -0.12 ? '#77737c' : '#928d95')
    s.add(new THREE.SphereGeometry(0.5, 48, 32), skin, [0.08, 0.98, 0], [0, 0, 0], [1.22, 0.74, 0.8])
    for (const [x, z] of [[-0.27, 0.23], [-0.27, -0.23], [0.45, 0.23], [0.45, -0.23]]) { for (let k = -2; k <= 2; k++) s.add(new THREE.SphereGeometry(0.026, 12, 8), '#c9c2b4', [x - Math.cos(k * 0.42) * 0.112, -0.06, z + Math.sin(k * 0.42) * 0.112], [0, -k * 0.42, 0], [0.5, 1.2, 1]);  s.lathe((_, y) => shade('#858088', 1 - 0.1 * Math.max(0, Math.sin(y * 95)) * (y > 0.12 && y < 0.62 ? 1 : 0)), x, -0.1, z, [[0.12, 0], [0.115, 0.1], ...Array.from({ length: 28 }, (_, k) => [0.1 + 0.012 * Math.abs(k / 14 - 0.7) + (k > 20 ? (k - 20) * 0.002 : 0) + (k % 4 === 0 ? -0.004 : k % 4 === 2 ? 0.0025 : 0), 0.2 + k * 0.0155] as [number, number]), [0.145, 0.8], [0.17, 0.98], [0, 1.1]], 28); }
    s.ball('#928d95', -0.62, 1.12, 0, 0.27, 1.06, 0.92); s.ball('#928d95', -0.5, 1.02, 0, 0.27, 1, 0.95)
    s.tube('#8b8690', [[-0.8, 1.06, 0], [-1.0, 0.86, 0], [-1.04, 0.5, 0.02], [-0.98, 0.16, 0.05], [-1.08, 0.02, 0.08]], 0.13, 0.045, 40, 16)
    for (const d of [-1, 1]) {
      s.add(new THREE.SphereGeometry(0.27, 28, 18), '#86818a', [-0.42, 1.1, d * 0.31], [d * 0.35, d * 0.5, 0.15], [0.95, 1.15, 0.1]); s.tube('#f0e8d6', [[-0.76, 0.98, d * 0.13], [-0.95, 0.86, d * 0.18], [-1.12, 0.9, d * 0.18]], 0.035, 0.008, 16); s.ball('#1c181f', -0.84, 1.2, d * 0.13, 0.022); s.tube('#6f6a74', [[-0.79, 1.27, d * 0.17], [-0.86, 1.26, d * 0.12]], 0.012, 0.008, 5)
    }
    s.tube('#86818a', [[0.66, 1.05, 0], [0.78, 0.8, 0], [0.76, 0.5, 0.02]], 0.035, 0.014, 16)
    s.add(new THREE.SphereGeometry(0.4, 40, 20), '#6aa54a', [0.12, 1.22, 0], [0, 0, 0], [1.05, 0.38, 0.82])
    for (let i = 0; i < 110; i++) { const a = rand() * TAU, q = Math.sqrt(rand()) * 0.36, x = Math.cos(a) * q, z = Math.sin(a) * q * 0.78, y = 1.215 + 0.15 * Math.sqrt(Math.max(0, 1 - (q / 0.42) ** 2)); if (i % 4) s.add(new THREE.SphereGeometry(0.024 + rand() * 0.018, 9, 7), DEEP[i % 4], [0.12 + x, y + 0.02, z]); else { s.box('#efe2c4', 0.12 + x, y, z, 0.03, 0.03, 0.026, a); s.gable('#b9653a', 0.12 + x, y + 0.03, z, 0.036, 0.02, 0.03, a) } }
    s.tube('#6b4a2e', [[0.12, 1.33, 0], [0.12, 1.55, 0.01]], 0.04, 0.03, 6); s.puff('#4a963b', 0.12, 1.62, 0, 0.15, 0.62); s.puff('#58a642', 0.0, 1.6, 0.02, 0.1, 0.62); s.tube('#3f8a36', [[0.24, 1.6, 0], [0.33, 1.63, 0], [0.38, 1.74, 0]], 0.05, 0.02, 12) // l'Arbre-Baleine
  },
  wholecake(s, H) {
    const y = H(0, 0), T: [number, number, string, string][] = [[0.34, 0.2, '#7a4028', '#fff3e4'], [0.27, 0.19, '#ffc0d6', '#ff7fa8'], [0.2, 0.17, '#8a4b32', '#fff3e4'], [0.135, 0.15, '#fff0dc', '#ff7fa8']]
    let h = y - 0.03
    for (const [r, k, c, cream] of T) {
      s.lathe(c, 0, h, 0, [[r, 0], [r, k * 0.92], [r * 0.97, k], [0, k]], 60); const n = Math.round(r * 130)
      for (let i = 0; i < 140; i++) { const a = (i / 140) * TAU, dy = 0.03 + 0.022 * Math.abs(Math.sin(i * 0.36)) + 0.012 * Math.sin(i * 0.83); s.box(cream, Math.cos(a) * r * 1.004, h + k - dy, Math.sin(a) * r * 1.004, 0.014, dy, (r * TAU) / 138, -a) } s.cyl(cream, 0, h + k - 0.004, 0, r * 0.99, r * 1.012, 0.012, 60); s.lathe(shade(c, 0.8), 0, h + k * 0.12, 0, [[r * 0.99, 0], [r * 1.012, 0.004], [r * 1.012, 0.014], [r * 0.99, 0.018]], 60)
      for (let i = 0; i < n; i++) { const a = i / n * TAU; s.lathe(cream, Math.cos(a) * r * 0.97, h + k - 0.012, Math.sin(a) * r * 0.97, [[0.017, 0], [0.0185, 0.008], [0.013, 0.016], [0.0145, 0.021], [0.008, 0.028], [0, 0.038]], 12);  if (i % 4 === 0) { s.ball('#d9213a', Math.cos(a) * r * 0.86, h + k + 0.024, Math.sin(a) * r * 0.86, 0.022, 1.15); } }
      for (let i = 0, m = Math.round(r * 60); i < m; i++) { const a = (i / m) * TAU; s.at([Math.cos(a) * r, h + k * 0.3, Math.sin(a) * r], Math.PI / 2 - a, 1, () => { pane(s, 0, 0, 0, 0.018, 0.034, '#ffe08a', '#fff6ea'); s.add(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 14), '#fff6ea', [0, 0.036, 0], [Math.PI / 2, 0, 0]) }) }
      h += k
    }
for (let i = 0; i < 9; i++) { // les immenses bougies du Château
      const a = (i / 8) * TAU, q = i === 8 ? 0 : 0.092, x = Math.cos(a) * q, z = Math.sin(a) * q, k = i === 8 ? 0.26 : 0.15 + (i % 2) * 0.035, c = ['#ff7fa8', '#7fcfe8', '#ffd166'][i % 3], r = i === 8 ? 0.02 : 0.0135
      s.cyl('#fffaf0', x, h, z, r, r, k, 18); for (let j = 0; j < 5; j++) s.add(new THREE.TorusGeometry(r * 1.01, r * 0.24, 6, 20).rotateX(Math.PI / 2 + 0.35), c, [x, h + k * (0.14 + j * 0.19), z]); s.cyl('#5a4030', x, h + k, z, 0.0018, 0.0018, 0.014, 5)
      s.lathe((_, v) => (v > 0.026 ? '#fff0a8' : '#ff9a2f'), x, h + k + 0.008, z, [[0, 0], [r * 0.7, 0.012], [r * 0.6, 0.024], [r * 0.22, 0.042], [0, 0.056]], 14)
    }
    for (const a of [0.6, 2.3, 4.4, 5.5]) { const x = Math.cos(a) * 0.55, z = Math.sin(a) * 0.55, b = H(x, z); s.cyl('#ffffff', x, b, z, 0.012, 0.012, 0.12, 12); s.ball('#ff5f8a', x, b + 0.15, z, 0.042, 1, 0.4) }
  },
  cacao(s, H) { const y = H(0, -0.1), C = '#6e3d24', V = '#fff0dc' // la ville chocolat autour de son gâteau géant
    for (const [r, b, h] of [[0.16, 0, 0.09], [0.115, 0.09, 0.075], [0.07, 0.165, 0.06]]) { s.lathe(C, 0, y + b - 0.02, -0.1, [[r * 1.03, 0], [r * 1.03, 0.012], [r, 0.014], [r * 0.98, h + 0.02], [0, h + 0.02]], 48); const n = Math.round(r * 150); s.lathe(V, 0, y + b + h - 0.006, -0.1, [[r * 1.0, 0], [r * 1.03, 0.006], [r * 0.97, 0.014], [0, 0.015]], 48)
      for (let i = 0; i < 90; i++) { const a = (i / 90) * TAU, d = 0.014 + 0.014 * Math.abs(Math.sin(i * 0.42)); s.box(V, Math.cos(a) * r * 0.998, y + b + h - d, -0.1 + Math.sin(a) * r * 0.998, 0.01, d, (r * TAU) / 86, -a) }
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU; s.at([Math.cos(a) * r * 0.99, y + b + h * 0.22, -0.1 + Math.sin(a) * r * 0.99], Math.PI / 2 - a, 1, () => pane(s, 0, 0, 0, 0.011, 0.022, '#ffdc8a', '#c98a5a')); if (i % 3 === 0) { s.lathe(V, Math.cos(a) * r * 0.9, y + b + h + 0.008, -0.1 + Math.sin(a) * r * 0.9, [[0.0095, 0], [0.007, 0.008], [0.004, 0.012], [0, 0.018]], 10); if (i % 6 === 0) s.ball('#d9213a', Math.cos(a) * r * 0.9, y + b + h + 0.027, -0.1 + Math.sin(a) * r * 0.9, 0.007) } } }
    s.lathe(V, 0, y + 0.23, -0.1, [[0.042, 0], [0.045, 0.012], [0.026, 0.026], [0.03, 0.034], [0.012, 0.05], [0, 0.056]], 20); s.ball('#d9213a', 0, y + 0.3, -0.1, 0.024); s.tube('#5f8a3a', [[0, y + 0.32, -0.1], [0.006, y + 0.345, -0.1], [0.018, y + 0.36, -0.1]], 0.0018, 0.0014, 6, 5); s.box('#4a2817', 0, y, 0.062, 0.036, 0.05, 0.006)
    for (const x of [-0.24, 0.24]) tower(s, '#8a5232', V, x, H(x, 0), 0, 0.035, 0.2)
  },
  wano(s, H, _, w) {
    const cx = 0.12, cz = 0.14, y = H(cx, cz)
    // Le palais du shogun, sur son socle de roche aux cascades, sous le grand pin recourbé
    s.lathe((_, v) => shade('#8a6a48', 0.85 + 0.2 * Math.sin(v * 160)), cx, y - 0.03, cz, [[0.12, 0], [0.1, 0.03], [0.082, 0.08], [0.076, 0.14], [0.084, 0.165], [0, 0.17]], 22); const Y = y + 0.138
    s.cyl('#b5382f', cx, Y, cz, 0.088, 0.086, 0.006, 30); for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; s.box('#c8402f', cx + Math.cos(a) * 0.086, Y, cz + Math.sin(a) * 0.086, 0.004, 0.016, 0.004, -a) } s.add(new THREE.TorusGeometry(0.086, 0.002, 5, 40).rotateX(Math.PI / 2), '#c8402f', [cx, Y + 0.016, cz])
    keep(s, cx, Y + 0.012, cz, 0.088, 5, '#fbf7ee', '#34507a')
    for (const a of [0.7, 1.15, 2.0, 2.45, 3.6, 5.6]) { const c = Math.cos(a), d = Math.sin(a), at = (q: number, h: number) => [cx + c * q, h, cz + d * q] as [number, number, number]; w.ribbon([at(0.07, Y + 0.002), at(0.088, Y), at(0.093, Y - 0.04), at(0.1, Y - 0.09), at(0.114, y + 0.012), at(0.135, y + 0.006)], 0.016, { side: [-d, c] }) }
    { const P: [number, number, number][] = [[cx + 0.09, y + 0.02, cz - 0.03], [cx + 0.15, y + 0.12, cz - 0.02], [cx + 0.19, y + 0.27, cz - 0.01], [cx + 0.15, y + 0.42, cz], [cx + 0.04, y + 0.49, cz], [cx - 0.07, y + 0.45, cz], [cx - 0.12, y + 0.37, cz + 0.01]]; s.tube('#7a5236', P, 0.026, 0.007, 60, 12)
      for (const [u, v, k] of [[0.02, 0.52, 1.35], [0.13, 0.46, 1], [0.21, 0.36, 1], [0.24, 0.25, 0.8], [-0.09, 0.47, 1], [-0.14, 0.36, 0.9], [0.13, 0.31, 0.7]]) for (let i = 0; i < 8; i++) { const a = i * 2.4, q = 0.05 * k * Math.sqrt(i / 8); s.puff(PINE[i % PINE.length], cx + u + Math.cos(a) * q, y + v - q * 0.15, cz + Math.sin(a) * q, 0.027 * k, 0.55) } }
    s.box('#3a3034', cx, y, cz + 0.118, 0.05, 0.05, 0.02); s.pagoda('#e0b84a', cx, y + 0.05, cz + 0.12, 0.08, 0.03, 0.6)
    for (const d of [-1, 1]) for (let k = 0; k < 15; k++) { const t = k / 14, x = cx + d * (0.05 + t * 0.15), h = y + 0.004 + Math.sin(t * Math.PI) * 0.055; s.box('#c8402f', x, h, cz + 0.13, 0.012, 0.005, 0.03); for (const e of [-1, 1]) { s.box('#a5322a', x, h + 0.004, cz + 0.13 + e * 0.014, 0.0025, 0.013, 0.0025); s.box('#c8402f', x, h + 0.016, cz + 0.13 + e * 0.014, 0.0125, 0.003, 0.003) } } // ponts rouges
    s.lathe((_, v) => (v > 0.36 ? '#eaf2f8' : '#8fa9c2'), -0.16, H(-0.16, 0.12) - 0.02, 0.12, [[0.035, 0], [0.026, 0.12], [0.018, 0.3], [0.012, 0.42], [0, 0.45]], 8); crag(s, '#a5b08a', 0.38, H(0.38, 0.06), 0.06, 0.05, 0.17, '#6fb060'); for (let i = 0; i < 5; i++) s.puff(PINK[i % 3], 0.38 + Math.cos(i * 1.3) * 0.02, H(0.38, 0.06) + 0.185, 0.06 + Math.sin(i * 1.3) * 0.02, 0.022, 0.8); keep(s, 0.0, H(0.0, 0.17), 0.17, 0.028, 5, '#c8553a', '#5a3a34')
    for (let i = 0; i < 30; i++) { // cascades qui ferment le pays
      const a = (i / 30) * TAU + 0.12, c = Math.cos(a), d = Math.sin(a), at = (q: number) => H(c * q, d * q)
      let edge = 1.04
      while (edge > 0.4 && at(edge) < 0.01) edge -= 0.003
      let lip = edge
      while (lip > edge - 0.08 && at(lip) < at(edge - 0.045) * 0.97) lip -= 0.002
      const top = at(lip), foot = edge + 0.022, pts = [[lip - 0.05, at(lip - 0.05) + 0.005], [lip - 0.03, at(lip - 0.03) + 0.005], [lip - 0.012, top + 0.006], [lip + 0.006, top + 0.003], ...[0.12, 0.28, 0.46, 0.64, 0.82, 1].map((t) => [lip + 0.012 + (foot - lip - 0.012) * Math.sqrt(t), top * (1 - t) - 0.006]), [foot + 0.012, 0.007], [foot + 0.03, 0.006]]
      w.ribbon(pts.map(([q, h]) => [c * q, h, d * q] as [number, number, number]), 0.026 + ((i * 7) % 5) * 0.009, { side: [-d, c] })
      for (let k = -1; k <= 1; k++) s.puff('#ffffff', c * (foot + 0.008) - d * k * 0.014, 0.004, d * (foot + 0.008) + c * k * 0.014, 0.013, 0.5, 0.42, 0.93)
    }
    torii(s, 0.0, H(0.0, 0.42), 0.42, 0.07)
    const ux = 0.55, uz = 0.3; for (const d of [-0.06, 0, 0.06]) { s.cyl('#5f5a55', ux + d, H(ux + d, uz), uz, 0.012, 0.016, 0.09, 12); s.ball('#6f6a66', ux + d + 0.008, H(ux, uz) + 0.115, uz, 0.02) } // usines d'armes
  },
  onigashima(s, H) {
    const y = H(0, -0.05); skull(s, '#dcd2c0', 0, y + 0.06, -0.1, 0.4)
    for (const d of [-1, 1]) s.tube('#b9a88c', [[d * 0.3, y + 0.55, -0.12], [d * 0.55, y + 0.72, -0.12], [d * 0.6, y + 1.05, -0.12]], 0.08, 0.008, 26, 14)
    for (let i = 0; i < 12; i++) s.box(i % 2 ? '#8a8378' : '#777066', 0, H(0, 0.62 - i * 0.022) + 0.002 + i * 0.002, 0.62 - i * 0.022, 0.11, 0.016, 0.024); for (let i = 0; i < 5; i++) for (const d of [-1, 1]) { const Z = 0.62 - i * 0.055, h = H(d * 0.075, Z); s.cyl('#4a3a34', d * 0.075, h, Z, 0.004, 0.005, 0.045, 7); s.ball('#ffb04a', d * 0.075, h + 0.052, Z, 0.01, 1.15) } torii(s, 0, H(0, 0.68), 0.68, 0.24)
    s.at([0.36, H(0.36, 0.56), 0.56], 0.5, 1, () => { s.add(new THREE.BoxGeometry(0.034, 0.36, 0.008), '#dfe6ec', [0, 0.17, 0], [0, 0, 0.12]); s.add(new THREE.CylinderGeometry(0.034, 0.034, 0.01, 20), '#d9a93a', [-0.022, 0.355, 0], [0, 0, 0.12]); s.add(new THREE.CylinderGeometry(0.0125, 0.0125, 0.14, 12), (_, v) => (Math.floor(v * 70) % 2 ? '#3a2430' : '#8a3040'), [-0.031, 0.43, 0], [0, 0, 0.12]) }) // le katana géant planté près du port
  },
  hachinosu(s, H) { // le crâne doré coiffé d'un bandana, la ville accrochée à sa mâchoire
    const G = '#f2d060', C = '#d99a35', y = H(0, -0.12) + 0.05, ink = '#2a1c1a'
    s.at([0, y, -0.12], 0, 0.36, () => {
      s.loft((_, v) => (v < 0.62 ? shade(G, 0.86) : G), [[-0.86, 0.5, 0.75, 1.5], [-0.66, 0.88, 0.55, 1.88], [-0.15, 1.12, 0.45, 2.08], [0.35, 1.06, 0.48, 2.02], [0.68, 0.86, 0.56, 1.82], [0.84, 0.55, 0.72, 1.5]], 48)
      s.loft((_, v) => (v < 0.25 ? shade(G, 0.84) : G), [[-0.55, 0.4, -0.3, 0.9], [-0.2, 0.62, -0.3, 0.95], [0.3, 0.64, -0.3, 0.95], [0.62, 0.55, -0.3, 0.9], [0.74, 0.36, -0.25, 0.8]], 36)
      s.loft((_, v) => (v < 1.73 ? shade(C, 0.8) : C), [[-0.8, 0.5, 1.68, 1.72], [-0.66, 0.86, 1.66, 1.94], [-0.15, 1.08, 1.66, 2.12], [0.35, 1.03, 1.66, 2.06], [0.68, 0.82, 1.66, 1.87], [0.8, 0.5, 1.68, 1.72]], 48) // bandana
      for (const d of [-1, 1]) { s.add(new THREE.SphereGeometry(0.25, 28, 20), ink, [d * 0.4, 1.16, 0.77], [0, d * 0.36, 0], [1, 1.05, 0.42]); s.add(new THREE.TorusGeometry(0.255, 0.035, 8, 32), shade(G, 0.88), [d * 0.405, 1.16, 0.815], [0, d * 0.4, 0], [1, 1.05, 1]) }
      s.box(ink, 0, 0.82, 0.82, 0.1, 0.12, 0.1); s.add(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 16), ink, [0, 0.94, 0.82], [Math.PI / 2, 0, 0]); for (let i = 0; i < 9; i++) s.box(ink, (i - 4) * 0.13, 0.5 + ((i * 5) % 3) * 0.1, 0.72 - Math.abs(i - 4) * 0.04, 0.03, 0.055, 0.09)
      for (const [u, v, a] of [[1.34, 1.72, 0.55], [1.34, 1.32, -0.5]]) s.add(new THREE.SphereGeometry(0.2, 18, 12), C, [u, v, 0.05], [0, 0, a], [1.5, 0.7, 0.8]); s.ball(shade(C, 0.85), 1.1, 1.5, 0.05, 0.15) // nœud du bandana
      for (let i = 0; i < 46; i++) { const a = -0.4 + (i / 45) * (Math.PI + 0.8), row = i % 4, q = 0.74 + (3 - row) * 0.09, u = Math.cos(a) * q * 0.95, v = Math.sin(a) * q; s.box(['#f3d77f', '#ecc766', '#f7e3a0'][i % 3], u, -0.32 + row * 0.13, v, 0.12, 0.2 + ((i * 7) % 5) * 0.035, 0.12, -a); s.box('#6b4a34', u * 1.075, -0.18 + row * 0.13, v * 1.075, 0.02, 0.045, 0.03, -a) }
    })
    for (let i = 0; i < 15; i++) { const a = -0.3 + i * 0.27, q = 0.4 + (i % 3) * 0.07, x = Math.cos(a) * q, z = Math.sin(a) * q; if (Math.abs(x) > 0.24) s.puff(i % 2 ? '#8f918c' : '#a3a49c', x, H(x, z) + 0.01, z, 0.05 + (i % 4) * 0.012, 1.1, 0.5, 0.6) }
    flag(s, '#1b1722', 0, y + 0.74, -0.12, 0.13)
  },
  kidbase(s, H) { const y = H(0, 0), W = '#7a746f', R = '#a5402f' // repaire de l'alliance : ruine fortifiée, ferraille et drapeaux
    rampart(s, H, 0, 0.02, 0.21, 0.05, W, R, 1.5, 6); s.box('#6a645f', 0, y - 0.03, 0, 0.25, 0.16, 0.17); s.box(W, 0, y + 0.13, 0, 0.265, 0.014, 0.185); for (let i = 0; i < 13; i++) for (const d of [-1, 1]) s.box(W, (i / 12 - 0.5) * 0.255, y + 0.144, d * 0.087, 0.012, 0.016, 0.009); s.box(W, 0.03, y + 0.13, -0.02, 0.13, 0.1, 0.1); s.gable(R, 0.03, y + 0.23, -0.02, 0.12, 0.055, 0.15, Math.PI / 2)
    for (let i = 0; i < 6; i++) if (i !== 2 && i !== 3) pane(s, (i / 5 - 0.5) * 0.2, y + 0.06, 0.086, 0.016, 0.032, '#f2c65a', '#5a544f'); s.box('#3a2c24', 0, y, 0.086, 0.05, 0.075, 0.006); for (const d of [-1, 1]) { tower(s, W, R, d * 0.13, y - 0.03, 0.085, 0.032, 0.25); tower(s, W, R, d * 0.13, y - 0.03, -0.085, 0.026, 0.2) }
    flag(s, '#1b1722', -0.07, y + 0.14, 0, 0.16); flag(s, R, 0.03, y + 0.28, -0.02, 0.1); for (let i = 0; i < 10; i++) { const a = i * 2.4, x = Math.cos(a) * 0.15, z = 0.05 + Math.sin(a) * 0.12; if (z > 0.1) s.box(i % 2 ? '#8f8a84' : '#8a5a3f', x, H(x, z), z, 0.02, 0.016, 0.014, a) }
  },
  egghead(s, H) {
    const y = H(0, 0)
    s.lathe('#c6d3dc', 0, y - 0.03, 0, [[0.12, 0], [0.07, 0.12], [0.06, 0.3], [0.16, 0.4]], 32) // la Labophase flotte au-dessus de l'usine
    for (let i = 0; i < 22; i++) { const a = i * 2.4, q = 0.42 * Math.sqrt(i / 22); s.puff('#ffffff', Math.cos(a) * q, y + 0.42, Math.sin(a) * q, 0.15, 0.45, 0.42, 0.88) }
    { // la coquille, brisée en dents de scie, et les bâtiments du laboratoire à l'intérieur
      const E = (h: number) => 0.235 * Math.sqrt(Math.max(0.02, 1 - ((h - 0.2) / (h > 0.2 ? 0.36 : 0.23)) ** 2)), segs = 132, rows = 12, at: number[] = [], idx: number[] = []
      for (let j = 0; j <= segs; j++) { const a = (j / segs) * TAU, saw = Math.abs(((j / 6) % 2) - 1), top = 0.31 + 0.075 * saw + 0.035 * Math.sin(a * 2 + 1) + 0.03 * Math.sin(a * 5); for (let i = 0; i <= rows; i++) { const h = (top * i) / rows; at.push(Math.cos(a) * E(h), h, Math.sin(a) * E(h)); if (j < segs && i < rows) { const k = j * (rows + 1) + i; idx.push(k, k + 1, k + rows + 2, k, k + rows + 2, k + rows + 1) } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx); g.computeVertexNormals(); const inside = g.clone(); inside.setIndex(idx.slice().reverse()); inside.computeVertexNormals()
      s.add(g, '#fbf7ec', [0, y + 0.44, 0]); s.add(inside, '#e3dccb', [0, y + 0.44, 0], [0, 0, 0], [0.975, 1, 0.975]); s.cyl('#c6d3dc', 0, y + 0.44, 0, 0.215, 0.19, 0.2, 40)
      s.lathe('#eef5f9', 0, y + 0.64, 0, [[0.11, 0], [0.105, 0.1], [0.115, 0.11], [0, 0.11]], 36); s.dome('#7fd3ee', 0, y + 0.75, 0, 0.1, 0.95); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; s.tube('#eef5f9', [0, 0.4, 0.8, 1.2, 1.5].map((e) => [Math.cos(a) * Math.cos(e) * 0.101, y + 0.75 + Math.sin(e) * 0.0965, Math.sin(a) * Math.cos(e) * 0.101] as [number, number, number]), 0.0024, 0.0024, 12, 5) }
      for (const [a, r, h, c] of [[0.6, 0.026, 0.2, '#f0785a'], [2.5, 0.022, 0.25, '#ffd166'], [4.3, 0.028, 0.17, '#5ac0d0']] as const) { s.lathe('#f3f7fa', Math.cos(a) * 0.15, y + 0.63, Math.sin(a) * 0.15, [[r, 0], [r * 0.85, h * 0.8], [r * 1.15, h * 0.85], [r * 0.6, h], [0, h]], 18); s.ball(c, Math.cos(a) * 0.15, y + 0.63 + h + r * 0.4, Math.sin(a) * 0.15, r * 0.55) }
    }
    for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; s.at([Math.cos(a) * 0.23, y + 0.615, Math.sin(a) * 0.23], Math.PI / 2 - a, 1, () => { s.add(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 20), '#c6d3dc', [0, 0, 0], [Math.PI / 2, 0, 0]); s.add(new THREE.SphereGeometry(0.0155, 16, 10), '#59c6ee', [0, 0, 0.004], [0, 0, 0], [1, 1, 0.55]) }) } s.cyl('#e0563f', 0, y + 0.845, 0, 0.004, 0.006, 0.07, 8); s.ball('#ffd166', 0, y + 0.92, 0, 0.011); for (const a of [0.8, 2.6, 4.9]) { s.dome('#f3f7fa', Math.cos(a) * 0.34, y + 0.46, Math.sin(a) * 0.34, 0.075, 0.9); s.cyl('#e0563f', Math.cos(a) * 0.34, y + 0.52, Math.sin(a) * 0.34, 0.006, 0.006, 0.07, 6) }
    const POP = ['#f0785a', '#5ac0d0', '#ffd166', '#8fd0a0', '#f3a0b8', '#5a7fc0']; for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 0.3 + (i % 5) * 0.075, x = Math.cos(a) * q, z = Math.sin(a) * q, b = H(x, z), k = 0.8 + (i % 4) * 0.22, c = POP[i % 6], e = POP[(i + 2) % 6]; if (b < 0.03) continue; s.at([x, b - 0.008, z], a, k, () => { s.lathe('#fbf4e6', 0, 0, 0, [[0.03, 0], [0.024, 0.02], [0.022, 0.07], [0.034, 0.08], [0, 0.08]], 18); s.cyl(c, 0, 0.03, 0, 0.0245, 0.0245, 0.012, 18); if (i % 3 === 0) { s.dome('#a9e4f2', 0, 0.082, 0, 0.032, 0.9); s.cyl(e, 0, 0.076, 0, 0.037, 0.037, 0.008, 20) } else if (i % 3 === 1) { for (let n = 0; n < 3; n++) s.cyl(n % 2 ? '#fbf4e6' : c, 0, 0.08 + n * 0.018, 0, 0.026 - n * 0.005, 0.029 - n * 0.005, 0.018, 18); s.ball(e, 0, 0.142, 0, 0.012) } else { s.box(e, 0, 0.08, 0, 0.05, 0.034, 0.03); s.box('#2f3a4a', 0, 0.086, 0.0155, 0.038, 0.022, 0.002); s.cyl('#c6d3dc', 0.015, 0.114, 0, 0.001, 0.001, 0.03, 5) } }) }
    for (const a of [0.2, 1.6, 3.3, 4.4, 5.6]) { const x = Math.cos(a) * 0.55, z = Math.sin(a) * 0.55; s.lathe('#dfe8ee', x, H(x, z) - 0.01, z, [[0.07, 0], [0.06, 0.1], [0.03, 0.12], [0.028, 0.2], [0.04, 0.21], [0, 0.23]], 20) }
    for (let i = 0; i < 15; i++) { const a = (i / 15) * TAU + 0.2, q = 1.18 + (i % 4) * 0.09; s.puff(i % 2 ? '#ffffff' : '#dff1fa', Math.cos(a) * q, 0.006, Math.sin(a) * q, 0.045 + (i % 3) * 0.016, 0.95, 0.8, 0.74) } // icebergs : la mer, elle, est restée glacée
  },
  karaibari(s, H) {
    for (const [x, z, r, h] of [[-0.44, -0.42, 0.15, 0.32], [-0.2, -0.52, 0.18, 0.46], [0.08, -0.54, 0.16, 0.4], [0.32, -0.48, 0.15, 0.34], [0.5, -0.34, 0.12, 0.22]]) if (H(x, z) > 0.01) spire(s, '#8f8a70', x, H(x, z) - 0.06, z, r, h, [1.5, 1.1, 0.8, 0.5, 0.22], '') // les montagnes de l'arrière-plan
    for (const [x, z, k] of [[0, -0.05, 1], [-0.4, 0.2, 0.55], [0.42, 0.18, 0.6]]) { const y = H(x, z), n = 24; s.at([x, y, z], 0, k, () => { s.add(new THREE.CylinderGeometry(0.24, 0.25, 0.13, n), '#fff3e0', [0, 0.06, 0]); for (let i = 0; i < n; i++) s.add(new THREE.CylinderGeometry(0.245, 0.255, 0.128, 2, 1, true, i / n * TAU, TAU / n), i % 2 ? '#e0463c' : '#fff3e0', [0, 0.062, 0]); for (let i = 0; i < n; i++) s.add(new THREE.CylinderGeometry(0.02, 0.29, 0.2, 2, 4, true, i / n * TAU, TAU / n), i % 2 ? '#e0463c' : '#fff3e0', [0, 0.225, 0]); s.ball('#f3c23f', 0, 0.35, 0, 0.026); flag(s, '#4f86d0', 0, 0.34, 0, 0.14) }) }
  },
  elbaph(s, H, rand, w) {
    const y = H(0, 0) - 0.06
    // L'arbre géant : racines, tronc, branches portant le monde habité
    s.lathe('#7d5e42', 0, y, 0, [[0.27, 0], [0.18, 0.08], [0.135, 0.22], [0.12, 0.6], [0.115, 1.0], [0.14, 1.25], [0.1, 1.5], [0.04, 1.8]], 40)
    bark(s, '#66492f', y, [[0.185, 0.08], [0.139, 0.22], [0.123, 0.6], [0.118, 1.0], [0.143, 1.25], [0.105, 1.48]], 18)
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; s.tube('#75573c', [[Math.cos(a) * 0.12, y + 0.24, Math.sin(a) * 0.12], [Math.cos(a) * 0.24, y + 0.09, Math.sin(a) * 0.24], [Math.cos(a + 0.2) * 0.42, y + 0.0, Math.sin(a + 0.2) * 0.42]], 0.05, 0.02, 14, 10) }
    const limbs: [number, number, number][] = [[0.3, 0.62, 0.42], [2.1, 0.72, 0.4], [3.9, 0.66, 0.45], [5.2, 0.85, 0.36], [1.2, 0.95, 0.34], [3.0, 1.02, 0.33]]
    for (const [a, h, L] of limbs) {
      const X = Math.cos(a) * L, Z = Math.sin(a) * L
      s.tube('#7d5e42', [[0, y + h - 0.18, 0], [X * 0.45, y + h - 0.1, Z * 0.45], [X, y + h - 0.03, Z]], 0.06, 0.034, 18, 12)
      for (let k = 0; k < 4; k++) { const b = a + (k - 1.5) * 0.5; s.tube('#75573c', [[X * 0.6, y + h - 0.09, Z * 0.6], [X * 0.8 + Math.cos(b) * 0.05, y + h - 0.07, Z * 0.8 + Math.sin(b) * 0.05], [X + Math.cos(b) * 0.13, y + h - 0.025, Z + Math.sin(b) * 0.13]], 0.022, 0.008, 8, 7) }
      // Un morceau de monde posé dans les branches : falaise, prairie, hameau et bois
      const edge = (b: number) => 0.155 + 0.035 * Math.sin(b * 3 + a * 5) + 0.018 * Math.sin(b * 7 + a), g = new THREE.CylinderGeometry(1, 0.62, 0.075, 40, 3), q = g.getAttribute('position')
      for (let i = 0; i < q.count; i++) { const u = q.getX(i), v = q.getZ(i), b = Math.atan2(v, u), e = edge(b), up = q.getY(i) > 0.03; q.setXYZ(i, u * e, q.getY(i) - (up ? 0 : 0.012 * Math.sin(b * 9 + a)), v * e) }
      g.computeVertexNormals(); s.add(g, (_, v) => (v > 0.03 ? '#7fbb52' : v > 0.008 ? '#6c8f45' : v > -0.02 ? '#8d7455' : '#6f583f'), [X, y + h, Z])
      for (let k = 0; k < 7; k++) { const b = (k / 7) * TAU + a, m = 0.075 + (k % 2) * 0.035, x = X + Math.cos(b) * m, z = Z + Math.sin(b) * m; s.at([x, y + h + 0.0375, z], Math.PI / 2 - b + Math.PI, 1, () => house(s, 0.032, 0.026, 0.024 + (k % 3) * 0.006, '#d0b084', ['#8a5232', '#6f4a30', '#a5603c'][k % 3], undefined, rand)) }
      for (let k = 0; k < 22; k++) { const b = rand() * TAU, m = edge(b) * (0.72 + rand() * 0.2), t = 0.011 + rand() * 0.011; s.cyl('#6b4a2e', X + Math.cos(b) * m, y + h + 0.034, Z + Math.sin(b) * m, 0.0025, 0.0035, 0.018, 5); s.puff(GREEN[k % 4], X + Math.cos(b) * m, y + h + 0.052 + t * 0.6, Z + Math.sin(b) * m, t, 0.95) }
      if (h > 0.7) { const b = a + 0.8, e = edge(b); w.ribbon([[0.45, 0.041], [0.75, 0.041], [0.98, 0.04], [1.05, 0.034], [1.09, 0.01], [1.11, -0.05], [1.12, -0.12], [1.13, -0.19], [1.14, -0.27]].map(([k, v]) => [X + Math.cos(b) * e * k, y + h + v, Z + Math.sin(b) * e * k] as [number, number, number]), 0.024, { side: [-Math.sin(b), Math.cos(b)] }) } // cascade
    }
    for (let i = 0; i < 60; i++) { const a = i * 2.4, q = 0.62 * Math.sqrt(i / 60); s.puff(['#58a642', '#66b34b', '#4a963b', '#74bd57'][i % 4], Math.cos(a) * q, y + 1.78 - q * q * 0.8 + (i % 3) * 0.03, Math.sin(a) * q, 0.17 - q * 0.05, 0.7) } for (let i = 0; i < 130; i++) { const a = i * 2.4 + 1, q = 0.7 * Math.sqrt(i / 130); s.puff(['#62ad48', '#7cc45c', '#549f41', '#6fba50'][i % 4], Math.cos(a) * q, y + 1.88 - q * q * 0.86, Math.sin(a) * q, 0.075 + (i % 4) * 0.01, 0.75) }
    s.at([0.45, H(0.45, 0.35), 0.35], 0.4, 0.2, () => manor(s, 0, 0, 0, 1, '#8f8a86', '#4a5560')) // château du monde inférieur
  },
  gyojin(s, H) {
    // Palais Ryugu, sur son socle de corail
    s.at([0, H(0, -0.25), -0.25], 0, 1.9, () => {
      const W = '#fff4ea', P = '#ef6f8f', G = '#ffd166'
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; s.puff(i % 2 ? '#f58fa8' : '#ff9fb4', Math.cos(a) * 0.12, 0.0, Math.sin(a) * 0.085, 0.052, 0.6, 0.5) } s.puff('#f7a5b8', 0, 0.01, 0, 0.13, 0.28, 0.4)
      for (const [w, h, d, y] of [[0.22, 0.06, 0.14, 0.035], [0.17, 0.055, 0.105, 0.105], [0.11, 0.05, 0.075, 0.168]]) { s.box(W, 0, y, 0, w, h, d); s.box(G, 0, y + h * 0.86, 0, w * 1.02, h * 0.07, d * 1.03); s.pagoda(P, 0, y + h * 0.95, 0, w * 1.14, 0.026, d / w); const n = Math.round(w * 50); for (let i = 0; i < n; i++) pane(s, ((i + 0.5) / n - 0.5) * w * 0.94, y + h * 0.3, d / 2 + 0.0006, 0.0075, h * 0.42, '#6fc7cf', G) }
      s.box('#8a4a5a', 0, 0.035, 0.0705, 0.026, 0.036, 0.004); s.add(new THREE.TorusGeometry(0.018, 0.003, 6, 18, Math.PI), G, [0, 0.07, 0.073])
      for (const [x, z, h, r] of [[-0.125, 0.06, 0.15, 0.026], [0.125, 0.06, 0.15, 0.026], [-0.095, -0.06, 0.22, 0.028], [0.095, -0.06, 0.22, 0.028], [0, -0.03, 0.31, 0.034]]) {
        s.lathe(W, x, 0.03, z, [[r * 1.25, 0], [r, h * 0.1], [r * 0.86, h * 0.88], [r * 1.25, h * 0.96], [r * 1.25, h], [0, h]], 24); for (const t of [0.3, 0.6]) s.add(new THREE.TorusGeometry(r * 0.98, 0.0022, 5, 24).rotateX(Math.PI / 2), G, [x, 0.03 + h * t, z]); for (let i = 0; i < 5; i++) s.box('#6fc7cf', x + Math.cos(i * 1.26 + 0.3) * r * 0.93, 0.03 + h * 0.68, z + Math.sin(i * 1.26 + 0.3) * r * 0.93, 0.004, h * 0.12, 0.009, -i * 1.26 - 0.3)
        s.lathe((_, v) => (Math.floor(v * 210) % 3 ? P : '#ff8fa8'), x, 0.03 + h, z, [[r * 1.4, 0], [r * 1.42, r * 0.3], [r * 1.05, r * 1.1], [r * 0.5, r * 2], [r * 0.12, r * 3], [0, r * 3.4]], 24); s.ball(G, x, 0.034 + h + r * 3.4, z, r * 0.22)
      }
    })
    // Quartiers sous coquille et jardins de corail
    for (const [x, z] of [[-0.45, 0.2], [0.4, 0.3], [-0.2, 0.55]]) { const b = H(x, z); s.add(new THREE.SphereGeometry(0.12, 40, 14, 0, TAU, 0, Math.PI / 2), (u, _, v) => (Math.cos(Math.atan2(v, u) * 14) > 0.2 ? '#7fd6c8' : '#5fb8b0'), [x, b - 0.005, z], [0, 0, 0], [1, 0.82, 1]); s.add(new THREE.TorusGeometry(0.12, 0.007, 6, 36).rotateX(Math.PI / 2), '#ffd166', [x, b + 0.004, z]); s.cyl('#fff4ea', x, b + 0.09, z, 0.022, 0.026, 0.026, 16); s.lathe('#ef6f8f', x, b + 0.115, z, [[0.032, 0], [0.014, 0.02], [0, 0.04]], 16); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; s.ball('#fff0b8', x + Math.cos(a) * 0.109, b + 0.042, z + Math.sin(a) * 0.109, 0.0085) }
      for (let k = 0; k < 9; k++) { const a = k * 0.7, c = ['#ff7f9c', '#ffd166', '#c77dff'][k % 3], X = x + Math.cos(a) * 0.145, Z = z + Math.sin(a) * 0.145; for (let j = 0; j < 4; j++) { const e = j * 1.6 + k; s.tube(c, [[X, b - 0.004, Z], [X + Math.cos(e) * 0.012, b + 0.03, Z + Math.sin(e) * 0.012], [X + Math.cos(e) * 0.02, b + 0.05 + (j % 2) * 0.018, Z + Math.sin(e) * 0.02]], 0.0055, 0.003, 7, 6) } } }
  },
  ilusia(s, H) { manor(s, 0, H(0, -0.1), -0.1, 0.2, '#e9e2d0', '#7a5a8f') },
  grantesoro(s) {
    // Paquebot-casino en or massif
    const O = '#ecc244', D = '#b8862a', L = '#fff0b0'
    s.at([0, 0, 0], Math.PI / 2, 1, () => s.loft((_, y) => (y < -0.03 ? D : O), HULL, 40))
    const hull = new THREE.Mesh(new Sculpt().loft('#fff', HULL, 40).geometry(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster() // hublots et liserés collés à la coque
    for (const y of [-0.02, 0.02, 0.06, 0.092]) for (let i = 0; i < 54; i++) for (const d of [-1, 1]) { const z = -0.84 + (i / 53) * 1.62; ray.set(new THREE.Vector3(d * 2, y, z), new THREE.Vector3(-d, 0, 0)); const p = ray.intersectObject(hull)[0]?.point; if (!p) continue; const strip = y > 0.09; s.box(strip ? L : i % 3 ? '#fff6c8' : '#5a4218', z, y, -p.x, strip ? 0.032 : 0.013, strip ? 0.006 : 0.015, 0.01) }
    for (const d of [-1, 1]) for (let i = 0; i < 12; i++) { s.cyl('#4a9a4a', -0.5 + i * 0.09, 0.14, d * 0.26 * Math.cos((-0.5 + i * 0.09) * 1.5), 0.002, 0.003, 0.03, 5); s.puff('#4fae4f', -0.5 + i * 0.09, 0.18, d * 0.26 * Math.cos((-0.5 + i * 0.09) * 1.5), 0.014, 0.9) }
    s.cyl('#3fb0e0', -0.5, 0.135, 0, 0.09, 0.09, 0.012, 36); s.add(new THREE.TorusGeometry(0.09, 0.007, 6, 36).rotateX(Math.PI / 2), L, [-0.5, 0.147, 0]);
    for (let i = 0; i < 36; i++) s.add(new THREE.CylinderGeometry(0.33, 0.33, 0.03, 3, 1, false, (i / 36) * TAU, TAU / 36), i ? (i % 2 ? '#c8332c' : '#22242a') : '#2f9a4f', [0, 0.13, 0]); s.cyl(O, 0, 0.142, 0, 0.225, 0.235, 0.012, 48); for (const q of [0.335, 0.23]) s.add(new THREE.TorusGeometry(q, 0.009, 8, 60).rotateX(Math.PI / 2), L, [0, 0.147, 0]) // la poupe : une roulette autour de la tour
    s.box('#2f8a4a', 0.55, 0.15, 0, 0.3, 0.02, 0.32); s.box(L, 0.55, 0.13, 0, 0.32, 0.03, 0.34); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.35; s.box('#fbf7ee', 0.52 + Math.cos(a) * 0.08, 0.171, Math.sin(a) * 0.13, 0.05, 0.002, 0.034, -a) } // le tapis de cartes
    for (const d of [-1, 1]) s.at([-1.32, -0.015, d * 0.26], d * 0.08, 1, () => { // les deux tortues géantes qui tirent la ville
      s.add(new THREE.SphereGeometry(0.15, 28, 14, 0, TAU, 0, Math.PI / 2), (x, _, z) => (Math.sin(x * 70) * Math.sin(z * 70) > 0.1 ? '#4f7f5a' : '#3f6a4c'), [0, 0, 0], [0, 0, 0], [1.25, 0.72, 0.95]); s.add(new THREE.TorusGeometry(0.15, 0.014, 8, 32).rotateX(Math.PI / 2), '#8f9a5c', [0, 0.004, 0], [0, 0, 0], [1.25, 1, 0.95])
      s.ball('#7fa06a', -0.235, 0.03, 0, 0.05, 0.85); s.tube('#7fa06a', [[-0.16, 0.0, 0], [-0.22, 0.02, 0]], 0.036, 0.034, 6, 10); for (const e of [-1, 1]) { s.ball('#15151f', -0.262, 0.045, e * 0.032, 0.009); s.add(new THREE.SphereGeometry(0.07, 14, 8), '#7fa06a', [-0.08, -0.005, e * 0.17], [0, e * 0.6, 0], [1.3, 0.16, 0.55]); s.add(new THREE.CylinderGeometry(0.011, 0.014, 0.1, 12).rotateZ(Math.PI / 2 - 0.12), '#33383f', [-0.05, 0.105, e * 0.045]) }
      s.tube(L, [[0.18, 0.04, 0], [0.27, 0.07, -d * 0.09], [0.36, 0.14, -d * 0.2]], 0.005, 0.005, 10, 6)
    })
    let y = 0.14; for (const [q, h] of [[0.2, 0.12], [0.16, 0.14], [0.12, 0.16], [0.08, 0.16]]) { s.lathe(O, 0, y, 0, [[q, 0], [q * 0.92, h * 0.9], [q * 1.12, h * 0.93], [q * 1.12, h], [0, h]], 40); const n = Math.round(q * 110); for (let f = 0; f < 3; f++) for (let i = 0; i < n; i++) s.box(L, Math.cos((i / n) * TAU) * q * 0.965, y + 0.014 + f * h * 0.28, Math.sin((i / n) * TAU) * q * 0.965, 0.006, h * 0.15, 0.008, (-i / n) * TAU); y += h }
    s.lathe(O, 0, y, 0, [[0.09, 0], [0.06, 0.05], [0.02, 0.09], [0.012, 0.22], [0, 0.24]], 24); for (let i = 0; i < 5; i++) s.add(new THREE.ConeGeometry(0.022, 0.09, 4), L, [Math.cos((i / 5) * TAU + 0.31) * 0.05, y + 0.27 + Math.sin((i / 5) * TAU + 0.31) * 0.05, 0], [0, 0, (i / 5) * TAU + 0.31 - Math.PI / 2])
    for (let i = 0; i < 44; i++) { const a = i * 2.4, q = 0.27 + 0.1 * ((i * 37) % 10) / 10, x = Math.cos(a) * q * 1.9, z = Math.sin(a) * q * 0.86, h = 0.06 + ((i * 13) % 7) * 0.022; if (Math.abs(x) > 0.66 || Math.hypot(x, z) < 0.36 || (x > 0.38 && Math.abs(z) < 0.2)) continue; s.box(i % 3 ? '#f2cf5a' : '#d9a636', x, 0.12, z, 0.05, h, 0.045, a); for (let f = 0; f < 3; f++) s.box(L, x, 0.135 + f * h * 0.3, z, 0.052, h * 0.09, 0.047, a) }
  },
}

const FLOATS = new Set(['tequila', 'impeldown'])
export function buildLandmarks(p: Place, shape: Shape, unit: number, sea = 0): { near: Sculpt; far: Sculpt; stamps: Stamp[]; water: Waters } {
  const far = new Sculpt(), near = new Sculpt()
  const water = new Waters()
  BUILD[p.id]?.(far, (x, z) => shape.h(x, z), rng(p.id), water, shape)
  river(water, p, shape)
  const stamps: Stamp[] = (KEEP[p.id] ?? []).map(([x, z, r]) => [x, z, r * 1.25, 0.5])
  towns(near, p, shape, unit, stamps)
  if (!far.empty || !near.empty || p.biome !== 'navire') { harbour(near, p, shape, unit, sea); if (!FLOATS.has(p.id) && p.biome !== 'navire' && p.biome !== 'elephant') rocks(near, p, shape, unit, sea) }
  return { near, far, stamps, water }
}
