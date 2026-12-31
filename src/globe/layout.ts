import type { Place } from '../data/types.ts'
import type { Field, Layout } from './decal.ts'
import { clamp, noise, rng, smooth } from './math.ts'
import { KEEP, TOWN, WALLED } from './sites.ts'
import { pathDist, riverOf, type Shape } from './shapes.ts'

const NO_PORT = new Set(['enies', 'marineford', 'sabaody', 'wano', 'gyojin', 'skypiea', 'thriller', 'egghead', 'onigashima', 'flevance', 'drum', 'elbaph', 'water7', 'minion', 'sphinx', 'newmarineford'])
/** Direction du port depuis le centre de l'île, ou `null` si elle n'en a pas. */
export function portAngle(p: Place): number | null {
  const t = TOWN[p.id]?.[0]
  if (!t || NO_PORT.has(p.id) || p.level) return null
  return Math.hypot(t.cx ?? 0, t.cz ?? 0) > 0.2 ? Math.atan2(t.cz ?? 0, t.cx ?? 0) : 1.15
}

const BUILT = new Set(['water7', 'enies', 'marineford', 'impeldown', 'sabaody', 'alabasta', 'dressrosa', 'wano', 'tequila', 'gyojin', 'skypiea', 'egghead', 'twincape', 'longring', 'delta', 'elegia', 'navarone', 'swallow', 'boin', 'merveille', 'warship', 'balloon'])
/** Une partie du littoral tombe à pic dans la mer ; le reste, port compris, finit en plage. */
export function bluffs(p: Place, shape: Shape): Shape {
  if (BUILT.has(p.id) || p.biome === 'gateau') return shape
  const seed = rng(p.id + 'falaise')() * 40, port = portAngle(p), tall = p.biome === 'roche' ? 0.13 : 0.085
  return { ...shape, h(x, z) {
    const h = shape.h(x, z)
    if (h <= 0) return h
    const a = Math.atan2(z, x), e = shape.coast(a) - Math.hypot(x, z)
    if (e > 0.4) return h
    let k = smooth(0.5, 0.62, noise(Math.cos(a) * 1.9 + seed, Math.sin(a) * 1.9 + seed))
    if (port !== null) k *= smooth(0.25, 0.6, Math.abs(((a - port + 9.4248) % 6.2832) - 3.1416))
    return h + k * tall * (0.75 + 0.5 * noise(x * 7 + seed, z * 7)) * smooth(0.004, 0.03, e) * (1 - smooth(0.08, 0.4, e))
  } }
}

/** Terrain aplani sous les villages et les monuments : rien ne pend dans le vide. */
export function terraces(p: Place, shape: Shape): Shape {
  if (BUILT.has(p.id) || p.id === 'drum') return shape
  const discs = [...(TOWN[p.id] ?? []).map((t) => ({ x: t.cx ?? 0, z: t.cz ?? 0, r: t.spread * 0.85, k: 0.82 })), ...(KEEP[p.id] ?? []).map(([x, z, r]) => ({ x, z, r: r * 0.95, k: 0.94 }))].map((d) => {
    let y = 0, n = 0
    for (let i = 0; i < 24; i++) { const a = i * 2.4, q = d.r * Math.sqrt(i / 24), h = shape.h(d.x + Math.cos(a) * q, d.z + Math.sin(a) * q); if (h > 0.02) { y += h; n++ } }
    return { ...d, y: n ? y / n : 0.05 }
  })
  const wall = WALLED[p.id]
  if (wall) discs.push({ x: wall[0], z: wall[1], r: wall[2] * 1.08, k: 1, y: Math.max(0.05, shape.h(wall[0], wall[1])) })
  if (!discs.length) return shape
  return { ...shape, h(x, z) {
    let h = shape.h(x, z)
    if (h < 0.004) return h
    for (const d of discs) { const q = Math.hypot(x - d.x, z - d.z); if (q < d.r * 1.7) h += (d.y - h) * d.k * (1 - smooth(d.r * 0.95, d.r * 1.7, q)) }
    return h
  } }
}

const FARMS = new Set(['plaine', 'ville'])
const NO_STREETS = new Set(['water7', 'enies', 'marineford', 'gyojin', 'egghead', 'skypiea', 'elbaph'])
export function layoutOf(p: Place, shape: Shape, unit: number): Layout {
  const towns = TOWN[p.id] ?? [], keep = KEEP[p.id] ?? [], r = rng(p.id + 'plan'), port = portAngle(p), river = riverOf(p.id)
  const tone = p.biome === 'neige' ? '#c9c4bb' : p.biome === 'gateau' ? '#f3d2b0' : p.biome === 'desert' ? '#f3dfb0' : p.biome === 'brume' ? '#6f6a68' : '#d9c08c'
  const out: Layout = { paths: [], fields: [], streets: [], canals: [], tone }
  const road = (ax: number, az: number, bx: number, bz: number) => {
    const d = Math.hypot(bx - ax, bz - az), n = Math.max(3, Math.round(d / 0.07)), s = r() * 30, pts: [number, number][] = []
    if (d < 0.08) return
    for (let i = 0; i <= n; i++) { const t = i / n, o = (noise(t * 3.2 + s, s) - 0.5) * Math.min(0.24, d * 0.45) * Math.sin(t * Math.PI); pts.push([ax + (bx - ax) * t - ((bz - az) / d) * o, az + (bz - az) * t + ((bx - ax) / d) * o]) }
    if (pts.every(([x, z]) => shape.h(x, z) < 0.3)) out.paths.push(pts)
  }
  if (p.id === 'water7') {
    const ring = (q: number) => Array.from({ length: 97 }, (_, i) => [Math.cos((i / 96) * Math.PI * 2) * q, Math.sin((i / 96) * Math.PI * 2) * q] as [number, number])
    for (const q of [0.62, 0.425]) out.canals.push({ pts: ring(q), width: 0.032 })
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; out.canals.push({ pts: [[Math.cos(a) * 0.18, Math.sin(a) * 0.18], [Math.cos(a) * 0.5, Math.sin(a) * 0.5], [Math.cos(a) * 0.93, Math.sin(a) * 0.93]], width: 0.026 }) }
  }
  const [main] = towns
  if (main && !NO_STREETS.has(p.id)) {
    const X = main.cx ?? 0, Z = main.cz ?? 0
    if (port !== null) { const q = shape.coast(port) * 0.985; road(X, Z, Math.cos(port) * q, Math.sin(port) * q) }
    for (const t of towns.slice(1)) road(X, Z, t.cx ?? 0, t.cz ?? 0)
    for (const [x, z, q] of keep) if (Math.hypot(x - X, z - Z) > main.spread * 0.6) { const d = Math.hypot(x - X, z - Z); road(X, Z, x - ((x - X) / d) * q * 0.8, z - ((z - Z) / d) * q * 0.8) }
    const flat = (x: number, z: number) => { const h = shape.h(x, z); return h > 0.02 && Math.abs(shape.h(x + 0.012, z) - h) + Math.abs(shape.h(x, z + 0.012) - h) < 0.009 }
    const size = 0.03 * unit * (main.big ?? 1)
    for (const t of towns) if (t.n >= 40) out.streets.push({ cx: t.cx ?? 0, cz: t.cz ?? 0, spread: t.spread, gap: size * 1.75, avenues: t.spread > 0.4 ? 8 : 5, flat })
  }
  if (main && (FARMS.has(p.biome) || p.id === 'wano') && !NO_STREETS.has(p.id)) for (const t of towns) for (let i = 0; i < 160 && out.fields.length < 14; i++) {
    const a = r() * 6.283, q = t.spread + 0.05 + r() * 0.24, f: Field = { x: (t.cx ?? 0) + Math.cos(a) * q, z: (t.cz ?? 0) + Math.sin(a) * q, w: 0.07 + r() * 0.06, d: 0.05 + r() * 0.045, ry: Math.round(a * 1.3) * 0.5, crop: Math.floor(r() * 5) }
    const R = Math.hypot(f.w, f.d) / 2, h = shape.h(f.x, f.z)
    if (h < 0.035 || [[R, 0], [-R, 0], [0, R], [0, -R]].some(([u, v]) => { const k = shape.h(f.x + u, f.z + v); return k < 0.03 || Math.abs(k - h) > 0.03 })) continue
    if (out.fields.some((o) => Math.hypot(o.x - f.x, o.z - f.z) < R + Math.hypot(o.w, o.d) / 2 - 0.008) || keep.some(([x, z, k]) => Math.hypot(x - f.x, z - f.z) < k + R)) continue
    if (towns.some((o) => Math.hypot((o.cx ?? 0) - f.x, (o.cz ?? 0) - f.z) < o.spread + R * 0.8) || out.paths.some((w) => pathDist(f.x, f.z, w) < R + 0.008) || (river && pathDist(f.x, f.z, river.points) < R + 0.04)) continue
    out.fields.push(f)
  }
  return out
}
/** Vrai là où ni arbre ni rocher ne doit pousser. */
export function busy(p: Place, lay: Layout) {
  const keep = KEEP[p.id] ?? [], river = riverOf(p.id)
  return (x: number, z: number, margin = 0.014) => lay.fields.some((f) => Math.hypot(f.x - x, f.z - z) < Math.hypot(f.w, f.d) * 0.52) || lay.paths.some((w) => pathDist(x, z, w) < margin)
    || keep.some(([u, v, r]) => Math.hypot(u - x, v - z) < r * 0.92) || lay.streets.some((t) => Math.hypot(t.cx - x, t.cz - z) < clamp(t.spread - 0.02, 0, 1)) || (!!river && pathDist(x, z, river.points) < river.width + 0.012)
}
