import { PHONE } from './memory.ts'
import * as THREE from 'three'
import { Line2 } from 'three/addons/lines/Line2.js'
import { LineGeometry } from 'three/addons/lines/LineGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { CREWS, PLACE, PLACES, placeName, stonesAt, type Crew, type Place, type Step } from '../data/index.ts'
import { GlobeCamera } from './camera.ts'
import type { Mood } from '../sound.ts'
import { DEG, R, clamp, lerp, smooth, toVec } from './math.ts'
import { nightFall, seaOpen } from './materials.ts'
import { createPlanet } from './planet.ts'
import { createFleet } from './ships.ts'
import { createWeather, daylight } from './weather.ts'
import { createSeaNames } from './seanames.ts'
import { modelIsland, type Grade, type Model } from './model.ts'
import { HOLY } from './holyland.ts'
import { createIsland, eveGlow, createIslets, createLands, createRedLine, type Island } from './terrain.ts'
import { placeAltitude } from './model.ts'
import type { Decor } from './decor.ts'
import { SPLIT, straysAt } from '../data/scatter.ts'
import { GUST, createScattering, gustLine } from './scattering.ts'
import { createRails } from './rails.ts'
import { HOLE, berthReach, laneOf, learnRoutes, routeLength } from './routes.ts'
import { alongLeg, buildLegs, knownSteps, moored, whereIs, type Leg, type Where } from './timeline.ts'

export interface Layers { horsSerie: boolean; poneglyphs: boolean; territories: boolean; marine: boolean }
export type Quality = 'auto' | 'high' | 'light'
export interface GlobeState {
  limit: number
  view: number
  crews: ReadonlySet<string>
  layers: Layers
  /** Heure choisie, de 0 à 24, ou `null` pour laisser filer les journées. */
  hour: number | null
  /** Un écran plein cache le globe : inutile de le dessiner. */
  covered: boolean
  /** Réglage du visiteur : automatique, toujours fin, ou léger pour les petites machines. */
  quality: Quality
  /** Le visiteur n'est pas encore entré : on en profite pour préparer aussi les îles qu'il ne connaît pas. */
  waiting: boolean
  selected: string | null
  playing: boolean
  follow: string
  speed: number
  /** Durée minimale de la phase en cours, en secondes : le temps de lire. `Infinity` attend `depart()`. */
  hold: number
  /** Avancement de la lecture à l'escale, de 0 à 1 (mode histoire complète). */
  read: number
}
export interface Phase { step: Step; sailing: boolean; index: number; total: number }
interface Events {
  onSelect(id: string): void
  onView(ch: number): void
  onPhase(where: Phase | null): void
  onPlayEnd(): void
  /** Part des îles connues prêtes à l'affichage, de 0 à 1. */
  onLoad(part: number): void
}

interface Marker { place: Place; el: HTMLButtonElement; pos: THREE.Vector3; w: number; island: Island | null; /** Confiée au calcul. */ asked: boolean; /** Envoyée à la carte graphique : l'afficher ne coûte plus rien. */ built: boolean; shown: boolean }
/** Marie-Joie, au sommet de Red Line. */
const HOLY_SPOT = toVec(HOLY.lon, HOLY.lat, 0.5)
interface Fleet { crew: Crew; steps: Step[]; legs: Leg[]; lines: Line2[]; ship: ReturnType<typeof createFleet>; where: Where | null; berth: [number, number]; dir: THREE.Vector3; size: number; near: number }
/** Voyage en cours : escale `i`, ou trajet qui la quitte. Il avance au temps réel, pas aux chapitres. */
interface Trip { crew: string; i: number; sailing: boolean; t: number }

/** Lieux où le canon tonne, à partir du chapitre donné. */
const CANNONS: Record<string, number> = { ohara: 397, enies: 430, marineford: 552 }

/** Le globe complet. React ne lui parle que par `set()` et reçoit des évènements en retour. */
/** Netteté la plus haute en réglage automatique. */
const CRISP = PHONE ? 1.5 : 2
/** Navire d'emprunt d'un capitaine à ce moment du voyage ; rien s'il est à bord du sien. */
const borrowed = (w: Where, view: number) => (w.step.by && view < (w.step.by.until ?? Infinity) ? w.step.by.ship : undefined)
/** Où le Sunny attend pendant que Luffy voyage sans lui : à Sabaody durant les deux ans, à Zou où Nami et Sanji l'ont mené. */
const sunnyAt = (w: Where) => (w.step.place === 'zou' ? 'zou' : w.step.ch > 513 && w.step.ch <= SPLIT.to ? 'sabaody' : null)
/** Équipage dont le navire accueille un autre capitaine. */
const HOST: Record<string, string> = { senpai: 'mugiwara' }

export class Globe {
  readonly camera: GlobeCamera
  private redLine = createRedLine()
  private islets = createIslets()
  private lands = createLands()
  /** Le décor commun est affiché ; les îles ne sont préparées qu'ensuite. */
  /** Les Mugiwara dispersés : un portrait sur chaque île, et leur envol depuis Sabaody. */
  private scatter: ReturnType<typeof createScattering>
  /** La scène de l'envol, rejouée à la demande : son avancement de 0 à 1. */
  private gust: number | null = null
  private rails = createRails()
  /** Le Sunny resté à quai tant que Luffy voyage sans lui. */
  private sunny = createFleet('mugiwara')
  private settled = false
  private decorMason = new Worker(new URL('./decormason.ts', import.meta.url), { type: 'module' })
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private planet = createPlanet()
  private sun = new THREE.DirectionalLight('#fff1d6', 2.9)
  private sky = new THREE.HemisphereLight('#cfe4ff', '#9a9284', 1.7)
  private weather = createWeather()
  private markers: Marker[] = []
  private names = createSeaNames()
  private fleets: Fleet[] = []
  private mats = new Map<string, LineMaterial>()
  private state: GlobeState | null = null
  private view = 1
  private raf = 0
  private gone = false
  private last = 0
  private size = { w: 1, h: 1 }
  private ro: ResizeObserver
  private phaseKey = ''
  private trip: Trip | null = null
  /** Ouverture de la mer au-dessus de l'Île des Hommes-Poissons : 0 fermée, 1 ouverte. */
  private sea = 0
  /** Netteté du rendu, baissée quand la carte graphique ne suit pas. */
  private ratio = Math.min(devicePixelRatio, PHONE ? 1 : 2)
  private pace = { time: 0, frames: 0, calm: 0, mode: 'auto' as Quality }
  private covered = 0
  private hole = toVec(HOLE.lon, HOLE.lat).normalize()

  constructor(private root: HTMLElement, private ev: Events) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true })
    this.renderer.setPixelRatio(this.ratio)
    this.renderer.setClearColor('#050817')
    this.renderer.shadowMap.enabled = !PHONE // trop coûteuses pour un téléphone : des ombres peintes au sol les remplacent
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    root.append(this.renderer.domElement)
    // Carte graphique reprise par le système (téléphone en veille, mémoire pleine) : on repart proprement, sauf si cela se répète
    this.renderer.domElement.addEventListener('webglcontextrestored', () => { if (!this.gone && performance.now() > 20000) location.reload() })
    const overlay = document.createElement('div')
    overlay.className = 'labels'
    root.append(overlay)

    this.camera = new GlobeCamera(root, matchMedia('(prefers-reduced-motion: reduce)').matches)
    this.scene.add(this.planet.group, this.sun, this.sun.target, this.sky, this.weather.group, this.redLine.group, this.names.group, eveGlow(PLACE.get('gyojin')!))
    this.redLine.group.visible = false

    for (const place of PLACES) {
      const el = document.createElement('button')
      el.className = 'mark'
      el.tabIndex = -1 // au clavier, la liste de recherche donne accès aux lieux
      el.innerHTML = '<i></i><b></b>'
      el.lastElementChild!.textContent = place.name
      el.addEventListener('click', () => this.ev.onSelect(place.id))
      overlay.append(el)
      this.markers.push({ place, el, pos: toVec(place.lon, place.lat, Math.max(0, placeAltitude(place)) + (place.id === 'gyojin' ? 0.12 : 0.05)), w: place.name.length * 7.4 + 30, island: null, asked: !place.size, built: !place.size, shown: false })
    }
    root.addEventListener('pointerdown', () => { if (this.gust !== null) { this.gust = null; this.flyWide() } }) // un appui passe la scène rejouée
    this.scatter = createScattering(overlay, (id) => this.ev.onSelect(id))
    this.sunny.group.visible = false
    this.scene.add(this.sunny.group)
    this.sun.castShadow = !PHONE
    this.sun.shadow.mapSize.setScalar(2048)
    this.sun.shadow.bias = -0.0006
    this.sun.shadow.normalBias = 0.014
    for (const crew of CREWS) {
      const ship = createFleet(crew.id)
      ship.group.visible = false
      this.scene.add(ship.group)
      this.fleets.push({ crew, steps: [], legs: [], lines: [], ship, where: null, berth: [0, 0], dir: new THREE.Vector3(), size: 1, near: 0 })
      const width = crew.id === 'mugiwara' ? 4 : 2.8
      this.mats.set(crew.id, new LineMaterial({ color: crew.color, linewidth: width }))
      this.mats.set(crew.id + '?', new LineMaterial({ color: crew.color, linewidth: width, dashed: true, dashSize: 0.07, gapSize: 0.06, transparent: true, opacity: 0.85 }))
    }

    this.decorMason.onmessage = (e: MessageEvent<Decor>) => void this.settle(e.data)
    this.decorMason.postMessage(PHONE)
    this.decorMason.onerror = () => void import('./decor.ts').then((m) => this.settle(m.modelDecor(PHONE))) // arrière-plan indisponible : on calcule sur place

    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(root)
    this.resize()
    this.camera.alt = this.camera.maxAlt
    // Les effets se compilent en arrière-plan : la page reste fluide pendant ce temps
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV
    this.camera.update(0)
    void this.renderer.compileAsync(this.scene, this.camera.cam).then(() => { this.raf = requestAnimationFrame(this.frame) })
  }

  /** Met en place Red Line et les îlots, effets compris, dès que l'arrière-plan les a calculés. */
  private async settle(d: Decor) {
    this.decorMason.terminate()
    if (this.gone) return
    learnRoutes(d.routes)
    this.redLine.fill(d.red); this.islets.fill(d.islets); this.lands.fill(d.lands); this.islets.group.add(this.lands.group)
    await this.renderer.compileAsync(this.islets.group, this.camera.cam, this.scene)
    if (this.gone) return
    this.scene.add(this.islets.group)
    this.rails.lay(); this.scene.add(this.rails.group)
    this.redLine.group.visible = this.settled = true
  }

  set(s: GlobeState) {
    const prev = this.state
    this.state = s
    if (!prev || prev.limit !== s.limit) {
      this.rebuildRoutes(s.limit)
      // De nouvelles scènes ont pu s'ouvrir sur les îles déjà prêtes
      if (prev && s.limit > prev.limit) for (const m of this.markers) if (m.island && m.built) { m.built = false; this.ready.push(m) }
    }
    if (prev && (prev.limit !== s.limit || prev.follow !== s.follow)) this.trip = null
    // Pendant le voyage, c'est nous qui donnons le chapitre ; sinon c'est la frise
    if (!prev || (!s.playing && s.view !== Math.max(1, Math.round(this.view)) && (!prev.playing || Math.abs(s.view - this.view) > 2))) { this.view = s.view; this.trip = null }
    const known = stonesAt(s.limit)
    for (const m of this.markers) {
      const p = m.place
      if (p.known) m.el.lastElementChild!.textContent = placeName(p, s.limit)
      m.shown = p.ch <= s.limit && (!p.horsSerie || s.layers.horsSerie)
      if (m.island && !m.shown) m.island.group.visible = false
      const stones = known.filter((g) => g.place === p.id), red = stones.some((g) => g.kind === 'road')
      const flag = s.layers.poneglyphs && stones.length ? (!red ? 'stone' : stones.every((g) => g.kind === 'road') ? 'road' : 'both')
        : s.layers.territories && p.territory && p.territory.ch <= s.limit && (p.territory.end ?? Infinity) > s.limit ? 'territory'
        : s.layers.marine && p.marine ? 'marine' : p.horsSerie ? 'extra' : ''
      m.el.dataset.flag = flag
      m.el.classList.toggle('on', s.selected === p.id)
    }
    if (s.playing && !prev?.playing) { this.phaseKey = ''; this.free = false }
    if (!s.playing && prev?.playing) this.ev.onPhase(null)
  }

  private rebuildRoutes(limit: number) {
    this.fleets.forEach((f, i) => {
      f.lines.forEach((l) => { this.scene.remove(l); l.geometry.dispose() })
      f.steps = f.crew.ch <= limit ? knownSteps(f.crew, limit) : []
      f.legs = buildLegs(f.steps, laneOf(i))
      f.lines = f.legs.map((leg) => {
        const pts: number[] = [], v = new THREE.Vector3()
        for (const g of leg.path) { toVec(g.lon, g.lat, g.alt + i * 0.002, v); pts.push(v.x, v.y, v.z) }
        const line = new Line2(new LineGeometry().setPositions(pts), leg.to.by?.air ? gustLine : this.mats.get(f.crew.id + (leg.to.guess ? '?' : '')))
        line.computeLineDistances()
        line.renderOrder = 2
        this.scene.add(line)
        return line
      })
    })
  }

  /** Recule pour montrer d'un coup d'œil les îles où l'équipage est dispersé. */
  overview() { this.free = true; this.flyWide() }
  /** Rejoue le départ : Kuma les envoie l'un après l'autre aux quatre coins du monde. */
  replay() { this.gust = 0; this.free = true; this.gustShot = '' }
  private gustShot = ''
  /** Place la caméra pour la scène de l'envol. */
  private filmGust(u: number) {
    const shot = this.scatter.shot(u)
    if (shot === this.gustShot) return
    this.gustShot = shot
    const p = PLACE.get(shot === 'start' ? 'sabaody' : 'amazonlily')!
    const tall = this.size.h > this.size.w
    if (shot === 'wide') this.camera.flyTo(tall ? 136 : 130, 1, tall ? 30 : 18); else if (shot === 'start') this.camera.flyTo(p.lon - (tall ? 1 : 3.5), p.lat + (tall ? 0 : 1.5), 6); else this.camera.flyTo(p.lon, p.lat + 1, 6)
  }
  private flyWide() { this.camera.flyTo(116, -3, 17 * Math.max(1, (1.1 * this.size.h) / this.size.w)) }

  focusPlace(id: string) {
    this.free = true
    const p = PLACE.get(id)
    if (p) this.camera.flyTo(p.lon, p.lat, p.size ? clamp(p.size * 1.05, 1.7, 3.9) + (p.level?.kind === 'ciel' ? 1.6 : p.id === 'gyojin' ? 0.5 : 0) : p.id === 'reverse' ? 4.6 : 2.6)
  }

  private resize() {
    const w = this.root.clientWidth || 1, h = this.root.clientHeight || 1
    this.size = { w, h }
    this.renderer.setSize(w, h)
    this.camera.resize(w, h)
  }

  private frame = (now: number) => {
    if (this.gone) return
    this.raf = requestAnimationFrame(this.frame)
    // Écran à 120 Hz ou plus : une image sur deux suffit et la carte graphique respire
    const eco = this.state?.quality === 'light'
    // Un téléphone garde ses forces pour préparer les îles tant que l'accueil couvre le globe
    if (now - this.last < (eco ? 30 : PHONE ? (this.state?.waiting ? 45 : 15) : 9.5)) return
    const gap = now - this.last, dt = clamp(gap / 1000, 0, 0.05)
    this.last = now
    const s = this.state
    if (!s) return
    this.covered = s.covered ? this.covered + dt : 0
    if (this.covered > 0.6 && !s.playing) return
    this.adapt(gap)
    this.camera.pace = s.playing ? 0.5 + s.speed * 0.5 : 1
    if (s.playing) this.play(dt, s)
    if (this.gust !== null) {
      this.gust += dt / GUST
      if (this.gust >= 1 || s.playing || s.covered) { if (!s.playing && !s.covered) this.flyWide(); this.gust = null } else if (this.scatter.shot(this.gust) !== 'land') this.filmGust(this.gust)
    }
    this.camera.update(dt)
    this.fleetsUpdate(s, now / 1000, dt)

    const { cam, alt } = this.camera
    // En qualité légère, chaque chose se simplifie plus tôt
    const far = eco ? 1.6 : PHONE ? 1.3 : 1
    const city = cam.position.distanceTo(HOLY_SPOT) * far
    this.redLine.detail(alt * far, Math.abs(cam.position.x), city); if (city < 9) this.redLine.update?.(now / 1000)
    this.islets.detail(alt * far)
    this.rails.group.visible = s.limit >= 376 && alt < 9
    this.buildNext()
    this.warmUp()
    if (PHONE) this.closeUp()
    let sea = 0
    for (const m of this.markers) if (m.island && m.built && m.shown) {
      const d = cam.position.distanceTo(m.pos), tall = R + 1.4 + (m.place.size ?? 0) * 0.3
      // Une île passée derrière l'horizon n'est pas dessinée
      m.island.group.visible = cam.position.angleTo(m.pos) < Math.acos(R / cam.position.length()) + Math.acos(R / tall) + 0.03
      if (!m.island.group.visible) { m.island.detail(99); continue }
      if (m.place.id === 'gyojin' && !m.island.far) sea = PHONE ? 1 - smooth(5.6, 7.4, d) : 1 - smooth(6.6, 8.6, d) // la mer se referme quand on s'éloigne ; la version allégée n'a pas de fond marin à montrer
      m.island.detail(d * far)
      if (d * far < 9) m.island.update(now / 1000, s.limit)
    }
    seaOpen.value = this.sea = PHONE && sea ? this.sea + (sea - this.sea) * Math.min(1, dt * 3) : sea
    this.planet.open(this.hole, this.sea * HOLE.radius)
    const night = this.night = daylight(now / 1000, s.hour, this.sun, this.sky)
    nightFall.value = night
    // Soleil haut dans l'ouest du point regardé : les ombres suivent la caméra
    const spot = toVec(this.camera.lon, this.camera.lat), up = spot.clone().normalize()
    const east = new THREE.Vector3(0, 1, 0).cross(up).normalize(), north = up.clone().cross(east)
    const light = up.clone().multiplyScalar(0.8).addScaledVector(east, -0.62).addScaledVector(north, 0.3).normalize()
    const span = clamp(alt * 0.95, 1.2, 8), sc = this.sun.shadow.camera
    this.sun.target.position.copy(spot)
    this.sun.position.copy(spot).addScaledVector(light, 12)
    // De loin, les ombres s'arrêtent sans changer d'effet : couper `castShadow` ferait tout recompiler
    this.sun.shadow.autoUpdate = alt < 9 && !eco
    this.sun.shadow.intensity = alt < 9 && !eco ? 1 : 0
    if (sc.right !== span) { sc.left = sc.bottom = -span; sc.right = sc.top = span; sc.near = 1; sc.far = 24; sc.updateProjectionMatrix() }
    this.planet.update(now / 1000, light, alt, night)
    this.names.update(alt)
    this.storm = this.weather.update(now / 1000, dt, night, cam.position, spot, alt, s.limit)
    this.renderer.render(this.scene, cam)
    this.labels(s)
  }

  /** Une fois les îles construites, règle la netteté sur la vitesse réelle : au moins une trentaine d'images par seconde. */
  private adapt(gap: number) {
    const p = this.pace
    if (p.mode !== this.state!.quality) { // nouveau réglage : on repart de la meilleure netteté permise
      p.mode = this.state!.quality; p.time = p.frames = p.calm = 0
      this.ratio = Math.min(devicePixelRatio, p.mode === 'light' ? 1 : p.mode === 'auto' ? CRISP : 2); this.renderer.setPixelRatio(this.ratio)
      return
    }
    if (gap > (PHONE ? 2000 : 400) || this.state!.waiting || (!PHONE && this.markers.some((m) => m.shown && !m.built))) { p.time = p.frames = 0; return }
    p.time += gap; p.frames++
    if (p.time < 1200) return
    const mean = p.time / p.frames, mode = this.state!.quality, light = mode === 'light', best = Math.min(devicePixelRatio, light ? 1 : mode === 'auto' ? CRISP : 2)
    p.calm = mean < (light ? 36 : 18) ? p.calm + 1 : 0
    p.time = p.frames = 0
    const next = mode === 'high' || this.ratio > best ? best : mean > (light ? 46 : 28) ? Math.max(light || PHONE ? 0.6 : 0.7, this.ratio * 0.85) : p.calm > 8 ? Math.min(best, this.ratio * 1.12) : this.ratio
    if (next === this.ratio) return
    this.ratio = next; p.calm = 0
    this.renderer.setPixelRatio(next)
  }

  /** Maçons en attente d'une île : plusieurs travaillent de front, sans prendre tout le processeur. */
  private crewSize = clamp((navigator.hardwareConcurrency || 4) - 2, 1, PHONE ? 2 : 4)
  /** `undefined` : pas encore embauché ; `null` : indisponible, on calcule sur place. */
  private idle: (Worker | null | undefined)[] = Array.from({ length: this.crewSize })
  private masons = new Set<Worker>()
  private hire() { const w = new Worker(new URL('./mason.ts', import.meta.url), { type: 'module' }); this.masons.add(w); return w }
  private ready: Marker[] = []
  private load = -1
  /** Distribue les îles à calculer, les plus proches d'abord. La page n'est jamais figée. */
  private buildNext() {
    const s = this.state
    if (!s || !this.idle.length) return
    const at = toVec(this.camera.lon, this.camera.lat), far = (m: Marker) => (m.shown ? 0 : 1e6) + m.pos.distanceToSquared(at)
    const list = this.markers.filter((m) => !m.asked && (m.shown || (s.waiting && !PHONE))).sort((a, b) => far(a) - far(b))
    // Plus rien à construire : les maçons partent et rendent leur mémoire
    if (!list.length && this.masons.size && this.idle.length === this.crewSize) { this.masons.forEach((w) => w.terminate()); this.masons.clear(); this.idle = this.idle.map((w) => (w ? undefined : w)) }
    const grade: Grade = PHONE ? 'far' : 'full'
    for (const m of list.slice(0, this.idle.length)) {
      const slot = this.idle.pop(), mason = slot === undefined ? this.hire() : slot
      m.asked = true
      const show = (model?: Model) => {
        if (this.gone) return
        this.idle.push(model ? mason : null)
        void this.stage(m, grade, model).then((island) => { if (this.gone) return; m.island = island; this.ready.push(m) })
      }
      if (!mason) { show(); continue }
      mason.onmessage = (e: MessageEvent<Model>) => show(e.data)
      mason.onerror = () => show() // arrière-plan indisponible : on calcule sur place
      mason.postMessage([m.place, grade])
    }
  }

  /** Met une île en scène, cachée, et prépare ses effets. */
  private async stage(m: Marker, grade: Grade, model: Model = modelIsland(m.place, grade)) {
    const island = createIsland(m.place, model, grade === 'far')
    island.update(0, this.state!.limit) // crée les scènes animées, pour préparer aussi leurs effets
    island.group.visible = false
    await this.renderer.compileAsync(island.group, this.camera.cam, this.scene)
    return island
  }

  /** Téléphones : îles détaillées du moment, avec la version simple qui les remplacera. */
  private close: { m: Marker; plain: Island }[] = []
  private fetching = false
  /** Téléphones : seules les îles toutes proches sont détaillées, quatre au plus ; les autres rendent leur mémoire. */
  private closeUp() {
    const cam = this.camera.cam.position, away = (m: Marker) => cam.distanceTo(m.pos)
    for (const c of this.close) if (away(c.m) > 8 || !c.m.shown) this.simplify(c)
    if (this.fetching || this.state!.waiting || !this.idle.length) return
    const m = this.markers.filter((x) => x.built && x.shown && x.island?.far && away(x) < 5.2).sort((a, b) => away(a) - away(b))[0]
    if (!m) return
    const last = this.close.toSorted((a, b) => away(b.m) - away(a.m))[0]
    if (this.close.length >= 4) { if (away(last.m) < away(m) + 0.6) return; this.simplify(last) }
    this.fetching = true
    const slot = this.idle.pop(), mason = slot === undefined ? this.hire() : slot
    const show = (model?: Model) => {
      if (this.gone) return
      this.idle.push(model ? mason : null)
      void this.stage(m, 'phone', model).then((island) => {
        this.fetching = false
        if (this.gone) return
        const plain = m.island!
        plain.group.visible = false; m.island = island; this.scene.add(island.group); this.close.push({ m, plain })
      })
    }
    if (!mason) return show()
    mason.onmessage = (e: MessageEvent<Model>) => show(e.data)
    mason.onerror = () => show()
    mason.postMessage([m.place, 'phone'])
  }
  private simplify(c: { m: Marker; plain: Island }) {
    const { m, plain } = c, old = m.island!
    this.close = this.close.filter((x) => x !== c)
    this.scene.remove(old.group); old.dispose(); m.island = plain
  }

  /** Red Line et les îlots n'ont besoin d'être envoyés qu'une fois. */
  private fresh = true
  /** Dessine une fois les îles prêtes dans un coin de l'image, aussitôt recouvert : la carte graphique les reçoit maintenant, pas en plein survol. */
  private warmUp() {
    if (!this.settled) return
    // Un téléphone reçoit une île par image, sans tout redessiner : sa carte graphique n'a pas la force de faire plus
    const calm = PHONE ? this.ready.shift() : undefined
    if (calm) { this.scene.add(calm.island!.group); calm.island!.update(0, this.state!.limit); calm.built = true }
    const s = this.state!, start = performance.now(), { w, h } = this.size
    while (!PHONE && this.ready.length && performance.now() - start < (s.waiting ? 45 : 1)) {
      const m = this.ready.shift()!, { group, detail, update } = m.island!, culled: THREE.Object3D[] = [], hidden: THREE.Object3D[] = []
      this.markers.forEach((q) => { if (q.island) q.island.group.visible = false })
      this.scene.add(group); group.visible = true; update(0, s.limit)
      group.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; culled.push(o) } })
      this.sun.shadow.needsUpdate = true
      this.renderer.setViewport(0, 0, 8, 8)
      // Une passe par niveau de finesse : aucun maillage ne partira en plein vol
      for (const d of [20, 8, 4]) { detail(d); const decor = this.fresh ? d : 20; this.redLine.detail(decor, 0, decor); this.islets.detail(decor); group.traverse((o) => { if (!o.visible) { o.visible = true; hidden.push(o) } }); this.renderer.render(this.scene, this.camera.cam) }
      this.renderer.setViewport(0, 0, w, h)
      culled.forEach((o) => { o.frustumCulled = true }); hidden.forEach((o) => { o.visible = false })
      this.fresh = false
      group.visible = false
      m.built = true
    }
    const known = this.markers.filter((m) => m.shown), load = Math.min(1, known.filter((m) => m.built).length / Math.max(1, PHONE ? Math.min(10, known.length) : known.length)) // sur téléphone, les dix plus proches suffisent pour entrer
    if (load !== this.load) { this.load = load; this.ev.onLoad(load) }
  }

  /** Le prochain départ se fera depuis la toute première étape connue. */
  restart() { this.trip = null; this.again = true }
  private again = false

  /** Lève l'ancre : quitte l'escale, ou termine le voyage à la dernière. */
  depart() {
    if (!this.trip || this.trip.sailing) return
    this.leaving = true
  }
  private leaving = false
  /** Pendant l'histoire complète, le visiteur peut tourner autour de l'île sans arrêter le voyage. */
  look() { this.free = true }
  private free = false
  private storm = 0
  private night = 0

  /** Ce que l'on entend d'ici. */
  mood(): Mood {
    const s = this.state, at = this.camera.cam.position
    const fight = s ? this.markers.some((m) => m.shown && (CANNONS[m.place.id] ?? Infinity) <= s.limit && at.distanceTo(m.pos) < 4.2) : false
    // L'île la plus proche donne le ton : jungle, ville, neige…
    let zone: Mood['zone'] = null, near = Infinity
    for (const m of this.markers) if (m.shown && m.place.size) { const d = at.distanceTo(m.pos) - m.place.size * 0.12; if (d < near) { near = d; zone = m.place.biome } }
    return { alt: this.camera.alt, storm: this.storm, battle: fight ? clamp(1.25 - this.camera.alt / 5, 0.1, 0.8) : 0, sailing: !!this.trip?.sailing, night: this.night, zone, near: 1 - smooth(1.4, 4.6, near) }
  }

  /** Passe à l'escale suivante ou précédente du voyage. */
  skip(by: 1 | -1) {
    const t = this.trip, f = this.fleets.find((x) => x.crew.id === t?.crew)
    if (!t || !f) return
    t.i = clamp(t.sailing && by === -1 ? t.i : t.i + by, 0, f.steps.length - 1)
    t.sailing = false
    t.t = 0
    this.phaseKey = ''
  }

  private play(dt: number, s: GlobeState) {
    const f = this.fleets.find((x) => x.crew.id === s.follow)
    if (!f?.steps.length) return this.ev.onPlayEnd()
    if (!this.trip) { // on reprend là où se trouve la frise, ou du début si le voyage est déjà fini
      const i = this.again || this.view >= s.limit ? -1 : f.steps.findLastIndex((x) => x.ch <= this.view)
      this.trip = { crew: f.crew.id, i: i < 0 || i === f.steps.length - 1 ? 0 : i, sailing: false, t: -0.45 } // le temps que la caméra arrive
      this.again = false
    }
    const t = this.trip, step = f.steps[t.i], leg = f.legs[t.i] as Leg | undefined, last = !leg
    const wait = !t.sailing && s.hold === Infinity
    if (wait && !this.leaving) t.t = t.t < 0 ? Math.min(0, t.t + dt / 2.2) : Math.min(Math.max(t.t, s.read * 0.98), t.t + dt * 0.3) // on suit la lecture
    else t.t += (dt * s.speed) / Math.max(wait ? 0 : s.hold, leg?.to.by?.air && t.sailing ? GUST : t.sailing ? clamp(1.8 + routeLength(leg!.path) * 0.1, 2.6, 9) : step.note ? 3.6 : 2.2)
    if (t.t >= 1 || (this.leaving && !t.sailing)) {
      this.leaving = false
      if (t.sailing) { t.i++; t.sailing = false; t.t = 0 }
      else if (last) { this.trip = null; this.view = s.limit; this.ev.onView(s.limit); return this.ev.onPlayEnd() }
      else { t.sailing = true; t.t = 0 }
    }
    const w = this.tripWhere(f, t), now = f.steps[t.i], out = f.legs[t.i] as Leg | undefined, before = Math.max(1, Math.round(this.view))
    this.view = clamp(t.sailing ? lerp(out!.depart, out!.arrive, t.t) : lerp(now.ch, Math.min(now.until ?? now.ch, s.limit), Math.max(0, t.t)), 0, s.limit)
    const key = `${t.i}${t.sailing}`
    if (key !== this.phaseKey) { this.phaseKey = key; this.free = false; this.ev.onPhase({ step: w.step, sailing: t.sailing, index: t.i + (t.sailing ? 1 : 0), total: f.steps.length }) }
    const p = w.point, size = t.sailing ? 1.7 : PLACE.get(now.place)!.size, tight = this.tight(p.lon, p.lat, p.alt)
    const alt = t.sailing ? lerp(clamp(2.8 + routeLength(leg?.path ?? out!.path) * 0.06, 3.4, 7), 3.1, tight) : clamp(size * 1.25, 2.2, 4.4)
    // Les deux ans : Luffy d'abord, puis on recule pour voir où sont les autres
    const apart = !t.sailing && now.place === 'rusukaina' && f.crew.id === 'mugiwara' && t.t > 0.12
    const air = this.airborne()
    if (air === null) this.gustShot = ''
    if (!this.free && air !== null) this.filmGust(air)
    else if (!this.free && apart) this.flyWide()
    else if (!this.free) this.camera.flyTo(p.lon, p.lat + (t.sailing ? 0.5 : size * 0.6), alt + Math.max(0, p.alt) * 1.1)
    const ch = Math.max(1, Math.round(this.view))
    if (ch !== before) this.ev.onView(ch)
  }

  /** Avancement de l'envol, en voyage ou rejoué ; `null` quand personne ne vole. */
  private airborne() {
    const t = this.trip, luffy = this.fleets.find((x) => x.crew.id === 'mugiwara')
    return this.gust ?? (t?.crew === 'mugiwara' && t.sailing && luffy?.steps[t.i + 1]?.by?.air ? clamp(t.t, 0, 1) : null)
  }

  private tripWhere(f: Fleet, t: Trip): Where {
    if (!t.sailing) return moored(f.steps[t.i])
    const leg = f.legs[t.i], e = t.t < 0.5 ? 2 * t.t * t.t : 1 - 2 * (1 - t.t) ** 2
    return { point: alongLeg(leg, e), step: leg.to, leg, t: e }
  }

  /** 1 dans les canaux de Reverse Mountain et sous la mer, où les navires doivent rapetisser. */
  private tight(lon: number, lat: number, alt: number) {
    const canal = (1 - smooth(3.6, 6, Math.abs(lon))) * (1 - smooth(17.5, 20, Math.abs(lat)))
    return Math.max(canal * smooth(0.012, 0.05, alt), 1 - smooth(-0.2, 0, alt))
  }

  private fleetsUpdate(s: GlobeState, time: number, dt: number) {
    const wide = clamp(0.12 + this.camera.alt / 8.5, 0.3, 2.6)
    const docked = new Map<string, number>(), ease = 1 - Math.exp(-dt * 7)
    const luffy = this.fleets.find((x) => x.crew.id === 'mugiwara')!, sailing = this.trip?.crew === 'mugiwara' ? this.trip : null
    const his = !s.crews.has('mugiwara') ? null : sailing ? this.tripWhere(luffy, sailing) : whereIs(luffy.steps, luffy.legs, this.view)
    const quay = his && borrowed(his, this.view) ? sunnyAt(his) : null
    this.sunny.group.visible = !!quay
    if (quay) {
      const p = PLACE.get(quay)!, g = this.sunny.group, size = wide, lat = p.lat - Math.max(berthReach(p), berthReach(p, size))
      docked.set(quay, 1) // les autres équipages se rangent à côté
      this.sunny.at(513)
      const up = toVec(p.lon, lat, 0.012 + Math.sin(time * 1.6) * 0.004, g.position).clone().normalize(), east = new THREE.Vector3(0, 1, 0).cross(up).normalize()
      const z = east.clone().multiplyScalar(0.9).addScaledVector(up.clone().cross(east), -0.45).normalize().negate(), x = up.clone().cross(z).normalize()
      g.quaternion.setFromRotationMatrix(this.m.makeBasis(x, z.clone().cross(x), z))
      g.rotateZ(Math.sin(time * 1.1) * 0.05)
      g.scale.setScalar(size * 0.95)
    }
    // Le navire suivi se gare en premier : il garde la meilleure place
    for (const f of this.trip ? [...this.fleets].sort((a, b) => +(b.crew.id === this.trip!.crew) - +(a.crew.id === this.trip!.crew)) : this.fleets) {
      const trip = this.trip?.crew === f.crew.id ? this.trip : null
      const on = s.crews.has(f.crew.id) && (!!trip || this.view >= f.crew.ch)
      const w = !on ? null : trip ? this.tripWhere(f, trip) : whereIs(f.steps, f.legs, this.view)
      f.legs.forEach((leg, i) => {
        const t = trip ? (i < trip.i ? 1 : i === trip.i && trip.sailing ? w!.t : 0) : clamp((this.view - leg.depart) / (leg.arrive - leg.depart), 0, 1)
        f.lines[i].visible = on && t > 0 && !(leg.to.by?.air && this.airborne() !== null) // la scène de l'envol trace elle-même ce vol
        f.lines[i].geometry.instanceCount = Math.max(1, Math.round(t * (leg.path.length - 1)))
      })
      f.where = w
      const fresh = !f.ship.group.visible
      // Un seul navire quand un capitaine voyage à bord d'un autre équipage : celui du voyage suivi, sinon celui de l'hôte
      const aboard = (x: Where | null | undefined) => { const b = x && borrowed(x, this.view); return b ? HOST[b] ?? b : undefined }, hostId = aboard(w)
      const host = trip ? null : this.fleets.find((x) => x !== f && x.crew.id === hostId && s.crews.has(x.crew.id)), guest = !trip && this.trip && this.trip.crew !== f.crew.id && aboard(this.fleets.find((x) => x.crew.id === this.trip!.crew)?.where) === f.crew.id
      f.ship.group.visible = !!w && !host && !guest
      if (!w || host || guest) continue
      const p = PLACE.get(w.step.place)!, tight = this.tight(w.point.lon, w.point.lat, w.point.alt < 0 ? w.point.alt * this.sea : w.point.alt)
      f.size = lerp(f.size, wide * lerp(1, Math.min(0.42, 0.36 / wide), tight), fresh ? 1 : ease)
      // Au mouillage, les équipages d'un même lieu se rangent en arc devant l'île
      const goal = [0, 0]
      if (!w.leg && p.size) {
        const n = docked.get(p.id) ?? 0, near = berthReach(p), reach = Math.max(near, berthReach(p, f.size))
        docked.set(p.id, n + 1)
        goal[0] = Math.ceil(n / 2) * (n % 2 ? 1 : -1) * Math.min(0.6, (3.1 * f.size) / reach)
        goal[1] = reach - near
        f.near = near
      }
      // Angle et recul sont lissés séparément : le navire contourne l'île au lieu de la traverser
      f.berth[0] = lerp(f.berth[0], goal[0], fresh ? 1 : ease)
      f.berth[1] = lerp(f.berth[1], goal[1], fresh ? 1 : ease)
      const back = f.near + f.berth[1], lat = w.point.lat + f.near - Math.cos(f.berth[0]) * back, lon = w.point.lon + (Math.sin(f.berth[0]) * back) / Math.cos(lat * DEG)
      f.ship.at(trip && !w.leg ? Math.max(this.view, w.step.ch) : this.view, borrowed(w, this.view))
      const deep = Math.min(0, w.point.alt - 0.012) * (1 - this.sea) // mer fermée : le navire attend en surface
      const g = f.ship.group, up = toVec(lon, lat, w.point.alt - deep + Math.sin(time * 1.6 + lon) * 0.004, g.position).clone().normalize()
      const dir = new THREE.Vector3()
      if (w.leg) {
        const d = 0.8 / w.leg.path.length, a = alongLeg(w.leg, Math.max(0, w.t - d)), b = alongLeg(w.leg, Math.min(1, w.t + d))
        dir.copy(toVec(b.lon, b.lat, b.alt)).sub(toVec(a.lon, a.lat, a.alt))
        const rise = dir.dot(up)
        dir.addScaledVector(up, -rise)
        const flat = dir.length()
        if (flat < 1e-4) dir.copy(f.dir)
        else dir.addScaledVector(up, clamp(rise, -flat * 0.8, flat * 0.8)) // la proue suit la pente des canaux
      } else dir.set(0, 1, 0).cross(up).normalize().multiplyScalar(0.9).addScaledVector(up.clone().cross(new THREE.Vector3(0, 1, 0).cross(up).normalize()), -0.45)
      if (fresh || !f.dir.lengthSq()) f.dir.copy(dir.normalize())
      else f.dir.lerp(dir.normalize(), ease).normalize()
      const z = f.dir.clone().negate(), x = up.clone().cross(z).normalize()
      g.quaternion.setFromRotationMatrix(this.m.makeBasis(x, z.clone().cross(x), z))
      g.rotateZ(Math.sin(time * 1.1 + f.crew.ch) * 0.05)
      g.scale.setScalar(f.size * (borrowed(w, this.view) === 'train' ? 1.4 : f.crew.id === 'mugiwara' ? 0.95 : 0.85))
    }
  }

  private m = new THREE.Matrix4()
  private v = new THREE.Vector3()
  private project(pos: THREE.Vector3) {
    // Caché si le segment vers la caméra traverse la planète
    const c = this.camera.cam.position, d = this.v.copy(c).sub(pos), t = clamp(-pos.dot(d) / d.lengthSq(), 0, 1)
    if (d.multiplyScalar(t).add(pos).lengthSq() < (R * 0.998) ** 2) return null
    const facing = pos.clone().normalize().dot(this.v.copy(c).sub(pos).normalize())
    if (facing < 0.1) return null
    this.v.copy(pos).project(this.camera.cam)
    const x = (this.v.x * 0.5 + 0.5) * this.size.w, y = (-this.v.y * 0.5 + 0.5) * this.size.h
    return x < -80 || y < -40 || x > this.size.w + 80 || y > this.size.h + 40 ? null : { x, y, facing }
  }

  private labels(s: GlobeState) {
    const alt = this.camera.alt, taken: [number, number, number, number][] = []
    const lost = s.crews.has('mugiwara') && (!this.trip || this.trip.crew === 'mugiwara') ? straysAt(this.view, s.limit) : []
    this.scatter.update({ lost, air: this.airborne(), limit: s.limit, cam: this.camera.cam, alt, size: this.size, project: (v) => this.project(v) })
    const maxPrio = alt < 7 ? 3 : alt < 15 ? 2 : 1
    const rank = (m: Marker) => (s.selected === m.place.id ? 0 : m.el.dataset.flag && m.el.dataset.flag !== 'extra' ? 0.5 : m.place.prio)
    const list = this.markers.map((m) => ({ m, k: rank(m), p: m.shown ? this.project(m.pos) : null }))
    list.sort((a, b) => a.k - b.k || (b.p?.facing ?? 0) - (a.p?.facing ?? 0))
    for (const { m, k, p } of list) {
      if (!p || (k > maxPrio + 1)) { if (m.el.style.display !== 'none') m.el.style.display = 'none'; continue }
      m.el.style.display = ''
      m.el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`
      const box: [number, number, number, number] = [p.x - 10, p.y - 12, p.x + m.w, p.y + 12]
      const free = !taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])
      const named = k <= maxPrio && (free || k === 0)
      if (named) taken.push(box)
      m.el.classList.toggle('named', named)
    }
  }

  dispose() {
    this.gone = true; this.decorMason.terminate(); this.masons.forEach((w) => w?.terminate())
    cancelAnimationFrame(this.raf)
    this.ro.disconnect()
    this.camera.dispose()
    this.scene.traverse((o) => { if ('geometry' in o) (o.geometry as THREE.BufferGeometry).dispose() })
    this.renderer.dispose()
    this.renderer.forceContextLoss() // un navigateur n'accepte qu'un petit nombre de globes à la fois
    this.root.replaceChildren()
  }
}
