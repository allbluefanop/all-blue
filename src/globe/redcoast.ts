import { PLACES } from '../data/index.ts'
import { LANDS } from './lands.ts'
import { DEG, clamp, fbm, lerp, smooth, toVec } from './math.ts'
import type { SavedRoute } from './routes.ts'

/** Demi-largeur de Red Line là où passent les canaux, Marie-Joie et les navires : ces zones restent intactes. */
export const HALF_RED = 2.9
const TURN = Math.PI * 2, N = 1440

/** Position par rapport à l'anneau : `t` fait le tour par les pôles, `x` est l'écart en degrés (positif vers l'est). */
export function toRing(lon: number, lat: number): [t: number, x: number] {
  const v = toVec(lon, lat, 0).normalize()
  return [Math.atan2(v.y, v.z), Math.asin(clamp(v.x, -1, 1)) / DEG]
}

/** 0 là où le continent doit rester droit (canaux, Marie-Joie, Grand Line), 1 ailleurs. */
export const freedom = (t: number) => { const lat = Math.abs(Math.asin(Math.sin(t))) / DEG; return Math.cos(t) > 0 ? smooth(21, 31, lat) : smooth(12, 23, lat) }
/** Bruit centré sur zéro, pris le long d'un cercle : il se raccorde tout seul. */
const around = (t: number, f: number, k: number) => fbm(Math.cos(t) * f + 50 + k * 7.3, Math.sin(t) * f + 31 + k * 3.1) - 0.5
/** Le terrain glisse le long du continent, de plus en plus vers le large : les caps se courbent et referment les baies. */
export const bend = (t: number, x: number) => freedom(t) * smooth(1.5, 7, Math.abs(x)) * (around(t, 5, Math.sign(x) * 4 + 80) * 11 + around(t, 11, Math.sign(x) * 4 + 90) * 2) * DEG

/**
 * Côtes de Red Line : golfes, caps et changements de largeur, différents à l'est et à l'ouest.
 * La côte recule devant les lieux, les grandes terres et les routes. Le manga montre un continent
 * découpé, mais pas son tracé exact : celui-ci est inventé.
 */
export function redCoast(routes: SavedRoute[]) {
  const sides = [-1, 1].map((side) => {
    const edge = Float32Array.from({ length: N }, (_, i) => {
      const t = (i / N) * TURN
      // De larges golfes et des presqu'îles, puis des baies de plus en plus petites
      const wave = (f: number, k: number) => around(t, f, side * 9 + k)
      const body = 6.6 + wave(2.4, 1) * 34 + wave(5.5, 2) * 24 + wave(12, 3) * 9
      return lerp(HALF_RED, Math.max(1.7, body), freedom(t))
    })
    const carve = (lon: number, lat: number, r: number) => {
      const [t, x] = toRing(lon, lat), i0 = Math.round((t / TURN) * N), w = Math.ceil((r / 360) * N)
      if (x * side < 0 || Math.abs(x) > 24) return
      for (let i = i0 - w; i <= i0 + w; i++) { const d = ((i / N) * TURN - t) / DEG, k = ((i % N) + N) % N; if (Math.abs(d) < r) edge[k] = Math.min(edge[k], Math.max(2, Math.abs(x) - Math.sqrt(r * r - d * d))) }
    }
    for (const p of PLACES) if (p.size && Math.abs(p.lat) > 16) carve(p.lon, p.lat, p.size * 1.3 + 3.6)
    for (const l of LANDS) carve(l.lon, l.lat, l.size * 0.95 + 2.6)
    for (const [, r] of routes) for (const p of r) if (Math.abs(p.lat) > 20) carve(p.lon, p.lat, 2.8)
    // Adoucit les entailles laissées par les lieux, puis ajoute le détail fin : criques, rochers, petits caps
    const soft = edge.map((e, i) => { let s = 0, w = 0; for (let j = -9; j <= 9; j++) { const g = Math.exp(-(j * j) / 26); s += Math.min(e + 1.5, edge[(i + j + N) % N]) * g; w += g } return Math.min(e + 0.5, s / w) })
    return soft.map((e, i) => { const t = (i / N) * TURN, f = freedom(t); return Math.max(1.6, e + f * (around(t, 27, side * 5 + 40) * 3.2 + around(t, 64, side * 5 + 60) * 1.5)) })
  })
  /** Distance entre l'axe et la côte, en degrés. */
  return (t: number, x: number) => {
    const q = ((((t / TURN) * N) % N) + N) % N, i = Math.floor(q), e = sides[x < 0 ? 0 : 1]
    return lerp(e[i], e[(i + 1) % N], q - i)
  }
}
