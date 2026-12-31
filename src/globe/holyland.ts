import * as THREE from 'three'
import { bubbleMaterial, nightFall, paintMaterial, shallowMaterial } from './materials.ts'
import { lite } from './lite.ts'
import { DEG, R, clamp, lerp, noise, rng, smooth } from './math.ts'
import { raw, type Raw } from './model.ts'
import { Sculpt } from './sculpt.ts'
import { Waters, riverMaterial } from './water.ts'

// Marie-Joie et ses deux Ports Rouges. Repère local : x vers le Nouveau Monde, y vers le ciel, z vers le sud, en rayons de globe / 10.
type V3 = [number, number, number]
export const HOLY = { lon: 180, lat: 4.5 }
/** Hauteur du plateau, de la gare d'arrivée des Bondolas. */
const TOP = 0.53, GATE = 0.4
const TAU = Math.PI * 2, STONE = '#f4efe3', WHITE = '#fbf9f2', TRIM = '#d9cdb4', BLUE = '#4a72b4', DARK = '#35588f', GOLD = '#d9ad45', LAWN = ['#6cad52', '#5b9c47', '#7dba5e'], GLASS = '#51687e'

/** Relief de Red Line autour de la Terre sainte : `x` et `z` dans le repère local, `u` la position dans l'épaisseur du continent. */
export function holyWidth(z: number, wild: number, seed: number): number {
  const k = smooth(-1.1, -0.55, z) * (1 - smooth(1.2, 1.75, z)), ribs = Math.abs(noise(z * 13 + 40, seed) - 0.5) * 0.075 + (noise(z * 41 + 9, seed) - 0.5) * 0.03
  return lerp(wild, 0.955 + ribs, k)
}
export function holyHeight(x: number, z: number, h: number, edge: number, width: number): number {
  const near = smooth(-1.1, -0.55, z) * (1 - smooth(1.2, 1.75, z))
  if (!near) return h
  // Falaise presque droite, avec des corniches
  const c = smooth(0, 0.075, width - edge), step = clamp(c + 0.045 * Math.sin(c * 19 + noise(z * 9, 3) * 6) * (1 - c) * smooth(0, 0.15, c) * 3, 0, 1)
  let out = lerp(h, (TOP + 0.03) * step, near)
  const flat = smooth(-0.62, -0.46, z) * (1 - smooth(1.08, 1.24, z))
  out = lerp(h * 0.4 + out * 0.6, out, flat)
  // Entaille des grands escaliers, face à chaque port
  const ax = Math.abs(x), cut = 1 - smooth(0.05, 0.064, Math.abs(z))
  if (cut > 0 && ax > 0.3) out = lerp(out, Math.min(out, stair(ax) + 0.022), cut)
  return out
}
/** Hauteur des marches : du parvis (x = 0,315) à la gare des Bondolas (x = 0,405). */
const stair = (ax: number) => TOP - (TOP - GATE) * clamp((ax - 0.315) / 0.09, 0, 1)

/** Fenêtre cintrée sur une façade tournée vers +z. */
const arch = (s: Sculpt, x: number, y: number, z: number, w: number, h: number, c = GLASS, frame = '#ffffff') => {
  if (frame) s.add(new THREE.PlaneGeometry(w * 1.5, h * 1.12), frame, [x, y + h * 0.5, z])
  s.add(new THREE.PlaneGeometry(w, h), c, [x, y + h / 2, z + 0.0006]); s.add(new THREE.CircleGeometry(w / 2, 8, 0, Math.PI), c, [x, y + h, z + 0.0006])
}
/** Emblème du Gouvernement mondial : cinq disques reliés en croix. */
const emblem = (s: Sculpt, c: string, x: number, y: number, z: number, k: number) => {
  for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) s.add(new THREE.CylinderGeometry(a || b ? 0.3 : 0.36, a || b ? 0.3 : 0.36, 0.1, 18).rotateX(Math.PI / 2), c, [x + a * k, y + b * k, z], [0, 0, 0], [k, k, k * 0.6])
  s.box(c, x, y - k * 0.07, z, k * 2, k * 0.14, k * 0.05); s.box(c, x, y - k, z, k * 0.14, k * 2, k * 0.05)
}
/** Sabot du dragon céleste : un disque, trois griffes au-dessus et une dessous. */
const hoof = (s: Sculpt, c: string, x: number, y: number, z: number, k: number) => {
  s.add(new THREE.CylinderGeometry(k * 0.45, k * 0.45, k * 0.12, 20).rotateX(Math.PI / 2), c, [x, y, z])
  for (const [a, l] of [[-0.75, 1], [0, 1.15], [0.75, 1], [Math.PI, 0.9]]) s.add(new THREE.ConeGeometry(k * 0.24, k * 0.8 * l, 3).translate(0, k * 0.92, 0), c, [x, y, z], [0, 0, -a])
}
/** Tour ronde à toit bleu, ses fenêtres et sa flèche dorée. */
const spire = (s: Sculpt, x: number, y: number, z: number, r: number, h: number, roof = BLUE, tip = 2.6) => {
  s.lathe(WHITE, x, y, z, [[r * 1.18, 0], [r * 1.18, h * 0.05], [r, h * 0.08], [r * 0.97, h * 0.86], [r * 1.2, h * 0.92], [r * 1.2, h], [0, h]], 20)
  s.lathe(TRIM, x, y, z, [[r * 1.03, h * 0.5], [r * 1.09, h * 0.51], [r * 1.09, h * 0.53], [r * 1.03, h * 0.54]], 20)
  s.lathe(roof, x, y + h, z, [[r * 1.34, 0], [r * 1.05, r * 0.45], [r * 0.52, r * tip * 0.52], [r * 0.16, r * tip * 0.92], [0, r * tip]], 20)
  s.cyl(GOLD, x, y + h + r * tip * 0.94, z, r * 0.02, r * 0.09, r * 0.8, 6); s.ball(GOLD, x, y + h + r * tip, z, r * 0.13)
  for (let i = 0; i < 6; i++) s.at([x, y, z], (i / 6) * TAU, 1, () => { for (const v of [0.2, 0.62]) arch(s, 0, h * v, r * 1.005, r * 0.3, h * 0.13, GLASS, '') })
}
/** Aile de palais : fenêtres sur les quatre faces, corniches, toit à la Mansart et lucarnes. */
const wing = (s: Sculpt, x: number, y: number, z: number, w: number, h: number, d: number, o: { roof?: string; floors?: number; wall?: string; ry?: number; pitch?: number } = {}) => s.at([x, y, z], o.ry ?? 0, 1, () => {
  const wall = o.wall ?? WHITE, roof = o.roof ?? BLUE, floors = o.floors ?? 2, up = (o.pitch ?? 0.34) * Math.min(w, d), fh = h / floors
  s.box(TRIM, 0, 0, 0, w * 1.03, h * 0.07, d * 1.03); s.box(wall, 0, 0, 0, w, h, d); s.box(TRIM, 0, h * 0.965, 0, w * 1.04, h * 0.055, d * 1.04)
  for (let f = 1; f < floors; f++) s.box(TRIM, 0, f * fh - h * 0.012, 0, w * 1.015, h * 0.024, d * 1.015)
  for (const [ry, W, D] of [[0, w, d], [Math.PI, w, d], [Math.PI / 2, d, w], [-Math.PI / 2, d, w]]) s.at([0, 0, 0], ry, 1, () => {
    const n = Math.max(2, Math.round(W / (fh * 0.62)))
    for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) arch(s, ((i + 0.5) / n - 0.5) * W * 0.95, f * fh + fh * 0.24, D / 2 + 0.0007, Math.min(fh * 0.24, (W / n) * 0.42), fh * 0.36)
    for (let i = 0; i < n; i += 2) s.box(wall, ((i + 0.5) / n - 0.5) * W * 0.86, h * 1.0, D / 2 - up * 0.2, fh * 0.2, up * 0.42, up * 0.25)
  })
  // Toit : brisis raide puis terrasson
  const g = new THREE.CylinderGeometry(0.5, 0.5 * Math.SQRT2, 1, 4, 1).rotateY(Math.PI / 4), a = g.getAttribute('position')
  for (let i = 0; i < a.count; i++) { const t = a.getY(i) > 0, m = 1 - (up * 0.75) / Math.max(w, 1e-4), n = 1 - (up * 0.75) / Math.max(d, 1e-4); a.setX(i, Math.sign(Math.round(a.getX(i) * 100)) * 0.5 * w * (t ? m : 1.03)); a.setZ(i, Math.sign(Math.round(a.getZ(i) * 100)) * 0.5 * d * (t ? n : 1.03)); a.setY(i, t && !Math.round(a.getX(i) * 1e6) ? up : t ? up : 0) }
  const flat = g.toNonIndexed(); flat.computeVertexNormals(); s.add(flat, roof, [0, h * 1.015, 0])
  s.box(TRIM, 0, h * 1.015 + up, 0, w - up * 0.7, h * 0.03, d - up * 0.7)
})
/** Rempart entre deux points, avec créneaux. */
const wall = (s: Sculpt, ax: number, az: number, bx: number, bz: number, y: number, h: number, t = 0.012, c = STONE) => {
  const l = Math.hypot(bx - ax, bz - az)
  s.at([(ax + bx) / 2, y, (az + bz) / 2], -Math.atan2(bz - az, bx - ax), 1, () => {
    s.box(TRIM, 0, 0, 0, l, h * 0.12, t * 1.25); s.box(c, 0, 0, 0, l, h, t); s.box(TRIM, 0, h * 0.86, 0, l, h * 0.07, t * 1.18)
    const n = Math.max(2, Math.round(l / 0.0105)); for (let i = 0; i < n; i++) for (const e of [-1, 1]) s.box(c, ((i + 0.5) / n - 0.5) * l, h, e * t * 0.42, l / n * 0.55, h * 0.14, t * 0.18)
  })
}
/** Porte monumentale, ouverte vers +z. */
const gate = (s: Sculpt, x: number, y: number, z: number, ry: number, k: number, mark: 'monde' | 'dragon') => s.at([x, y, z], ry, k, () => {
  for (const e of [-1, 1]) { s.box(WHITE, e * 0.034, 0, 0, 0.026, 0.085, 0.036); s.box(TRIM, e * 0.034, 0, 0, 0.03, 0.008, 0.04); s.box(TRIM, e * 0.034, 0.083, 0, 0.03, 0.006, 0.04); spire(s, e * 0.056, 0, 0, 0.0135, 0.1, BLUE, 2.4) }
  s.add(new THREE.TorusGeometry(0.0215, 0.0055, 8, 20, Math.PI), TRIM, [0, 0.048, 0.017]); s.box(WHITE, 0, 0.068, 0, 0.05, 0.03, 0.036); s.box(TRIM, 0, 0.096, 0, 0.1, 0.006, 0.042)
  s.gable(BLUE, 0, 0.102, 0, 0.096, 0.026, 0.04); s.box('#3b3f4c', 0, 0, -0.008, 0.042, 0.066, 0.004)
  for (const e of [-1, 1]) { s.box('#8a5a34', e * 0.0175, 0, 0.02, 0.0045, 0.05, 0.02); s.box(GOLD, e * 0.0175, 0.02, 0.0205, 0.005, 0.003, 0.021) }
  if (mark === 'monde') { s.add(new THREE.CylinderGeometry(0.017, 0.017, 0.003, 24).rotateX(Math.PI / 2), '#ffffff', [0, 0.099, 0.0215]); emblem(s, '#2f6fb8', 0, 0.099, 0.0238, 0.0092) } else { s.add(new THREE.CylinderGeometry(0.0165, 0.0165, 0.003, 24).rotateX(Math.PI / 2), '#ffffff', [0, 0.099, 0.0215]); hoof(s, '#c8372f', 0, 0.0975, 0.0238, 0.0112) }
})
/** Ruban de sol découpé court, pour suivre la courbure du globe. */
const strip = (s: Sculpt, c: string, ax: number, az: number, bx: number, bz: number, w: number, y: number, h = 0.002) => {
  const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / 0.05)), ry = -Math.atan2(bz - az, bx - ax)
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; s.box(c, ax + (bx - ax) * t, y, az + (bz - az) * t, l / n + 0.0004, h, w, ry) }
}
const statue = (s: Sculpt, x: number, y: number, z: number, k: number, ry = 0) => s.at([x, y, z], ry, k, () => {
  s.box(TRIM, 0, 0, 0, 0.5, 0.34, 0.5); s.box(STONE, 0, 0.34, 0, 0.4, 0.06, 0.4); s.lathe('#e9e6df', 0, 0.4, 0, [[0.17, 0], [0.2, 0.05], [0.13, 0.5], [0.18, 0.72], [0.07, 0.86], [0.06, 0.9]], 12); s.ball('#e9e6df', 0, 1.4, 0, 0.1, 1.2)
  s.tube('#e9e6df', [[0.15, 1.1, 0], [0.24, 0.95, 0.08], [0.2, 0.85, 0.2]], 0.045, 0.035, 6, 6); s.cyl('#e9e6df', 0.2, 0.4, 0.2, 0.018, 0.018, 1.15, 6)
})
const cypress = (s: Sculpt, x: number, y: number, z: number, h: number) => { s.cyl('#7a5a3a', x, y, z, h * 0.04, h * 0.05, h * 0.16, 5); s.lathe('#3f7f3e', x, y + h * 0.1, z, [[h * 0.06, 0], [h * 0.15, h * 0.18], [h * 0.12, h * 0.55], [0, h * 0.95]], 8) }
const bush = (s: Sculpt, x: number, y: number, z: number, h: number, c: string) => { s.cyl('#7a5a3a', x, y, z, h * 0.07, h * 0.1, h * 0.5, 5); s.puff(c, x, y + h * 0.68, z, h * 0.36, 0.92, 0.35) }
const fountain = (s: Sculpt, x: number, y: number, z: number, k: number) => s.at([x, y, z], 0, k, () => {
  s.lathe(STONE, 0, 0, 0, [[1, 0], [1, 0.22], [0.9, 0.24], [0.88, 0.14], [0, 0.14]], 28); s.cyl('#5fc3e6', 0, 0.13, 0, 0.88, 0.88, 0.04, 28)
  s.lathe(STONE, 0, 0.14, 0, [[0.14, 0], [0.1, 0.4], [0.42, 0.5], [0.44, 0.57], [0.07, 0.55], [0.06, 0.85], [0.2, 0.9], [0.2, 0.95], [0, 0.95]], 20); s.cyl('#8fdcf2', 0, 0.68, 0, 0.38, 0.38, 0.03, 20)
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.tube('#d8f4fc', [[0, 1.12, 0], [Math.cos(a) * 0.3, 1.25, Math.sin(a) * 0.3], [Math.cos(a) * 0.62, 0.2, Math.sin(a) * 0.62]], 0.022, 0.04, 8, 5) }
})

/** Le château Pangée : enceinte à trois portes, deux douves, grand socle à terrasse et château intérieur. */
function pangaea(s: Sculpt, w: Waters) {
  const ringOf = (r: number, n = 72): V3[] => Array.from({ length: n + 1 }, (_, i) => [Math.sin((i / n) * TAU) * r, TOP + 0.005, Math.cos((i / n) * TAU) * r])
  const disc = (c: string, r0: number, r1: number, y: number) => s.add(new THREE.RingGeometry(r0, r1, 72, 1).rotateX(-Math.PI / 2), c, [0, y, 0])
  disc('#dfd3b8', 0, 0.302, TOP + 0.0035)
  w.ribbon(ringOf(0.277), 0.022); w.ribbon(ringOf(0.232), 0.02)
  disc(LAWN[0], 0.244, 0.2655, TOP + 0.0055)
  for (const [r, h] of [[0.289, 0.006], [0.2655, 0.006], [0.2435, 0.006], [0.2215, 0.008]]) s.lathe(TRIM, 0, TOP, 0, [[r + 0.0016, 0], [r + 0.0016, h], [r - 0.0016, h], [r - 0.0016, 0]], 72)
  // Enceinte : douze pans, trois portes (deux vers les ports, une vers le Domaine des dieux)
  const N = 24, P = (i: number): [number, number] => [Math.sin((i / N) * TAU) * 0.302, Math.cos((i / N) * TAU) * 0.302], open = new Set([0, 6, 18])
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU, b = ((i + 1) / N) * TAU, gap = 0.2, a1 = open.has(i) ? a + gap : a, b1 = open.has((i + 1) % N) ? b - gap : b, at = (q: number): [number, number] => [Math.sin(q) * 0.302, Math.cos(q) * 0.302]
    wall(s, ...at(a1), ...at(b1), TOP, 0.045)
    if (!open.has(i)) { const [x, z] = P(i); spire(s, x, TOP, z, 0.0105, i % 2 ? 0.058 : 0.072, BLUE, 2.2) }
  }
  gate(s, 0, TOP, 0.302, 0, 1.0, 'dragon'); gate(s, 0.302, TOP, 0, Math.PI / 2, 1.0, 'monde'); gate(s, -0.302, TOP, 0, -Math.PI / 2, 1.0, 'monde')
  // Ponts des trois portes
  for (const ry of [0, Math.PI / 2, -Math.PI / 2]) s.at([0, TOP, 0], ry, 1, () => {
    s.box('#e9dfc8', 0, 0.004, 0.248, 0.034, 0.007, 0.075)
    for (const e of [-1, 1]) { s.box(WHITE, e * 0.0165, 0.011, 0.248, 0.0024, 0.006, 0.075); for (const z of [0.218, 0.248, 0.279]) { s.cyl(STONE, e * 0.0165, 0.011, z, 0.0022, 0.0026, 0.014, 6); s.ball(GOLD, e * 0.0165, 0.0265, z, 0.0026) } }
  })
  for (let i = 0; i < 48; i++) { const a = ((i + 0.5) / 48) * TAU; if (Math.abs(Math.sin(a * 2)) < 0.2 && Math.cos(a) > -0.5) continue; cypress(s, Math.sin(a) * 0.2545, TOP + 0.005, Math.cos(a) * 0.2545, 0.018) }

  // Château extérieur : douze façades, une tour à chaque angle, un grand toit-terrasse
  const E = 12, r = 0.205, apo = r * Math.cos(Math.PI / E), side = 2 * r * Math.sin(Math.PI / E), H = 0.095, top = TOP + 0.006 + H
  s.add(new THREE.CylinderGeometry(r, r, H, E, 1).rotateY(Math.PI / E).toNonIndexed(), WHITE, [0, TOP + 0.006 + H / 2, 0])
  for (const [y, h, k] of [[0, 0.01, 1.02], [H * 0.36, 0.0035, 1.012], [H * 0.68, 0.0035, 1.012], [H * 0.95, 0.007, 1.025]]) s.add(new THREE.CylinderGeometry(r * k, r * k, h, E, 1).rotateY(Math.PI / E).toNonIndexed(), TRIM, [0, TOP + 0.006 + y + h / 2, 0])
  s.add(new THREE.CylinderGeometry(r * 0.985, r * 0.985, 0.002, E, 1).rotateY(Math.PI / E), '#e6d9bd', [0, top + 0.002, 0])
  for (let i = 0; i < E; i++) {
    const a = (i / E) * TAU
    s.at([0, TOP + 0.006, 0], a, 1, () => {
      const n = 7
      for (let f = 0; f < 3; f++) for (let j = 0; j < n; j++) if (!(f === 0 && [0, 3, 9].includes(i) && Math.abs(j - 3) < 2)) arch(s, ((j + 0.5) / n - 0.5) * side * 0.86, H * (0.13 + f * 0.31), apo + 0.0008, 0.0052, f ? 0.012 : 0.014)
      for (let j = 0; j <= n; j++) s.box('#ece4d2', (j / n - 0.5) * side * 0.86, 0.01, apo, 0.0022, H * 0.93, 0.004)
      for (let j = 0; j < 14; j++) s.cyl(WHITE, ((j + 0.5) / 14 - 0.5) * side * 0.9, H + 0.001, apo - 0.002, 0.0012, 0.0015, 0.008, 5) // balustrade
      s.box(WHITE, 0, H + 0.009, apo - 0.002, side * 0.93, 0.0022, 0.004)
      if ([0, 3, 9].includes(i)) { // entrées : perron, colonnes et fronton
        for (let q = 0; q < 4; q++) s.box('#e9dfc8', 0, q * 0.0028, apo + 0.014 - q * 0.003, 0.05 - q * 0.003, 0.0028, 0.012)
        for (const x of [-0.019, -0.011, 0.011, 0.019]) s.cyl(WHITE, x, 0.011, apo + 0.007, 0.0021, 0.0025, 0.04, 10)
        s.box(TRIM, 0, 0.051, apo + 0.005, 0.047, 0.005, 0.012); s.gable(BLUE, 0, 0.056, apo + 0.005, 0.05, 0.015, 0.014); arch(s, 0, 0.011, apo + 0.001, 0.014, 0.024, '#6b4a34')
        s.box('#2f6fb8', 0, 0.066, apo + 0.0012, 0.017, 0.024, 0.0014); emblem(s, '#ffffff', 0, 0.078, apo + 0.0024, 0.0052)
      }
    })
    const x = Math.sin(a + Math.PI / E) * r, z = Math.cos(a + Math.PI / E) * r
    spire(s, x, TOP + 0.004, z, 0.0125, i < 2 || i > 9 ? 0.118 : 0.135, BLUE, 2.8)
  }

  // Place des mondanités, sur le toit : fontaine, tables, haies
  fountain(s, 0, top + 0.003, 0.085, 0.017)
  s.add(new THREE.RingGeometry(0.02, 0.034, 40).rotateX(-Math.PI / 2), '#f8f2e2', [0, top + 0.0035, 0.085]); s.box('#f8f2e2', 0, top + 0.0026, 0.14, 0.022, 0.0012, 0.085)
  const rand = rng('mondanites')
  for (let i = 0; i < 26; i++) {
    const a = rand() * TAU, q = 0.05 + rand() * 0.075, x = Math.cos(a) * q * 1.25, z = 0.085 + Math.sin(a) * q * 0.75
    if (z < 0.028 || Math.hypot(x, z) > 0.175 || Math.abs(x) < 0.016) continue
    s.cyl('#ffffff', x, top + 0.003, z, 0.0052, 0.0056, 0.0046, 12); s.cyl(['#e88f9c', '#f3d27a', '#8fc0e6'][i % 3], x, top + 0.0075, z, 0.0018, 0.0018, 0.0014, 6)
    for (let k = 0; k < 4; k++) s.box('#c9a45a', x + Math.cos(k * 1.57) * 0.0082, top + 0.003, z + Math.sin(k * 1.57) * 0.0082, 0.0024, 0.0034, 0.0024, -k * 1.57)
  }
  for (const e of [-1, 1]) for (let i = 0; i < 5; i++) { s.box('#4f8f45', e * (0.12 + i * 0.004), top + 0.003, 0.03 + i * 0.024, 0.006, 0.006, 0.018); cypress(s, e * (0.134 + i * 0.002), top + 0.003, 0.042 + i * 0.023, 0.017) }

  // Château intérieur, au fond de la terrasse
  const y = top + 0.003
  wing(s, 0, y, -0.03, 0.2, 0.062, 0.052, { floors: 3 }); for (const e of [-1, 1]) { wing(s, e * 0.088, y, -0.086, 0.046, 0.062, 0.1, { floors: 3 }); wing(s, e * 0.088, y, -0.02, 0.05, 0.075, 0.056, { floors: 3, pitch: 0.55 }) }
  wing(s, 0, y, -0.1, 0.13, 0.1, 0.09, { floors: 4 }); wing(s, 0, y + 0.1, -0.1, 0.084, 0.055, 0.062, { floors: 2, pitch: 0.5 })
  for (const e of [-1, 1]) { spire(s, e * 0.118, y, 0.008, 0.0145, 0.112, BLUE, 3); spire(s, e * 0.03, y, -0.004, 0.0105, 0.1, BLUE, 3); spire(s, e * 0.066, y, -0.054, 0.0125, 0.15, BLUE, 3.1); spire(s, e * 0.064, y, -0.146, 0.0135, 0.165, BLUE, 3.1); spire(s, e * 0.114, y, -0.136, 0.0125, 0.115, BLUE, 3); spire(s, e * 0.041, y + 0.1, -0.07, 0.008, 0.085, BLUE, 3.2) }
  // Grand donjon, le « centre du monde »
  s.lathe(WHITE, 0, y + 0.15, -0.1, [[0.034, 0], [0.034, 0.05], [0.029, 0.055], [0.027, 0.098], [0.034, 0.104], [0.034, 0.112], [0, 0.112]], 28); s.lathe(DARK, 0, y + 0.262, -0.1, [[0.037, 0], [0.032, 0.012], [0.02, 0.04], [0.009, 0.076], [0, 0.1]], 28)
  s.lathe(GOLD, 0, y + 0.36, -0.1, [[0.003, 0], [0.0045, 0.004], [0.0012, 0.01], [0.0006, 0.03], [0, 0.031]], 10)
  for (let i = 0; i < 10; i++) s.at([0, y + 0.15, -0.1], (i / 10) * TAU, 1, () => { arch(s, 0, 0.012, 0.0345, 0.007, 0.02); arch(s, 0, 0.064, 0.0283, 0.006, 0.018) })
  s.at([0, y + 0.092, 0], 0, 1, () => { s.add(new THREE.CylinderGeometry(0.013, 0.013, 0.002, 28).rotateX(Math.PI / 2), '#ffffff', [0, 0.02, -0.0535]); emblem(s, '#2f6fb8', 0, 0.02, -0.052, 0.0068) })
  wing(s, 0, y, 0.0, 0.052, 0.078, 0.022, { floors: 3, pitch: 0.9 }); s.box('#6b4a34', 0, y, 0.0112, 0.012, 0.018, 0.001)
}

const free = (x: number, z: number, spots: [number, number, number][], r: number) => spots.every(([a, b, q]) => Math.hypot(a - x, b - z) > q + r)

/** Le Domaine des dieux : avenue, hôtels particuliers, temple de Shangara, bois plantés et rivière. */
function domain(s: Sculpt, fine: Sculpt, w: Waters) {
  const rand = rng('domaine'), taken: [number, number, number][] = [[0, 0, 0.335], [0, 0.6, 0.075], [0, 0.82, 0.04], [0.245, 0.62, 0.115]], y = TOP + 0.003
  const river: V3[] = Array.from({ length: 40 }, (_, i) => { const t = i / 39; return [-0.255 - 0.09 * Math.sin(t * 5.2 + 0.6) * t, TOP + 0.0065, 0.13 + t * 0.9] })
  river[0] = [-0.246, TOP + 0.0065, 0.122]; w.ribbon(river, (t) => 0.018 + t * 0.012)
  for (const p of river) taken.push([p[0], p[2], 0.02])
  // Avenues pavées et leurs tapis roulants
  const road = (ax: number, az: number, bx: number, bz: number, wd: number) => { strip(s, '#e6dabd', ax, az, bx, bz, wd, y, 0.003); const l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l; for (const e of [-1, 1]) strip(s, '#8fb9d8', ax + nx * e * wd * 0.27, az + nz * e * wd * 0.27, bx + nx * e * wd * 0.27, bz + nz * e * wd * 0.27, wd * 0.17, y + 0.0028, 0.0014) }
  road(0, 0.31, 0, 0.525, 0.044); road(0, 0.675, 0, 1.0, 0.044); road(-0.075, 0.6, -0.2, 0.6, 0.032); road(0.075, 0.6, 0.15, 0.6, 0.032); road(-0.19, 0.82, 0.36, 0.82, 0.03); road(-0.19, 0.44, 0.36, 0.44, 0.03)
  for (let t = 0.32; t < 1.0; t += 0.03) taken.push([0, t, 0.026]); for (let x = -0.2; x < 0.37; x += 0.03) taken.push([x, 0.82, 0.019], [x, 0.44, 0.019]); for (let x = -0.2; x < 0; x += 0.03) taken.push([x, 0.6, 0.02])
  s.add(new THREE.CircleGeometry(0.076, 48).rotateX(-Math.PI / 2), '#efe5cc', [0, y + 0.0036, 0.6]); s.add(new THREE.RingGeometry(0.05, 0.056, 48).rotateX(-Math.PI / 2), '#d2bf95', [0, y + 0.0042, 0.6])
  fountain(s, 0, y + 0.003, 0.6, 0.03)
  // Statue du Sabot du dragon, au second rond-point
  s.add(new THREE.CircleGeometry(0.04, 36).rotateX(-Math.PI / 2), '#efe5cc', [0, y + 0.0036, 0.82]); s.lathe(TRIM, 0, y + 0.003, 0.82, [[0.02, 0], [0.02, 0.004], [0.014, 0.006], [0.013, 0.022], [0.016, 0.025], [0, 0.025]], 24); hoof(s, '#c9342c', 0, y + 0.052, 0.82, 0.021)
  // Temple des Chevaliers : terrasses, long escalier, colonnade
  s.at([0.245, y, 0.63], 0, 1, () => {
    for (let i = 0; i < 4; i++) { const q = 0.1 - i * 0.016; s.box(i % 2 ? STONE : '#e6dcc6', 0, i * 0.019, -0.022, q * 2, 0.019, q * 1.45); for (const e of [-1, 1]) if (i < 3) wing(s, e * (q - 0.012), (i + 1) * 0.019, -0.022 + q * 0.42, 0.017, 0.016, 0.02, { roof: '#8894a8', floors: 1 }) }
    for (let i = 0; i < 22; i++) s.box('#f7f1e2', 0, 0, 0.092 - i * 0.0032, 0.04, 0.0035 * (i + 1), 0.0034); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) statue(s, e * 0.026, i * 0.019, 0.076 - i * 0.017, 0.016)
    s.at([0, 0.076, -0.03], 0, 1, () => { s.box(WHITE, 0, 0, 0, 0.062, 0.042, 0.044); for (let i = 0; i < 6; i++) for (const e of [-1, 1]) s.cyl('#ffffff', -0.032 + i * 0.0128, 0, e * 0.028, 0.0021, 0.0026, 0.04, 10); s.box(TRIM, 0, 0.04, 0, 0.074, 0.006, 0.066); s.gable('#8894a8', 0, 0.046, 0, 0.076, 0.02, 0.068); arch(s, 0, 0, 0.0226, 0.01, 0.02, '#6b4a34'); spire(s, 0, 0.05, -0.01, 0.013, 0.045, '#8894a8', 3) })
  })
  // Hôtels particuliers, chacun dans son jardin
  const roofs = ['#4a72b4', '#7a8aa3', '#a5584a', '#5d8f88', '#8a6f9c', '#c08a4a'], walls = [WHITE, '#f6ead2', '#f3e3e0', '#e9eef2']
  let built = 0
  for (let i = 0; i < 9000 && built < 96; i++) {
    const x = -0.37 + rand() * 0.75, z = 0.335 + rand() * 0.67, big = rand() > 0.72, q = i > 4000 ? 0.025 : big ? 0.043 : 0.031
    if (!free(x, z, taken, q * 0.86) || ((Math.abs(x) + q) / 0.425) ** 7 + ((Math.abs(z - 0.302) + q) / 0.735) ** 7 > 1) continue
    built++; taken.push([x, z, q * 0.86])
    const ry = Math.round(rand() * 3) * Math.PI / 2, roof = roofs[Math.floor(rand() * roofs.length)], face = walls[Math.floor(rand() * walls.length)]
    s.at([x, y, z], ry, 1, () => {
      const W = q * 1.02, D = q * 0.52, H = q * (0.5 + rand() * 0.22)
      s.box(LAWN[i % 3], 0, 0, 0, q * 1.75, 0.0016, q * 1.75); for (const e of [-1, 1]) { s.box('#4f8f45', e * q * 0.86, 0, 0, q * 0.06, q * 0.12, q * 1.75); s.box('#4f8f45', 0, 0, -q * 0.86, q * 1.75, q * 0.12, q * 0.06); s.box('#4f8f45', e * q * 0.52, 0, q * 0.86, q * 0.7, q * 0.12, q * 0.06) }
      s.box('#eadfc6', 0, 0.0014, q * 0.55, q * 0.2, 0.0012, q * 0.66)
      wing(s, 0, 0.001, -q * 0.22, W, H, D, { roof, wall: face, floors: 2, pitch: 0.55 })
      if (big) for (const e of [-1, 1]) wing(s, e * W * 0.42, 0.001, q * 0.1, q * 0.3, H * 0.94, q * 0.52, { roof, wall: face, floors: 2, pitch: 0.6 })
      fine.at([x, y, z], ry, 1, () => { for (const e of [-1, 1]) { cypress(fine, e * q * 0.64, 0, q * 0.62, q * 0.42); fine.cyl('#fff', e * q * 0.12, 0, -q * 0.22 + D / 2 + q * 0.07, q * 0.02, q * 0.025, H * 0.45, 8) } fine.box(TRIM, 0, H * 0.45, -q * 0.22 + D / 2 + q * 0.05, q * 0.34, q * 0.03, q * 0.12); fine.box('#9a6a58', W * 0.3, H * 1.05, -q * 0.22, q * 0.07, q * 0.3, q * 0.07) })
    })
  }
  // Bois plantés en lisière, puis bosquets entre les demeures
  for (let i = 0; i < 5200; i++) {
    const x = -0.415 + rand() * 0.83, z = -0.42 + rand() * 1.45, rim = Math.max(smooth(0.33, 0.4, Math.abs(x)), smooth(-0.3, -0.37, z), smooth(0.96, 1.0, z)), h = 0.019 + rand() * 0.015
    if (rand() > 0.16 + rim * 0.7 || !free(x, z, taken, h * 0.32) || (Math.abs(z) < 0.075 && Math.abs(x) > 0.28) || (Math.abs(x) / 0.415) ** 7 + (Math.abs(z - 0.302) / 0.725) ** 7 > 1) continue
    taken.push([x, z, h * 0.26]); bush(fine, x, y, z, h, rand() > 0.94 ? '#f2a9c4' : LAWN[Math.floor(rand() * 3)])
  }
  for (let z = 0.33; z < 0.99; z += 0.032) for (const e of [-1, 1]) if (Math.abs(z - 0.6) > 0.085 && Math.abs(z - 0.44) > 0.02 && Math.abs(z - 0.82) > 0.02) { cypress(fine, e * 0.0265, y, z, 0.02); fine.cyl('#4a5160', e * 0.0235, y, z + 0.016, 0.0005, 0.0007, 0.012, 5); fine.ball('#fff0b8', e * 0.0235, y + 0.0128, z + 0.016, 0.0014) }
  // Parapet au bord du vide
  const rim: [number, number][] = []
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, c = Math.cos(a), q = Math.sin(a), n = 0.26; rim.push([Math.sign(c) * Math.abs(c) ** n * 0.428, 0.302 + Math.sign(q) * Math.abs(q) ** n * 0.738]) }
  for (let i = 0; i < 40; i++) { const [a, b] = rim[i], [c, d] = rim[i + 1], l = Math.hypot(c - a, d - b), n = Math.ceil(l / 0.09); for (let k = 0; k < n; k++) { const f = (t: number): [number, number] => [a + (c - a) * t, b + (d - b) * t], p = f(k / n), q = f((k + 1) / n); if (Math.abs((p[1] + q[1]) / 2) < 0.1 && Math.abs(p[0]) > 0.3) continue; wall(s, ...p, ...q, TOP - 0.01, 0.024, 0.006); spire(s, p[0], TOP - 0.01, p[1], 0.0065, 0.038, BLUE, 2) } }
}

/** Le sol du plateau : pelouses, assez découpées pour suivre la courbure du globe. */
function ground(s: Sculpt) {
  const g = new THREE.PlaneGeometry(0.88, 1.5, 36, 60).rotateX(-Math.PI / 2).translate(0, 0, 0.302), a = g.getAttribute('position')
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), z = a.getZ(i), over = (Math.abs(x) / 0.436) ** 7.7 + (Math.abs(z - 0.302) / 0.746) ** 7.7
    if (over > 1) { const k = over ** (-1 / 7.7); a.setX(i, x * k); a.setZ(i, 0.302 + (z - 0.302) * k); a.setY(i, -0.02) }
    if (Math.abs(z) < 0.052 && Math.abs(x) > 0.315) a.setY(i, -0.2)
  }
  g.computeVertexNormals()
  const c = new THREE.Color()
  s.add(g, (x, _, z) => '#' + c.set('#67a94e').lerp(new THREE.Color('#86bd5f'), noise(x * 26 + 9, z * 26)).lerp(new THREE.Color('#4f9443'), noise(x * 9, z * 9 + 30) * 0.5).getHexString(), [0, TOP + 0.002, 0])
}

/** Grands escaliers taillés dans la falaise, statues et gare des Bondolas. `e` : −1 côté Paradise, 1 côté Nouveau Monde. */
function stairs(s: Sculpt, e: number) {
  s.at([0, 0, 0], e > 0 ? Math.PI / 2 : -Math.PI / 2, 1, () => { // ici, z mesure la distance au centre
    const n = 30
    for (let i = 0; i < n; i++) { const t = i / n, z = 0.315 + (t + 0.5 / n) * 0.09; s.box(i % 2 ? '#f0e6d0' : '#e3d6b9', 0, GATE - 0.04, z, 0.072, stair(z) - GATE + 0.04, 0.09 / n + 0.0004) }
    strip(s, '#e6dabd', 0, 0.29, 0, 0.318, 0.07, TOP + 0.002, 0.003)
    for (const k of [-1, 1]) {
      for (let i = 0; i < 6; i++) { const z = 0.322 + i * 0.0155; s.box('#d8c9a6', k * 0.043, GATE - 0.05, z, 0.014, stair(z) - GATE + 0.062, 0.0157); statue(s, k * 0.043, stair(z) + 0.011, z, 0.021, k > 0 ? -1.3 : 1.3) }
      s.box('#d8c9a6', k * 0.06, GATE - 0.06, 0.37, 0.02, TOP - GATE + 0.062, 0.12); spire(s, k * 0.052, GATE - 0.01, 0.425, 0.0085, 0.052, BLUE, 2.4)
    }
    // Gare : quai, portique et grandes poulies
    s.box('#e6dabd', 0, GATE - 0.075, 0.445, 0.13, 0.078, 0.085); s.box(TRIM, 0, GATE - 0.004, 0.45, 0.136, 0.007, 0.085)
    for (let k = 0; k < 4; k++) s.add(new THREE.BoxGeometry(0.01, 0.1, 0.012), '#a8553a', [-0.052 + k * 0.035, GATE - 0.1, 0.472], [0.5, 0, 0])
    for (const k of [-1, 1]) {
      for (const q of [-1, 1]) s.box('#8a5232', k * 0.034 + q * 0.021, GATE, 0.475, 0.005, 0.066, 0.007)
      s.box('#8a5232', k * 0.034, GATE + 0.062, 0.475, 0.053, 0.006, 0.009); s.gable('#b8402f', k * 0.034, GATE + 0.068, 0.472, 0.06, 0.016, 0.036)
      s.add(new THREE.TorusGeometry(0.0085, 0.002, 8, 20).rotateY(Math.PI / 2), GOLD, [k * 0.034, GATE + 0.05, 0.48])
      s.tube('#4d4a48', [[k * 0.034, GATE + 0.055, 0.482], [k * 0.034, (GATE + 0.2) / 2, 0.545], [k * 0.034, 0.075, 0.6]], 0.0011, 0.0011, 24, 5)
    }
  })
}

/** Port Rouge : deux bases de mangrove, quais, maisons à toit cylindrique et grande proue du Gouvernement. */
function port(s: Sculpt, fine: Sculpt, e: number) {
  const rand = rng('port rouge' + e), full = e < 0, L = full ? 0.27 : 0.2 // profondeur du port vers le large
  const turn = e > 0 ? Math.PI / 2 : -Math.PI / 2
  s.at([0, 0, 0], turn, 1, () => fine.at([0, 0, 0], turn, 1, () => {
    const z0 = 0.485, z1 = z0 + L, bases: [number, number, number][] = [[-0.125, z0 + L * 0.42, L * 0.55], [0.125, z0 + L * 0.42, L * 0.55]]
    for (const [x, z, r] of bases) {
      s.lathe((_, y) => (y > 0.012 ? '#a3794f' : '#7f5a3b'), x, 0, z, [[r * 1.04, -0.03], [r * 1.02, 0.006], [r * 0.96, 0.02], [r * 0.9, 0.026], [0, 0.027]], 40)
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + rand() * 0.34, l = r * (1.1 + rand() * 0.34), k = rand() * 0.2; s.tube(i % 2 ? '#8f683f' : '#a67c52', [[x + Math.cos(a) * r * 0.8, 0.021, z + Math.sin(a) * r * 0.8], [x + Math.cos(a + k * 0.5) * r * 1.03, 0.017, z + Math.sin(a + k * 0.5) * r * 1.03], [x + Math.cos(a + k) * l, -0.02, z + Math.sin(a + k) * l]], 0.005 + rand() * 0.007, 0.0045, 10, 7) }
      s.cyl('#7fb35c', x, 0.026, z, r * 0.86, r * 0.89, 0.003, 40)
    }
    // Esplanade pavée du pied de la falaise à la proue
    s.box('#c9b48c', 0, 0.0, z0 + L * 0.42, 0.09, 0.0305, L * 0.98); s.box('#e6d8b6', 0, 0.029, z0 + L * 0.42, 0.082, 0.0035, L * 0.96); s.box('#e6d8b6', 0, 0.0292, z0 + 0.035, 0.3, 0.003, 0.05)
    for (let i = 0; i < 9; i++) s.box('#cdb98d', 0, 0.0322, z0 + 0.01 + (i * L * 0.92) / 9, 0.082, 0.0006, 0.0014)
    // Quai des Bondolas : portiques bas
    for (const k of [-1, 1]) { s.box('#b8a27a', k * 0.034, 0.03, 0.6, 0.054, 0.008, 0.05); for (const q of [-1, 1]) s.box('#8a5232', k * 0.034 + q * 0.022, 0.03, 0.622, 0.005, 0.054, 0.006); s.box('#8a5232', k * 0.034, 0.081, 0.622, 0.054, 0.006, 0.008); s.box('#f7f1e2', k * 0.034, 0.088, 0.624, 0.02, 0.016, 0.003); s.box('#2c3a55', k * 0.034, 0.0905, 0.6262, k < 0 ? 0.0022 : 0.008, 0.011, 0.001) }
    // Maisons basses à toit en demi-cylindre
    const roofs = ['#c8553a', '#d98a3c', '#5b87a8', '#7f9a55', '#b9472f'], done: [number, number, number][] = [[0, z0 + L * 0.42, 0.048]]
    for (let i = 0, n = 0; i < 1500 && n < (full ? 40 : 26); i++) {
      const [bx, bz, br] = bases[i % 2], a = rand() * TAU, q = Math.sqrt(rand()) * br * 0.8, x = bx + Math.cos(a) * q, z = bz + Math.sin(a) * q, w = 0.017 + rand() * 0.009, d = w * (1.25 + rand() * 0.7), h = 0.011 + rand() * 0.009
      if (z < z0 + 0.02 || Math.abs(x) < 0.05 || !free(x, z, done, d * 0.56)) continue
      n++; done.push([x, z, d * 0.56])
      s.at([x, 0.029, z], Math.floor(rand() * 4) * Math.PI / 2 + (rand() - 0.5) * 0.3, 1, () => {
        if (n === 1) { // le restaurant à décor chinois
          s.box('#f3e2bd', 0, 0, 0, w * 1.3, h * 1.5, w * 1.3); for (const p of [-1, 1]) for (const r of [-1, 1]) s.cyl('#c0392b', p * w * 0.68, 0, r * w * 0.68, 0.0013, 0.0015, h * 1.5, 8)
          s.pagoda('#c0392b', 0, h * 1.48, 0, w * 1.85, w * 0.5); s.box('#f3e2bd', 0, h * 1.5 + w * 0.36, 0, w * 0.8, h * 0.7, w * 0.8); s.pagoda('#2f7f5a', 0, h * 2.2 + w * 0.34, 0, w * 1.25, w * 0.45); for (const p of [-1, 1]) s.ball('#e8412f', p * w * 0.45, h * 1.15, w * 0.78, 0.0026)
          arch(s, 0, 0, w * 0.655, 0.005, h * 0.8, '#6b3a24', ''); return
        }
        const wallc = ['#f4e9d2', '#efdcc0', '#e6e0d4'][n % 3], roof = roofs[n % 5]
        s.box(wallc, 0, 0, 0, w, h, d); s.add(new THREE.CylinderGeometry(w * 0.56, w * 0.56, d * 1.08, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), roof, [0, h, 0])
        for (const p of [-1, 1]) s.at([0, 0, 0], p > 0 ? 0 : Math.PI, 1, () => { s.add(new THREE.CircleGeometry(w * 0.5, 14, 0, Math.PI), wallc, [0, h, d * 0.5 + 0.0002]); arch(s, 0, 0, d / 2 + 0.0004, w * 0.22, h * 0.52, '#6b4a34', ''); for (const r of [-1, 1]) arch(s, r * w * 0.31, h * 0.42, d / 2 + 0.0004, w * 0.12, h * 0.26) })
        for (const p of [-1, 1]) s.at([0, 0, 0], (p * Math.PI) / 2, 1, () => { for (const r of [-1, 0, 1]) arch(s, r * d * 0.28, h * 0.36, w / 2 + 0.0004, d * 0.09, h * 0.28) })
      })
    }
    for (let i = 0; i < 60; i++) { const [bx, bz, br] = bases[i % 2], a = rand() * TAU, q = br * (0.3 + rand() * 0.52), x = bx + Math.cos(a) * q, z = bz + Math.sin(a) * q; if (z > z0 + 0.02 && Math.abs(x) > 0.05 && free(x, z, done, 0.006)) { done.push([x, z, 0.007]); bush(fine, x, 0.029, z, 0.015 + rand() * 0.008, LAWN[i % 3]) } }
    // Pontons, bittes et caisses
    const boats: [number, number][] = []
    for (const [bx, bz, br] of bases) for (let i = 0; i < 3; i++) {
      const a = 0.62 + i * 0.47 + (bx < 0 ? 0.5 : 0), l = 0.06; if (i === 2 && !full) continue
      s.at([bx + Math.cos(a) * br * 0.93, 0, bz + Math.sin(a) * br * 0.93], Math.PI / 2 - a, 1, () => { for (let k = 0; k < 10; k++) s.box(k % 2 ? '#a5784c' : '#96693f', 0, 0.018, 0.003 + (k * l) / 10, 0.015, 0.0025, l / 10 - 0.0006); for (let k = 0; k < 4; k++) for (const p of [-1, 1]) s.cyl('#6f4b2f', p * 0.0075, -0.02, 0.006 + (k * l) / 4, 0.0014, 0.0016, 0.043, 6) })
      boats.push([bx + Math.cos(a) * (br * 0.93 + l * 0.6) - Math.sin(a) * 0.017, bz + Math.sin(a) * (br * 0.93 + l * 0.6) + Math.cos(a) * 0.017])
    }
    boats.forEach(([x, z], i) => { if (z < z0 + 0.07) return; fine.at([x, 0.001, z], 0.4 * (i - 2), 0.024, () => {
      fine.loft((_, y) => (y > 0.16 ? '#e9d9b0' : i % 2 ? '#7f5233' : '#5f7f9c'), [[-1, 0.12, 0.12, 0.42], [-0.6, 0.3, -0.05, 0.32], [0.1, 0.34, -0.1, 0.26], [0.7, 0.24, -0.04, 0.32], [1.05, 0.03, 0.2, 0.44]], 14)
      fine.box('#c39a66', 0, 0.2, 0, 0.46, 0.05, 1.3); fine.cyl('#6f4b2f', 0, 0.2, 0.1, 0.03, 0.04, 1.6, 6); fine.add(new THREE.CylinderGeometry(0.5, 0.5, 0.75, 10, 1, true, -0.8, 1.6), '#fbf7ea', [0, 1.15, -0.32]); fine.box('#2f6fb8', 0, 1.7, 0.06, 0.02, 0.14, 0.26)
    }) })
    for (let i = 0; i < 22; i++) { const x = (rand() - 0.5) * 0.26, z = z0 + 0.018 + rand() * 0.035; if (Math.abs(x) > 0.062) fine.box(['#a5784c', '#b98a58', '#8a5f3a'][i % 3], x, 0.031, z, 0.006, 0.0055, 0.006, rand()) }
    // La grande proue de navire tournée vers le large
    s.at([0, 0.012, z1 - 0.035], 0, 1, () => {
      const cut: [number, number, number, number][] = [[-0.03, 0.041, -0.03, 0.05], [0.01, 0.04, -0.03, 0.053], [0.045, 0.031, -0.026, 0.06], [0.07, 0.017, -0.012, 0.069], [0.086, 0.0025, 0.02, 0.079]]
      s.loft((_, y) => (y > 0.046 ? '#2f5f9c' : y > 0.036 ? GOLD : y > 0.008 ? WHITE : '#7a2f28'), cut, 30)
      s.box('#c9a06a', 0, 0.05, -0.008, 0.066, 0.004, 0.04); for (const k of [-1, 1]) { s.box(WHITE, k * 0.034, 0.05, -0.008, 0.003, 0.014, 0.042); for (let i = 0; i < 3; i++) { s.box('#2c3a55', k * 0.0405, 0.018, -0.016 + i * 0.016, 0.004, 0.008, 0.008); s.add(new THREE.CylinderGeometry(0.0017, 0.0021, 0.013, 8).rotateZ(Math.PI / 2), '#3a3d45', [k * 0.046, 0.022, -0.016 + i * 0.016]) } }
      s.tube('#8a5a34', [[0, 0.066, 0.045], [0, 0.084, 0.092], [0, 0.103, 0.142]], 0.0052, 0.0026, 12, 9); s.ball(GOLD, 0, 0.1035, 0.143, 0.0042)
      // L'emblème, sous le beaupré, plaqué des deux côtés de l'étrave
      for (const k of [-1, 1]) s.at([k * 0.0265, 0.026, 0.061], k * 0.98, 1, () => { s.add(new THREE.CylinderGeometry(0.0155, 0.0155, 0.002, 26).rotateX(Math.PI / 2), '#2f6fb8', [0, 0, 0.0008]); emblem(s, '#ffffff', 0, 0, 0.0024, 0.0085) })
      wing(s, 0, 0.054, -0.02, 0.05, 0.03, 0.026, { floors: 2, pitch: 0.6 }); spire(s, 0, 0.08, -0.02, 0.0085, 0.03, BLUE, 2.6)
      s.cyl('#6f4b2f', 0, 0.118, -0.02, 0.0007, 0.0009, 0.036, 6); s.box('#ffffff', 0.0125, 0.137, -0.02, 0.024, 0.015, 0.0008); for (const k of [0, Math.PI]) s.at([0.0125, 0.1445, -0.02], k, 1, () => emblem(s, '#2f6fb8', 0, 0, 0.0007, 0.0052))
    })
    // Blocs éboulés au pied de la falaise
    for (let i = 0; i < 90; i++) { const x = (rand() - 0.5) * 1.5, k = 0.005 + rand() ** 3 * 0.024; if (Math.abs(x) > 0.27) s.puff(['#a5503a', '#8f4230', '#b8654a'][i % 3], x, 0, 0.482 + rand() * 0.035, k, 1.1, 0.95, 0.5) }
  }))
}

/** Bondola : barque-ascenseur suspendue à ses câbles, portée par une grosse bulle. */
function bondola(n: number) {
  const g = new THREE.Group(), s = new Sculpt()
  s.loft((_, y) => (y > 0.0105 ? GOLD : y > -0.001 ? (n % 2 ? '#c8402f' : '#2f6fa8') : '#f4ead2'), [[-0.034, 0.002, 0.014, 0.028], [-0.026, 0.008, 0.0, 0.017], [-0.01, 0.0125, -0.006, 0.0125], [0.01, 0.0125, -0.006, 0.0125], [0.026, 0.008, 0.0, 0.017], [0.034, 0.002, 0.014, 0.028]], 18)
  s.box('#c9a06a', 0, 0.0095, 0, 0.02, 0.0015, 0.044); for (const z of [-0.013, 0.013]) for (const x of [-0.0085, 0.0085]) s.cyl(GOLD, x, 0.01, z, 0.0007, 0.0007, 0.0185, 6)
  s.gable('#fbf3df', 0, 0.0285, 0, 0.021, 0.007, 0.034); s.box(GOLD, 0, 0.0275, 0, 0.0215, 0.0014, 0.0345)
  for (const x of [-1, 1]) { s.add(new THREE.CylinderGeometry(0.0052, 0.0052, 0.0008, 18).rotateZ(Math.PI / 2), '#ffffff', [x * 0.0126, 0.0045, 0]); for (const k of n % 2 ? [0] : [-0.0012, 0.0012]) s.box('#1d2740', x * 0.0131, 0.0018, k, 0.0006, 0.0054, 0.0011) }
  const hull = new THREE.Mesh(s.geometry(), paintMaterial), ball = new THREE.Mesh(new THREE.SphereGeometry(0.04, 32, 22), bubbleMaterial)
  hull.castShadow = true; ball.position.y = 0.012; g.add(hull, ball)
  return g
}

/** Tout ce qui est long à calculer : fait en arrière-plan. */
export interface HolyModel { base: Raw; plain: Uint32Array; fine: Raw; water: Raw }
const K = 1 / (2 * (R + TOP))
export function modelHolyLand(): HolyModel {
  const base = new Sculpt(), fine = new Sculpt(), water = new Waters()
  ground(base); pangaea(base, water); domain(base, fine, water)
  for (const e of [-1, 1]) { stairs(base, e); port(base, fine, e) }
  const far = raw(base.bend(K).geometry())
  return { base: far, plain: lite(far.at, 0.012, true), fine: raw(fine.bend(K).geometry()), water: raw(water.geometry(K)) }
}
const solid = (m: Raw, index = m.index) => {
  const g = new THREE.BufferGeometry()
  for (const [k, a] of Object.entries(m.at)) g.setAttribute(k, new THREE.BufferAttribute(a.array, a.size, a.norm))
  if (index) g.setIndex(new THREE.BufferAttribute(index, 1))
  return g
}

export interface HolyLand { group: THREE.Group; detail(away: number): void; update(time: number): void }
export function createHolyLand(): HolyLand {
  const group = new THREE.Group(), near = new THREE.Group(), rand = rng('terre sainte')
  const add = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; to.add(o); return o }
  let swap: (close: boolean) => void = () => {}
  const show = (m: HolyModel) => {
    const full = solid(m.base), plain = solid(m.base, m.plain), town = add(plain, paintMaterial, group)
    for (const k of Object.keys(full.attributes)) plain.setAttribute(k, full.getAttribute(k)) // mêmes sommets, envoyés une seule fois
    add(solid(m.fine), paintMaterial, near); add(solid(m.water), riverMaterial, group).castShadow = false
    swap = (close) => { town.geometry = close ? full : plain }
  }
  const mason = new Worker(new URL('./holymason.ts', import.meta.url), { type: 'module' })
  mason.onmessage = (e: MessageEvent<HolyModel>) => { show(e.data); mason.terminate() }
  mason.onerror = () => { mason.terminate(); show(modelHolyLand()) } // arrière-plan indisponible : on calcule sur place
  mason.postMessage(0)
  // Écume et hauts-fonds autour des ports
  for (const e of [-1, 1]) for (const k of [-1, 1]) {
    const l = e < 0 ? 0.27 : 0.2, g = new THREE.RingGeometry(l * 0.5, l * 0.92, 72, 10).rotateX(-Math.PI / 2), q = g.getAttribute('position'), d = new Float32Array(q.count)
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i); d[i] = (Math.hypot(x, z) / l - 0.56) / 0.36; q.setXYZ(i, x + e * (0.485 + l * 0.42), 0.004 - ((x + e * 0.6) ** 2 + (z + k * 0.125) ** 2) * K, z + k * 0.125) }
    g.setAttribute('aD', new THREE.BufferAttribute(d, 1)); const m = add(g, shallowMaterial, group); m.castShadow = false; m.renderOrder = 1
  }
  // Brume et nuages accrochés à la falaise, ouverts devant les ports : des points flous, en un seul dessin
  const puffs: number[] = []
  for (let i = 0; i < 230; i++) {
    const e = i % 2 ? 1 : -1, z = -0.95 + rand() * 2.5, bank = noise(z * 4 + e * 20, 7), y = 0.26 + 0.16 * noise(z * 2.3, e + 5) + (rand() - 0.5) * 0.07
    if (Math.abs(z) > 0.33 && bank > 0.4) puffs.push(e * (0.5 + rand() * 0.09), y - z * z * K, z)
  }
  const soft = document.createElement('canvas'); soft.width = soft.height = 128
  const c2 = soft.getContext('2d')!
  for (let i = 0; i < 34; i++) { const x = 64 + (rand() - 0.5) * 66, y = 66 + (rand() - 0.5) * 34, q = 12 + rand() * 18, fade = c2.createRadialGradient(x, y, 0, x, y, q); fade.addColorStop(0, 'rgba(255,255,255,.24)'); fade.addColorStop(1, 'rgba(255,255,255,0)'); c2.fillStyle = fade; c2.fillRect(0, 0, 128, 128) }
  const mist = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(soft), size: 0.3, transparent: true, opacity: 0.6, depthWrite: false }), veil = new THREE.BufferGeometry()
  veil.setAttribute('position', new THREE.Float32BufferAttribute(puffs, 3)); group.add(new THREE.Points(veil, mist))
  for (let i = 0; i < 30; i++) { const e = i % 5 ? -1 : 1, b = new THREE.Mesh(new THREE.SphereGeometry(0.006 + rand() * 0.011, 14, 10), bubbleMaterial); b.position.set(e * (0.52 + rand() * 0.24), 0.05 + rand() * 0.2, (rand() - 0.5) * 0.4); near.add(b) }
  const lifts = [-1, 1].flatMap((e) => [1, 2].map((n) => { const g = bondola(n), z = (n === 1 ? -0.034 : 0.034) * (e < 0 ? 1 : -1); g.rotation.y = Math.PI / 2; group.add(g); return { g, e, z, n } }))
  const update = (time: number) => {
    mist.color.setScalar(1 - 0.78 * nightFall.value)
    for (const { g, e, z, n } of lifts) { // montée, arrêt, descente ; l'une monte quand l'autre descend
      const c = (time / 46 + (n === 1 ? 0 : 0.5) + (e > 0 ? 0.2 : 0)) % 1, t = c < 0.5 ? smooth(0.05, 0.45, c) : 1 - smooth(0.55, 0.95, c), x = lerp(0.6, 0.49, t)
      // Même courbe que le câble, 35 millièmes plus bas
      const y = lerp(lerp(0.075, (GATE + 0.2) / 2, clamp(t * 2, 0, 1)), GATE + 0.055, clamp(t * 2 - 1, 0, 1)) - 0.035
      g.position.set(e * x, y - (x * x + z * z) * K, z); g.rotation.z = Math.sin(time * 0.9 + n) * 0.03
    }
  }
  update(0)
  // Le repère suit la surface du globe
  group.add(near)
  group.position.set(Math.cos(HOLY.lat * DEG) * Math.sin(HOLY.lon * DEG) * R, Math.sin(HOLY.lat * DEG) * R, Math.cos(HOLY.lat * DEG) * Math.cos(HOLY.lon * DEG) * R)
  group.rotation.set(-HOLY.lat * DEG, HOLY.lon * DEG, 0, 'YXZ'); group.rotateX(Math.PI / 2)
  return { group, update, detail(away) { near.visible = away < 6; swap(away < 6) } }
}
