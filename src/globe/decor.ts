import * as THREE from 'three'
import { CREWS, PLACES, type Biome } from '../data/index.ts'
import { carve } from './canals.ts'
import { HOLY, holyHeight, holyWidth } from './holyland.ts'
import { DEG, R, clamp, fbm, lerp, rng, smooth } from './math.ts'
import { ground, orient, raw, type Raw } from './model.ts'
import { laneOf, routeOf, savedRoutes, type SavedRoute } from './routes.ts'
import { shapeOf } from './shapes.ts'

/**
 * Calcul de Red Line, des îlots et des routes, sans rien afficher : plus d'une seconde de travail,
 * confiée à l'arrière-plan (`decormason.ts`) pour que l'accueil réponde tout de suite. `terrain.ts` met en scène.
 */
export interface RedLineModel { soil: Raw; /** Découpage pour la vue lointaine. */ rough: Uint32Array }
export interface IsletModel { soil: Raw; coarse: Uint32Array; /** Une matrice de 16 nombres par îlot. */ matrix: Float32Array }
export interface Decor { red: RedLineModel; islets: IsletModel[]; routes: SavedRoute[] }

const KINDS: Biome[] = ['plaine', 'jungle', 'roche', 'plaine', 'neige']
export const isletShape = (i: number) => shapeOf({ id: 'ilot' + i, biome: KINDS[i % 5] })

function modelIslets(): IsletModel[] {
  const rand = rng('ilots'), grounds = Array.from({ length: 10 }, (_, i) => ground(isletShape(i), 15, 48, 0.005))
  const routes = CREWS.flatMap((c, i) => c.steps.slice(1).map((to, k) => routeOf(c.steps[k].place, to.place, laneOf(i))))
  const spots: [number, number][][] = grounds.map(() => [])
  for (let i = 0; i < 520; i++) {
    const lon = rand() * 360 - 180, lat = Math.asin(rand() * 1.8 - 0.9) / DEG
    const red = Math.min(Math.abs(lon), 180 - Math.abs(lon)) * Math.cos(lat * DEG)
    if (red < 5 || (Math.abs(lat) > 8.5 && Math.abs(lat) < 16)) continue
    if (PLACES.some((p) => Math.hypot((p.lon - lon) * Math.cos(lat * DEG), p.lat - lat) < p.size * 1.6 + 1)) continue
    if (routes.some((r) => r.some((p) => Math.hypot((p.lon - lon) * Math.cos(lat * DEG), p.lat - lat) < 1.5))) continue // la voie est libre pour les navires
    spots[Math.abs(lat) > 45 ? 4 + 5 * (i % 2) : i % 10 === 4 || i % 10 === 9 ? 1 : i % 10].push([lon, lat])
  }
  const o = new THREE.Object3D()
  return grounds.map(({ fine, coarse }, i) => {
    const matrix = new Float32Array(spots[i].length * 16)
    spots[i].forEach(([lon, lat], j) => { orient(o, lon, lat, 0); o.rotateY(rand() * 6.3); o.scale.setScalar(0.05 + rand() * 0.1); o.updateMatrix(); o.matrix.toArray(matrix, j * 16) })
    return { soil: raw(fine), coarse: Uint32Array.from(coarse.index!.array), matrix }
  })
}

function modelRedLine(): RedLineModel {
  const HALF = 850, CITY = 420, N = 2160, W = 116, half = 2.9, pos: number[] = [], hs: number[] = [], paint: number[] = [], idx: number[] = [], v = new THREE.Vector3(), nrm = new THREE.Vector3()
  const zone = 20 * DEG, turn = Math.PI * 2
  /** Bruit le long de l'anneau, raccordé en douceur là où l'anneau se referme. */
  const ring = (t: number, u: number, f: number, k: number) => {
    const n = (x: number) => fbm(x * f + 200, u * k + f * 3)
    const w = smooth(turn - zone - 0.12, turn - zone, t)
    return w ? n(t) * (1 - w) + n(t - turn) * w : n(t)
  }
  const H = (t: number, u: number) => {
    const cs = Math.cos(t), sn = Math.sin(t), lat = Math.asin(sn) / DEG
    const wild = 0.72 + 0.32 * ring(t, Math.sign(u), 11, 1.7) + (ring(t, Math.sign(u), 38, 2.3) - 0.5) * 0.1
    const z = -(lat - HOLY.lat) * DEG * R, x = -u * half * DEG * R // repère de Marie-Joie
    const width = cs > 0 ? lerp(0.95 + (wild - 0.88) * 0.25, wild, smooth(13, 21, Math.abs(lat))) : holyWidth(z, wild, u < 0 ? 5 : 70)
    const cliff = smooth(0, 0.13, width - Math.abs(u))
    let h = cliff * (0.36 + 0.24 * ring(t, u, 18, 1.6) + 0.13 * ring(t, u, 48, 3.4))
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
    const t = row(i), u = (j / W) * 2 - 1, x = u * half * DEG, h = H(t, u)
    v.set(Math.sin(x), Math.sin(t) * Math.cos(x), Math.cos(t) * Math.cos(x)).multiplyScalar(R + h)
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

export const modelDecor = (): Decor => ({ red: modelRedLine(), islets: modelIslets(), routes: savedRoutes() })
