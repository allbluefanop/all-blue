import * as THREE from 'three'
import { seams } from './emblems.ts'
import { paintMaterial } from './materials.ts'
import { smooth } from './math.ts'
import { Sculpt } from './sculpt.ts'

export type V3 = [number, number, number]
type Pen = CanvasRenderingContext2D

const texture = (w: number, h: number, draw: (g: Pen, w: number, h: number) => void) => {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d')!, w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}
/** Bordage : des planches décalées, chacune avec sa nuance, ses joints et ses clous. */
export function planks(g: Pen, x: number, y: number, w: number, h: number, color: string, rows: number, long = 150) {
  g.fillStyle = color; g.fillRect(x, y, w, h)
  const k = h / rows
  for (let i = 0; i < rows; i++) {
    for (let j = -1; j * long < w; j++) {
      const a = Math.max(x, x + j * long + ((i * 67) % long)), b = Math.min(x + w, x + (j + 1) * long + ((i * 67) % long)), n = Math.sin(i * 12.9 + j * 78.2) * 43758.5, v = n - Math.floor(n)
      if (b <= a) continue
      g.fillStyle = v > 0.5 ? `rgba(255,235,200,${(v - 0.5) * 0.22})` : `rgba(20,8,4,${(0.5 - v) * 0.3})`; g.fillRect(a, y + i * k, b - a, k)
      g.fillStyle = 'rgba(15,6,4,.5)'; g.fillRect(b - 1, y + i * k, 1.5, k)
    }
    g.fillStyle = 'rgba(15,6,4,.42)'; g.fillRect(x, y + i * k, w, 1.4)
    g.fillStyle = 'rgba(255,240,215,.13)'; g.fillRect(x, y + i * k + 1.4, w, 1.2)
  }
}
const deckCache = new Map<string, THREE.Material>()
const deckMaterial = (c: string, grass = false) => {
  let m = deckCache.get(c)
  if (!m) deckCache.set(c, (m = new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide, map: texture(512, 512, (g, w, h) => {
    if (!grass) { g.translate(w, 0); g.rotate(Math.PI / 2); return planks(g, 0, 0, h, w, c, 18, 170) }
    g.fillStyle = c; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 5000; i++) { g.fillStyle = i % 2 ? 'rgba(210,245,120,.16)' : 'rgba(20,70,20,.16)'; g.fillRect((i * 7919) % w, (i * 104729) % h, 2, 5) }
  }) })))
  return m
}

export interface HullPlan {
  len: number; beam: number
  /** Tirant d'eau et hauteur du bord au milieu du navire. */
  low: number; mid: number
  /** Relèvement de la proue et de la poupe. */
  bow: number; stern: number
  /** Gaillards : à partir de `at` (-1 proue, 1 poupe), le bord monte de `up`. */
  fore?: { at: number; up: number }; aft?: { at: number; up: number }
  /** Élancement de l'étrave, finesse de la proue (2 = ronde), resserrement de la poupe. */
  rake?: number; sharp?: number; taper?: number
  rim: string; deck: string; grass?: boolean; wall?: string; bulwark?: number
  /** Peinture du flanc, 1024 × 256 : la proue à gauche, le plat-bord en haut. */
  paint(g: Pen, w: number, h: number): void
  back: string
}

/** Un navire en construction : la proue est vers -z, la flottaison à y = 0. */
export class Ship {
  s = new Sculpt()
  group = new THREE.Group()
  plan!: HullPlan

  top(t: number) {
    const p = this.plan
    return p.mid + (t < 0 ? p.bow * (-t) ** 2.2 : p.stern * t * t) + (p.fore ? p.fore.up * smooth(p.fore.at + 0.05, p.fore.at - 0.05, t) : 0) + (p.aft ? p.aft.up * smooth(p.aft.at - 0.05, p.aft.at + 0.05, t) : 0)
  }
  private half(t: number) { const p = this.plan; return (p.beam / 2) * (t < 0 ? Math.max(0, 1 - (-t) ** (p.sharp ?? 2.4)) ** 0.62 : 1 - (p.taper ?? 0.24) * t * t) }
  /** Point de la coque : `t` de la proue (-1) à la poupe (1), `k` de la quille (0) au plat-bord (1). */
  on(t: number, k: number, side = 1, out = 1): V3 {
    const p = this.plan, low = p.low * (1 - 0.55 * Math.max(0, -t) ** 4), y = -low + (this.top(t) + low) * k
    const f = Math.sin(Math.min(1, k * 1.22) * Math.PI * 0.5) ** 0.72 * (1 - 0.07 * smooth(0.82, 1, k))
    return [side * this.half(t) * f * out, y, (t * p.len) / 2 - (p.rake ?? 0.05) * k ** 1.5 * Math.max(0, -t) ** 3 + 0.02 * k * Math.max(0, t) ** 3]
  }
  deckAt(t: number) { return this.top(t) - (this.plan.bulwark ?? 0.022) }

  hull(plan: HullPlan) {
    this.plan = plan
    const N = 72, M = 14
    const skin = (side: number, out: number, from: number) => {
      const pos: number[] = [], uv: number[] = [], idx: number[] = []
      for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const t = (i / N) * 2 - 1, k = from + (j / M) * (1 - from); pos.push(...this.on(t, k, side, out)); uv.push((t + 1) / 2, k) }
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; side * out > 0 && out === 1 || (out < 1 && side < 0) ? idx.push(a, a + 1, b, a + 1, b + 1, b) : idx.push(a, b, a + 1, a + 1, b, b + 1) }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
      return g
    }
    const paint = new THREE.MeshStandardMaterial({ map: texture(1024, 256, plan.paint), roughness: 0.75 })
    for (const d of [-1, 1]) {
      const m = new THREE.Mesh(skin(d, 1, 0), paint)
      m.castShadow = m.receiveShadow = true
      this.group.add(m)
      this.s.add(skin(d, 0.955, 0.5), plan.wall ?? plan.back) // pavois, côté pont
      this.s.tube(plan.rim, Array.from({ length: 37 }, (_, i) => this.on((i / 36) * 2 - 1, 1, d, 0.98)), 0.0052, 0.0052, 72, 8)
    }
    // Tableau arrière
    const back: number[] = [], bi: number[] = []
    for (let j = 0; j <= M; j++) back.push(...this.on(1, j / M, -1), ...this.on(1, j / M, 1))
    for (let j = 0; j < M; j++) { const a = j * 2; bi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
    const tb = new THREE.BufferGeometry(); tb.setAttribute('position', new THREE.Float32BufferAttribute(back, 3)); tb.setIndex(bi); tb.computeVertexNormals(); this.s.add(tb, plan.back)
    this.rope(plan.rim, this.on(1, 1, -1), this.on(1, 1, 1), 0.0052)
    // Pont
    const d: number[] = [], du: number[] = [], di: number[] = []
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * 2 - 1, y = this.deckAt(t), low = plan.low * (1 - 0.55 * Math.max(0, -t) ** 4), k = (y + low) / (this.top(t) + low)
      for (const e of [-1, 1]) { const p = this.on(t, k, e, 0.965); d.push(p[0], y, p[2]); du.push(p[0] * 5 + 0.5, p[2] * 2.4 + 0.5) }
      if (i < N) { const a = i * 2; di.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) }
    }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(d, 3)); dg.setAttribute('uv', new THREE.Float32BufferAttribute(du, 2)); dg.setIndex(di); dg.computeVertexNormals()
    const deck = new THREE.Mesh(dg, deckMaterial(plan.deck, plan.grass)); deck.receiveShadow = true
    this.group.add(deck)
    return this
  }
  /** Cordage, vergue ou barre : un cylindre entre deux points. */
  rope(c: string, a: V3, b: V3, r = 0.0014, r2 = r, seg = 6) {
    const u = new THREE.Vector3(...a), v = new THREE.Vector3(...b), d = v.clone().sub(u), g = new THREE.CylinderGeometry(r2, r, d.length(), seg)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()))
    this.s.add(g, c, u.add(v).multiplyScalar(0.5).toArray() as V3)
  }
  /** Garde-corps à balustres le long du bord, entre deux positions. */
  rail(c: string, from: number, to: number, n: number, h = 0.022, out = 0.97) {
    for (const d of [-1, 1]) {
      const pts = Array.from({ length: n + 1 }, (_, i) => this.on(from + ((to - from) * i) / n, 1, d, out))
      pts.forEach(([x, y, z], i) => { this.s.cyl(c, x, y, z, 0.0022, 0.0026, h, 6); if (i) this.rope(c, [pts[i - 1][0], pts[i - 1][1] + h, pts[i - 1][2]], [x, y + h, z], 0.0032) })
    }
  }
  /** Garde-corps rectangulaire autour d'une terrasse. */
  terrace(c: string, x: number, y: number, z: number, w: number, d: number, h = 0.018, step = 0.014) {
    for (const e of [-1, 1]) { this.s.box(c, x, y + h, z + (e * d) / 2, w, 0.004, 0.004); this.s.box(c, x + (e * w) / 2, y + h, z, 0.004, 0.004, d) }
    for (let i = 0; i <= Math.round(w / step); i++) for (const e of [-1, 1]) this.s.box(c, x - w / 2 + (i * w) / Math.round(w / step), y, z + (e * d) / 2, 0.003, h, 0.003)
    for (let i = 1; i < Math.round(d / step); i++) for (const e of [-1, 1]) this.s.box(c, x + (e * w) / 2, y, z - d / 2 + (i * d) / Math.round(d / step), 0.003, h, 0.003)
  }
  mast(z: number, y: number, h: number, c = '#5f3d26', r = 0.012) { this.s.cyl(c, 0, y, z, r * 0.62, r, h, 14); for (const k of [0.12, 0.2]) this.s.cyl('#c9ab78', 0, y + h * k, z, r * 1.08, r * 1.08, 0.008, 14) }
  /** Nid-de-pie en tonneau. */
  nest(y: number, z: number, c = '#8f5f38', r = 0.03) {
    this.s.lathe(c, 0, y, z, [[0.008, 0], [r * 0.78, 0.004], [r, 0.03], [r * 0.93, 0.03], [r * 0.72, 0.008], [0, 0.008]], 22)
    this.s.add(new THREE.TorusGeometry(r * 0.97, 0.0028, 6, 24).rotateX(Math.PI / 2), '#5a3a22', [0, y + 0.029, z]); this.s.add(new THREE.TorusGeometry(r * 0.87, 0.0022, 6, 24).rotateX(Math.PI / 2), '#5a3a22', [0, y + 0.014, z])
  }
  /** Haubans : trois câbles par bord, reliés d'échelons. */
  shrouds(z: number, y: number, t: number, c = '#3a2c22', spread = 0.1) {
    for (const d of [-1, 1]) {
      const feet = [-1, 0, 1].map((i) => this.on(t + i * spread, 1, d, 1)), head: V3 = [d * 0.006, y, z]
      for (const f of feet) this.rope(c, f, head, 0.0013)
      for (let k = 1; k < 10; k++) { const q = k / 11, at = (f: V3): V3 => [f[0] + (head[0] - f[0]) * q, f[1] + (head[1] - f[1]) * q, f[2] + (head[2] - f[2]) * q]; this.rope(c, at(feet[0]), at(feet[2]), 0.0008, 0.0008, 4) }
    }
  }
  yard(y: number, z: number, w: number, c = '#6b452b') {
    for (const d of [-1, 1]) this.rope(c, [0, y, z], [(d * w) / 2, y, z], 0.0068, 0.0042, 10)
    for (let i = 0; i <= 12; i++) this.s.add(new THREE.TorusGeometry(0.0072, 0.0014, 5, 10).rotateY(Math.PI / 2), '#d9c290', [(i / 12 - 0.5) * w * 0.94, y, z])
  }
  /** Voile carrée gonflée vers l'avant ; le haut est à `y`, la vergue la porte. */
  sail(o: { w: number; h: number; y: number; z: number; tex?: THREE.Texture; cloth?: string; belly?: number; flare?: number; yard?: string; foot?: boolean }) {
    const g = new THREE.PlaneGeometry(1, 1, 60, 18), a = g.getAttribute('position'), belly = o.belly ?? 0.2
    for (let i = 0; i < a.count; i++) {
      const u = a.getX(i), v = 0.5 - a.getY(i), side = 1 + (o.flare ?? 0.1) * v - 0.05 * Math.sin(v * Math.PI)
      const puff = Math.sin(Math.min(1, v * 0.86 + 0.02) * Math.PI) ** 0.75 * Math.cos(u * Math.PI * 0.62)
      a.setXYZ(i, u * o.w * side, -v * o.h * (1 - 0.09 * v * Math.cos(u * Math.PI)), -belly * o.h * puff - 0.0035 * Math.abs(Math.sin((u + 0.5) * 12 * Math.PI)) * Math.sin(v * Math.PI))
    }
    g.computeVertexNormals()
    const uv = g.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)) // lue depuis la proue
    this.cloth(g, o.tex ?? sheet(o.cloth ?? '#fbf7ec'), [0, o.y - 0.006, o.z - 0.012])
    this.yard(o.y, o.z - 0.012, o.w * 1.12, o.yard)
    if (o.foot) this.yard(o.y - o.h * 1.0, o.z - 0.012, o.w * 1.14, o.yard)
    for (const d of [-1, 1]) this.rope('#3a2c22', [d * o.w * 0.55, o.y, o.z - 0.012], [0, o.y + 0.07, o.z], 0.0011)
  }
  /** Voile triangulaire (ou à quatre coins) tendue dans l'axe du navire. */
  fin(pts: [y: number, z: number][], tex: THREE.Texture, belly = 0.02) {
    const [A, B, C, D] = pts.length === 4 ? pts : [pts[0], pts[1], pts[2], pts[2]], g = new THREE.PlaneGeometry(1, 1, 16, 16), a = g.getAttribute('position')
    for (let i = 0; i < a.count; i++) { const u = a.getX(i) + 0.5, v = 0.5 - a.getY(i), m = (k: 0 | 1) => (A[k] * (1 - u) + B[k] * u) * (1 - v) + (D[k] * (1 - u) + C[k] * u) * v; a.setXYZ(i, belly * Math.sin(u * Math.PI) * Math.sin(Math.min(1, v + 0.2) * Math.PI), m(0), m(1)) }
    g.computeVertexNormals()
    this.cloth(g, tex, [0, 0, 0])
  }
  private cloth(g: THREE.BufferGeometry, map: THREE.Texture, p: V3) {
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.24, side: THREE.DoubleSide, roughness: 0.92 }))
    m.position.set(...p); m.castShadow = true
    this.group.add(m)
  }
  /** Pavillon ondulant en haut d'un mât. */
  flag(tex: THREE.Texture, y: number, z: number, k = 1) {
    this.s.cyl('#4a3323', 0, y - 0.05 * k, z, 0.0025, 0.0035, 0.115 * k, 8)
    const g = new THREE.PlaneGeometry(0.085 * k, 0.056 * k, 14, 4), a = g.getAttribute('position')
    for (let i = 0; i < a.count; i++) { const u = a.getX(i) / (0.085 * k) + 0.5; a.setZ(i, Math.sin(u * 7) * 0.006 * k * u) }
    g.rotateY(-Math.PI / 2); g.computeVertexNormals()
    this.cloth(g, tex, [0, y + 0.036 * k, z + 0.044 * k])
  }
  /** Hublots cerclés sur les deux flancs. */
  ports(ts: number[], k: number, r = 0.0085, ring = '#d9b45a', glass = '#7fd0ea') {
    for (const t of ts) for (const d of [-1, 1]) {
      const p = this.on(t, k, d, 1.005), q = this.on(t + 0.03, k, d, 1.005), ry = Math.atan2(q[0] - p[0], q[2] - p[2])
      this.s.at(p, ry + (d * Math.PI) / 2, 1, () => { this.s.add(new THREE.TorusGeometry(r, r * 0.26, 8, 20), ring); this.s.add(new THREE.CircleGeometry(r, 18), glass, [0, 0, 0.0004]); this.s.add(new THREE.CircleGeometry(r, 18).rotateY(Math.PI), glass, [0, 0, -0.0004]) })
    }
  }
  windows(x: number, y: number, z0: number, n: number, step: number, c = '#8fdcf0', frame = '#fbf6ea') { for (let i = 0; i < n; i++) for (const d of [-1, 1]) { this.s.box(frame, d * x, y - 0.003, z0 + i * step, 0.004, 0.024, 0.019); this.s.box(c, d * (x + 0.0012), y, z0 + i * step, 0.004, 0.018, 0.013); this.s.box(frame, d * (x + 0.0022), y, z0 + i * step, 0.004, 0.018, 0.0018) } }
  /** Volute, motif d'Oda qu'on retrouve sur le Merry et le Sunny. */
  scroll(c: string, x: number, y: number, z: number, r: number, turn = 1) {
    for (const d of [-1, 1]) this.s.tube(c, Array.from({ length: 22 }, (_, i): V3 => { const q = i / 21, a = turn * (q * 9.2 + 0.4), k = r * (1 - q * 0.82); return [d * x, y + Math.sin(a) * k, z + Math.cos(a) * k] }), r * 0.24, r * 0.12, 44, 8)
  }
  lantern(x: number, y: number, z: number, c = '#2f2b38') { this.s.cyl(c, x, y, z, 0.002, 0.0026, 0.03, 6); this.s.cyl('#ffd97a', x, y + 0.03, z, 0.0075, 0.006, 0.014, 8); this.s.lathe(c, x, y + 0.044, z, [[0.011, 0], [0.004, 0.008], [0, 0.017]], 8); this.s.cyl(c, x, y + 0.028, z, 0.008, 0.007, 0.003, 8) }
  done() { const m = new THREE.Mesh(this.s.geometry(), paintMaterial); m.castShadow = m.receiveShadow = true; this.group.add(m); return this.group }
}

const sheets = new Map<string, THREE.Texture>()
/** Toile unie ou rayée. */
export function sheet(c: string, stripe?: string): THREE.Texture {
  const key = c + stripe
  let t = sheets.get(key)
  if (!t) sheets.set(key, (t = texture(256, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); if (stripe) { g.fillStyle = stripe; for (let i = 0; i < 6; i++) g.fillRect(0, (i * h) / 6, w, h / 12) } else seams(g, w, h) })))
  return t
}
/** Toile portant un mot. */
export const lettered = (cloth: string, ink: string, text: string, draw?: (g: Pen) => void, tall = 1) => texture(512, 512, (g, w, h) => { g.fillStyle = cloth; g.fillRect(0, 0, w, h); seams(g, w, h); g.fillStyle = ink; g.font = '900 104px Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; if (text) { g.save(); g.translate(w / 2, h * (draw ? 0.74 : 0.5)); g.scale(1, tall); g.fillText(text, 0, 0, w * 0.86); g.restore() } draw?.(g) })
