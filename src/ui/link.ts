import { BATTLES } from '../data/battles.ts'
import { PLACE, placeName } from '../data/index.ts'
import { SHELVES } from './Chronicle.tsx'
import { TAB_IDS, type Tab } from './tabs.ts'
import { split } from './Compare.tsx'
import { PERSON, nameOf } from './family.ts'

/** Page ouverte dans le grand livre. */
export interface Spot { tab: Tab; id?: string }
/** Ce que montre l'adresse : une île, une page du livre, ou le globe seul. */
export type Route = { place: string } | { book: Spot } | null

/** `#ile/water7`, `#livre/people/robin`, `#livre`. Une adresse inconnue mène au globe. */
export function parse(hash: string): Route {
  const [kind, a, b] = hash.replace(/^#\/?/, '').split('/')
  if (kind === 'ile' && PLACE.has(a)) return { place: a }
  if (kind !== 'livre') return null
  const tab = TAB_IDS.find((x) => x === a) ?? 'home', route = { book: { tab, id: b || undefined } }
  return b && !entry(route) ? { book: { tab } } : route
}
/** Dernière page lue avant « Le site » : le formulaire de contact la propose d'office. */
export const lastRead = { hash: '' }
const ABOUT: Tab[] = ['contact', 'legal', 'privacy', 'credits']
export const remember = (r: Route) => { if (!r || !('book' in r) || !ABOUT.includes(r.book.tab)) lastRead.hash = write(r) }
export const write = (r: Route) => (!r ? '' : 'place' in r ? `#ile/${r.place}` : `#livre${r.book.tab === 'home' ? '' : `/${r.book.tab}`}${r.book.id ? `/${r.book.id}` : ''}`)

/** Le chapitre où la page se dévoile, et son titre. */
export function entry(r: Route): { ch: number; title(limit: number): string } | undefined {
  if (!r) return
  if ('place' in r) { const p = PLACE.get(r.place); return p && { ch: p.ch, title: (limit) => placeName(p, limit) } }
  const { tab, id } = r.book
  if (!id) return
  if (tab === 'compare') { const [a, b] = split(id); return a && b && { ch: Math.max(a.ch, b.ch), title: (limit) => `${nameOf(a, limit)} · ${nameOf(b, limit)}` } }
  if (tab === 'people') { const p = PERSON.get(id); return p && { ch: p.ch, title: (limit) => nameOf(p, limit) } }
  const list: readonly { id: string; ch: number; title: string }[] = tab === 'battles' ? BATTLES : tab in SHELVES ? SHELVES[tab as keyof typeof SHELVES].list : []
  const x = list.find((y) => y.id === id)
  return x && { ch: x.ch, title: () => x.title }
}
