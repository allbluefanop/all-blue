import * as THREE from 'three'
import type { Biome, Place } from '../data/types.ts'
import { paintDecal } from './decal.ts'
import { plainTree, treeGeometry } from './flora.ts'
import { layoutOf } from './layout.ts'
import { carve, createCanals } from './canals.ts'
import { createLife } from './life.ts'
import { bubbleMaterial, cloudMaterial, glassMaterial, paintMaterial, shallowMaterial, terrainMaterial } from './materials.ts'
import { DEG, R, clamp, fbm, lerp, rng, smooth, toVec } from './math.ts'
import { HOLY, createHolyLand, holyHeight, holyWidth } from './holyland.ts'
import { frameOf, ground, modelIsland, type Model, type Raw } from './model.ts'
import { riverMaterial } from './water.ts'
import { shapeOf } from './shapes.ts'

const SKY = 0.75
/** Profondeur de l'Île des Hommes-Poissons, visible par une ouverture dans la mer. */
const SEABED = -0.42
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

export interface Island { group: THREE.Group; detail(distance: number): void; update(time: number, limit: number): void }

const solid = (m: Raw, index = m.index) => {
  const g = new THREE.BufferGeometry()
  for (const [k, a] of Object.entries(m.at)) g.setAttribute(k, new THREE.BufferAttribute(a.array, a.size, a.norm))
  if (index) g.setIndex(new THREE.BufferAttribute(index, 1))
  return g
}

/** Met en scène une île déjà calculée. */
export function createIsland(p: Place, model: Model = modelIsland(p)): Island {
  const group = new THREE.Group(), { r, sky, shape, unit } = frameOf(p), rand = rng(p.id + ' bulles')
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D = group) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; to.add(o); return o }
  const near = new THREE.Group()
  group.add(near)
  /** Les mêmes sommets avec moins de triangles. */
  const thin = (g: THREE.BufferGeometry, index: Uint32Array) => { const o = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) o.setAttribute(k, g.getAttribute(k)); return o.setIndex(new THREE.BufferAttribute(index, 1)) }
  const fine = model.soil && solid(model.soil), middle = fine && thin(fine, model.middle!), coarse = fine && thin(fine, model.coarse!)
  const soil = coarse ? mesh(coarse, terrainMaterial(shape.look)) : null
  if (model.water) mesh(solid(model.water), riverMaterial).castShadow = false
  /** Maillages à deux finesses : [objet, de près, de loin]. */
  const swaps: [THREE.Mesh, THREE.BufferGeometry, THREE.BufferGeometry][] = []
  const both = (m: Raw, index: Uint32Array, mat: THREE.Material) => {
    const full = solid(m), plain = thin(full, index)
    swaps.push([mesh(plain, mat), full, plain])
  }
  if (model.far) both(model.far, model.plain!, paintMaterial)
  if (model.near) mesh(solid(model.near), paintMaterial, near)
  const woods: [THREE.InstancedMesh, THREE.BufferGeometry, THREE.BufferGeometry][] = []
  for (const t of model.trees) {
    const m = new THREE.InstancedMesh(treeGeometry(t.kind), paintMaterial, t.matrix.length / 16)
    m.instanceMatrix = new THREE.InstancedBufferAttribute(t.matrix, 16); m.instanceColor = new THREE.InstancedBufferAttribute(t.color, 3)
    m.castShadow = !t.low; m.receiveShadow = true
    near.add(m)
    woods.push([m, treeGeometry(t.kind), plainTree(t.kind)])
  }
  if (model.cloud) {
    both(model.cloud, model.haze!, cloudMaterial)
    if (p.id === 'skypiea') mesh(new THREE.CylinderGeometry(0.035, 0.1, SKY / r, 20, 1, true).translate(0, -SKY / r / 2, 0), glassMaterial).castShadow = false // Knock-Up Stream
  }
  if (model.shallow) { const w = mesh(solid(model.shallow), shallowMaterial); w.castShadow = false; w.renderOrder = 1 }
  if (p.id === 'gyojin') for (const k of [1.0, 1.1]) mesh(new THREE.SphereGeometry(k, 64, 40), bubbleMaterial).castShadow = false
  if (p.id === 'weatheria') { const b = mesh(new THREE.SphereGeometry(0.72, 64, 40), bubbleMaterial); b.castShadow = false; b.position.y = -0.78 } // la grande bulle qui la porte
  if (p.id === 'sabaody') for (let i = 0; i < 46; i++) { const b = mesh(new THREE.SphereGeometry(0.018 + rand() * 0.035, 16, 12), bubbleMaterial, near); b.castShadow = false; b.position.set((rand() - 0.5) * 1.5, 0.1 + rand() * 0.9, (rand() - 0.5) * 1.5) }

  let painted = false
  const life = createLife(p, shape, r)
  group.add(life.group)
  orient(group, p.lon, p.lat, sky ? SKY : p.id === 'gyojin' ? SEABED : 0)
  group.scale.setScalar(r)
  return { group, update: life.update, detail(d) {
    if (soil && d < 7 && !painted) { painted = true; (soil.material as THREE.Material).userData.decal.value = paintDecal(p, layoutOf(p, shape, unit), model.stamps, matchMedia('(pointer: coarse)').matches ? 1024 : p.size > 1.5 ? 2048 : 1024) }
    life.group.visible = d < 9; near.visible = d < 11; if (soil) soil.geometry = d < 6.5 ? fine! : d < 11 ? middle! : coarse!
    for (const [m, full, plain] of swaps) m.geometry = d < 11 ? full : plain
    for (const [m, full, plain] of woods) m.geometry = d < 5.2 ? full : plain } }
}

/** Décor qui se simplifie quand la caméra prend de la hauteur. */
export interface Layered { group: THREE.Object3D; detail(alt: number, away?: number, city?: number): void; update?(time: number): void }

/** Îlots anonymes qui peuplent les mers, sans rapport avec un lieu de l'histoire. */
export function createIslets(places: Place[], routes: { lon: number; lat: number }[][]): Layered {
  const g = new THREE.Group(), swaps: [THREE.InstancedMesh, THREE.BufferGeometry, THREE.BufferGeometry][] = [], rand = rng('ilots'), kinds: Biome[] = ['plaine', 'jungle', 'roche', 'plaine', 'neige']
  const models = Array.from({ length: 10 }, (_, i) => { const shape = shapeOf({ id: 'ilot' + i, biome: kinds[i % 5] }); return { ...ground(shape, 15, 48, 0.005), mat: terrainMaterial(shape.look, 0.7) } })
  const spots: [number, number][][] = models.map(() => [])
  for (let i = 0; i < 520; i++) {
    const lon = rand() * 360 - 180, lat = Math.asin(rand() * 1.8 - 0.9) / DEG
    const red = Math.min(Math.abs(lon), 180 - Math.abs(lon)) * Math.cos(lat * DEG)
    if (red < 5 || (Math.abs(lat) > 8.5 && Math.abs(lat) < 16)) continue
    if (places.some((p) => Math.hypot((p.lon - lon) * Math.cos(lat * DEG), p.lat - lat) < p.size * 1.6 + 1)) continue
    if (routes.some((r) => r.some((p) => Math.hypot((p.lon - lon) * Math.cos(lat * DEG), p.lat - lat) < 1.5))) continue // la voie est libre pour les navires
    spots[Math.abs(lat) > 45 ? 4 + 5 * (i % 2) : i % 10 === 4 || i % 10 === 9 ? 1 : i % 10].push([lon, lat])
  }
  const o = new THREE.Object3D()
  models.forEach(({ fine: geo, coarse, mat }, i) => {
    if (!spots[i].length) return
    const m = new THREE.InstancedMesh(geo, mat, spots[i].length)
    spots[i].forEach(([lon, lat], j) => { orient(o, lon, lat, 0); o.rotateY(rand() * 6.3); o.scale.setScalar(0.05 + rand() * 0.1); o.updateMatrix(); m.setMatrixAt(j, o.matrix) })
    m.frustumCulled = false
    m.receiveShadow = true
    g.add(m)
    swaps.push([m, geo, coarse])
  })
  return { group: g, detail(alt) { for (const [m, fine, coarse] of swaps) m.geometry = alt < 10 ? fine : coarse } }
}

/** Red Line : l'unique continent, un anneau qui passe par les pôles (longitudes 0 et 180). */
export function createRedLine(): Layered {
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
  const far = new THREE.BufferGeometry(), rough: number[] = []
  for (const k of Object.keys(geo.attributes)) far.setAttribute(k, geo.getAttribute(k))
  for (let i = 0; i < N; ) { const di = i < HALF ? 1 : Math.min(3, N - i), dj = 2; for (let j = 0; j < W; j += dj) { const a = i * (W + 1) + j, b = a + di * (W + 1); rough.push(a, a + dj, b, a + dj, b + dj, b) } i += di }
  far.setIndex(rough)
  const line = new THREE.Mesh(geo, terrainMaterial({ shore: '#7a3a2c', low: '#b9583c', high: '#a24a33', rock: '#9c412d', peak: '#d79a80', peakAt: 1.18, beach: 0.001 }, 1.6))
  const g = new THREE.Group()
  g.add(line, createCanals())

  const holy = createHolyLand()
  g.add(holy.group)
  return { group: g, update: holy.update, detail(alt, away = 0, city = 9) { line.geometry = alt < 12 && away < 7 ? geo : far; holy.detail(city) } }
}

/**
 * Lueur de l'arbre Ève. Elle reste toujours dans la scène du globe, hors de l'île : une lumière qui apparaît
 * ou disparaît fait recompiler tous les effets et fige la page.
 */
export function eveGlow(p: Place) {
  const spot = new THREE.Group(), glow = new THREE.PointLight('#ffeeb0', 1.1, 2.4, 1.2)
  glow.position.set(0, 0.9, -0.3)
  spot.add(glow)
  orient(spot, p.lon, p.lat, placeAltitude(p))
  spot.scale.setScalar(p.size * DEG * R)
  return spot
}
