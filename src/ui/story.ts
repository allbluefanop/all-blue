import { PLACE, type Crew } from '../data/index.ts'
import { TALES } from '../data/tales.ts'
import type { Phase } from '../globe/Globe.ts'
import { noteOf } from '../globe/timeline.ts'

export type Mode = 'short' | 'full'
type Page = [ch: number, text: string]

/** Ce qui se lit pendant une phase du voyage, limité à ce que le visiteur connaît. Jamais vide : `npm run check` le vérifie. */
export function pagesOf(crew: Crew, { step, sailing }: Pick<Phase, 'step' | 'sailing'>, limit: number, mode: Mode): Page[] {
  const tale = TALES[crew.id]?.[`${step.place}@${step.ch}`], place = PLACE.get(step.place)!
  // À défaut de récit, on présente l'île : ce résumé ne révèle rien d'autre que le lieu
  const about: Page[] = [[step.ch, place.short]]
  if (sailing) return tale?.mer && tale.mer[0] <= limit ? [tale.mer] : about
  const story = (tale?.story ?? []).filter(([ch]) => ch <= limit), note = noteOf(step, limit)
  if (mode === 'full' && story.length) return story
  return note ? [[step.until ?? step.ch, note]] : story.length ? [story[0]] : about
}
export const readingTime = (text: string) => 1.2 + text.length / 21
