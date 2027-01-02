import { BATTLES } from '../data/battles.ts'
import { DOSSIERS } from '../data/dossiers.ts'
import { FACTIONS } from '../data/factions.ts'
import { HISTORY } from '../data/history.ts'
import { PLACES, PONEGLYPHS, placeName } from '../data/index.ts'
import { PEOPLES } from '../data/peoples.ts'
import { SAGA } from '../data/saga.ts'
import { t } from '../i18n/index.ts'
import { items } from './Catalogue.tsx'
import { roleOf } from './PersonPage.tsx'
import { PEOPLE, nameOf, plain } from './family.ts'
import { FAMILIES, type Tab } from './tabs.ts'

/** Un résultat : un lieu du globe (`place`), ou une page du grand livre (`tab`, et `id` pour une fiche précise). */
export interface Found { key: string; place?: string; tab?: Tab; id?: string; name: string; why: string; rank: number }

const KIND: Partial<Record<Tab, string>> = { story: t('Récit'), history: t('Histoire du monde'), peoples: t('Peuples'), dossiers: t('Dossiers'), crews: t('Équipages'), battles: t('Batailles'), fruits: t('Fruits du démon'), weapons: t('Armes'), words: t('Lexique') }
/** Textes sans accents ni majuscules, gardés en mémoire : la recherche repart à chaque lettre. */
const kept = new Map<string, string>()
const flat = (s: string) => { let p = kept.get(s); if (p === undefined) kept.set(s, (p = plain(s).replace(/[’'-]/g, ' '))); return p }

/** Nombre de fautes entre deux mots, arrêté au-delà de `max`. */
function slips(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let row = Array.from({ length: b.length + 1 }, (_, i) => i), before = row
  for (let i = 1; i <= a.length; i++) {
    const now = [i]
    for (let j = 1; j <= b.length; j++) {
      now[j] = Math.min(row[j] + 1, now[j - 1] + 1, row[j - 1] + +(a[i - 1] !== b[j - 1]))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) now[j] = Math.min(now[j], before[j - 2] + 1) // deux lettres inversées
    }
    before = row; row = now
  }
  return row[b.length]
}

/**
 * Cherche partout à la fois : lieux, personnages, récit, combats, fruits, armes, mots, peuples, dossiers et pages du site.
 * Tous les mots tapés doivent se trouver. Rien au-delà de la progression. Sans résultat, on tolère les fautes de frappe.
 */
export function find(query: string, limit: number, horsSerie = true): Found[] {
  const words = flat(query.trim()).split(/\s+/).filter(Boolean), whole = words.join(' ')
  if (!whole) return []
  let loose = false
  /** 0 : commence ainsi, 1 : début d'un mot, 2 : ailleurs, -1 : absent. */
  const rate = (name: string) => {
    const n = flat(name)
    if (loose) { const own = n.split(/[^\p{L}\p{N}]+/u); return words.every((w) => own.some((o) => n.includes(w) || (w.length > 3 && slips(w, o, w.length > 6 ? 2 : 1) <= (w.length > 6 ? 2 : 1)))) ? 1 : -1 }
    if (n.startsWith(whole)) return 0
    if (!words.every((w) => n.includes(w))) return -1
    return words.every((w) => n.startsWith(w) || n.includes(' ' + w)) ? 1 : 2
  }
  /** Deux lettres se trouvent dans presque tous les textes : on attend la troisième. */
  const inside = (...texts: (string | undefined)[]) => !loose && whole.length > 2 && words.every((w) => texts.some((x) => x && flat(x).includes(w)))
  const look = () => {
    const out: Found[] = []
    for (const p of PLACES) {
      if (p.ch > limit || (p.horsSerie && !horsSerie)) continue
      const name = placeName(p, limit), r = rate(name), add = (rank: number, why: string) => out.push({ key: `i-${p.id}`, place: p.id, name, why, rank })
      if (r >= 0) { add(r - 0.6 + p.prio * 0.02, t(p.sea)); continue }
      const fact = p.facts?.find(([k, v, ch]) => (ch ?? 0) <= limit && inside(`${k} ${v}`)), stone = PONEGLYPHS.find((g) => g.place === p.id && g.ch <= limit && (g.until ?? Infinity) > limit && inside(g.name, g.kind === 'road' ? 'road' : ''))
      const lore = p.lore.find((l) => l.ch <= limit && inside(l.title)) ?? p.lore.find((l) => l.ch <= limit && inside(l.text))
      if (stone) add(3, stone.name)
      else if (fact) add(4, `${fact[0]} : ${fact[1]}`)
      else if (lore) add(6, lore.title)
      else if (inside(p.short)) add(6.5, t(p.sea))
    }
    for (const p of PEOPLE) {
      if (p.ch > limit) continue
      const name = nameOf(p, limit), nick = (p.nick ?? []).filter(([ch]) => ch <= limit).map(([, n]) => n), role = roleOf(p, limit), add = (rank: number) => out.push({ key: `p-${p.id}`, tab: 'people', id: p.id, name, why: role, rank })
      const r = rate(name), also = Math.min(...[...(p.aka ?? []), ...nick].map(rate).filter((x) => x >= 0), 9)
      // Les plus connus d'abord : ceux qui ont une grande fiche passent devant
      if (r >= 0) add((p.sheet ? Math.min(r, 1) - 0.5 : r + 0.2) + (p.img ? 0 : 0.1))
      else if (also < 9) add(also + (p.sheet ? 0 : 0.5))
      else if (inside(role)) add(p.sheet ? 5 : 5.6)
      else if (inside(...p.past.filter((x) => x.ch <= limit).map((x) => x.text))) add(p.sheet ? 7 : 7.5)
    }
    const page = (tab: Tab, id: string, name: string, rank: number, why = '') => out.push({ key: `${tab}-${id}`, tab, id, name, why: why ? `${KIND[tab]} · ${why}` : KIND[tab]!, rank })
    for (const [tab, list] of [['story', SAGA], ['crews', FACTIONS], ['peoples', PEOPLES], ['dossiers', DOSSIERS]] as const) for (const d of list) {
      if (d.ch > limit) continue
      const parts = d.parts.filter((x) => x.ch <= limit), r = rate(d.title)
      if (r >= 0) { page(tab, d.id, d.title, r + 0.4); continue }
      const title = parts.find((x) => inside(x.title)), text = title ?? parts.find((x) => inside(x.title, x.text))
      if (text) page(tab, d.id, d.title, title ? 3 : 5.5, text.title)
      else if (inside(d.intro)) page(tab, d.id, d.title, 5.5)
    }
    for (const h of HISTORY) if (h.ch <= limit) { const r = rate(h.title); if (r >= 0) page('history', h.title, h.title, r + 0.5, h.when); else if (inside(h.title, h.text)) page('history', h.title, h.title, 5.5, h.when) }
    for (const b of BATTLES) if (b.ch <= limit) { const r = rate(b.title); if (r >= 0) page('battles', b.id, b.title, r + 0.5); else if (inside(b.title, ...b.phases.filter((x) => x.ch <= limit).flatMap((x) => [x.title, x.text]))) page('battles', b.id, b.title, 6) }
    for (const shelf of ['fruits', 'weapons', 'words'] as const) for (const x of items(shelf, limit)) { const r = Math.max(rate(x.name), x.note ? rate(x.note) : -1); if (r >= 0) page(shelf, x.name, x.name, r + 0.3, x.note); else if (inside(x.name, x.text, ...(x.more ?? []).map((m) => m.text), ...x.who.map((p) => nameOf(p, limit)))) page(shelf, x.name, x.name, 4.5, x.note) }
    for (const f of FAMILIES) for (const [id, name] of f.tabs) { const r = rate(name); if (r >= 0) out.push({ key: `s-${id}`, tab: id, name, why: f.name, rank: r + 0.1 }) }
    return out
  }
  let out = look()
  if (!out.length && whole.length > 3) { loose = true; out = look() }
  return out.sort((a, b) => a.rank - b.rank)
}
