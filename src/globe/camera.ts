import * as THREE from 'three'
import { DEG, R, clamp, lonDelta, smooth, toVec } from './math.ts'

const MIN_ALT = 0.8
/** Altitude sous laquelle la caméra entrerait dans la roche de Red Line, à l'aplomb du point donné. */
function clearance(p: THREE.Vector3): number {
  const lat = Math.asin(p.y / p.length()) / DEG, lon = Math.atan2(p.x, p.z) / DEG, off = Math.min(Math.abs(lon), 180 - Math.abs(lon)) * Math.cos(lat * DEG)
  const front = Math.abs(lon) < 90, peak = front ? 1.05 + 0.75 * (1 - smooth(4, 20, Math.abs(lat))) : 1.15
  return peak * (1 - smooth(3.2, 6.5, off))
}

/** Caméra orbitale : glisser pour tourner, molette ou pincement pour zoomer. Elle s'incline en approchant. */
export class GlobeCamera {
  readonly cam = new THREE.PerspectiveCamera(40, 1, 0.05, 500)
  lon = 24
  lat = 14
  alt = 40
  touched = false
  /** Réactivité des mouvements automatiques : plus haute quand le voyage accélère. */
  pace = 1
  onGesture: () => void = () => {}
  private goal: { lon: number; lat: number; alt: number } | null = null
  private vel = { lon: 0, lat: 0 }
  private zoomGoal = 0
  private pointers = new Map<number, { x: number; y: number }>()
  private moved = 0
  private h = 1
  private inset = { right: 0, bottom: 0 }
  private insetNow = { right: 0, bottom: 0 }
  private w = 1
  private off: (() => void)[] = []

  constructor(el: HTMLElement, private reduced: boolean) {
    const on = <K extends keyof WindowEventMap>(t: EventTarget, k: K, f: (e: WindowEventMap[K]) => void, o?: AddEventListenerOptions) => {
      t.addEventListener(k, f as EventListener, o)
      this.off.push(() => t.removeEventListener(k, f as EventListener, o))
    }
    on(el, 'pointerdown', (e) => {
      if (e.button) return
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (this.pointers.size === 1) this.moved = 0
      this.vel = { lon: 0, lat: 0 }
    })
    on(window, 'pointermove', (e) => this.move(e))
    const up = (e: PointerEvent) => this.pointers.delete(e.pointerId)
    on(window, 'pointerup', up)
    on(window, 'pointercancel', up)
    // Un glissement qui finit sur une étiquette ne doit pas l'ouvrir
    on(el, 'click', (e) => { if (this.moved > 6) { e.stopPropagation(); e.preventDefault() } }, { capture: true })
    on(el, 'wheel', (e) => { e.preventDefault(); this.zoom(Math.exp(clamp(e.deltaY, -120, 120) * 0.0022)) }, { passive: false })
    on(el, 'keydown', (e) => {
      const step = clamp(this.alt * 1.2, 1, 14)
      const k: Record<string, () => void> = {
        ArrowLeft: () => (this.lon -= step), ArrowRight: () => (this.lon += step),
        ArrowUp: () => (this.lat += step), ArrowDown: () => (this.lat -= step),
        '+': () => this.zoom(0.8), '=': () => this.zoom(0.8), '-': () => this.zoom(1.25),
      }
      if (e.target === el && k[e.key]) { e.preventDefault(); this.gesture(); k[e.key]() }
    })
  }

  get maxAlt() {
    const half = Math.atan(Math.tan(20 * DEG) * Math.min(1, this.w / this.h))
    return (R * (this.w < this.h ? 1.06 : 1.2)) / Math.sin(half) - R
  }
  private gesture() { this.touched = true; this.goal = null; this.onGesture() }

  zoom(f: number) {
    this.gesture()
    this.zoomGoal = clamp((this.zoomGoal || this.alt) * f, MIN_ALT, this.maxAlt)
  }

  private move(e: PointerEvent) {
    const p = this.pointers.get(e.pointerId)
    if (!p) return
    const others = [...this.pointers.entries()].filter(([id]) => id !== e.pointerId)
    const dx = e.clientX - p.x, dy = e.clientY - p.y
    this.moved += Math.abs(dx) + Math.abs(dy)
    if (this.moved > 6) this.gesture()
    if (others.length) {
      const o = others[0][1]
      const f = Math.hypot(p.x - o.x, p.y - o.y) / Math.max(1, Math.hypot(e.clientX - o.x, e.clientY - o.y))
      this.alt = clamp(this.alt * f, MIN_ALT, this.maxAlt)
      this.zoomGoal = 0
    }
    const k = Math.min(0.32, (2 * this.alt * Math.tan(20 * DEG)) / this.h / R / DEG) / this.pointers.size
    const dLon = (-dx * k) / Math.max(0.3, Math.cos(this.lat * DEG)), dLat = dy * k
    this.lon += dLon
    this.lat += dLat
    this.vel = others.length ? { lon: 0, lat: 0 } : { lon: dLon, lat: dLat }
    p.x = e.clientX
    p.y = e.clientY
  }

  flyTo(lon: number, lat: number, alt: number) {
    this.touched = true
    this.zoomGoal = 0
    this.vel = { lon: 0, lat: 0 }
    this.goal = { lon, lat, alt: clamp(alt, MIN_ALT, this.maxAlt) }
    if (this.reduced) { Object.assign(this, this.goal); this.goal = null }
  }
  home() { this.flyTo(this.lon, 14, this.maxAlt) }

  resize(w: number, h: number) { this.w = w; this.h = h; this.cam.aspect = w / h; this.alt = Math.min(this.alt, this.maxAlt) }
  /** Zone masquée par un panneau : le centre utile se décale d'autant. */
  setInset(right: number, bottom: number) { this.inset = { right, bottom } }

  update(dt: number) {
    const ease = 1 - Math.exp(-dt * 3.2 * this.pace)
    if (this.goal) {
      const g = this.goal, d = lonDelta(this.lon, g.lon)
      this.lon += d * ease
      this.lat += (g.lat - this.lat) * ease
      this.alt *= Math.pow(g.alt / this.alt, ease)
      if (Math.abs(d) + Math.abs(g.lat - this.lat) < 0.01 && Math.abs(g.alt / this.alt - 1) < 0.002) this.goal = null
    } else {
      if (this.zoomGoal) {
        this.alt *= Math.pow(this.zoomGoal / this.alt, 1 - Math.exp(-dt * 9))
        if (Math.abs(this.zoomGoal / this.alt - 1) < 0.002) this.zoomGoal = 0
      }
      if (!this.pointers.size) {
        this.lon += this.vel.lon
        this.lat += this.vel.lat
        const k = this.reduced ? 0 : Math.exp(-dt * 4)
        this.vel.lon *= k
        this.vel.lat *= k
        if (!this.touched && !this.reduced) this.lon += dt * 2
      }
    }
    this.lat = clamp(this.lat, -78, 78)
    this.lon = ((this.lon + 540) % 360) - 180

    const tilt = 0.95 * (1 - smooth(2, 13, this.alt)), a = this.lon * DEG, b = this.lat * DEG
    const up = toVec(this.lon, this.lat).normalize()
    const north = new THREE.Vector3(-Math.sin(b) * Math.sin(a), Math.cos(b), -Math.sin(b) * Math.cos(a))
    const target = up.clone().multiplyScalar(R)
    this.cam.position.copy(target).addScaledVector(up, this.alt * Math.cos(tilt)).addScaledVector(north, -this.alt * Math.sin(tilt))
    const low = clearance(this.cam.position) - (this.cam.position.length() - R)
    if (low > 0) this.cam.position.addScaledVector(this.cam.position.clone().normalize(), low)
    this.cam.up.copy(north)
    this.cam.lookAt(target)
    for (const k of ['right', 'bottom'] as const) this.insetNow[k] += (this.inset[k] - this.insetNow[k]) * ease
    this.cam.setViewOffset(this.w, this.h, this.insetNow.right / 2, this.insetNow.bottom / 2, this.w, this.h)
    this.cam.near = Math.max(0.05, this.alt * 0.12)
    this.cam.far = this.alt + 260
    this.cam.updateProjectionMatrix()
    this.cam.updateMatrixWorld()
  }
  dispose() { this.off.forEach((f) => f()) }
}
