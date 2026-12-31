import { CREWS, PLACE, PLACES, PONEGLYPHS, type Place } from '../data/index.ts'
import { BATTLES } from '../data/battles.ts'
import { t } from '../i18n/index.ts'
import type { Notebook } from '../notebook.ts'
import { SHELVES } from './Chronicle.tsx'
import { PEOPLE, groupOf } from './family.ts'
import type { IconName } from './Icon.tsx'
import type { Tab } from './tabs.ts'

/** Une partie du monde à explorer : ce qui est connu à ce stade, et ce que le visiteur en a ouvert. */
export interface Field { id: Tab | 'places' | 'trips'; name: string; all: { id: string; name: string }[]; done: Set<string> }
export function fields(b: Notebook, limit: number): Field[] {
  const pages = (tab: string) => new Set(b.pages.filter((x) => x.startsWith(`${tab}/`)).map((x) => x.slice(tab.length + 1)))
  const pick = (l: readonly { id: string; ch: number; title: string }[]) => l.filter((x) => x.ch <= limit).map((x) => ({ id: x.id, name: x.title }))
  const make = (id: Field['id'], name: string, all: Field['all'], opened: Iterable<string>): Field => { const o = new Set(opened); return { id, name, all, done: new Set(all.filter((x) => o.has(x.id)).map((x) => x.id)) } }
  return [
    make('places', t('Lieux du globe'), PLACES.filter((p) => p.ch <= limit && !p.horsSerie), b.places),
    make('trips', t('Voyages suivis'), CREWS.filter((c) => c.ch <= limit), b.trips),
    make('people', t('Personnages'), PEOPLE.filter((p) => p.ch <= limit).map((p) => ({ id: p.id, name: p.full })), pages('people')),
    make('battles', t('Batailles'), pick(BATTLES), pages('battles')),
    make('story', t('Arcs du récit'), pick(SHELVES.story.list), pages('story')),
    make('crews', t('Équipages et clans'), pick(SHELVES.crews.list), pages('crews')),
    make('peoples', t('Peuples'), pick(SHELVES.peoples.list), pages('peoples')),
    make('dossiers', t('Dossiers'), pick(SHELVES.dossiers.list), pages('dossiers')),
  ].filter((f) => f.all.length)
}
/** Part du monde explorée : chaque domaine compte autant, sinon les 700 personnages écraseraient tout. */
export const share = (l: Field[]) => l.reduce((n, f) => n + f.done.size / f.all.length, 0) / Math.max(1, l.length)

export interface Feat { id: string; icon: IconName; name: string; text: string; /** Caché avant ce chapitre. */ ch?: number; /** Avancée : fait, puis total. */ at(b: Notebook, limit: number): [number, number] }
const places = (n: number) => (b: Notebook): [number, number] => [b.places.length, n]
const pages = (tab: string, n: number) => (b: Notebook): [number, number] => [b.pages.filter((x) => x.startsWith(`${tab}/`)).length, n]
const visited = (ids: string[]) => (b: Notebook): [number, number] => [ids.filter((id) => b.places.includes(id)).length, ids.length]
const readAll = (ids: string[]) => (b: Notebook): [number, number] => [ids.filter((id) => b.pages.includes(`people/${id}`)).length, ids.length]
const crew = (id: string, limit: number) => PEOPLE.filter((p) => p.ch <= limit && groupOf(p, limit) === id && p.sheet).map((p) => p.id)
const BLUES = ['East Blue', 'North Blue', 'South Blue', 'West Blue']

export const FEATS: Feat[] = [
  { id: 'large', icon: 'globe', name: t('Larguez les amarres'), text: t('Ouvrir la fiche de 5 lieux'), at: places(5) },
  { id: 'cartographe', icon: 'globe', name: t('Cartographe'), text: t('Ouvrir la fiche de 25 lieux'), at: places(25) },
  { id: 'monde', icon: 'globe', name: t('Le monde sur une carte'), text: t('Ouvrir la fiche de 60 lieux'), at: places(60) },
  { id: 'blues', icon: 'globe', ch: 392, name: t('Les quatre mers'), text: t('Visiter un lieu dans chacune des quatre Blue'), at: (b) => [BLUES.filter((s) => b.places.some((id) => PLACE.get(id)?.sea === s)).length, 4] },
  { id: 'ciel', icon: 'globe', ch: 237, name: t('Plus près du soleil'), text: t('Visiter une île du ciel'), at: (b) => [Math.min(1, b.places.filter((id) => PLACE.get(id)?.level?.kind === 'ciel').length), 1] },
  { id: 'fond', icon: 'globe', ch: 608, name: t('Dix mille mètres sous les mers'), text: t("Visiter l'île des Hommes-Poissons"), at: visited(['gyojin']) },
  { id: 'pierres', icon: 'globe', ch: 818, name: t('Lecteur de pierres'), text: t("Visiter tous les lieux où l'on connaît un Road ponéglyphe"), at: (b, limit) => visited([...new Set(PONEGLYPHS.filter((p) => p.kind === 'road' && p.ch <= limit && (PLACE.get(p.place) as Place).ch <= limit).map((p) => p.place))])(b) },
  { id: 'voyage', icon: 'crew', name: t('Compagnon de route'), text: t("Suivre un voyage jusqu'au bout"), at: (b) => [b.trips.length, 1] },
  { id: 'sillages', icon: 'crew', ch: 498, name: t('Dans tous les sillages'), text: t("Suivre 5 voyages différents jusqu'au bout"), at: (b) => [b.trips.length, 5] },
  { id: 'curieux', icon: 'book', name: t('Curieux'), text: t('Lire 10 fiches de personnages'), at: pages('people', 10) },
  { id: 'archiviste', icon: 'book', ch: 96, name: t('Archiviste'), text: t('Lire 100 fiches de personnages'), at: pages('people', 100) },
  { id: 'ohara', icon: 'book', ch: 395, name: t("Savant d'Ohara"), text: t('Lire 300 fiches de personnages'), at: pages('people', 300) },
  { id: 'paille', icon: 'book', ch: 45, name: t('Sous le même drapeau'), text: t("Lire la fiche de chaque membre connu de l'équipage de Luffy"), at: (b, limit) => readAll(crew('mugiwara', limit))(b) },
  { id: 'arene', icon: 'book', ch: 96, name: t('Au bord du ring'), text: t('Lire 10 batailles'), at: pages('battles', 10) },
  { id: 'conteur', icon: 'book', ch: 217, name: t('Conteur'), text: t('Lire 10 arcs du récit'), at: pages('story', 10) },
  { id: 'enquete', icon: 'book', ch: 217, name: t('Enquêteur'), text: t('Lire 8 dossiers'), at: pages('dossiers', 8) },
  { id: 'duel', icon: 'versus', name: t('Face à face'), text: t('Comparer deux personnages'), at: (b) => [b.compared, 1] },
  { id: 'eleve', icon: 'quiz', name: t('Première copie'), text: t('Finir un quiz'), at: (b) => [b.quiz.rounds, 1] },
  { id: 'cent', icon: 'quiz', name: t('Cent bonnes réponses'), text: t('Donner 100 bonnes réponses au quiz'), at: (b) => [b.quiz.right, 100] },
  { id: 'parfait', icon: 'quiz', name: t('Sans faute'), text: t('Réussir 10 questions sur 10'), at: (b) => [Object.values(b.quiz.perfect).reduce((n, x) => n + x, 0), 1] },
  { id: 'empereur', icon: 'quiz', name: t('Savoir impérial'), text: t('Réussir 10 questions sur 10 au niveau Empereur'), at: (b) => [b.quiz.perfect.hard ?? 0, 1] },
  { id: 'roidesmers', icon: 'medal', name: t('Le trône des mers'), text: t('Réussir 7 questions sur 10 au niveau Roi des pirates'), at: (b) => [Math.max(0, ...Object.entries(b.quiz.best).filter(([k]) => k.endsWith('-king')).map(([, n]) => n)), 7] },
  { id: 'trois', icon: 'spark', name: t('Fidèle au poste'), text: t('Faire le défi du jour 3 jours de suite'), at: (b) => [b.daily?.streak ?? 0, 3] },
  { id: 'sept', icon: 'spark', name: t('Une semaine en mer'), text: t('Faire le défi du jour 7 jours de suite'), at: (b) => [b.daily?.streak ?? 0, 7] },
  { id: 'moitie', icon: 'medal', name: t('La moitié du chemin'), text: t('Explorer 50 % de ce que tu connais'), at: (b, limit) => [Math.floor(share(fields(b, limit)) * 100), 50] },
  { id: 'roi', icon: 'medal', name: t('Roi des explorateurs'), text: t('Explorer 100 % de ce que tu connais'), at: (b, limit) => [Math.floor(share(fields(b, limit)) * 100 + 1e-9), 100] },
]
/** « Tout explorer » n'a de sens qu'une fois l'histoire bien entamée. */
const LATE = new Set(['moitie', 'roi'])
export const reached = (f: Feat, b: Notebook, limit: number) => { const [n, all] = f.at(b, limit); return all > 0 && n >= all && (f.ch ?? 0) <= limit && (!LATE.has(f.id) || limit >= 100) }
