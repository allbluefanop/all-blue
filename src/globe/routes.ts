import { PLACE, PLACES, type Place } from '../data/index.ts'
import { ascentPath, descentPath, summitPoint, type Blue, type GeoPoint } from './canals.ts'
import { LANDS } from './lands.ts'
import { DEG, R, clamp, lerp, lonDelta, toVec } from './math.ts'
import { placeAltitude } from './model.ts'

export type { GeoPoint }
export const HOLE = { lon: 173, lat: -8.2, radius: 3.7 }
const SEA = 0.012

/** Distance (degrés) entre le centre d'une île et un bateau au mouillage. */
export const berthReach = (p: Place, scale = 0.8) => (p.level?.kind === 'ciel' ? p.size * 1.25 : p.size * 0.95) + Math.max(p.id === 'gyojin' ? 0.3 : 0.75, p.id === 'gyojin' ? 0 : scale * 0.9)

/** Point de mouillage : juste au sud de l'île. */
export function berth(p: Place): GeoPoint {
  if (p.id === 'reverse') return summitPoint()
  if (p.id === 'marygeoise') return { lon: 175, lat: 3.2, alt: SEA } // au large du Port Rouge
  return { lon: p.lon, lat: p.lat - berthReach(p), alt: p.level?.kind === 'ciel' || p.id === 'gyojin' ? placeAltitude(p) : SEA }
}

interface Disc { lon: number; lat: number; r: number }
const DISCS: Disc[] = [
  ...PLACES.filter((p) => p.size && p.level?.kind !== 'ciel' && p.id !== 'gyojin').map((p) => ({ lon: p.lon, lat: p.lat, r: p.size * 1.08 + 0.6 })),
  { lon: HOLE.lon, lat: HOLE.lat, r: HOLE.radius + 0.25 },
  ...LANDS.map((l) => ({ lon: l.lon, lat: l.lat, r: l.size * 0.95 + 0.5 })),
]

/** Traversée en mer : plus court chemin sur une grille (A*) autour des îles, puis lissage. */
function sail(a: GeoPoint, b: GeoPoint, lane: number): GeoPoint[] {
  const K = Math.cos(((a.lat + b.lat) / 2) * DEG), step = 0.5, calm = Math.max(Math.abs(a.lat), Math.abs(b.lat)) < 9
  const side = a.lon < 0 ? [-176.4, -3.6] : [3.6, 176.4]
  const x0 = Math.max(side[0], Math.min(a.lon, b.lon) - 9), x1 = Math.min(side[1], Math.max(a.lon, b.lon) + 9)
  let y0 = Math.min(a.lat, b.lat) - 9, y1 = Math.max(a.lat, b.lat) + 9
  if (calm) { y0 = Math.min(-8.4, a.lat, b.lat); y1 = Math.max(8.4, a.lat, b.lat) } // on ne traverse pas Calm Belt pour rien
  const near = DISCS.filter((d) => d.lon > x0 - 16 && d.lon < x1 + 16 && d.lat > y0 - 11 && d.lat < y1 + 11)
  const w = Math.ceil((x1 - x0) / step) + 1, h = Math.ceil((y1 - y0) / step) + 1, n = w * h
  const cost = new Float32Array(n)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let c = 1
    for (const d of near) { const q = Math.hypot((x0 + i * step - d.lon) * K, y0 + j * step - d.lat); if (q < d.r) c += 30 + (d.r - q) * 30; else if (q < d.r + 0.8) c += 0.5 }
    cost[j * w + i] = c
  }
  const id = (p: GeoPoint) => clamp(Math.round((p.lat - y0) / step), 0, h - 1) * w + clamp(Math.round((p.lon - x0) / step), 0, w - 1)
  const from = id(a), to = id(b), best = new Float32Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n)
  const heap: [number, number][] = [[0, from]]
  best[from] = 0
  const tx = to % w, ty = Math.floor(to / w)
  while (heap.length) {
    const top = heap[0], last = heap.pop()!
    if (heap.length) { // redescend le dernier élément
      let i = 0
      for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[i] = heap[c]; i = c }
      heap[i] = last
    }
    const k = top[1]
    if (done[k]) continue
    done[k] = 1
    if (k === to) break
    const x = k % w, y = Math.floor(k / w)
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const X = x + dx, Y = y + dy
      if ((!dx && !dy) || X < 0 || Y < 0 || X >= w || Y >= h) continue
      const m = Y * w + X, g = best[k] + Math.hypot(dx * K, dy) * cost[m]
      if (g >= best[m]) continue
      best[m] = g; prev[m] = k
      let c = heap.length
      const item: [number, number] = [g + Math.hypot((X - tx) * K, Y - ty), m]
      heap.push(item)
      while (c) { const u = (c - 1) >> 1; if (heap[u][0] <= item[0]) break; heap[c] = heap[u]; c = u }
      heap[c] = item
    }
  }
  const cells: GeoPoint[] = []
  for (let k = prev[to]; k !== from && k >= 0; k = prev[k]) cells.unshift({ lon: x0 + (k % w) * step, lat: y0 + Math.floor(k / w) * step, alt: SEA })
  let pts = resample([a, ...cells, b], 0.5)
  const free = near.filter((d) => [a, b].every((p) => Math.hypot((p.lon - d.lon) * K, p.lat - d.lat) >= d.r - 0.02))
  const own = near.filter((d) => !free.includes(d)).map((d) => ({ ...d, r: d.r - 0.35 }))
  const push = (p: GeoPoint) => { for (const d of [...free, ...own]) { const X = (p.lon - d.lon) * K, Y = p.lat - d.lat, q = Math.hypot(X, Y); if (q < d.r && q > 1e-4) { p.lon = d.lon + (X / q) * d.r / K; p.lat = d.lat + (Y / q) * d.r } } }
  for (let it = 0; it < 46; it++) {
    pts = pts.map((p, i) => (i && i < pts.length - 1 ? { ...p, lon: lerp(p.lon, (pts[i - 1].lon + pts[i + 1].lon) / 2, 0.85), lat: lerp(p.lat, (pts[i - 1].lat + pts[i + 1].lat) / 2, 0.85) } : p))
    if (it % 3 === 0 || it > 40) for (let i = 1; i < pts.length - 1; i++) push(pts[i])
  }
  // Chaque équipage garde sa file, pour que les tracés communs restent lisibles
  return pts.map((p, i) => {
    if (!i || i === pts.length - 1) return p
    const u = pts[i - 1], v = pts[i + 1], X = (v.lon - u.lon) * K, Y = v.lat - u.lat, q = Math.hypot(X, Y) || 1, s = lane * Math.sin((i / (pts.length - 1)) * Math.PI)
    const o = { lon: p.lon - ((Y / q) * s) / K, lat: p.lat + (X / q) * s, alt: p.alt }
    push(o)
    return o
  })
}

const len = (a: GeoPoint, b: GeoPoint) => Math.hypot(lonDelta(a.lon, b.lon) * Math.cos(((a.lat + b.lat) / 2) * DEG), b.lat - a.lat, (b.alt - a.alt) / DEG / R)
/** Points régulièrement espacés : l'avancement `t` d'un trajet est alors proportionnel à la distance. */
function resample(pts: GeoPoint[], gap: number): GeoPoint[] {
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + len(pts[i - 1], pts[i]))
  const total = cum[cum.length - 1], n = Math.max(12, Math.ceil(total / gap)), out: GeoPoint[] = []
  for (let k = 0, i = 1; k <= n; k++) {
    const s = (k / n) * total
    while (i < pts.length - 1 && cum[i] < s) i++
    const a = pts[i - 1], b = pts[i], t = cum[i] > cum[i - 1] ? (s - cum[i - 1]) / (cum[i] - cum[i - 1]) : 0
    out.push({ lon: a.lon + lonDelta(a.lon, b.lon) * t, lat: lerp(a.lat, b.lat, t), alt: lerp(a.alt, b.alt, t) })
  }
  return out
}

const isBlue = (p: Place) => p.sea.endsWith('Blue')
const west = (p: Place) => p.lon < 0 && p.id !== 'marygeoise' // Nouveau Monde
const DIVE: GeoPoint = { lon: HOLE.lon - 3.95, lat: HOLE.lat - 0.4, alt: SEA }, RISE: GeoPoint = { lon: -174, lat: -7.8, alt: SEA }

function plan(from: Place, to: Place, lane: number): GeoPoint[] {
  const A = berth(from), B = berth(to), out: GeoPoint[] = [A]
  const at = () => out[out.length - 1]
  const go = (p: GeoPoint) => out.push(...sail(at(), p, lane).slice(1))
  if (from.level?.kind === 'ciel') out.push({ ...A, alt: SEA })
  if (from.id === 'gyojin' && !west(to)) out.push({ lon: HOLE.lon - 2.2, lat: HOLE.lat - 1.6, alt: -0.2 }, DIVE)

  if (isBlue(from) && !(isBlue(to) && to.sea === from.sea)) { const up = ascentPath(from.sea as Blue); go(up[0]); out.push(...up.slice(1)) }
  const summit = from.id === 'reverse' || (isBlue(from) && !isBlue(to))
  if (summit) out.push(...(to.id === 'reverse' ? [B] : descentPath().slice(1)))

  const fromWest = west(from) && !isBlue(from), toWest = west(to) && !isBlue(to)
  if (!fromWest && toWest) { // Paradise → Nouveau Monde : par les profondeurs, sous Red Line
    if (from.id !== 'gyojin') { go(DIVE); out.push({ lon: HOLE.lon - 2.2, lat: HOLE.lat - 1.7, alt: -0.25 }, { lon: HOLE.lon, lat: HOLE.lat - 1.9, alt: -0.42 }) }
    out.push({ lon: HOLE.lon + 2.6, lat: HOLE.lat - 0.8, alt: -0.45 }, { lon: 180, lat: -8.2, alt: -0.55 }, { lon: -176.6, lat: -8, alt: -0.3 }, RISE)
  } else if (fromWest && !toWest) { go(RISE); out.push({ lon: 180, lat: -8.2, alt: -0.55 }, { lon: HOLE.lon, lat: HOLE.lat - 1.9, alt: -0.42 }, DIVE) }

  if (to.id === 'gyojin') { go(DIVE); out.push({ lon: HOLE.lon - 2.2, lat: HOLE.lat - 1.7, alt: -0.25 }, B) }
  else if (to.level?.kind === 'ciel') { go({ ...B, alt: SEA }); out.push(B) }
  else if (to.id !== 'reverse') go(B)
  return resample(out, 0.2)
}

/** Vol en ligne droite, qui monte puis redescend : le pouvoir de Kuma se moque des mers. */
export function airRoute(from: Place, to: Place): GeoPoint[] {
  const a = toVec(from.lon, from.lat).normalize(), b = toVec(to.lon, to.lat).normalize(), angle = a.angleTo(b), end = Math.max(0, placeAltitude(to)) + 0.05
  return Array.from({ length: 61 }, (_, i) => {
    const k = i / 60, v = a.clone().multiplyScalar(Math.sin((1 - k) * angle)).addScaledVector(b, Math.sin(k * angle)).normalize()
    return { lon: Math.atan2(v.x, v.z) / DEG, lat: Math.asin(v.y) / DEG, alt: lerp(0.05, end, k) + Math.sin(k * Math.PI) * (0.25 + angle * 0.9) }
  })
}

const cache = new Map<string, GeoPoint[]>()
export function routeOf(fromId: string, toId: string, lane: number): GeoPoint[] {
  const key = `${fromId}>${toId}/${lane}`
  let r = cache.get(key)
  if (!r) cache.set(key, (r = plan(PLACE.get(fromId)!, PLACE.get(toId)!, lane)))
  return r
}
export const routeLength = (r: GeoPoint[]) => r.reduce((n, p, i) => n + (i ? len(r[i - 1], p) : 0), 0)

/** File de navigation de chaque équipage, en degrés, autour de la route commune. */
export const laneOf = (i: number) => Math.ceil(i / 2) * (i % 2 ? -1 : 1) * 0.12
/** Routes déjà calculées en arrière-plan, reprises telles quelles par la page. */
export type SavedRoute = [key: string, path: GeoPoint[]]
export const savedRoutes = (): SavedRoute[] => [...cache]
export const learnRoutes = (list: SavedRoute[]) => { for (const [k, r] of list) if (!cache.has(k)) cache.set(k, r) }
