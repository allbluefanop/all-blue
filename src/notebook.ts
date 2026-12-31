import { useSyncExternalStore } from 'react'

/** Ce que le visiteur a fait sur le site. Tout reste dans son navigateur. */
export interface Notebook {
  /** Lieux ouverts, pages du livre ouvertes (`people/robin`), voyages suivis jusqu'au bout. */
  places: string[]; pages: string[]; trips: string[]
  quiz: { rounds: number; asked: number; right: number; /** Sans faute, par niveau. */ perfect: Record<string, number>; /** Meilleur score par thème et niveau. */ best: Record<string, number> }
  daily?: { day: string; right: number; streak: number }
  compared: number
  /** Exploits gagnés. */
  won: string[]
  /** Chapitre où en était le visiteur avant sa dernière avancée. */
  from?: number
  /** Dernière nouveauté lue. */
  news?: string
}
const KEY = 'op-globe-carnet'
const blank = (): Notebook => ({ places: [], pages: [], trips: [], quiz: { rounds: 0, asked: 0, right: 0, perfect: {}, best: {} }, compared: 0, won: [] })
const words = (x: unknown): string[] => (Array.isArray(x) ? x.filter((y): y is string => typeof y === 'string') : [])

let book = blank()
try {
  const x = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Notebook> | null
  if (x && typeof x === 'object') book = { ...book, ...x, places: words(x.places), pages: words(x.pages), trips: words(x.trips), won: words(x.won), quiz: { ...book.quiz, ...x.quiz } }
} catch { /* carnet illisible ou navigation privée : on repart d'une page blanche */ }

const readers = new Set<() => void>()
const change = (next: Partial<Notebook>) => {
  book = { ...book, ...next }
  try { localStorage.setItem(KEY, JSON.stringify(book)) } catch { /* navigation privée */ }
  readers.forEach((f) => f())
}
export const useNotebook = () => useSyncExternalStore((f) => { readers.add(f); return () => readers.delete(f) }, () => book)

/** Note un lieu, une page ou un voyage, une seule fois. */
export function note(kind: 'places' | 'pages' | 'trips' | 'won', ...ids: string[]) {
  const fresh = ids.filter((id) => !book[kind].includes(id))
  if (fresh.length) change({ [kind]: [...book[kind], ...fresh] })
}
export const noteCompare = () => change({ compared: book.compared + 1 })
export const noteAdvance = (from: number) => change({ from })
export const noteNews = (id: string) => { if (book.news !== id) change({ news: id }) }
export const clearNotebook = () => change({ ...blank(), daily: undefined, from: undefined, news: book.news })

/** Jour local, `2026-12-31`. */
export const today = (back = 0) => { const d = new Date(); d.setDate(d.getDate() - back); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
export function noteQuiz(theme: string, level: string, right: number, asked: number) {
  const q = book.quiz, key = `${theme}-${level}`, daily = theme === 'daily'
  if (daily && book.daily?.day === today()) return // le défi ne compte qu'une fois par jour
  change({
    quiz: { rounds: q.rounds + 1, asked: q.asked + asked, right: q.right + right, best: daily || asked < 10 ? q.best : { ...q.best, [key]: Math.max(q.best[key] ?? 0, right) }, perfect: right === asked && asked === 10 ? { ...q.perfect, [level]: (q.perfect[level] ?? 0) + 1 } : q.perfect },
    ...(daily && { daily: { day: today(), right, streak: book.daily?.day === today(1) ? book.daily.streak + 1 : 1 } }),
  })
}
