import * as THREE from 'three'
import { noise } from './math.ts'

type V3 = [number, number, number]

/** Boules bosselées de rayon 1, calculées une seule fois : quelques variantes suffisent à l'œil. */
const blobs = new Map<string, { g: THREE.BufferGeometry; lit: number[] }>()
function blob(variant: number, bumps: number, detail: number) {
  const key = `${variant}/${bumps}/${detail}`, known = blobs.get(key)
  if (known) return known
  const g = new THREE.IcosahedronGeometry(1, detail), a = g.getAttribute('position'), n = g.getAttribute('normal'), o = variant * 17 + 50, lit: number[] = []
  const v = new THREE.Vector3(), p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], f = new THREE.Vector3(), e = new THREE.Vector3()
  for (let i = 0; i < a.count; i++) {
    v.fromBufferAttribute(a, i)
    const k = 1 - bumps * 0.5 + bumps * (0.65 * noise(v.x * 2.4 + v.y + o, v.z * 2.4 - v.y + o) + 0.35 * noise(v.x * 6 + v.y * 5 + o, v.z * 6 - v.y * 4 + o))
    a.setXYZ(i, v.x * k, v.y * k, v.z * k)
    lit.push(Math.min(1, Math.max(0, (k - 1) * 2.2 + 0.55 + v.y * k * 0.45)))
  }
  for (let i = 0; i < a.count; i += 3) { // normale entre la facette et la sphère : du relief sans arêtes
    p.forEach((q, j) => q.fromBufferAttribute(a, i + j))
    f.copy(p[1]).sub(p[0]).cross(e.copy(p[2]).sub(p[0])).normalize()
    p.forEach((q, j) => { q.normalize().lerp(f, 0.16).normalize(); n.setXYZ(i + j, q.x, q.y, q.z) })
  }
  const made = { g, lit }
  blobs.set(key, made)
  return made
}

/** Assemble des volumes colorés en une seule géométrie, en gardant leurs normales lisses. */
export class Sculpt {
  private pos: number[] = []
  private nor: number[] = []
  private col: number[] = []
  private c = new THREE.Color()
  private count = 0
  private stack = [new THREE.Matrix4()]

  /** Applique un repère local à tout ce qui est ajouté dans `fn`. */
  at(p: V3, rotY: number, scale: number, fn: () => void) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotY, 0)), new THREE.Vector3(scale, scale, scale))
    this.stack.push(this.stack.at(-1)!.clone().multiply(m))
    fn()
    this.stack.pop()
  }
  add(geo: THREE.BufferGeometry, color: string | ((x: number, y: number, z: number) => string), p: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], sc: V3 = [1, 1, 1]) {
    const g = geo.index ? geo.toNonIndexed() : geo, q = g.getAttribute('position')
    if (typeof color === 'string') this.c.set(color)
    for (let i = 0; i < q.count; i++) {
      if (typeof color !== 'string') this.c.set(color(q.getX(i), q.getY(i), q.getZ(i)))
      this.col.push(this.c.r, this.c.g, this.c.b)
    }
    return this.place(g, p, rot, sc)
  }
  /** Ajoute positions et normales transformées, sans modifier la géométrie source. */
  private place(g: THREE.BufferGeometry, p: V3, rot: V3, sc: V3) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...sc)).premultiply(this.stack.at(-1)!)
    const nm = new THREE.Matrix3().getNormalMatrix(m), q = g.getAttribute('position'), n = g.getAttribute('normal'), v = new THREE.Vector3()
    for (let i = 0; i < q.count; i++) {
      v.fromBufferAttribute(q, i).applyMatrix4(m); this.pos.push(v.x, v.y, v.z)
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.nor.push(v.x, v.y, v.z)
    }
    return this
  }
  /** Les volumes posés au sol prennent `y` comme base. */
  box(c: string, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0) { return this.add(new THREE.BoxGeometry(w, h, d), c, [x, y + h / 2, z], [0, ry, 0]) }
  cyl(c: string, x: number, y: number, z: number, top: number, bottom: number, h: number, seg = 28) { return this.add(new THREE.CylinderGeometry(top, bottom, h, seg), c, [x, y + h / 2, z]) }
  ball(c: string, x: number, y: number, z: number, r: number, sy = 1, sz = 1) { const k = r < 0.012 ? 10 : r < 0.03 ? 16 : 28; return this.add(new THREE.SphereGeometry(r, k, Math.round(k * 0.7)), c, [x, y, z], [0, 0, 0], [1, sy, sz]) }
  /** Boule bosselée : feuillage, nuage ou rocher selon la couleur et l'amplitude. */
  puff(c: string, x: number, y: number, z: number, r: number, sy = 1, bumps = 0.42, shade = 0.62) {
    const { g, lit } = blob(this.count++ % 6, bumps, r > 0.3 ? 12 : r > 0.1 ? 5 : r > 0.04 ? 3 : 2)
    const to = new THREE.Color(c), dark = to.clone().multiplyScalar(shade), mix = new THREE.Color()
    this.place(g, [x, y, z], [0, 0, 0], [r, r * sy, r])
    for (const k of lit) { mix.copy(dark).lerp(to, k); this.col.push(mix.r, mix.g, mix.b) }
    return this
  }
  dome(c: string, x: number, y: number, z: number, r: number, sy = 1) { return this.add(new THREE.SphereGeometry(r, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), c, [x, y, z], [0, 0, 0], [1, sy, 1]) }
  lathe(c: string | ((x: number, y: number, z: number) => string), x: number, y: number, z: number, profile: [number, number][], seg = 36) {
    return this.add(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), seg), c, [x, y, z])
  }
  tube(c: string, pts: V3[], r0: number, r1 = r0, seg = 24, radial = 10) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)))
    const g = new THREE.TubeGeometry(curve, seg, 1, radial), a = g.getAttribute('position'), v = new THREE.Vector3(), o = new THREE.Vector3()
    for (let i = 0; i <= seg; i++) {
      curve.getPointAt(i / seg, o)
      for (let j = 0; j <= radial; j++) {
        const k = i * (radial + 1) + j
        v.fromBufferAttribute(a, k).sub(o).multiplyScalar(r0 + (r1 - r0) * (i / seg)).add(o)
        a.setXYZ(k, v.x, v.y, v.z)
      }
    }
    return this.add(g, c)
  }
  /** Volume plein tendu entre des tranches arrondies `[z, demi-largeur, bas, haut]`, fermé aux deux bouts. */
  loft(c: string | ((x: number, y: number, z: number) => string), cuts: [number, number, number, number][], seg = 28) {
    const mean = (k: 0 | 1 | 2 | 3) => new THREE.CatmullRomCurve3(cuts.map((q, i) => new THREE.Vector3(i, q[k], 0)), false, 'centripetal'), curves = [0, 1, 2, 3].map((k) => mean(k as 0)), rows = (cuts.length - 1) * 5
    const pos: number[] = [], idx: number[] = [], sq = (v: number) => Math.sign(v) * Math.abs(v) ** 0.72
    for (let i = 0; i <= rows; i++) {
      const [z, w, lo, hi] = curves.map((q) => q.getPoint(i / rows).y)
      for (let j = 0; j <= seg; j++) { const a = (j / seg) * Math.PI * 2; pos.push(w * sq(Math.cos(a)), (lo + hi) / 2 + ((hi - lo) / 2) * sq(Math.sin(a)), z) }
      if (i < rows) for (let j = 0; j < seg; j++) { const k = i * (seg + 1) + j, m = k + seg + 1; idx.push(k, k + 1, m, k + 1, m + 1, m) }
    }
    for (const [i, flip] of [[0, true], [rows, false]] as const) { const o = pos.length / 3, q = curves.map((k) => k.getPoint(i / rows).y); pos.push(0, (q[2] + q[3]) / 2, q[0]); for (let j = 0; j < seg; j++) { const k = i * (seg + 1) + j; idx.push(o, ...(flip ? [k + 1, k] : [k, k + 1])) } }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
    // Winding : on retourne si la première face regarde vers l'intérieur
    const n = g.getAttribute('normal'), m = (seg + 1) * 5
    if (n.getX(m) < 0) { const f = idx.slice().reverse(); g.setIndex(f); g.computeVertexNormals() }
    return this.add(g, c)
  }
  /** Toit à pignon posé sur une boîte de largeur w (x) et profondeur d (z). */
  gable(c: string, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0) {
    const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)])
    return this.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), c, [x, y, z], [0, ry, 0])
  }
  /** Toit de pagode aux bords relevés. */
  pagoda(c: string, x: number, y: number, z: number, w: number, h: number, depth = 1) {
    const g = new THREE.CylinderGeometry(w * 0.1, w * 0.68, h, 4, 6).rotateY(Math.PI / 4), a = g.getAttribute('position')
    for (let i = 0; i < a.count; i++) {
      const t = 0.5 - a.getY(i) / h, k = Math.hypot(a.getX(i), a.getZ(i)) / (w * 0.68)
      a.setY(i, a.getY(i) + t * t * t * h * 0.35 * k)
      a.setX(i, a.getX(i) * (0.72 + 0.28 * t * t + 0.1 * t)); a.setZ(i, a.getZ(i) * (0.72 + 0.28 * t * t + 0.1 * t))
    }
    g.computeVertexNormals()
    return this.add(g, c, [x, y + h / 2, z], [0, 0, 0], [1, 1, depth])
  }
  /** Épouse la courbure du globe : sans cela, tout ce qui est loin du centre flotterait. */
  bend(k: number) { for (let i = 0; i < this.pos.length; i += 3) this.pos[i + 1] -= (this.pos[i] ** 2 + this.pos[i + 2] ** 2) * k; return this }
  get empty() { return !this.pos.length }
  geometry() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    // Normales sur 8 bits et couleurs sur 16 : deux fois moins de mémoire graphique, sans différence visible
    g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.nor, (v) => Math.round(v * 127)), 3, true))
    g.setAttribute('color', new THREE.BufferAttribute(Uint16Array.from(this.col, (v) => Math.round(Math.min(1, Math.max(0, v)) * 65535)), 3, true))
    return g
  }
}
