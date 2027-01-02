import * as THREE from 'three'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { PLACE } from '../data/index.ts'
import { LAUNCH, SCATTER, SPLIT, type Stray } from '../data/scatter.ts'
import { blow } from '../sound.ts'
import { R, clamp, smooth, toVec } from './math.ts'
import { placeAltitude } from './model.ts'
import { airRoute } from './routes.ts'

/** Trace laissée dans le ciel par le trajet de Luffy, sur la carte. */
export const gustLine = new LineMaterial({ color: '#ffd3e6', linewidth: 1.8, dashed: true, dashSize: 0.09, gapSize: 0.08, transparent: true, opacity: 0.75 })
/** Durée de toute la scène, en secondes. */
export const GUST = 18
/** Quand chacun est frappé, dans l'ordre de `LAUNCH` : Zoro seul, puis de plus en plus vite, un silence, et Luffy. */
const HITS = [0.12, 0.22, 0.275, 0.325, 0.37, 0.415, 0.46, 0.505, 0.67], FLIGHT = 0.3
/** Un lecteur qui ne connaît pas encore les destinations voit la lumière se perdre en plein ciel. */
const LOST = 0.45

/** Empreinte de la paume de Kuma : de l'air comprimé, presque invisible, avec un bord de lumière. Les doigts pointent vers le haut. */
function pawStamp() {
  const S = 256, c = document.createElement('canvas'), g = c.getContext('2d')!
  c.width = c.height = S
  for (const [x, y, rx, ry, a] of [[128, 160, 68, 56, 0], [42, 112, 20, 29, -0.45], [92, 62, 22, 31, -0.14], [164, 62, 22, 31, 0.14], [214, 112, 20, 29, 0.45]]) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(rx, ry)
    const t = g.createRadialGradient(0, 0, 0.35, 0, 0, 1)
    t.addColorStop(0, 'rgba(255,200,225,.05)'); t.addColorStop(0.72, 'rgba(255,190,220,.22)'); t.addColorStop(0.93, 'rgba(255,240,248,.95)'); t.addColorStop(1, 'rgba(255,210,232,0)')
    g.fillStyle = t; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore()
  }
  return c
}

/** Les Mugiwara dispersés : un portrait sur chaque île, et la scène du départ. */
export function createScattering(overlay: HTMLElement, onSelect: (place: string) => void) {
  const home = PLACE.get('sabaody')!, from = toVec(home.lon, home.lat, 0.12), photo = (id: string) => `${import.meta.env.BASE_URL}images/primes/${id}.webp`
  const pins = SCATTER.map((s) => {
    const p = PLACE.get(s.place)!, el = document.createElement('button')
    el.className = 'stray'; el.tabIndex = -1; el.style.display = 'none'
    el.innerHTML = `<img src="${photo(s.photo)}" alt="" decoding="async" fetchpriority="low"><b></b>`
    el.lastElementChild!.textContent = s.name
    el.addEventListener('click', () => onSelect(s.place))
    overlay.append(el)
    return { s, el, pos: toVec(p.lon, p.lat, Math.max(0, placeAltitude(p)) + 0.05) }
  })
  const flights = LAUNCH.map((id) => {
    const s = id === 'luffy' ? { name: 'Luffy', place: 'amazonlily' } : SCATTER.find((x) => x.photo === id && x.from === SPLIT.from)!
    return { name: s.name, place: s.place, path: airRoute(home, PLACE.get(s.place)!).map((g) => toVec(g.lon, g.lat, g.alt)) }
  })
  // La scène se joue par-dessus le globe : un voile de nuit, les traits de lumière, puis les neuf portraits
  const stage = document.createElement('div'), sky = document.createElement('canvas'), cuts = document.createElement('ol'), name = document.createElement('p'), g = sky.getContext('2d')!, paw = pawStamp()
  stage.className = 'gust'; stage.ariaHidden = 'true'
  cuts.innerHTML = LAUNCH.map((id) => `<li><img src="${photo(id)}" alt="" decoding="async" fetchpriority="low"></li>`).join('')
  stage.append(sky, cuts, name)
  overlay.before(stage)
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, at = new THREE.Vector3(), ray = new THREE.Vector3()
  let live = false, struck = -1

  const open = (yes: boolean) => {
    if (live === yes) return
    live = yes; struck = -1
    document.documentElement.classList.toggle('gust-on', yes)
    if (yes) { name.textContent = ''; for (const li of cuts.children) li.className = '' }
  }

  return {
    /** Ce que la caméra doit montrer : Sabaody, le monde entier, Sabaody encore pour Luffy resté seul, puis sa chute. */
    shot: (u: number) => (u < 0.18 || (u > 0.585 && u < 0.72) ? 'start' : u < 0.78 ? 'wide' : 'land') as 'start' | 'wide' | 'land',
    /** `air` : avancement de la scène du départ, de 0 à 1, ou `null` quand personne ne vole. `lost` : ceux qui sont déjà sur leur île. */
    update(o: { lost: Stray[]; air: number | null; limit: number; cam: THREE.PerspectiveCamera; alt: number; size: { w: number; h: number }; project(v: THREE.Vector3): { x: number; y: number } | null }) {
      for (const f of pins) {
        const p = o.air === null && o.lost.includes(f.s) ? o.project(f.pos) : null
        f.el.style.display = p ? '' : 'none'
        if (p) f.el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`
      }
      open(o.air !== null)
      if (o.air === null) return
      const air = o.air, { w, h } = o.size, eye = o.cam.position, known = o.limit >= SPLIT.from
      if (sky.width !== w || sky.height !== h) { sky.width = w; sky.height = h }
      g.clearRect(0, 0, w, h); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'
      /** Position à l'écran, ou `null` si la planète cache ce point. */
      const see = (v: THREE.Vector3) => {
        const far = ray.subVectors(v, eye).length(), near = -eye.dot(ray.divideScalar(far))
        if (near > 0 && near < far && eye.lengthSq() - near * near < R * R) return null
        at.copy(v).project(o.cam)
        return at.z > 1 ? null : { x: (at.x * 0.5 + 0.5) * w, y: (-at.y * 0.5 + 0.5) * h }
      }
      const unit = clamp(150 / o.alt, 9, 34), v = new THREE.Vector3(), on = (path: THREE.Vector3[], e: number) => { const x = clamp(e, 0, 0.9999) * (path.length - 1), i = Math.floor(x); return v.copy(path[i]).lerp(path[i + 1], x - i) }
      const last = HITS.findLastIndex((t) => air >= t)
      if (last > struck) {
        // Un saut dans la frise n'est pas une suite de coups : seul le dernier se fait entendre
        for (let i = 0; i <= last; i++) cuts.children[i].className = i === last ? 'gone now' : 'gone'
        struck = last; name.textContent = flights[last].name; name.style.animation = 'none'; void name.offsetWidth; name.style.animation = ''
        if (air - HITS[last] < 0.03) { blow(last === 8 ? 1 : 0.7); if (!calm) overlay.parentElement!.animate([{ translate: '0 0' }, { translate: '-5px 3px' }, { translate: '4px -3px' }, { translate: '-2px 1px' }, { translate: '0 0' }], 260) }
      }
      flights.forEach((f, n) => {
        const k = (air - HITS[n]) / FLIGHT
        if (k <= 0) return
        const end = known || n === 8 ? 1 : LOST, raw = smooth(0, 1, Math.min(1, k)) * 0.6 + Math.min(1, k) * 0.4, e = Math.min(raw, end), fade = end < 1 ? 1 - smooth(end - 0.16, end, raw) : 1 - smooth(1, 1.25, k)
        // Le sillage reste un instant dans le ciel, puis s'efface
        const trace = end < 1 ? fade : 1 - smooth(1, 2.2, k)
        if (trace > 0) {
          g.strokeStyle = `rgba(255,214,232,${(0.3 * trace).toFixed(3)})`; g.lineWidth = 1; g.beginPath()
          for (let i = 0, pen = false; i <= 60 * e; i++) { const p = see(f.path[i]); if (p) { if (pen) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y) } pen = !!p }
          g.stroke()
        }
        if (fade > 0) {
          const tail = 0.05 + 0.16 * Math.sin(Math.min(1, k) * Math.PI), N = 22, pts = Array.from({ length: N + 1 }, (_, i) => (e - tail * (1 - i / N) < 0 ? null : see(on(f.path, e - tail * (1 - i / N)))))
          for (const [wide, color, force] of [[1, '255,120,180', 0.16], [0.42, '255,190,220', 0.4], [0.14, '255,255,255', 0.95]] as const) for (let i = 1; i <= N; i++) {
            const a = pts[i - 1], b = pts[i], q = i / N
            if (!a || !b) continue
            g.strokeStyle = `rgba(${color},${(force * q * q * fade).toFixed(3)})`; g.lineWidth = Math.max(0.6, unit * 0.7 * wide * q); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke()
          }
          const p = pts[N], before = pts[N - 2]
          if (p && k < 1) {
            // La bulle en forme de coussinet, les doigts vers l'avant
            g.save(); g.translate(p.x, p.y); if (before) g.rotate(Math.atan2(p.y - before.y, p.x - before.x) + Math.PI / 2)
            g.globalAlpha = fade; g.drawImage(paw, -unit, -unit * 1.15, unit * 2, unit * 2); g.restore()
          }
          if (p) { const q = unit * (k < 1 ? 1.5 : 1.5 + (k - 1) * 12), t = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, q); t.addColorStop(0, `rgba(255,245,250,${(0.8 * fade).toFixed(3)})`); t.addColorStop(0.25, `rgba(255,170,210,${(0.3 * fade).toFixed(3)})`); t.addColorStop(1, 'rgba(255,120,180,0)'); g.fillStyle = t; g.fillRect(p.x - q, p.y - q, q * 2, q * 2) }
        }
      })
      // Le coup : l'empreinte s'imprime dans l'air au-dessus de Sabaody, puis l'onde s'étend
      const hit = last < 0 ? 1 : (air - HITS[last]) * GUST / 1.15, p = hit < 1 ? see(from) : null
      if (p) {
        const out = 1 - (1 - hit) ** 3, big = unit * 3.4 * (0.75 + out * 0.5)
        g.globalAlpha = (1 - hit) ** 1.6; g.drawImage(paw, p.x - big, p.y - big * 1.15, big * 2, big * 2); g.globalAlpha = 1
        for (const [reach, force] of [[8, 0.8], [5, 0.4]]) { g.strokeStyle = `rgba(255,236,245,${(force * (1 - hit) ** 2).toFixed(3)})`; g.lineWidth = 1 + 5 * (1 - hit); g.beginPath(); g.ellipse(p.x, p.y, unit * reach * out, unit * reach * out * 0.62, 0, 0, 7); g.stroke() }
      }
    },
  }
}
