import { BLUES } from './places/blues.ts'
import { PARADISE } from './places/paradise.ts'
import { NEW_WORLD } from './places/newworld.ts'
import { HORS_SERIE } from './places/horsserie.ts'
import type { Place } from './types.ts'

export * from './types.ts'
export * from './arcs.ts'
export * from './crews.ts'
export * from './poneglyphs.ts'

export const PLACES: Place[] = [...BLUES, ...PARADISE, ...NEW_WORLD, ...HORS_SERIE]
export const PLACE = new Map(PLACES.map((p) => [p.id, p]))
/** Le nom d'un lieu tel que le connaît un lecteur arrivé au chapitre `limit`. */
export const placeName = (p: Place, limit: number) => (p.known && limit < p.known[0] ? p.known[1] : p.name)
