import { BATTLES } from './battles.ts'
import { DOSSIERS } from './dossiers.ts'
import { HISTORY } from './history.ts'
import { IMAGES, type PlaceImage } from './images.ts'
import { PEOPLES } from './peoples.ts'
import { SCENES } from './scenes.ts'

const all = [...SCENES, ...Object.values(IMAGES).flat(), ...HISTORY.map((x) => x.img), ...[...DOSSIERS, ...PEOPLES].flatMap((d) => [d.img, ...d.parts.map((x) => x.img)]), ...BATTLES.flatMap((b) => [b.img, ...b.phases.map((x) => x.img)])]
const PICTURES = new Map<string, PlaceImage>()
// Une même vue sert à plusieurs pages : on garde la version révélée le plus tard
for (const i of all) if (i && (i.ch ?? 0) >= (PICTURES.get(i.src)?.ch ?? 0)) PICTURES.set(i.src, i)

/** Noms demandés qui n'existent pas : `npm run check` les signale. */
export const UNKNOWN: string[] = []

/** Réutilise une image déjà décrite ailleurs : même légende, même chapitre, une seule ligne à supprimer pour la retirer. */
export function pic(key: string): PlaceImage | undefined {
  const i = PICTURES.get(`${key}.webp`)
  if (!i) UNKNOWN.push(key)
  return i
}
