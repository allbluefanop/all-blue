import * as THREE from 'three'
import type { Place } from '../data/types.ts'
import { noise, rng } from './math.ts'
import { riverOf } from './shapes.ts'

type P2 = [x: number, z: number]
export interface Field { x: number; z: number; w: number; d: number; ry: number; crop: number }
export interface Street { cx: number; cz: number; spread: number; gap: number; avenues: number; flat(x: number, z: number): boolean }
/** Ce que les hommes ont tracé sur l'île : chemins, champs, rues. */
export interface Layout { paths: P2[][]; fields: Field[]; streets: Street[]; canals: { pts: P2[]; width: number }[]; tone: string }
/** Ombre de contact d'un arbre ou d'un bâtiment. */
export type Stamp = [x: number, z: number, r: number, dark: number]

/** Demi-côté couvert par la texture, en rayons d'île (voir `terrainMaterial`). */
export const REACH = 1.1
const CROPS = [['#e6c65a', '#cfa83e'], ['#93bd4c', '#78a53c'], ['#a87a4a', '#8f6439'], ['#c9d06a', '#b0b850'], ['#7fae58', '#e58fb0']]

/** Peint au sol, en une texture nette, tout ce que le maillage est trop grossier pour montrer. */
export function paintDecal(p: Place, lay: Layout, stamps: Stamp[], px: number): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = px
  const g = c.getContext('2d')!, k = px / (2 * REACH), r = rng(p.id + 'sol')
  g.setTransform(k, 0, 0, k, px / 2, px / 2); g.lineCap = g.lineJoin = 'round'
  const line = (pts: P2[], w: number, color: string) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); pts.forEach(([x, z], i) => { const n = pts[i + 1]; if (!i) g.moveTo(x, z); else if (n) g.quadraticCurveTo(x, z, (x + n[0]) / 2, (z + n[1]) / 2); else g.lineTo(x, z) }); g.stroke() }

  for (const f of lay.fields) {
    const [a, b] = CROPS[f.crop % CROPS.length]
    g.save(); g.translate(f.x, f.z); g.rotate(-f.ry)
    g.fillStyle = '#5f8a3a'; g.fillRect(-f.w / 2 - 0.004, -f.d / 2 - 0.004, f.w + 0.008, f.d + 0.008) // haie
    g.fillStyle = a; g.fillRect(-f.w / 2, -f.d / 2, f.w, f.d); g.fillStyle = b
    for (let z = -f.d / 2 + 0.003; z < f.d / 2 - 0.002; z += 0.0075) g.fillRect(-f.w / 2, z, f.w, 0.0032)
    g.restore()
  }
  for (const s of lay.streets) {
    g.globalAlpha = 0.75; g.strokeStyle = lay.tone; g.lineWidth = s.gap * 0.42
    // Une rue ne se dessine que là où le terrain est plat : jamais sur une falaise
    const trace = (pts: P2[]) => { let on = false; g.beginPath(); for (const [x, z] of pts) { const ok = s.flat(x, z); if (ok && on) g.lineTo(x, z); else if (ok) g.moveTo(x, z); on = ok } g.stroke() }
    for (let q = s.gap * 1.3; q < s.spread; q += s.gap) trace(Array.from({ length: 145 }, (_, i) => { const a = (i / 144) * Math.PI * 2, b = q * (1 + 0.16 * (noise(Math.cos(a) * 1.7 + 9, Math.sin(a) * 1.7 + 4) - 0.5)); return [s.cx + Math.cos(a) * b, s.cz + Math.sin(a) * b] as P2 }))
    g.lineWidth = s.gap * 0.62; for (let i = 0; i < s.avenues; i++) { const a = (i / s.avenues) * Math.PI * 2; trace(Array.from({ length: 40 }, (_, k) => [s.cx + (Math.cos(a) * s.spread * k) / 39, s.cz + (Math.sin(a) * s.spread * k) / 39] as P2)) }
    g.globalAlpha = 0.5; g.fillStyle = '#a8946c' // pavés
    for (let i = 0; i < Math.min(2600, s.spread * s.spread * 14000); i++) { const a = r() * Math.PI * 2, q = Math.sqrt(r()) * s.spread, x = s.cx + Math.cos(a) * q, z = s.cz + Math.sin(a) * q; if (s.flat(x, z)) g.fillRect(x, z, 0.004, 0.0024) }
    g.globalAlpha = 1
  }
  for (const w of lay.paths) { line(w, 0.021, 'rgba(120,92,54,.55)'); line(w, 0.0145, lay.tone); line(w, 0.004, 'rgba(255,244,214,.35)') }

  for (const w of lay.canals) { line(w.pts, w.width + 0.016, '#a8946c'); line(w.pts, w.width + 0.012, '#f3e9d2'); line(w.pts, w.width, '#2b7fae') }
  const river = riverOf(p.id)
  if (river) {
    const pts = river.points.map(([x, z]) => [x, z] as P2)
    line(pts, river.width * 2 + 0.03, river.bank); line(pts, river.width * 2 + 0.008, river.edge); line(pts, river.width * 2, river.color); line(pts, river.width * 0.9, river.light)
  }
  for (const [x, z, q, dark] of stamps) {
    const o = g.createRadialGradient(x, z, q * 0.25, x, z, q)
    o.addColorStop(0, `rgba(18,28,30,${dark})`); o.addColorStop(1, 'rgba(18,28,30,0)')
    g.fillStyle = o; g.fillRect(x - q, z - q, q * 2, q * 2)
  }
  const t = new THREE.CanvasTexture(c)
  t.onUpdate = () => { c.width = c.height = 0 } // la carte graphique a sa copie : l'image peinte est rendue
  t.flipY = false; t.premultiplyAlpha = true; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}
