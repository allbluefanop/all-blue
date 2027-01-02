import * as THREE from 'three'
import { Line2 } from 'three/addons/lines/Line2.js'
import { LineGeometry } from 'three/addons/lines/LineGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { PLACE } from '../data/index.ts'
import { LAUNCH, SCATTER, SPLIT, type Stray } from '../data/scatter.ts'
import { clamp, smooth, toVec } from './math.ts'
import { placeAltitude } from './model.ts'
import { airRoute } from './routes.ts'

/** Trace rose laissée dans le ciel par le pouvoir de Kuma. */
export const gustLine = new LineMaterial({ color: '#ff9fcb', linewidth: 2.6, dashed: true, dashSize: 0.09, gapSize: 0.08, transparent: true, opacity: 0.9 })
/** Part du vol où chacun décolle, puis durée de son trajet. */
const FIRST = 0.1, GAP = 0.055, FLIGHT = 0.34
/** Durée de toute la scène, en secondes. */
export const GUST = 15
/** Un lecteur qui ne connaît pas encore les destinations voit ses amis disparaître en plein ciel. */
const LOST = 0.45

interface Flyer { s: Pick<Stray, 'photo' | 'name' | 'place' | 'from'>; el: HTMLButtonElement; pos: THREE.Vector3; rank: number; path?: THREE.Vector3[]; line?: Line2; paw?: THREE.Sprite }

/** Le grand coussinet de la bulle : c'est là que se tient la personne. */
const PAD = { x: 256, y: 318 }
/** Bulle d'air en forme de coussinet, comme celles que projette Kuma : transparente, avec un bord brillant. */
function pawTexture() {
  const S = 512, sheet = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c }
  const pads: [x: number, y: number, rx: number, ry: number, a: number][] = [[PAD.x, PAD.y, 150, 128, 0], [78, 214, 46, 66, -0.45], [180, 104, 50, 70, -0.14], [332, 104, 50, 70, 0.14], [434, 214, 46, 66, 0.45]]
  const fill = (g: CanvasRenderingContext2D, grow: number) => { for (const [x, y, rx, ry, a] of pads) { g.beginPath(); g.ellipse(x, y, rx + grow, ry + grow, a, 0, 7); g.fill() } }
  const c = sheet(), g = c.getContext('2d')!
  // Le corps : presque transparent au centre, plus rose vers le bord
  for (const [x, y, rx, ry, a] of pads) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(rx, ry)
    const t = g.createRadialGradient(-0.2, -0.25, 0.1, 0, 0, 1)
    t.addColorStop(0, 'rgba(255,214,232,.3)'); t.addColorStop(0.7, 'rgba(255,140,190,.5)'); t.addColorStop(1, 'rgba(255,96,160,.85)')
    g.fillStyle = t; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore()
  }
  // Le bord clair, puis les reflets
  const r = sheet(), q = r.getContext('2d')!
  q.fillStyle = '#fff2f8'; fill(q, 9); q.globalCompositeOperation = 'destination-out'; fill(q, 0)
  g.drawImage(r, 0, 0)
  g.fillStyle = 'rgba(255,255,255,.85)'
  for (const [x, y, rx, ry, a] of pads) { g.beginPath(); g.ellipse(x - rx * 0.5, y - ry * 0.56, rx * 0.2, ry * 0.1, a - 0.7, 0, 7); g.fill() }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Les Mugiwara dispersés : un portrait sur chaque île, et le vol qui les y a menés. */
export function createScattering(scene: THREE.Scene, overlay: HTMLElement, onSelect: (place: string) => void) {
  const home = PLACE.get('sabaody')!, from = toVec(home.lon, home.lat, 0.25), map = pawTexture()
  const sprite = () => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false })); o.visible = false; o.renderOrder = 4; o.center.set(PAD.x / 512, 1 - PAD.y / 512); scene.add(o); return o }
  /** Onde de choc au-dessus de Sabaody, à chaque coup de paume. */
  const blast = sprite()
  const flyers = [...SCATTER, { photo: 'luffy', name: 'Luffy', place: 'amazonlily', from: SPLIT.from }].map((s): Flyer => {
    const p = PLACE.get(s.place)!, el = document.createElement('button'), pos = toVec(p.lon, p.lat, Math.max(0, placeAltitude(p)) + 0.05)
    el.className = 'stray'; el.tabIndex = -1; el.style.display = 'none'
    el.innerHTML = `<img src="${import.meta.env.BASE_URL}images/primes/${s.photo}.webp" alt="" decoding="async" fetchpriority="low"><b></b>`
    el.lastElementChild!.textContent = s.name
    el.addEventListener('click', () => onSelect(s.place))
    overlay.append(el)
    if (s.from !== SPLIT.from) return { s, el, pos, rank: -1 } // seul le vol lancé par Kuma est connu
    const path = airRoute(home, p).map((g) => toVec(g.lon, g.lat, g.alt)), line = new Line2(new LineGeometry().setPositions(path.flatMap((v) => [v.x, v.y, v.z])), gustLine)
    line.computeLineDistances(); line.renderOrder = 2; line.visible = false
    scene.add(line)
    return { s, el, pos, path, line, paw: sprite(), rank: LAUNCH.indexOf(s.photo) }
  })
  const at = new THREE.Vector3()

  return {
    /** Ce que la caméra doit montrer : Sabaody, le monde entier, puis la chute de Luffy. */
    shot: (u: number) => (u < FIRST * 0.8 ? 'start' : u < 0.86 ? 'wide' : 'land') as 'start' | 'wide' | 'land',
    /** `air` : avancement de la scène du départ, de 0 à 1, ou `null` quand personne ne vole. `lost` : ceux qui sont déjà sur leur île. */
    update(o: { lost: Stray[]; air: number | null; limit: number; alt: number; width: number; project(v: THREE.Vector3): { x: number; y: number } | null }) {
      const known = o.limit >= SPLIT.from, step = Math.min(50, o.width * 0.098), size = clamp(o.alt * 0.055, 0.16, 1.1)
      let hit = -1
      for (const f of flyers) {
        let spot: THREE.Vector3 | null = o.lost.includes(f.s as Stray) ? f.pos : null, dx = 0, dy = 0, flying = false, fade = 1, drawn = 60
        if (o.air !== null) {
          const k = f.rank < 0 ? -1 : (o.air - FIRST - f.rank * GAP) / FLIGHT, end = known || f.s.place === 'amazonlily' ? 1 : LOST
          if (f.rank < 0) spot = null
          else if (k <= 0) { spot = from; dx = (f.rank - 4) * step; dy = -Math.abs(f.rank - 4) * -5 - 34 } // tous encore ensemble, en arc au-dessus de Sabaody
          else {
            const e = Math.min(smooth(0, 1, Math.min(1, k)) * 0.75 + Math.min(1, k) * 0.25, end), x = e * 60, i = Math.min(59, Math.floor(x))
            drawn = Math.max(1, Math.ceil(x)); flying = k < 1 && e < end
            spot = k >= 1 && end === 1 ? f.pos : at.copy(f.path![i]).lerp(f.path![i + 1], x - i)
            if (end < 1) fade = 1 - smooth(end - 0.16, end, e)
            if (k < 0.16) hit = k / 0.16
          }
          if (fade <= 0) spot = null
        }
        if (f.line) { f.line.visible = spot !== null && spot !== from; f.line.geometry.instanceCount = drawn }
        if (f.paw) { f.paw.visible = flying && !!spot; if (flying && spot) { f.paw.position.copy(spot); f.paw.scale.setScalar(size * 2.5); f.paw.material.opacity = fade } }
        const p = spot && o.project(spot)
        f.el.style.display = p ? '' : 'none'
        if (!p) continue
        f.el.classList.toggle('fly', flying); f.el.style.opacity = fade < 1 ? fade.toFixed(2) : ''
        f.el.style.transform = `translate(${(spot === from ? clamp(p.x, 4.7 * step, o.width - 4.7 * step) + dx : p.x).toFixed(1)}px,${(p.y + dy).toFixed(1)}px)`
      }
      blast.visible = hit >= 0
      if (hit >= 0) { blast.position.copy(from); blast.scale.setScalar(size * (1.5 + hit * 5)); blast.material.opacity = 1 - hit }
    },
  }
}
