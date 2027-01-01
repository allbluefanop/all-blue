import * as THREE from 'three'
import type { Place } from '../data/types.ts'
import type { Stamp } from './decal.ts'
import type { TreeKind } from './flora.ts'
import { bluffs, busy, layoutOf, terraces } from './layout.ts'
import { buildLandmarks, floraOf, paved } from './landmarks.ts'
import { DEG, R, clamp, fbm, rng, toVec } from './math.ts'
import { lite } from './lite.ts'
import { only, slim, weld } from './weld.ts'
import { Sculpt } from './sculpt.ts'
import { shapeOf, type Shape } from './shapes.ts'

/**
 * Calcul complet d'une île, sans rien afficher : tourne en arrière-plan (`mason.ts`) pour ne jamais figer la page.
 * `terrain.ts` met ensuite le résultat en scène.
 */

/** Hauteur de la nappe turquoise au-dessus de l'océan : juste assez pour ne pas scintiller. */
const SEA = 0.0035

export const SKY = 0.75
/** Profondeur de l'Île des Hommes-Poissons, visible par une ouverture dans la mer. */
export const SEABED = -0.42
/** Hauteur à laquelle un trajet passe au-dessus d'un lieu. */
export function placeAltitude(p: Place): number {
  if (p.id === 'reverse') return 0.98
  if (p.id === 'marygeoise') return 0.8
  if (p.id === 'gyojin') return SEABED
  return p.level?.kind === 'ciel' ? SKY : 0.03
}
export function orient(obj: THREE.Object3D, lon: number, lat: number, alt: number) {
  toVec(lon, lat, alt, obj.position)
  obj.rotation.set(-lat * DEG, lon * DEG, 0, 'YXZ')
  obj.rotateX(Math.PI / 2)
}

/** Maillage du sol en rayons d'île ; `coarse` est un second découpage pour la vue lointaine. */
export function ground(shape: Shape, rings: number, segs: number, bend: number) {
  const pos: number[] = [0, shape.h(0, 0), 0], paint: number[] = [], hs: number[] = [], heights = [shape.h(0, 0)], c = new THREE.Color()
  const coast = Array.from({ length: segs }, (_, j) => shape.coast((j / segs) * Math.PI * 2 - Math.PI))
  const put = (x: number, z: number, h: number) => { const k = shape.paint?.(x, z, h); if (k) { c.set(k[0]); paint.push(c.r, c.g, c.b, k[1]) } else paint.push(0, 0, 0, 0) }
  put(0, 0, heights[0])
  for (let i = 1; i <= rings; i++) for (let j = 0; j < segs; j++) {
    const a = (j / segs) * Math.PI * 2 - Math.PI, q = (i / rings) * coast[j] * 1.07, x = Math.cos(a) * q, z = Math.sin(a) * q, h = shape.h(x, z)
    heights.push(h)
    pos.push(x, h - (x * x + z * z) * bend, z)
    put(x, z, h)
  }
  const mesh = (di: number, dj: number) => {
    const id = (i: number, j: number) => (i === 0 ? 0 : 1 + (Math.min(i, rings) - 1) * segs + (j % segs)), out: number[] = []
    for (let i = 0; i < rings; i += di) for (let j = 0; j < segs; j += dj) {
      const a = id(i, j), b = id(i, j + dj), d = id(i + di, j), e = id(i + di, j + dj)
      if (i) out.push(a, b, e)
      out.push(a, e, d)
    }
    return out
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(mesh(1, 1))
  g.computeVertexNormals()
  const n = g.getAttribute('normal')
  // Creux assombris : pied des falaises, ravines, rues encaissées
  const at = (i: number, j: number) => (i <= 0 ? heights[0] : heights[1 + (Math.min(i, rings) - 1) * segs + ((j + segs) % segs)])
  heights.forEach((h, k) => {
    const i = k ? 1 + Math.floor((k - 1) / segs) : 0, j = k ? (k - 1) % segs : 0, w = Math.max(2, Math.round((segs * 0.035) / Math.max(0.12, (i / rings) * 6.3)))
    const mean = k ? (at(i - 3, j) + at(i + 3, j) + at(i, j - w) + at(i, j + w) + at(i - 6, j) + at(i, j - 2 * w) + at(i, j + 2 * w)) / 7 : h
    hs.push(h, 1 - n.getY(k), clamp((mean - Math.max(0, h)) * 13, 0, 0.85))
  })
  g.setAttribute('aHS', new THREE.Float32BufferAttribute(hs, 3))
  // Peinture et normales sur 16 bits : moitié moins de mémoire, sans différence visible
  g.setAttribute('aPaint', new THREE.BufferAttribute(Uint16Array.from(paint, (v) => Math.round(clamp(v, 0, 1) * 65535)), 4, true))
  g.setAttribute('normal', new THREE.BufferAttribute(Int16Array.from(n.array, (v) => Math.round(v * 32767)), 3, true))
  const coarse = new THREE.BufferGeometry()
  for (const k of ['position', 'normal', 'aPaint', 'aHS']) coarse.setAttribute(k, g.getAttribute(k))
  coarse.setIndex(mesh(3, 3))
  return { fine: g, coarse, middle: rings % 2 || segs % 2 ? null : slim(Uint32Array.from(mesh(2, 2)), heights.length) }
}

function shallows(shape: Shape, r: number) {
  const segs = 360, rings = 8, pos: number[] = [], d: number[] = [], idx: number[] = [], bend = r / (2 * R)
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= segs; j++) {
    const a = (j / segs) * Math.PI * 2 - Math.PI, t = (i - 1) / (rings - 1), q = shape.coast(a) + (i ? t * 0.5 : -0.09), x = Math.cos(a) * q, z = Math.sin(a) * q
    pos.push(x, SEA / r - (x * x + z * z) * bend, z)
    d.push(i ? t : -0.18)
    if (i < rings && j < segs) { const k = i * (segs + 1) + j; idx.push(k, k + 1, k + segs + 2, k, k + segs + 2, k + segs + 1) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('aD', new THREE.Float32BufferAttribute(d, 1))
  g.setIndex(idx)
  return g
}

export type Index = Uint32Array | Uint16Array
/** Géométrie réduite à ses tableaux, pour passer d'un fil d'exécution à l'autre sans copie. */
export interface Raw { at: Record<string, { array: Float32Array | Int8Array | Int16Array | Uint16Array; size: number; norm: boolean }>; index?: Index }
export interface Model {
  soil?: Raw; coarse?: Index; /** Sol à mi-distance. */ middle?: Index; far?: Raw; /** Bâtiments vus de loin : moins de triangles, mêmes sommets. */ plain?: Index; /** Pareil pour la couronne de nuages. */ haze?: Index; near?: Raw; water?: Raw; shallow?: Raw; cloud?: Raw
  trees: { kind: TreeKind; matrix: Float32Array; color: Float32Array; low: boolean }[]
  stamps: Stamp[]
}
export const raw = (g: THREE.BufferGeometry): Raw => ({
  at: Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, { array: a.array as Float32Array, size: a.itemSize, norm: a.normalized }])),
  index: g.index ? slim(Uint32Array.from(g.index.array), g.attributes.position.count) : undefined,
})
/** Tous les tableaux d'un modèle : ce que l'arrière-plan cède à la page. */
export const buffersOf = (m: Model) => [...new Set([m.soil, m.far, m.near, m.water, m.shallow, m.cloud].flatMap((r) => (r ? [...Object.values(r.at).map((a) => a.array.buffer), ...(r.index ? [r.index.buffer] : [])] : [])).concat(m.coarse ? [m.coarse.buffer] : [], m.middle ? [m.middle.buffer] : [], m.plain ? [m.plain.buffer] : [], m.haze ? [m.haze.buffer] : [], m.trees.flatMap((t) => [t.matrix.buffer, t.color.buffer])))] as ArrayBuffer[]

/** Cadre commun au calcul et à la mise en scène. */
export function frameOf(p: Place) {
  const r = p.size * DEG * R
  return { r, sky: p.level?.kind === 'ciel', shape: bluffs(p, terraces(p, paved(p, shapeOf(p)))), unit: clamp(0.3 / r, 0.7, 1.5), floating: p.biome === 'navire' || p.biome === 'elephant' || p.id === 'tequila' || p.id === 'impeldown' }
}

/** Finesse d'un modèle : `phone` allège le sol, `far` ne garde que ce qui se voit de loin. */
export type Grade = 'full' | 'phone' | 'far'
export function modelIsland(p: Place, grade: Grade = 'full'): Model {
  const { r, sky, shape, unit, floating } = frameOf(p), rand = rng(p.id), bend = sky ? 0 : r / (2 * R), out: Model = { trees: [], stamps: [] }, { trees } = out
  if (!floating) {
    const big = p.size > 1.8 || p.id === 'enies', [rings, segs] = { full: big ? [120, 312] : [92, 240], phone: big ? [84, 216] : [60, 168], far: big ? [40, 104] : [30, 80] }[grade], lod = ground(shape, rings, segs, bend)
    out.soil = raw(lod.fine); out.coarse = slim(Uint32Array.from(lod.coarse.index!.array), lod.fine.attributes.position.count); out.middle = lod.middle!
  }
  const marks = buildLandmarks(p, floating ? { ...shape, h: () => 0 } : shape, unit, SEA / r), taken = busy(p, layoutOf(p, shape, unit))
  out.stamps = marks.stamps
  if (!sky && p.id !== 'gyojin') { marks.far.bend(bend); marks.near.bend(bend) }
  if (!marks.water.empty) out.water = raw(marks.water.geometry(p.id === 'gyojin' ? 0 : bend))
  if (!marks.far.empty) { const far = raw(marks.far.geometry()), w = weld(far, lite(far.at, 0.018 / r, true)); out.far = w.soil; out.plain = w.lists[0] }
  if (grade === 'far') { if (out.far) out.far = only(out.far, out.plain!); out.plain = out.coarse = out.middle = undefined }
  else if (!marks.near.empty) out.near = weld(raw(marks.near.geometry())).soil

  if (!floating && grade !== 'far') for (const grove of floraOf(p)) {
    const ground = grove.cover, kinds: TreeKind[] = grove.kind === 'feuillu' ? ['feuillu', 'feuillu', 'haut'] : [grove.kind], spots: [number, number, number, number][] = []
    for (let i = 0; i < grove.count * 12 && spots.length < grove.count * (ground ? 1 : 1.9); i++) {
      const a = rand() * Math.PI * 2, q = Math.sqrt(rand()), x = Math.cos(a) * q, z = Math.sin(a) * q, h = shape.h(x, z)
      if (h < (grove.kind === 'roc' ? 0.012 : 0.035) || Math.abs(shape.h(x + 0.02, z) - h) + Math.abs(shape.h(x, z + 0.02) - h) > (grove.kind === 'roc' ? 0.05 : 0.034) || grove.ok?.(x, z, h) === false) continue
      const paint = shape.paint?.(x, z, h)
      if ((paint && paint[1] > 0.95) || taken(x, z)) continue
      const wood = fbm(x * 5 + 9, z * 5) // des bosquets et des clairières plutôt qu'un semis régulier
      if (ground ? wood > 0.6 : wood < 0.46) continue
      spots.push([x, h - (x * x + z * z) * bend, z, grove.size * unit * (0.6 + rand() * 0.65)])
      if (!ground) marks.stamps.push([x, z, spots.at(-1)![3] * 0.5, 0.5])
    }
    const o = new THREE.Object3D(), c = new THREE.Color()
    kinds.forEach((kind, k) => {
      const mine = spots.filter((_, i) => i % kinds.length === k)
      if (!mine.length) return
      const matrix = new Float32Array(mine.length * 16), color = new Float32Array(mine.length * 3)
      mine.forEach(([x, y, z, size], i) => {
        o.position.set(x, y - 0.003, z); o.rotation.set((rand() - 0.5) * 0.12, rand() * 6.3, (rand() - 0.5) * 0.12); o.scale.set(size, size * (0.88 + rand() * 0.3), size); o.updateMatrix()
        o.matrix.toArray(matrix, i * 16); c.set(grove.colors[Math.floor(rand() * grove.colors.length)]).multiplyScalar(0.92 + rand() * 0.24).toArray(color, i * 3)
      })
      trees.push({ kind, matrix, color, low: !!ground })
    })
  }

  if (sky) {
    const s = new Sculpt(), wisps: Record<string, [n: number, reach: number, y: number]> = { weatheria: [80, 0.8, -0.08], merveille: [26, 0.95, -0.36] }, thin = wisps[p.id]
    // Certaines îles volent sans mer de nuages : ballons, bulle ou pouvoir de Shiki les portent
    if (p.id === 'balloon') for (let i = 0; i < 150; i++) { // un bourrelet de nuages entre la ville et les ballons
      const rim = i < 96, a = rim ? (i / 48) * Math.PI * 2 + rand() * 0.1 : i * 2.4, e = shape.coast(a), q = rim ? e * (i < 48 ? 1.02 : 0.96) + rand() * 0.06 : e * 0.9 * Math.sqrt((i - 96) / 54)
      s.puff('#ffffff', Math.cos(a) * q, (rim ? (i < 48 ? -0.035 : -0.09) : -0.16) - rand() * 0.035, Math.sin(a) * q, 0.062 + rand() * 0.045, 0.7, 0.5, 0.88)
    }
    else if (thin) for (let i = 0; i < thin[0]; i++) { const a = i * 2.4, q = thin[1] * Math.sqrt((i + 0.5) / thin[0]) * shape.coast(a) * 1.15; s.puff('#ffffff', Math.cos(a) * q, thin[2] - rand() * 0.08, Math.sin(a) * q, 0.09 + rand() * 0.08, 0.6, 0.5, 0.88) }
    else for (let i = 0; i < 170; i++) { // couronne de nuages, gros en bas et floconneux au bord
      const a = i * 2.4, k = rand(), q = i < 60 ? 0.82 + k * 0.34 : 0.35 + k * 0.62
      s.puff('#ffffff', Math.cos(a) * q, -0.07 - rand() * 0.1 - (i < 60 ? 0 : 0.06), Math.sin(a) * q, 0.1 + rand() * 0.11 + (i < 60 ? 0 : 0.08), 0.7, 0.5, 0.86)
      if (i < 60) for (let j = 0; j < 3; j++) { const b = a + (rand() - 0.5) * 0.24, m = q + (rand() - 0.35) * 0.16; s.puff('#ffffff', Math.cos(b) * m, -0.02 - rand() * 0.07, Math.sin(b) * m, 0.045 + rand() * 0.04, 0.75, 0.5, 0.9) }
    }
    const cloud = raw(s.geometry()), w = weld(cloud, lite(cloud.at, 0.03 / r, false)); out.cloud = w.soil; out.haze = w.lists[0]
    if (grade === 'far') { out.cloud = only(out.cloud, out.haze); out.haze = undefined }
  } else if (!floating && p.id !== 'gyojin') out.shallow = raw(shallows(shape, r))
  return out
}
