import { useMemo, useState } from 'react'
import { BATTLES } from '../data/battles.ts'
import { DOSSIERS } from '../data/dossiers.ts'
import { FACTIONS } from '../data/factions.ts'
import { HISTORY } from '../data/history.ts'
import { PEOPLES } from '../data/peoples.ts'
import { SAGA } from '../data/saga.ts'
import { t } from '../i18n/index.ts'
import { items } from './Catalogue.tsx'
import type { Tab } from './tabs.ts'
import { Face, roleOf } from './PersonPage.tsx'
import { PEOPLE, matches, nameOf, plain } from './family.ts'

interface Hit { key: string; tab: Tab; id: string; name: string; why: string; rank: number; face?: React.ReactNode }
const NAMES: Partial<Record<Tab, string>> = { story: t('Récit'), history: t('Histoire du monde'), peoples: t('Peuples'), dossiers: t('Dossiers'), crews: t('Équipages'), battles: t('Batailles'), fruits: t('Fruits du démon'), weapons: t('Armes'), words: t('Lexique') }
const SHOWN = 40

/** Recherche dans tout le grand livre : les titres d'abord, puis les textes. Rien au-delà de la progression. */
export function Lookup({ limit, onGo, children }: { limit: number; onGo(tab: Tab, id: string): void; children: React.ReactNode }) {
  const [q, setQ] = useState('')
  const hits = useMemo(() => {
    const k = plain(q.trim()), out: Hit[] = []
    if (k.length < 2) return out
    const has = (s: string) => plain(s).includes(k), add = (tab: Tab, id: string, name: string, rank: number, why = '') => out.push({ key: `${tab}-${id}`, tab, id, name, why: why ? `${NAMES[tab]} · ${why}` : NAMES[tab]!, rank })
    for (const p of PEOPLE) if (p.ch <= limit && matches(p, q.trim(), limit)) out.push({ key: `p-${p.id}`, tab: 'people', id: p.id, name: nameOf(p, limit), why: roleOf(p, limit), rank: p.sheet ? 0 : p.img ? 1.5 : 2, face: <Face p={p} limit={limit} /> })
    for (const [tab, list] of [['story', SAGA], ['crews', FACTIONS], ['peoples', PEOPLES], ['dossiers', DOSSIERS]] as const) for (const d of list) {
      if (d.ch > limit) continue
      const parts = d.parts.filter((x) => x.ch <= limit), hit = parts.find((x) => has(x.title)) ?? parts.find((x) => has(x.text))
      if (has(d.title)) add(tab, d.id, d.title, 1)
      else if (hit) add(tab, d.id, d.title, has(hit.title) ? 3 : 5, hit.title)
      else if (has(d.intro)) add(tab, d.id, d.title, 5)
    }
    for (const h of HISTORY) if (h.ch <= limit && (has(h.title) || has(h.text))) add('history', h.title, h.title, has(h.title) ? 1 : 5, h.when)
    for (const b of BATTLES) if (b.ch <= limit && has([b.title, ...b.phases.filter((x) => x.ch <= limit).map((x) => x.text)].join(' '))) add('battles', b.id, b.title, has(b.title) ? 1 : 5)
    if (k.length > 2) for (const shelf of ['fruits', 'weapons', 'words'] as const) for (const x of items(shelf, limit)) if (has(`${x.name} ${x.note ?? ''}`) || has(x.text)) add(shelf, x.name, x.name, has(x.name) ? 1 : 4, x.note)
    return out.sort((a, b) => a.rank - b.rank)
  }, [q, limit])
  return <div className="page cover">
    <search className="lookup"><input className="find" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Un nom, un combat, un objet…')} aria-label={t('Chercher dans tout le livre')} />{q.trim().length > 1 && <span role="status">{hits.length ? t('{n} résultats', { n: hits.length }) : t('Rien ne correspond dans ce que tu as déjà vu.')}</span>}</search>
    {q.trim().length > 1 ? <ul className="hits">{hits.slice(0, SHOWN).map((h) => <li key={h.key}><button onClick={() => onGo(h.tab, h.id)}>{h.face}<span><b>{h.name}</b><small>{h.why}</small></span></button></li>)}</ul> : children}
  </div>
}
