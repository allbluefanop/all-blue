import { useState } from 'react'
import { FRUITS, WEAPONS, WORDS, type Entry, type Word } from '../data/catalogue.ts'
import { t } from '../i18n/index.ts'
import { Face, Text } from './PersonPage.tsx'
import { PEOPLE, PERSON, nameOf, plain, type Person } from './family.ts'

/** Une ligne de catalogue prête à lire : `kind` sert au filtre, `note` se lit sous le nom. */
export interface Item extends Entry { kind: string; jp?: string; note?: string; who: Person[] }
export type Shelf = 'fruits' | 'weapons' | 'words'

export const KINDS: Record<Word['kind'], string> = { sea: t('Mers et navigation'), tool: t('Objets et machines'), beast: t('Créatures'), body: t('Combat et pouvoirs'), life: t('Vie et coutumes') }

/** Un fruit se dévoile avec son premier porteur connu. */
const EATEN = FRUITS.map((f) => {
  const eaters = PEOPLE.flatMap((p) => (p.fruit ?? []).filter(([, name]) => name === f.name).map(([ch, , kind]) => ({ p, ch: Math.max(ch, p.ch), kind }))).sort((a, b) => a.ch - b.ch)
  return { ...f, ch: eaters[0]?.ch ?? Infinity, kind: eaters[0]?.kind ?? '', eaters }
}).sort((a, b) => a.name.localeCompare(b.name))

export function items(shelf: Shelf, limit: number): Item[] {
  const all: Item[] = shelf === 'fruits' ? EATEN.map((f) => ({ ...f, note: [f.jp, f.kind].filter(Boolean).join(' · '), who: f.eaters.filter((e) => e.ch <= limit).map((e) => e.p) }))
    : shelf === 'weapons' ? WEAPONS.map((w) => ({ ...w, kind: w.grade ?? '', note: w.grade, who: w.owners.map((id) => PERSON.get(id)!).filter((p) => p.ch <= limit) }))
    : WORDS.map((w) => ({ ...w, kind: KINDS[w.kind], who: [] }))
  return all.filter((x) => x.ch <= limit).map((x) => ({ ...x, more: x.more?.filter((m) => m.ch <= limit) }))
}
export const inItem = (x: Item, q: string, limit: number) => plain([x.name, x.note, x.text, ...(x.more ?? []).map((m) => m.text), ...x.who.map((p) => nameOf(p, limit))].join(' ')).includes(q)

/** Fruits, armes ou mots : une page à filtrer. */
export function Catalogue({ shelf, limit, start, onWho }: { shelf: Shelf; limit: number; /** Mot déjà cherché ailleurs. */ start: string; onWho(id: string): void }) {
  const [q, setQ] = useState(start), [kind, setKind] = useState('')
  const all = items(shelf, limit), kinds = [...new Set(all.map((x) => x.kind).filter(Boolean))], k = plain(q.trim())
  const found = all.filter((x) => (!kind || x.kind === kind) && (!k || inItem(x, k, limit))).sort((a, b) => +!plain(a.name).includes(k) - +!plain(b.name).includes(k))
  const groups = shelf === 'words' && !k ? kinds.map((g) => [g, found.filter((x) => x.kind === g)] as const).filter(([, l]) => l.length) : [['', found] as const]
  return <div className="page">
    <h3 className="huge">{shelf === 'fruits' ? t('Fruits du démon') : shelf === 'weapons' ? t('Armes') : t('Lexique')}</h3>
    <p className="lead">{shelf === 'fruits' ? t("Chaque pouvoir connu à ce stade, son effet et ceux qui l'ont eu.") : shelf === 'weapons' ? t('Les sabres, bâtons et machines qui ont un nom, et les mains qui les tiennent.') : t('Les mots du monde de One Piece : mers, objets, créatures, techniques.')}</p>
    <div className="finder">
      <input className="find" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Chercher dans cette page')} aria-label={t('Chercher dans cette page')} />
      {kinds.length > 1 && <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label={t('Type')}><option value="">{t('Tous les types')}</option>{kinds.map((x) => <option key={x}>{x}</option>)}</select>}
      <span>{t('{n} entrées connues à ce stade', { n: all.length })}</span>
    </div>
    {groups.map(([g, list]) => <section key={g} className="items">{g && <h3>{g}</h3>}
      <ul>{list.map((x) => <li key={x.name}><h4>{x.name}</h4>{x.note && <p className="note">{x.note}</p>}
        <p><Text {...{ limit, onWho }}>{[x.text, ...(x.more ?? []).map((m) => m.text)].join(' ')}</Text></p>
        {x.who.length > 0 && <ul className="cited">{x.who.map((p) => <li key={p.id}><button onClick={() => onWho(p.id)}><Face p={p} limit={limit} /><b>{nameOf(p, limit)}</b></button></li>)}</ul>}</li>)}</ul></section>)}
    {!found.length && <p>{t('Rien ne correspond dans ce que tu as déjà vu.')}</p>}
  </div>
}
