import type { Biome } from '../data/types.ts'
import { clamp, fbm, rng, smooth } from './math.ts'
import { shapeOf, type Shape } from './shapes.ts'

/**
 * Grandes terres sans nom : le monde compte plus de 170 pays, l'histoire n'en montre qu'une partie.
 * Leur place et leur contour sont un décor inventé ici, pas une information tirée de l'œuvre.
 */
export interface Land { lon: number; lat: number; /** Rayon en degrés. */ size: number; biome: Biome }
const land = (lon: number, lat: number, size: number, biome: Biome = 'plaine'): Land => ({ lon, lat, size, biome })

export const LANDS: Land[] = [
  // East Blue, la plus petite ; la première est l'île de Yotsuba, dont Shells Town occupe la pointe sud
  land(155, 52.5, 7.6), land(122, 38.2, 3.6), land(103, 36.5, 3.6), land(58, 41, 4.4, 'jungle'), land(28, 47, 8), land(62, 63, 8, 'neige'), land(108, 63, 8), land(89, 21.5, 4.6, 'jungle'), land(33, 24, 5.4),
  // North Blue
  land(-25, 49, 8.5, 'neige'), land(-66, 62, 8, 'neige'), land(-112, 63, 9, 'neige'), land(-144, 33, 12), land(-158, 59, 7, 'neige'), land(-109, 24, 6.5), land(-46, 21.5, 4.4), land(-66, 25, 4, 'roche'),
  // South Blue
  land(141, -35, 13.5, 'jungle'), land(150, -63, 7, 'neige'), land(27, -51, 8.5), land(66, -62, 9.5, 'roche'), land(108, -62, 7.5), land(54, -23, 5.5, 'jungle'), land(112, -22, 4.6), land(20, -27, 6, 'desert'), land(166, -22, 3.6),
  // West Blue
  land(-24, -52, 7.5), land(-62, -62, 8.5, 'neige'), land(-108, -62, 8), land(-146, -27, 10), land(-148, -54, 9.5), land(-70, -25, 6.5, 'desert'), land(-118, -22, 4.6), land(-25, -25, 6.5),
]

/** Les reliefs sont écrasés : une chaîne de montagnes ne grandit pas avec le pays. */
export const flatten = (l: Land) => clamp(1.5 / l.size, 0.2, 0.6)

/** Contour libre : golfes, caps et îles détachées naissent d'un même champ de bruit. */
export function landShape(l: Land, i: number): Shape & { /** Distance au rivage : positive à terre, négative en mer. */ shore(x: number, z: number): number } {
  const seed = rng('terre' + i)() * 90 + 10, { look } = shapeOf({ id: 'terre' + i, biome: l.biome })
  const turn = seed, c = Math.cos(turn), s = Math.sin(turn), thin = 1.1 + (seed % 1) * 0.55
  const shore = (x: number, z: number) => {
    const u = x * c + z * s, v = (z * c - x * s) * thin, d = Math.hypot(x, z)
    return 0.7 - Math.hypot(u, v) + (fbm(x * 1.9 + seed, z * 1.9) - 0.5) * 1.5 + (fbm(x * 7 + seed, z * 7 + 4) - 0.5) * 0.34 - smooth(0.72, 0.98, d) * 0.9
  }
  return {
    look, shore, coast: () => 1,
    h(x, z) {
      const e = shore(x, z)
      if (e < 0) return Math.max(-0.06, e * 0.35)
      const ridge = 1 - Math.abs(fbm(x * 3.6 + seed * 2, z * 3.6) - 0.5) * 2, range = smooth(0.48, 0.66, fbm(x * 1.7 + 40, z * 1.7 + seed))
      const cut = Math.abs(fbm(x * 13 + seed, z * 13) - 0.5) * 2
      return 0.05 * smooth(0, 0.07, e) + smooth(0.06, 0.34, e) * (0.05 * fbm(x * 8, z * 8 + seed) + range * (ridge ** 3 * 0.42 + cut * 0.09))
    },
  }
}
