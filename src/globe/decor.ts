import * as THREE from 'three'
import { CREWS, PLACES, type Biome } from '../data/index.ts'
import type { TreeKind } from './flora.ts'
import { carve } from './canals.ts'
import { HOLY, holyHeight, holyWidth } from './holyland.ts'
import { HALF_RED, bend as curl, redCoast, toRing } from './redcoast.ts'
import { LANDS, flatten, landShape, type Land } from './lands.ts'
import { DEG, R, clamp, fbm, lerp, lonDelta, rng, smooth } from './math.ts'
import { slim } from './weld.ts'
import { ground, orient, raw, type Index, type Raw } from './model.ts'
import { laneOf, routeOf, savedRoutes, type SavedRoute } from './routes.ts'
import { shapeOf, type Shape } from './shapes.ts'

/**
 * Calcul de Red Line, des îlots et des routes, sans rien afficher : plus d'une seconde de travail,
 * confiée à l'arrière-plan (`decormason.ts`) pour que l'accueil réponde tout de suite. `terrain.ts` met en scène.
 */
export interface RedLineModel { soil: Raw; /** Découpage pour la vue lointaine. */ rough: Uint32Array }
export interface IsletModel { soil: Raw; coarse: Index; /** Une matrice de 16 nombres par îlot. */ matrix: Float32Array }
/** Une grande terre : son sol, et un découpage léger pour la vue lointaine. */
export interface LandModel { soil: Raw; coarse: Index; /** Eau turquoise des côtes. */ shallow: Raw; trees: { kind: TreeKind; matrix: Float32Array; color: Float32Array } | null }
export interface Decor { red: RedLineModel; islets: IsletModel[]; lands: LandModel[]; routes: SavedRoute[] }

const KINDS: Biome[] = ['plaine', 'jungle', 'roche', 'plaine', 'neige']
export const isletShape = (i: number) => shapeOf({ id: 'ilot' + i, biome: KINDS[i % 5] })

type Coast = ReturnType<typeof redCoast>
function modelIslets(coast: Coast): IsletModel[] {
  const rand = rng('ilots'), grounds = Array.from({ length: 10 }, (_, i) => ground(isletShape(i), 15, 48, 0.005))
  const routes = CREWS.flatMap((c, i) => c.steps.slice(1).map((to, k) => routeOf(c.steps[k].place, to.place, laneOf(i))))
  const spots: [number, number, number][][] = grounds.map(() => [])
  for (let i = 0; i < 1100; i++) {
    const lon = rand() * 360 - 180, lat = Math.asin(rand() * 1.8 - 0.9) / DEG
    const big = Math.abs(lat) > 16 ? rand() ** 5 * 0.24 : 0, size = 0.05 + rand() * 0.1 + big, wide = size / DEG / R // quelques-uns forment de vraies îles
    const red = Math.min(Math.abs(lon), 180 - Math.abs(lon)) * Math.cos(lat * DEG)
    const [t, x] = toRing(lon, lat)
    if (Math.abs(x) < coast(t, x) + 3 + wide || red < 5 + wide || (Math.abs(lat) > 8.5 && Math.abs(lat) < 16)) continue
    if (PLACES.some((p) => Math.hypot((p.lon - lon) * Math.cos(lat * DEG), p.lat - lat) < p.size * 1.6 + 0.4 + wide)) continue
    if (LANDS.some((l) => Math.hypot(lonDelta(l.lon, lon) * Math.cos(lat * DEG), l.lat - lat) < l.size * 0.9 + wide)) continue
    if (routes.some((r) => r.some((p) => Math.hypot((p.lon - lon) * Math.cos(lat * DEG), p.lat - lat) < 0.9 + wide))) continue // la voie est libre pour les navires
    spots[Math.abs(lat) > 45 ? 4 + 5 * (i % 2) : i % 10 === 4 || i % 10 === 9 ? 1 : i % 10].push([lon, lat, size])
  }
  const o = new THREE.Object3D()
  return grounds.map(({ fine, coarse }, i) => {
    const matrix = new Float32Array(spots[i].length * 16)
    spots[i].forEach(([lon, lat, size], j) => { orient(o, lon, lat, 0); o.rotateY(rand() * 6.3); o.scale.setScalar(size); o.updateMatrix(); o.matrix.toArray(matrix, j * 16) })
    return { soil: raw(fine), coarse: slim(Uint32Array.from(coarse.index!.array), coarse.attributes.position.count), matrix }
  })
}

/** Hauts-fonds : ils suivent chaque golfe et chaque île détachée. */
function lagoon(shore: (x: number, z: number) => number, r: number, bend: number, small: boolean): Raw {
  const rings = small ? 40 : 60, segs = small ? 120 : 200, width = 0.085 / r + 0.06, pos: number[] = [], d: number[] = [], idx: number[] = []
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= segs; j++) {
    const a = (j / segs) * Math.PI * 2, q = (i / rings) * 1.12, x = Math.cos(a) * q, z = Math.sin(a) * q
    pos.push(x, 0.0035 / r - q * q * bend, z); d.push(clamp(-shore(x, z) / width, -1, 1))
    if (i < rings && j < segs) {
      const k = i * (segs + 1) + j
      idx.push(k, k + 1, k + segs + 2, k, k + segs + 2, k + segs + 1)
    }
  }
  const keep = idx.flatMap((_, n) => (n % 3 ? [] : [idx.slice(n, n + 3)])).filter((f) => f.some((k) => d[k] > -0.3) && f.some((k) => d[k] < 1)).flat()
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(d, 1)); g.setIndex(keep)
  return raw(g)
}

const WOOD: Partial<Record<Biome, [TreeKind, string[]]>> = {
  plaine: ['feuillu', ['#4f9a3c', '#3f8a38', '#62a845']], jungle: ['feuillu', ['#2f7a35', '#276b30', '#3a8a3c']], neige: ['sapin', ['#8fb0a4', '#6f978a', '#a9c3ba']], desert: ['palmier', ['#5f9a45', '#4f8a3f']],
}
/** Forêts des grandes terres : des massifs et des clairières, jamais sur les pentes raides. */
function woods(l: Land, shape: Shape, r: number, bend: number, flat: number): LandModel['trees'] {
  const of = WOOD[l.biome]
  if (!of) return null
  const rand = rng('bois' + l.lon), o = new THREE.Object3D(), c = new THREE.Color(), matrix: number[] = [], color: number[] = [], most = Math.min(1500, l.size * 130) * (l.biome === 'desert' ? 0.15 : 1)
  for (let n = 0; n < most * 9 && matrix.length < most * 16; n++) {
    const a = rand() * Math.PI * 2, q = Math.sqrt(rand()), x = Math.cos(a) * q, z = Math.sin(a) * q, h = shape.h(x, z)
    if (h < 0.04 || fbm(x * 6 + 9, z * 6) < 0.5 || Math.abs(shape.h(x + 0.02, z) - h) + Math.abs(shape.h(x, z + 0.02) - h) > 0.03) continue
    const size = (0.02 + rand() * 0.014) / r
    o.position.set(x, h * flat - q * q * bend - 0.001 / r, z); o.rotation.y = rand() * 6.3; o.scale.setScalar(size); o.updateMatrix()
    matrix.push(...o.matrix.elements); color.push(...c.set(of[1][Math.floor(rand() * of[1].length)]).multiplyScalar(0.9 + rand() * 0.25).toArray())
  }
  return { kind: of[0], matrix: Float32Array.from(matrix), color: Float32Array.from(color) }
}

const modelLands = (small: boolean): LandModel[] => LANDS.map((l, i) => {
  const r = l.size * DEG * R, bend = r / (2 * R), flat = flatten(l), shape = landShape(l, i), { fine, coarse } = ground(shape, small ? 42 : 84, small ? 132 : 264, bend / flat)
  return { soil: raw(fine), coarse: slim(Uint32Array.from(coarse.index!.array), coarse.attributes.position.count), shallow: lagoon(shape.shore, r, bend, small), trees: woods(l, shape, r, bend, flat) }
})

function modelRedLine(coast: Coast): RedLineModel {
  const HALF = 850, CITY = 420, N = 2160, W = 116, half = HALF_RED, pos: number[] = [], hs: number[] = [], paint: number[] = [], idx: number[] = [], v = new THREE.Vector3(), nrm = new THREE.Vector3()
  const zone = 20 * DEG, turn = Math.PI * 2
  /** Bruit le long de l'anneau, raccordé en douceur là où l'anneau se referme. */
  const ring = (t: number, u: number, f: number, k: number) => {
    const n = (x: number) => fbm(x * f + 200, u * k + f * 3)
    const w = smooth(turn - zone - 0.12, turn - zone, t)
    return w ? n(t) * (1 - w) + n(t - turn) * w : n(t)
  }
  const H = (t: number, u: number, wide: number) => {
    const cs = Math.cos(t), sn = Math.sin(t), lat = Math.asin(sn) / DEG
    const wild = 0.72 + 0.32 * ring(t, Math.sign(u), 11, 1.7) + (ring(t, Math.sign(u), 38, 2.3) - 0.5) * 0.1
    const z = -(lat - HOLY.lat) * DEG * R, x = -u * half * DEG * R // repère de Marie-Joie
    const width = cs > 0 ? lerp(0.95 + (wild - 0.88) * 0.25, wild, smooth(13, 21, Math.abs(lat))) : holyWidth(z, wild, u < 0 ? 5 : 70)
    const cliff = smooth(0, 0.13 / wide, width - Math.abs(u))
    let h = cliff * (0.36 + 0.24 * ring(t, u * wide, 18, 1.6) + (wide === 1 ? 0.13 : 0.1) * ring(t, u * wide, 48, 3.4))
    if (wide !== 1) { // loin des passages : chaînes de montagnes, vallées et plateaux
      const a = u * wide, crest = 1 - Math.abs(ring(t, a, 10, 1.3) - 0.5) * 2, inland = smooth(0.05 / wide, 0.5, width - Math.abs(u)), much = smooth(0, 0.25, Math.abs(wide - 1))
      h += much * cliff * inland * (crest ** 3 * 0.34 - 0.16 * smooth(0.5, 0.68, ring(t, a + 7, 9, 1.1)))
    }
    if (cs > 0) h = carve((u * half) / cs, lat, h, cliff) // Reverse Mountain et ses canaux
    if (cs < 0) h = holyHeight(x, z, h, Math.abs(u), width)
    return h - 0.03
  }
  // La moitié des rangées est réservée aux 20° de part et d'autre de Reverse Mountain, où passent les canaux
  // et un cinquième à Marie-Joie, dont la falaise se voit de tout près
  const c0 = Math.PI - 12 * DEG, c1 = Math.PI + 6 * DEG, rest = N - HALF - CITY, before = Math.round((rest * (c0 - zone)) / (turn - 2 * zone - (c1 - c0)))
  const row = (i: number) => {
    if (i <= HALF) return -zone + (i / HALF) * 2 * zone
    const k = i - HALF
    return k <= before ? lerp(zone, c0, k / before) : k <= before + CITY ? lerp(c0, c1, (k - before) / CITY) : lerp(c1, turn - zone, (k - before - CITY) / (rest - before))
  }
  for (let i = 0; i <= N; i++) for (let j = 0; j <= W; j++) {
    const t = row(i), u = (j / W) * 2 - 1, wide = coast(t, u) / half, x = u * wide * half * DEG, h = H(t, u, wide)
    const s = t + curl(t, x / DEG)
    v.set(Math.sin(x), Math.sin(s) * Math.cos(x), Math.cos(s) * Math.cos(x)).multiplyScalar(R + h)
    pos.push(v.x, v.y, v.z); hs.push(h, 0, 0)
    paint.push(0.16, 0.05, 0.05, 0)
    if (i < N && j < W) { const a = i * (W + 1) + j, b = a + W + 1; idx.push(a, a + 1, b, a + 1, b + 1, b) }
  }
  // Creux assombris une fois pour toutes : les ombres portées glissaient et scintillaient sur une si grande falaise
  const at = (i: number, j: number) => hs[(clamp(i, 0, N) * (W + 1) + clamp(j, 0, W)) * 3]
  for (let i = 0; i <= N; i++) for (let j = 4; j <= W - 4; j++) {
    const mean = (at(i - 6, j) + at(i + 6, j) + at(i, j - 7) + at(i, j + 7) + at(i, j - 13) + at(i, j + 13)) / 6
    paint[(i * (W + 1) + j) * 4 + 3] = clamp((mean - at(i, j)) * 2.6, 0, 0.62)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const n = geo.getAttribute('normal')
  for (let i = 0; i < n.count; i++) hs[i * 3 + 1] = 1 - nrm.fromBufferAttribute(n, i).dot(v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).normalize())
  geo.setAttribute('aHS', new THREE.Float32BufferAttribute(hs, 3))
  geo.setAttribute('aPaint', new THREE.Float32BufferAttribute(paint, 4))
  // De loin, une rangée sur trois et une colonne sur deux suffisent, sauf autour de Reverse Mountain et de ses canaux
  const rough: number[] = []
  for (let i = 0; i < N; ) { const di = i < HALF ? 1 : Math.min(3, N - i), dj = 2; for (let j = 0; j < W; j += dj) { const a = i * (W + 1) + j, b = a + di * (W + 1); rough.push(a, a + dj, b, a + dj, b + dj, b) } i += di }
  return { soil: raw(geo), rough: Uint32Array.from(rough) }
}

export function modelDecor(small = false): Decor {
  CREWS.forEach((c, i) => c.steps.slice(1).forEach((to, k) => routeOf(c.steps[k].place, to.place, laneOf(i))))
  const routes = savedRoutes(), coast = redCoast(routes)
  return { red: modelRedLine(coast), islets: modelIslets(coast), lands: modelLands(small), routes }
}
