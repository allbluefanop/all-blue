import { PLACE, type Crew, type Step } from '../data/index.ts'
import { lerp, lonDelta } from './math.ts'
import { airRoute, berth, routeOf, type GeoPoint } from './routes.ts'

export interface Leg { from: Step; to: Step; depart: number; arrive: number; path: GeoPoint[] }

/** Le résumé d'une escale en raconte la fin : il attend que le visiteur l'ait dépassée. */
export const noteOf = (s: Step, limit: number) => ((s.until ?? s.ch) <= limit ? s.note : undefined)

/** Étapes connues d'un visiteur arrivé au chapitre `limit`. */
export const knownSteps = (crew: Crew, limit: number): Step[] =>
  crew.ch > limit ? [] : crew.steps.filter((s) => s.ch <= limit && (s.reveal ?? 0) <= limit)

/** `lane` décale légèrement le tracé pour que deux équipages ne se superposent pas. */
export function buildLegs(steps: Step[], lane: number): Leg[] {
  return steps.slice(1).map((to, i) => {
    const from = steps[i]
    const depart = Math.min(Math.max(from.until ?? from.ch, to.ch - 2), to.ch - 0.01)
    return { from, to, depart, arrive: to.ch, path: to.by?.air ? airRoute(PLACE.get(from.place)!, PLACE.get(to.place)!) : routeOf(from.place, to.place, lane) }
  })
}

/** Position le long d'un trajet, `t` allant de 0 à 1. */
export function alongLeg(leg: Leg, t: number): GeoPoint {
  const n = leg.path.length - 1, x = Math.min(Math.max(t, 0), 1) * n, i = Math.min(Math.floor(x), n - 1), f = x - i, a = leg.path[i], b = leg.path[i + 1]
  return { lon: a.lon + lonDelta(a.lon, b.lon) * f, lat: lerp(a.lat, b.lat, f), alt: lerp(a.alt, b.alt, f) }
}

/** `t` : avancement du trajet en cours. */
export interface Where { point: GeoPoint; step: Step; leg: Leg | null; t: number }
export const moored = (step: Step): Where => ({ point: berth(PLACE.get(step.place)!), step, leg: null, t: 0 })

/** Où se trouve l'équipage au chapitre `ch` ? */
export function whereIs(steps: Step[], legs: Leg[], ch: number): Where | null {
  if (!steps.length || ch < steps[0].ch) return null
  for (const leg of legs) {
    if (ch < leg.depart) return moored(leg.from)
    if (ch < leg.arrive) {
      const t = (ch - leg.depart) / (leg.arrive - leg.depart)
      return { point: alongLeg(leg, t), step: leg.to, leg, t }
    }
  }
  return moored(steps[steps.length - 1])
}
