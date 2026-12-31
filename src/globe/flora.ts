import * as THREE from 'three'
import { lite } from './lite.ts'
import { Sculpt } from './sculpt.ts'
import { noise } from './math.ts'

export type TreeKind = 'feuillu' | 'haut' | 'sapin' | 'palmier' | 'mort' | 'corail' | 'buisson' | 'herbe' | 'fleur' | 'roc'
type V3 = [number, number, number]

const MOLD = new Map<string, { g: THREE.BufferGeometry; lit: Float32Array }>()
/** Touffe de feuillage : bosselée comme un amas de feuilles, claire au sommet, sombre dans les creux. */
function clump(seed: number, detail: number) {
  const key = seed + '/' + detail, known = MOLD.get(key)
  if (known) return known
  const g = new THREE.IcosahedronGeometry(1, detail), a = g.getAttribute('position'), n = g.getAttribute('normal'), v = new THREE.Vector3(), lit = new Float32Array(a.count), o = seed * 13 + 40
  for (let i = 0; i < a.count; i++) {
    v.fromBufferAttribute(a, i)
    const k = 0.8 + 0.42 * noise(v.x * 3.1 + v.y * 1.3 + o, v.z * 3.1 - v.y * 1.7 + o)
    a.setXYZ(i, v.x * k, v.y * k, v.z * k); lit[i] = Math.min(1, Math.max(0, 0.42 + v.y * 0.42 + (k - 1) * 1.9))
  }
  g.computeVertexNormals()
  for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).normalize(); n.setXYZ(i, v.x * 0.65 + n.getX(i) * 0.35, v.y * 0.65 + n.getY(i) * 0.35, v.z * 0.65 + n.getZ(i) * 0.35) }
  const made = { g, lit }
  MOLD.set(key, made)
  return made
}
const LOW = new THREE.Color('#6f8f86'), MID = new THREE.Color('#dfe6d8'), TOP = new THREE.Color('#fffbe0')
function leaves(s: Sculpt, seed: number, p: V3, r: number, sy = 0.85, detail = 2) {
  const { g, lit } = clump(seed, detail), c = new THREE.Color()
  let i = 0
  s.add(g, () => { const k = lit[i++]; c.copy(LOW).lerp(MID, Math.min(1, k * 1.8)); if (k > 0.55) c.lerp(TOP, (k - 0.55) * 2.2); return '#' + c.getHexString() }, p, [0, 0, 0], [r, r * sy, r])
}

/** Un modèle par essence, haut de 1 environ ; les îles en posent des centaines d'exemplaires. */
function build(kind: TreeKind) {
  const s = new Sculpt()
  if (kind === 'feuillu') {
    s.tube('#7a5636', [[0, 0, 0], [0.02, 0.25, 0.01], [0, 0.5, 0]], 0.065, 0.035, 4, 6)
    for (const d of [-1, 1]) s.tube('#6b4a2e', [[0, 0.3, 0], [d * 0.12, 0.45, d * 0.04]], 0.028, 0.016, 2, 5)
    leaves(s, 1, [0, 0.76, 0], 0.27); leaves(s, 2, [0.2, 0.6, 0.06], 0.2, 0.85, 1); leaves(s, 3, [-0.18, 0.62, 0.1], 0.21, 0.85, 1); leaves(s, 4, [0.02, 0.6, -0.2], 0.2, 0.85, 1)
  } else if (kind === 'haut') {
    s.tube('#6f5034', [[0, 0, 0], [-0.015, 0.4, 0], [0, 0.75, 0]], 0.05, 0.022, 4, 6)
    leaves(s, 5, [0, 0.98, 0], 0.17, 1.15, 1); leaves(s, 2, [0.03, 0.74, 0.04], 0.21, 0.95, 2); leaves(s, 3, [-0.05, 0.52, -0.02], 0.17, 0.75, 1)
  } else if (kind === 'sapin') {
    s.cyl('#5d4430', 0, 0, 0, 0.03, 0.045, 0.25, 6)
    for (let i = 0; i < 5; i++) { // branches en étoile, retombantes
      const g = new THREE.ConeGeometry(0.29 - i * 0.05, 0.3, 14, 1, true), a = g.getAttribute('position')
      for (let k = 0; k < a.count; k++) if (a.getY(k) < 0) { const j = k % 15, q = j % 2 ? 0.74 : 1.06; a.setXYZ(k, a.getX(k) * q, a.getY(k) - (j % 2 ? -0.03 : 0.02), a.getZ(k) * q) }
      g.computeVertexNormals(); s.add(g, (_, y) => (y < -0.1 ? '#a9b8ae' : '#ffffff'), [0, 0.3 + i * 0.165, 0], [0, i * 0.8, 0])
    }
  } else if (kind === 'palmier') {
    s.tube('#8a6a44', [[0, 0, 0], [0.05, 0.35, 0], [0.16, 0.8, 0]], 0.04, 0.025, 8, 6)
    for (let i = 0; i < 9; i++) {
      const g = new THREE.PlaneGeometry(0.46, 0.13, 6, 2).translate(0.23, 0, 0).rotateX(-Math.PI / 2), a = g.getAttribute('position')
      for (let k = 0; k < a.count; k++) { const x = a.getX(k), w = Math.sin(Math.min(1, x / 0.46 + 0.12) * Math.PI) * 0.9 + 0.1, z = a.getZ(k); a.setZ(k, z * w); a.setY(k, 0.1 * Math.sin(x * 5) - x * x * (i % 2 ? 1.25 : 0.85) - Math.abs(z) * 0.35) }
      g.computeVertexNormals()
      s.add(g.clone(), (x) => (x > 0.3 ? '#fffbd8' : '#e9efe0'), [0.16, 0.8, 0], [0, (i / 9) * Math.PI * 2, 0])
      s.add(g.scale(1, 1, -1), '#a9b8a4', [0.16, 0.795, 0], [0, (i / 9) * Math.PI * 2, 0])
    }
    for (let i = 0; i < 3; i++) s.add(new THREE.OctahedronGeometry(0.035, 1), '#7a5030', [0.16 + Math.cos(i * 2.1) * 0.04, 0.77, Math.sin(i * 2.1) * 0.04])
  } else if (kind === 'mort') {
    s.tube('#ffffff', [[0, 0, 0], [0.03, 0.4, 0.02], [-0.02, 0.9, 0]], 0.05, 0.012, 6, 5)
    for (const [a, h] of [[0, 0.45], [2.1, 0.55], [4.1, 0.65], [5.3, 0.38]]) { const c = Math.cos(a), z = Math.sin(a); s.tube('#ffffff', [[0, h, 0], [c * 0.15, h + 0.12, z * 0.15], [c * 0.24, h + 0.28, z * 0.24]], 0.025, 0.006, 5, 5); s.tube('#ffffff', [[c * 0.13, h + 0.1, z * 0.13], [c * 0.26, h + 0.13, z * 0.2]], 0.013, 0.004, 3, 4) }
  } else if (kind === 'corail') for (const [a, k] of [[0, 1], [1.5, 0.75], [3, 0.9], [4.5, 0.65]]) s.tube('#ffffff', [[0, 0, 0], [Math.cos(a) * 0.12, 0.35 * k, Math.sin(a) * 0.12], [Math.cos(a) * 0.17, 0.85 * k, Math.sin(a) * 0.17]], 0.055, 0.03, 6, 6)
  else if (kind === 'buisson') { leaves(s, 4, [0, 0.13, 0], 0.24, 0.72, 1); leaves(s, 1, [0.2, 0.09, 0.08], 0.16, 0.7, 1); leaves(s, 3, [-0.12, 0.08, 0.17], 0.15, 0.7, 1) }
  else if (kind === 'herbe') for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.05 + (i % 3) * 0.05; s.add(new THREE.ConeGeometry(0.022, 0.24 + (i % 4) * 0.05, 3), (_, y) => (y > 0 ? '#fffbd0' : '#9fb59a'), [Math.cos(a) * q, 0.1, Math.sin(a) * q], [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4]) }
  else if (kind === 'fleur') for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.07 * Math.sqrt(i) + 0.02; s.add(new THREE.OctahedronGeometry(0.045), '#ffffff', [Math.cos(a) * q, 0.09 + (i % 3) * 0.03, Math.sin(a) * q], [0, i, 0], [1, 0.55, 1]); s.add(new THREE.ConeGeometry(0.03, 0.1, 3), '#6fa050', [Math.cos(a) * q, 0.04, Math.sin(a) * q]) }
  else for (const [x, z, r, k] of [[0, 0, 0.24, 0], [0.22, 0.08, 0.14, 2], [-0.1, 0.2, 0.1, 4]]) { // roc : facettes franches
    const g = new THREE.IcosahedronGeometry(r, 1), a = g.getAttribute('position')
    for (let i = 0; i < a.count; i++) { const q = 0.78 + 0.45 * noise(a.getX(i) * 9 + k * 7 + 20, a.getZ(i) * 9 + a.getY(i) * 7 + 20); a.setXYZ(i, a.getX(i) * q, a.getY(i) * q * 0.8, a.getZ(i) * q) }
    g.computeVertexNormals(); s.add(g, (_, y) => (y > r * 0.2 ? '#ffffff' : y > -r * 0.2 ? '#cfcac4' : '#8f8a88'), [x, r * 0.35, z])
  }
  return s.geometry()
}
const cache = new Map<TreeKind, THREE.BufferGeometry>()
export const treeGeometry = (k: TreeKind) => cache.get(k) ?? (cache.set(k, build(k)), cache.get(k)!)
/** Essences aux branches minces, à simplifier moins fort que les feuillages ronds. */
const FINE: Partial<Record<TreeKind, number>> = { mort: 0.08, herbe: 0.08, corail: 0.13, sapin: 0.13, fleur: 0.13 }
const plain = new Map<TreeKind, THREE.BufferGeometry>()
/** Le même arbre en plus simple, pour les forêts vues de loin. */
export function plainTree(k: TreeKind) {
  const known = plain.get(k)
  if (known) return known
  const full = treeGeometry(k), g = new THREE.BufferGeometry()
  for (const [n, a] of Object.entries(full.attributes)) g.setAttribute(n, a)
  g.setIndex(new THREE.BufferAttribute(lite(full.attributes as never, FINE[k] ?? 0.18, false), 1))
  plain.set(k, g)
  return g
}
