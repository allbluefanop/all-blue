import * as THREE from 'three'
import type { Place } from '../data/types.ts'
import { glassMaterial, paintMaterial } from './materials.ts'
import { rng } from './math.ts'
import { fire, plume, type Plume } from './particles.ts'
import { Sculpt } from './sculpt.ts'
import type { Shape } from './shapes.ts'
import { battleship } from './ships.ts'
import { createSeabed } from './undersea.ts'

type V3 = [number, number, number]
const TAU = Math.PI * 2, still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')

/** Outils donnés à chaque scène. Tout est en rayons d'île, y vers le haut. */
interface Stage {
  H(x: number, z: number): number
  rand(): number
  clock: { value: number }
  add<T extends THREE.Object3D>(o: T): T
  fx(...p: Plume[]): void
  /** Appelé à chaque image tant que l'île est proche. */
  tick(f: (time: number) => void): void
  shape(build: (s: Sculpt) => void, m?: THREE.Material): THREE.Mesh
}
/** Une scène n'apparaît que si le visiteur a atteint le chapitre `from`. */
type Scene = [from: number, build: (s: Stage) => void]

const disc = (q: number, y: number, x0 = 0, z0 = 0) => (_: number, r: () => number): V3 => { const a = r() * TAU, k = Math.sqrt(r()) * q; return [x0 + Math.cos(a) * k, y, z0 + Math.sin(a) * k] }
const weather = (color: string, n = 90, size = 0.014, slow = 6): Plume => ({ n, from: disc(1, 1), move: [0.12, -0.95, 0.06], spread: 0.16, life: slow, size: [size, size], color: [color, color], alpha: 0.95, shape: 'dot' })
const mist = (color: string, n = 30, alpha = 0.3): Plume => ({ n, from: disc(1.05, 0.08), move: [0.3, 0.1, 0.08], spread: 0.12, life: 14, size: [0.35, 0.6], color: [color, color], alpha })
const smoke = (at: V3, w: number, h: number, color: [string, string] = ['#8a8088', '#cfcbd0']): Plume => ({ n: 26, from: disc(w, at[1], at[0], at[2]), move: [h * 0.35, h, h * 0.1], spread: w * 2, life: 7, size: [w * 1.5, w * 5], color, alpha: 0.55 })
const splash = (q: number, y: number, n = 90): Plume => ({ n, from: (i, r) => { const a = (i / n) * TAU; return [Math.cos(a) * q, y + r() * 0.02, Math.sin(a) * q] }, move: [0, 0.09, 0], spread: 0.07, life: 2.4, size: [0.05, 0.15], color: ['#ffffff', '#dff4ff'], alpha: 0.4 })
const sparkle = (color: string, n = 60): Plume => ({ n, from: disc(0.8, 0.1), move: [0, 0.6, 0], spread: 0.25, life: 5, size: [0.022, 0.008], color: [color, '#ffffff'], alpha: 1, glow: true, shape: 'dot' })

/** Éclairs : une ligne brisée redessinée à chaque frappe. */
function lightning(s: Stage, color: string, y: number, every: number, q = 0.75) {
  const N = 14, g = new THREE.BufferGeometry(), a = new THREE.Float32BufferAttribute(new Float32Array(N * 2 * 2 * 3), 3)
  g.setAttribute('position', a)
  const bolt = s.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending })))
  bolt.frustumCulled = false
  let hit = -1
  s.tick((t) => {
    const n = Math.floor(t / every), p = (t % every) / 0.35
    bolt.visible = p < 1
    ;(bolt.material as THREE.LineBasicMaterial).opacity = p < 1 ? 1 - p * p : 0
    if (n === hit) return
    hit = n
    for (let k = 0; k < 2; k++) {
      const an = Math.random() * TAU, r = Math.random() * q, X = Math.cos(an) * r, Z = Math.sin(an) * r, low = Math.max(0, s.H(X, Z))
      const p = new THREE.Vector3(X + (Math.random() - 0.5) * 0.3, y, Z)
      for (let i = 0; i < N; i++) {
        const u = (i + 1) / N, j = 0.13 * (1 - u)
        a.setXYZ((k * N + i) * 2, p.x, p.y, p.z)
        p.set(THREE.MathUtils.lerp(p.x, X, u) + (Math.random() - 0.5) * j, y + (low - y) * u, THREE.MathUtils.lerp(p.z, Z, u) + (Math.random() - 0.5) * j)
        a.setXYZ((k * N + i) * 2 + 1, p.x, p.y, p.z)
      }
    }
    a.needsUpdate = true
  })
}

/** Buster Call : des cuirassés encerclent l'île et la bombardent. */
function busterCall(s: Stage, ships: number, blaze: V3[]) {
  const fleet = Array.from({ length: ships }, (_, i) => {
    const a = (i / ships) * TAU + 0.2, q = 1.6 + (i % 2) * 0.28, g = s.add(battleship())
    g.scale.setScalar(0.62)
    return { g, a, q }
  })
  const shells = 26, balls = s.add(new THREE.InstancedMesh(new THREE.SphereGeometry(0.011, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffb347' }), shells))
  balls.frustumCulled = false
  const shot = Array.from({ length: shells }, (_, i) => { const f = fleet[i % ships], a = s.rand() * TAU, r = Math.sqrt(s.rand()) * 0.75, x = Math.cos(a) * r, z = Math.sin(a) * r; return { f, to: new THREE.Vector3(x, Math.max(0.02, s.H(x, z)), z), at: s.rand() * 5, a: new THREE.Vector3() } })
  // Chaque obus a son éclair de départ et son explosion à l'arrivée
  const flash = (color: string) => { const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }), shells); m.frustumCulled = false; return s.add(m) }
  const boom = flash('#ff8a2a'), core = flash('#fff2b0'), muzzle = flash('#ffd27a')
  const o = new THREE.Object3D(), put = (m: THREE.InstancedMesh, i: number, p: THREE.Vector3, k: number) => { o.position.copy(p); o.scale.setScalar(Math.max(k, 1e-5)); o.updateMatrix(); m.setMatrixAt(i, o.matrix) }
  s.tick((t) => {
    fleet.forEach(({ g, a, q }, i) => { const b = a + t * 0.012; g.position.set(Math.cos(b) * q, -0.03 + Math.sin(t * 1.3 + i) * 0.004, Math.sin(b) * q); g.rotation.set(0, -b, Math.sin(t + i) * 0.04) })
    shot.forEach((c, i) => {
      const u = ((t + c.at) % 5) / 5, fly = Math.min(1, u / 0.42), after = (u - 0.42) / 0.16
      c.a.copy(c.f.g.position).multiplyScalar(0.94); c.a.y = 0.1
      o.rotation.set(0, 0, 0)
      const p = c.a.clone().lerp(c.to, fly); p.y += Math.sin(fly * Math.PI) * 0.42
      put(balls, i, p, fly < 1 ? 1 : 0)
      const e = after > 0 && after < 1 ? Math.sin(Math.sqrt(after) * Math.PI) : 0
      put(boom, i, c.to, e * 0.09); put(core, i, c.to, e * 0.05); put(muzzle, i, c.a, u < 0.035 ? 0.045 : 0)
    })
    for (const m of [balls, boom, core, muzzle]) m.instanceMatrix.needsUpdate = true
  })
  for (const b of blaze) s.fx(...fire(b, 0.1, 0.24, 34))
  s.fx(smoke([0, 0.3, 0], 0.28, 1.1, ['#3a3034', '#1a181e']), { n: 90, from: disc(0.9, 0.1), move: [0.2, 0.9, 0], spread: 0.3, life: 4, size: [0.014, 0.006], color: ['#ffd070', '#ff5a1a'], alpha: 1, glow: true, shape: 'dot' })
}

/** Un petit convoi ou une créature qui suit un cercle autour de l'île. */
function orbit(s: Stage, o: THREE.Object3D, q: number, y: number, speed: number, phase = 0) {
  s.add(o)
  s.tick((t) => { const a = t * speed + phase; o.position.set(Math.cos(a) * q, y, Math.sin(a) * q); o.rotation.y = -a + (speed > 0 ? Math.PI : 0) })
}
/** Monstre marin : des arches qui sortent de l'eau et replongent. */
function seaKing(s: Stage, color: string, belly: string, q: number, phase: number, k = 1) {
  const m = s.shape((c) => {
    c.at([0, 0, 0], 0, k, () => {
      c.tube(color, [[0, -0.2, -0.2], [0, 0.14, -0.13], [0, 0.17, 0.0], [0, -0.2, 0.09]], 0.06, 0.055, 26, 14); c.tube(color, [[0, -0.2, 0.2], [0, 0.05, 0.26], [0, -0.2, 0.34]], 0.045, 0.03, 18, 12)
      c.tube(color, [[0, -0.2, -0.36], [0, 0.16, -0.38], [0, 0.3, -0.46]], 0.062, 0.055, 20, 14); c.ball(color, 0, 0.32, -0.5, 0.082, 0.8, 1.45); c.ball(belly, 0, 0.29, -0.51, 0.066, 0.7, 1.4)
      for (const d of [-1, 1]) { c.ball('#fff7c0', d * 0.05, 0.36, -0.53, 0.017); c.ball('#1a1420', d * 0.058, 0.362, -0.542, 0.009) }
      for (let i = 0; i < 4; i++) c.add(new THREE.ConeGeometry(0.018, 0.07, 8), belly, [0, 0.22 + i * 0.045, -0.33 - i * 0.03], [0.9, 0, 0])
    })
  })
  s.tick((t) => { const a = t * 0.05 + phase; m.position.set(Math.cos(a) * q, Math.sin(t * 0.5 + phase * 3) * 0.13 - 0.06, Math.sin(a) * q); m.rotation.y = -a + Math.PI })
}

const petals = (color: string): Scene => [0, (s) => s.fx(weather(color, 80, 0.016, 7))]
const SCENES: Record<string, Scene[]> = {
  ohara: [[397, (s) => busterCall(s, 10, [[0.12, 0.5, -0.05], [-0.45, 0.09, 0.2], [0.4, 0.09, 0.35], [0.1, 0.09, -0.6], [-0.3, 0.09, -0.4], [-0.1, 0.09, 0.62]])]],
  enies: [[0, (s) => s.fx(splash(0.66, 0.14, 130))], [430, (s) => busterCall(s, 8, [[0.1, 0.22, 0.2], [-0.2, 0.22, -0.1]])]],
  dawn: [[0, (s) => { // les moulins de Fuchsia
    const h = s.H(0.62, 0.3) + 0.12, sails = [-0.05, 0.05].map((d) => { const m = s.shape((c) => { for (let i = 0; i < 4; i++) c.add(new THREE.BoxGeometry(0.014, 0.075, 0.003).translate(0, 0.042, 0), '#fffaf0', [0, 0, 0], [0, 0, (i * Math.PI) / 2]) }); m.position.set(0.62 + d, h, 0.32); return m })
    s.tick((t) => sails.forEach((m, i) => (m.rotation.z = t * 0.9 + i)))
  }]],
  littlegarden: [[0, (s) => s.fx(smoke([0, 0.5, 0], 0.07, 0.8))]],
  twincape: [[103, (s) => { // Laboon émerge et souffle
    const w = s.shape((c) => { c.add(new THREE.SphereGeometry(0.34, 36, 24), (_, y) => (y < -0.09 ? '#e9edf2' : '#2f4a72'), [0, 0, 0], [0, 0, 0], [0.75, 0.8, 1.15]); for (const d of [-1, 1]) { c.ball('#ffffff', d * 0.2, 0.05, -0.26, 0.035); c.ball('#15151f', d * 0.215, 0.05, -0.285, 0.02) } })
    w.rotation.y = 2.4
    s.tick((t) => { w.position.set(-0.95, -0.12 + Math.sin(t * 0.55) * 0.13, 0.95); w.rotation.x = Math.sin(t * 0.55 + 1) * 0.16 })
    s.fx({ n: 50, from: disc(0.03, 0.25, -0.95, 0.95), move: [0, 0.8, 0], fall: 0.75, spread: 0.2, life: 2.6, burst: 0.7, size: [0.05, 0.09], color: ['#ffffff', '#cfeeff'], alpha: 0.7 })
  }]],
  drum: [[0, (s) => s.fx(weather('#ffffff', 170, 0.013))], [153, (s) => s.fx(weather('#ff9fcb', 130, 0.017, 7))]],
  alabasta: [[0, (s) => s.fx({ n: 46, from: (i) => { const a = i * 0.7, q = 0.02 + i * 0.0022; return [0.5 + Math.cos(a) * q, 0.05 + i * 0.008, -0.45 + Math.sin(a) * q] }, move: [0.05, 0.1, 0.03], spread: 0.08, life: 2.2, size: [0.06, 0.12], color: ['#e8c98a', '#c79a55'], alpha: 0.5 })]],
  skypiea: [[0, (s) => s.fx(sparkle('#ffe9a0', 40))], [261, (s) => lightning(s, '#bfe6ff', 1.1, 2.4)]],
  weatheria: [[0, (s) => s.fx(weather('#bfe9ff', 60, 0.01, 2.2))]],
  water7: [[0, (s) => {
    s.fx({ n: 120, from: disc(0.02, 0.6), move: [0, 0.24, 0], fall: 0.62, spread: 0.32, life: 2.2, size: [0.02, 0.05], color: ['#ffffff', '#a8e4ff'], alpha: 0.75 })
    const cars = Array.from({ length: 5 }, (_, i) => s.shape((c) => { c.box(i ? '#e9dcc0' : '#4a5a6a', 0, 0, 0, 0.055, 0.055, 0.11); c.box(i ? '#a5402f' : '#2f3a46', 0, 0.055, 0, 0.06, 0.01, 0.115); if (!i) { c.cyl('#22282f', 0, 0.06, -0.03, 0.014, 0.012, 0.045, 12); c.ball('#c9a43e', 0, 0.03, -0.06, 0.02) } }))
    const rail = 1.32
    cars.forEach((c, i) => orbit(s, c, rail, 0.0, -0.13, i * 0.092))
    const puffs = Array.from({ length: 14 }, () => s.shape((c) => c.puff('#ffffff', 0, 0, 0, 0.03)))
    s.tick((t) => puffs.forEach((p, i) => { const u = (t * 0.5 + i / 14) % 1, a = -0.13 * (t - u * 2); p.position.set(Math.cos(a) * rail, 0.12 + u * 0.2, Math.sin(a) * rail); p.scale.setScalar(0.4 + u * 1.7 * (1 - u * 0.5)) }))
  }]],
  banaro: [[441, (s) => { s.fx(...fire([0.28, 0.12, 0.1], 0.13, 0.42, 60)); s.fx({ n: 60, from: disc(0.24, 0.05, -0.3, 0.05), move: [0, 0.55, 0], spread: 0.3, life: 3.2, size: [0.16, 0.34], color: ['#120a1c', '#3a1c52'], alpha: 0.75 }) }]],
  thriller: [[0, (s) => s.fx(mist('#b9c2d6', 60, 0.36))]], kuraigana: [[0, (s) => s.fx(mist('#a9b0b8', 44, 0.34))]],
  momoiro: [petals('#ff8fc4')], amazonlily: [[0, (s) => { seaKing(s, '#3f7a6a', '#e8dfae', 1.6, 0); seaKing(s, '#7a4a78', '#f0cfd8', 1.75, 2.6, 0.85); s.fx(mist('#e6fff2', 16, 0.18)) }]],
  impeldown: [[0, (s) => { seaKing(s, '#4a5f8f', '#cfdcf0', 1.55, 0.4); seaKing(s, '#8f4a4a', '#f0d9c0', 1.6, 2.5); seaKing(s, '#5a7a3f', '#e5e8b0', 1.7, 4.5, 0.85) }]],
  marineford: [[0, (s) => { for (let i = 0; i < 4; i++) { const g = battleship(); g.scale.setScalar(0.5); orbit(s, g, 1.45, -0.02, 0.018, i * 1.6) } }], [576, (s) => { s.fx(...fire([-0.25, 0.12, 0.45], 0.1, 0.24, 40), ...fire([0.35, 0.12, 0.3], 0.08, 0.2, 30)); lightning(s, '#fff3c8', 1, 3.1, 0.5) }]],
  newmarineford: [[0, (s) => { for (let i = 0; i < 4; i++) { const g = battleship(); g.scale.setScalar(0.5); orbit(s, g, 1.5, -0.02, 0.018, i * 1.6) } s.fx({ n: 50, from: disc(0.9, 0.06), move: [0.06, 0.9, 0.04], spread: 0.18, life: 11, size: [0.02, 0.05], color: ['#d9f7ff', '#ffd9f5'], alpha: 0.7, shape: 'bubble' }) }]],
  sabaody: [[0, (s) => s.fx({ n: 130, from: disc(0.95, 0.04), move: [0.08, 1.35, 0.04], spread: 0.18, life: 10, size: [0.035, 0.085], color: ['#d9f7ff', '#ffd9f5'], alpha: 0.75, shape: 'bubble' })]],
  gyojin: [[0, (s) => createSeabed(s)]],
  raijin: [[0, (s) => { lightning(s, '#ffe873', 1.3, 0.9, 0.9); lightning(s, '#cfe6ff', 1.3, 1.4, 0.9); s.fx({ n: 34, from: disc(0.8, 1.3), move: [0.1, 0, 0], spread: 0.1, life: 12, size: [0.5, 0.6], color: ['#4a5068', '#383d52'], alpha: 0.65 }) }]],
  punk: [[0, (s) => { s.fx(...fire([-0.23, 0.42, 0.4], 0.09, 0.26, 44), ...fire([-0.6, 0.1, 0.24], 0.07, 0.16, 26), smoke([-0.23, 0.5, 0.4], 0.1, 0.9, ['#4a3a38', '#1c1a20'])); s.fx({ ...weather('#ffffff', 130, 0.013), from: (_, r) => { const u = r() * 0.95, v = (r() - 0.5) * 1.6; return [(u + v) * Math.SQRT1_2, 1, (v - u) * Math.SQRT1_2] } }) }]],
  dressrosa: [[0, (s) => s.fx({ ...weather('#ff5a7d', 40, 0.014, 9) })], [745, (s) => { // la cage à oiseaux de Doflamingo
    const n = 40, pts: number[] = []
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; for (let k = 0; k < 16; k++) for (const u of [k, k + 1]) { const b = (u / 16) * (Math.PI / 2); pts.push(Math.cos(a) * Math.cos(b) * 1.08, Math.sin(b) * 1.15, Math.sin(a) * Math.cos(b) * 1.08) } }
    const cage = s.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5 })))
    s.tick((t) => { (cage.material as THREE.LineBasicMaterial).opacity = 0.38 + 0.2 * Math.sin(t * 1.4) })
  }]],
  wholecake: [[0, (s) => s.fx(weather('#ffd1e8', 70, 0.018, 8), sparkle('#ffb1d6', 40))]], cacao: [[0, (s) => s.fx(sparkle('#ffcf9a', 30))]],
  wano: [petals('#ffb7d5'), [0, (s) => s.fx(splash(0.93, 0.02, 120))]],
  onigashima: [[0, (s) => s.fx(...fire([-0.3, 0.1, 0.4], 0.05, 0.14, 24), ...fire([0.3, 0.1, 0.4], 0.05, 0.14, 24))], [1000, (s) => { lightning(s, '#d9b8ff', 1.4, 1.6, 0.6); s.fx({ n: 30, from: disc(0.9, 1.4), move: [0.1, 0, 0.05], spread: 0.1, life: 12, size: [0.5, 0.65], color: ['#3a3048', '#28203a'], alpha: 0.6 }) }]],
  hachinosu: [[0, (s) => s.fx(...fire([-0.3, 0.1, 0.35], 0.04, 0.12, 20), ...fire([0.3, 0.1, 0.35], 0.04, 0.12, 20), mist('#8a7f96', 18, 0.25))]],
  egghead: [[0, (s) => {
    s.fx(sparkle('#8ff6ff', 40), { ...weather('#ffffff', 90, 0.012), from: (_, r) => { const a = r() * TAU, q = 1.05 + r() * 0.35; return [Math.cos(a) * q, 1, Math.sin(a) * q] } }) // il ne neige qu'au large
  }], [1090, (s) => { for (let i = 0; i < 9; i++) { const g = battleship(); g.scale.setScalar(0.5); orbit(s, g, 1.5 + (i % 2) * 0.2, -0.02, 0.012, i * 0.7) } }]],
  elbaph: [[0, (s) => s.fx(weather('#a8e27a', 60, 0.015, 9), sparkle('#fff2b0', 30))]],
  zou: [[0, (s) => s.fx(splash(0.55, 0, 90), mist('#ffffff', 14, 0.22))]],
  lulusia: [[1060, (s) => { // l'attaque venue du ciel
    const beam = (r: number, color: string) => s.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 5, 32, 1, true).translate(0, 2.5, 0), new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })))
    const a = beam(0.55, '#ff9a4a'), b = beam(0.3, '#fff6d0'), ring = s.add(new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe0a0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })))
    s.tick((t) => { const u = (t % 8) / 8, k = u < 0.3 ? Math.sin((u / 0.3) * Math.PI) : 0; for (const m of [a, b]) { m.scale.set(k, 1, k); m.visible = k > 0.01; (m.material as THREE.MeshBasicMaterial).opacity = k * 0.6 } const w = (u - 0.1) / 0.4; ring.visible = w > 0 && w < 1; ring.position.y = 0.06; ring.scale.setScalar(0.3 + w * 1.5); (ring.material as THREE.MeshBasicMaterial).opacity = 1 - w })
    s.fx(smoke([0.02, 0.3, -0.12], 0.13, 0.9, ['#4a3a38', '#1c1a20']))
  }]],
  flevance: [[0, (s) => s.fx(weather('#f4f4f0', 80, 0.011, 9))], [763, (s) => s.fx(...fire([0.1, 0.08, 0.2], 0.12, 0.26, 40), ...fire([-0.35, 0.08, -0.1], 0.1, 0.22, 34))]],
  swallow: [[0, (s) => s.fx(weather('#ffffff', 80, 0.013))]], minion: [[0, (s) => s.fx(weather('#ffffff', 110, 0.013))]],
  karaibari: [[0, (s) => { for (const [x, z, c] of [[0.1, 0, '#ff5a5a'], [-0.4, 0.2, '#5ad1ff'], [0.4, -0.2, '#ffe05a']] as [number, number, string][]) s.fx({ n: 46, from: () => [x, 0.95, z], move: [0, -0.05, 0], fall: 0.25, spread: 0.55, life: 2.6 + x, size: [0.03, 0.012], color: ['#ffffff', c], alpha: 1, glow: true, shape: 'dot' }) }]],
  grantesoro: [[0, (s) => s.fx(sparkle('#ffd34a', 110))]], laughtale: [[0, (s) => s.fx(sparkle('#ffe28a', 70), mist('#d9e6f5', 18, 0.28))]],
  balloon: [[0, (s) => ['#e8483f', '#f7c23a', '#3f9be0', '#6cc24a', '#f285b8', '#9a6fd8', '#ff8f3a'].forEach((c, i) => { // les ballons perdus du monde entier finissent ici
    const b = s.shape((k) => { k.add(new THREE.SphereGeometry(0.036, 18, 14), c, [0, 0, 0], [0, 0, 0], [1, 1.18, 1]); k.add(new THREE.ConeGeometry(0.008, 0.012, 8), c, [0, -0.047, 0]); k.tube('#efe9dc', [[0, -0.05, 0], [0.006, -0.08, 0.003], [-0.003, -0.12, 0]], 0.0008, 0.0008, 8, 4) }), a = i * 2.4
    s.tick((t) => { const u = (t * 0.035 + i * 0.143) % 1; b.position.set(Math.cos(a) * (1.25 - u * 0.3) + Math.sin(t * 0.5 + i) * 0.03, -1.5 + u * 1.25, Math.sin(a) * (1.25 - u * 0.3)); b.scale.setScalar(Math.min(1, u * 8, (1 - u) * 8)) })
  })]],
  elegia: [[0, (s) => s.fx(sparkle('#ff8ab5', 50), sparkle('#9ad5ff', 40))]],
  winner: [[1064, (s) => { s.fx({ n: 50, from: disc(0.25, 0.1, 0.15, 0), move: [0, 0.6, 0], spread: 0.3, life: 3, size: [0.15, 0.3], color: ['#120a1c', '#3a1c52'], alpha: 0.7 }); const room = s.add(new THREE.Mesh(new THREE.SphereGeometry(0.6, 36, 20, 0, TAU, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#6fd0ff', transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }))); room.position.x = -0.15; s.tick((t) => room.scale.setScalar(0.92 + Math.sin(t * 1.3) * 0.08)) }]],
  navarone: [[0, (s) => { const g = battleship(); g.scale.setScalar(0.6); orbit(s, g, 1.6, -0.02, 0.03) }]],
}
const QUIET = new Set(['impeldown', 'gyojin', 'ohara', 'punk', 'raijin', 'flevance', 'thriller', 'lulusia', 'onigashima'])

/** Tout ce qui bouge sur une île. Rien n'est construit avant la première approche. */
export function createLife(p: Place, shape: Shape, r: number) {
  const group = new THREE.Group(), clock = { value: 0 }, waiting = [...(SCENES[p.id] ?? [])]
  const running: { from: number; group: THREE.Group; ticks: ((t: number) => void)[] }[] = []
  if (!QUIET.has(p.id)) waiting.push([0, (s) => gulls(s, r)])
  const start = ([from, build]: Scene) => {
    const g = new THREE.Group(), ticks: ((t: number) => void)[] = [], rand = rng(p.id + from)
    const add = <T extends THREE.Object3D>(o: T) => { g.add(o); return o }
    build({
      H: (x, z) => shape.h(x, z), rand, clock, add, tick: (f) => ticks.push(f),
      fx: (...list) => list.forEach((o) => add(plume(o, rand, clock))),
      shape(make, m = paintMaterial) { const s = new Sculpt(); make(s); const o = add(new THREE.Mesh(s.geometry(), m)); o.castShadow = m !== glassMaterial; return o },
    })
    group.add(g)
    running.push({ from, group: g, ticks })
  }
  return {
    group,
    update(time: number, limit: number) {
      if (!group.visible) return
      for (let i = waiting.length - 1; i >= 0; i--) if (waiting[i][0] <= limit) start(waiting.splice(i, 1)[0])
      clock.value = still?.matches ? 7 : time
      for (const s of running) { s.group.visible = s.from <= limit; if (s.group.visible) for (const f of s.ticks) f(clock.value) }
    },
  }
}

/** Quelques mouettes : un détail, mais il suffit à rendre une île habitée. */
function gulls(s: Stage, r: number) {
  const n = 7, k = 0.0078 / Math.max(r, 0.18), mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, emissive: '#8f9aa5', emissiveIntensity: 0.35 })
  const paint = (g: THREE.BufferGeometry, tone: (x: number, z: number) => string) => { const a = g.getAttribute('position'), c = new THREE.Color(), out: number[] = []; for (let i = 0; i < a.count; i++) { c.set(tone(a.getX(i), a.getZ(i))); out.push(c.r, c.g, c.b) } g.computeVertexNormals(); return g.setAttribute('color', new THREE.Float32BufferAttribute(out, 3)) }
  // Aile coudée et effilée, bout noir
  const wing = (d: number) => {
    const g = new THREE.PlaneGeometry(1, 1, 10, 2).rotateX(-Math.PI / 2).translate(0.5, 0, 0), a = g.getAttribute('position')
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), w = 0.3 * (1 - x ** 2.2) + 0.03; a.setXYZ(i, d * x * 1.25, 0.2 * Math.sin(Math.min(1, x * 1.5) * 1.7) - 0.24 * x * x, z * w - 0.1 * Math.sin(x * 2.6) + 0.26 * x * x) }
    return paint(g, (x) => (Math.abs(x) > 1.05 ? '#3a3f47' : Math.abs(x) > 0.75 ? '#b9c2ca' : '#ffffff'))
  }
  const body = new THREE.SphereGeometry(0.13, 10, 8).scale(0.85, 0.8, 3.1), b = body.getAttribute('position')
  for (let i = 0; i < b.count; i++) if (b.getZ(i) > 0.2) b.setX(i, b.getX(i) * 1.5) // queue en éventail
  const parts = [{ m: s.add(new THREE.InstancedMesh(paint(body, (_, z) => (z < -0.37 ? '#f0a030' : '#ffffff')), mat, n)), d: 0 }, ...[-1, 1].map((d) => ({ m: s.add(new THREE.InstancedMesh(wing(d), mat, n)), d }))]
  for (const { m } of parts) m.frustumCulled = false
  const o = new THREE.Object3D(), e = new THREE.Object3D()
  o.add(e)
  s.tick((t) => {
    for (let i = 0; i < n; i++) {
      const a = t * (0.16 + (i % 3) * 0.03) + i * 0.9, q = 0.55 + (i % 4) * 0.17, flap = Math.sin(t * 6 + i * 2) * 0.42 * (Math.sin(t * 0.6 + i) > -0.2 ? 1 : 0.12)
      o.position.set(Math.cos(a) * q, 0.62 + (i % 3) * 0.09 + Math.sin(t * 0.8 + i) * 0.03, Math.sin(a) * q)
      o.rotation.set(0, -a + Math.PI, 0.22); o.scale.setScalar(k)
      for (const { m, d } of parts) { e.rotation.z = d * (0.1 + flap); o.updateMatrixWorld(true); m.setMatrixAt(i, e.matrixWorld) }
    }
    for (const { m } of parts) m.instanceMatrix.needsUpdate = true
  })
}
