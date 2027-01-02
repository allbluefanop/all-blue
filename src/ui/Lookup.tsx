import { useMemo, useState } from 'react'
import { t } from '../i18n/index.ts'
import type { Tab } from './tabs.ts'
import { Face } from './PersonPage.tsx'
import { PERSON } from './family.ts'
import { find } from './find.ts'
import { Icon } from './Icon.tsx'

const SHOWN = 60

/** Recherche dans tout le grand livre et sur le globe : les titres d'abord, puis les textes. Rien au-delà de la progression. */
export function Lookup({ limit, onGo, onPlace, children }: { limit: number; onGo(tab: Tab, id?: string): void; onPlace(id: string): void; children: React.ReactNode }) {
  const [q, setQ] = useState(''), asked = q.trim().length > 1
  const hits = useMemo(() => (asked ? find(q, limit) : []), [q, asked, limit])
  return <div className="page cover">
    <search className="lookup"><input className="find" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Un nom, un combat, un objet…')} aria-label={t('Chercher dans tout le livre')} />{asked && <span role="status">{hits.length ? t('{n} résultats', { n: hits.length }) : t('Rien ne correspond dans ce que tu as déjà vu.')}</span>}</search>
    {asked ? <ul className="hits">{hits.slice(0, SHOWN).map((h) => <li key={h.key}><button onClick={() => (h.place ? onPlace(h.place) : onGo(h.tab!, h.id))}>{h.tab === 'people' && h.id ? <Face p={PERSON.get(h.id)!} limit={limit} /> : h.place && <Icon name="globe" size={26} />}<span><b>{h.name}</b><small>{h.why}</small></span></button></li>)}</ul> : children}
  </div>
}
