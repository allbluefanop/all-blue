import { Vector3 } from 'three'

export const R = 10
export const DEG = Math.PI / 180

/** Longitude/latitude (degrés) → position 3D. L'est est à droite vu de l'extérieur. */
export function toVec(lon: number, lat: number, alt = 0, out = new Vector3()): Vector3 {
  const a = lon * DEG, b = lat * DEG, r = R + alt
  return out.set(Math.cos(b) * Math.sin(a) * r, Math.sin(b) * r, Math.cos(b) * Math.cos(a) * r)
}

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
/** Écart de longitude le plus court, entre -180 et 180. */
export const lonDelta = (from: number, to: number) => ((to - from + 540) % 360) - 180

export function rng(seedText: string): () => number {
  let h = 2166136261
  for (const c of seedText) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
export function noise(x: number, y: number): number {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j)
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v)
}
export const fbm = (x: number, y: number) =>
  noise(x, y) * 0.53 + noise(x * 2.1, y * 2.1) * 0.27 + noise(x * 4.3, y * 4.3) * 0.2
