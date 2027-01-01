import * as THREE from 'three'
import type { Place } from '../data/types.ts'
import { paintDecal } from './decal.ts'
import { plainTree, treeGeometry } from './flora.ts'
import { layoutOf } from './layout.ts'
import { createCanals } from './canals.ts'
import { createLife } from './life.ts'
import { bubbleMaterial, cloudMaterial, glassMaterial, paintMaterial, shallowMaterial, terrainMaterial } from './materials.ts'
import { DEG, R, clamp, rng } from './math.ts'
import { isletShape, type IsletModel, type LandModel, type RedLineModel } from './decor.ts'
import { LANDS, flatten, landShape } from './lands.ts'
import { createHolyLand } from './holyland.ts'
import { SEABED, SKY, frameOf, modelIsland, orient, placeAltitude, type Index, type Model, type Raw } from './model.ts'
import { PHONE, solid, thin } from './memory.ts'
import { riverMaterial } from './water.ts'

export interface Island { /** Version simple, pour la vue de loin (téléphones). */ far: boolean; dispose(): void; group: THREE.Group; detail(distance: number): void; update(time: number, limit: number): void }

let lastPaint = 0
/** Met en scène une île déjà calculée. */
export function createIsland(p: Place, model: Model = modelIsland(p), far = false): Island {
  const group = new THREE.Group(), { r, sky, shape, unit } = frameOf(p), rand = rng(p.id + ' bulles')
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D = group) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; to.add(o); return o }
  const near = new THREE.Group()
  group.add(near)
  const fine = model.soil && solid(model.soil), middle = fine && model.middle ? thin(fine, model.middle) : fine, coarse = fine && model.coarse ? thin(fine, model.coarse) : fine
  const soil = coarse ? mesh(coarse, terrainMaterial(shape.look)) : null
  if (model.water) mesh(solid(model.water), riverMaterial).castShadow = false
  /** Maillages à deux finesses : [objet, de près, de loin]. */
  const swaps: [THREE.Mesh, THREE.BufferGeometry, THREE.BufferGeometry][] = []
  const both = (m: Raw, index: Index | undefined, mat: THREE.Material) => {
    if (!index) { mesh(solid(m), mat); return }
    const full = solid(m), plain = thin(full, index)
    swaps.push([mesh(plain, mat), full, plain])
  }
  if (model.far) both(model.far, model.plain, paintMaterial)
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
    both(model.cloud, model.haze, cloudMaterial)
    if (p.id === 'skypiea') mesh(new THREE.CylinderGeometry(0.035, 0.1, SKY / r, 20, 1, true).translate(0, -SKY / r / 2, 0), glassMaterial).castShadow = false // Knock-Up Stream
  }
  if (model.shallow) { const w = mesh(solid(model.shallow), shallowMaterial); w.castShadow = false; w.renderOrder = 1 }
  if (p.id === 'gyojin') for (const k of [1.0, 1.1]) mesh(new THREE.SphereGeometry(k, 64, 40), bubbleMaterial).castShadow = false
  if (p.id === 'weatheria') { const b = mesh(new THREE.SphereGeometry(0.72, 64, 40), bubbleMaterial); b.castShadow = false; b.position.y = -0.78 } // la grande bulle qui la porte
  if (p.id === 'sabaody') for (let i = 0; i < 46; i++) { const b = mesh(new THREE.SphereGeometry(0.018 + rand() * 0.035, 16, 12), bubbleMaterial, near); b.castShadow = false; b.position.set((rand() - 0.5) * 1.5, 0.1 + rand() * 0.9, (rand() - 0.5) * 1.5) }

  const { stamps } = model, skin = soil && ((soil.material as THREE.Material).userData.decal as { value: THREE.Texture }), bare = skin?.value
  let painted: THREE.Texture | null = null
  const life = far ? null : createLife(p, shape, r)
  if (life) group.add(life.group)
  orient(group, p.lon, p.lat, sky ? SKY : p.id === 'gyojin' ? SEABED : 0)
  group.scale.setScalar(r)
  return { group, far, update: life?.update ?? (() => {}), dispose() {
    painted?.dispose(); if (soil) (soil.material as THREE.Material).dispose()
    for (const g of [fine, middle, coarse, ...swaps.flatMap(([, a, b]) => [a, b])]) g?.dispose()
    // Les formes communes (arbres, oiseaux) repartiront toutes seules vers la carte graphique si une autre île s'en sert
    group.traverse((o) => { if ('geometry' in o) (o.geometry as THREE.BufferGeometry).dispose(); if (o instanceof THREE.InstancedMesh) o.dispose() })
  }, detail(d) {
    // Sur téléphone, seules les îles proches gardent leur sol détaillé, et un seul se peint à la fois
    if (skin && !far && !painted && d < (PHONE ? 4.6 : 7) && (!PHONE || performance.now() - lastPaint > 150)) { skin.value = painted = paintDecal(p, layoutOf(p, shape, unit), stamps, !PHONE && p.size > 1.5 ? 2048 : 1024); lastPaint = performance.now() }
    else if (PHONE && painted && d > 7) { skin!.value = bare!; painted.dispose(); painted = null }
    if (life) life.group.visible = d < 9; near.visible = d < 11; if (soil) soil.geometry = d < 6.5 ? fine! : d < 11 ? middle! : coarse!
    for (const [m, full, plain] of swaps) m.geometry = d < 11 ? full : plain
    for (const [m, full, plain] of woods) m.geometry = d < 5.2 ? full : plain } }
}

/** Décor qui se simplifie quand la caméra prend de la hauteur. */
export interface Layered { group: THREE.Object3D; detail(alt: number, away?: number, city?: number): void; update?(time: number): void }

/** Îlots anonymes qui peuplent les mers, sans rapport avec un lieu de l'histoire. */
export function createIslets(): Layered & { fill(m: IsletModel[]): void } {
  const g = new THREE.Group(), swaps: [THREE.InstancedMesh, THREE.BufferGeometry, THREE.BufferGeometry][] = []
  return { group: g, detail(alt) { for (const [m, fine, coarse] of swaps) m.geometry = alt < (PHONE ? 2 : 10) ? fine : coarse }, fill(models) {
    models.forEach(({ soil, coarse, matrix }, i) => {
      if (!matrix.length) return
      const geo = solid(soil), m = new THREE.InstancedMesh(geo, terrainMaterial(isletShape(i).look, 0.7), matrix.length / 16)
      m.instanceMatrix = new THREE.InstancedBufferAttribute(matrix, 16)
      m.frustumCulled = false
      m.receiveShadow = true
      g.add(m)
      swaps.push([m, geo, thin(geo, coarse)])
    })
  } }
}

/** Grandes terres sans nom des quatre mers : relief fin et forêts seulement pour celles que la caméra approche. */
export function createLands() {
  const group = new THREE.Group()
  return { group, fill(models: LandModel[]) {
    models.forEach(({ soil, coarse, shallow, trees }, i) => {
      const l = LANDS[i], r = l.size * DEG * R, at = new THREE.Group(), lod = new THREE.LOD(), geo = solid(soil), look = terrainMaterial(landShape(l, i).look, clamp(l.size / 2.2, 1, 3.2))
      orient(at, l.lon, l.lat, 0)
      at.scale.setScalar(r)
      for (const [g, from] of [[geo, 0], [thin(geo, coarse), r + 5]] as const) { const m = new THREE.Mesh(g, look); m.scale.y = flatten(l); m.receiveShadow = true; lod.addLevel(m, from) }
      const sea = new THREE.Mesh(solid(shallow), shallowMaterial)
      sea.renderOrder = 1
      at.add(lod, sea)
      if (trees?.color.length) {
        const w = new THREE.InstancedMesh(plainTree(trees.kind), paintMaterial, trees.color.length / 3), forest = new THREE.LOD()
        w.instanceMatrix = new THREE.InstancedBufferAttribute(trees.matrix, 16); w.instanceColor = new THREE.InstancedBufferAttribute(trees.color, 3)
        forest.addLevel(w, 0); forest.addLevel(new THREE.Object3D(), r + 6)
        at.add(forest)
      }
      group.add(at)
    })
  } }
}

/** Red Line : l'unique continent, un anneau qui passe par les pôles (longitudes 0 et 180). Son relief arrive par `fill`. */
export function createRedLine(): Layered & { fill(m: RedLineModel): void } {
  let geo = new THREE.BufferGeometry(), far = geo
  const line = new THREE.Mesh(geo, terrainMaterial({ shore: '#7a3a2c', low: '#b9583c', high: '#a24a33', rock: '#9c412d', peak: '#d79a80', peakAt: 1.18, beach: 0.001 }, 1.6))
  const g = new THREE.Group()
  g.add(line, createCanals())

  const holy = createHolyLand()
  g.add(holy.group)
  return { group: g, update: holy.update, detail(alt, away = 0, city = 9) { line.geometry = alt < 12 && away < 7 ? geo : far; holy.detail(city) }, fill(m) { geo = solid(m.soil); far = thin(geo, m.rough) } }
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
