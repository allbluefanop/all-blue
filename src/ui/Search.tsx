import { useMemo, useState } from 'react'
import { t } from '../i18n/index.ts'
import { PLACES, placeName } from '../data/index.ts'
import { Icon } from './Icon.tsx'
import { Face } from './PersonPage.tsx'
import { PERSON } from './family.ts'
import { find, type Found } from './find.ts'
import type { Tab } from './tabs.ts'

/** Recherche du site entier : les îles y mènent le globe, le reste ouvre le grand livre à la bonne page. */
export function Search({ limit, horsSerie, onPick, onBook }: { limit: number; horsSerie: boolean; onPick(id: string): void; onBook(tab: Tab, id?: string): void }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const results = useMemo(() => (q.trim() ? find(q, limit, horsSerie).slice(0, 50)
    : PLACES.filter((p) => p.ch <= limit && p.prio === 1 && (horsSerie || !p.horsSerie)).slice(0, 30).map((p): Found => ({ key: p.id, place: p.id, name: placeName(p, limit), why: t(p.sea), rank: 0 }))), [q, limit, horsSerie])
  const pick = (h: Found) => { setOpen(false); setQ(''); (document.activeElement as HTMLElement)?.blur(); if (h.place) onPick(h.place); else onBook(h.tab!, h.id) }

  return (
    <search className="search" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <form onSubmit={(e) => { e.preventDefault(); if (results[0]) pick(results[0]) }}>
        <Icon name="search" />
        <input type="search" value={q} placeholder={t('Chercher partout…')} aria-label={t('Chercher une île, un personnage, un fruit, un combat ou un mot')} onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true) }} />
        {q && <button type="button" className="clear" aria-label={t('Effacer')} onClick={() => setQ('')}><Icon name="close" size={16} /></button>}
      </form>
      {open && <ul onPointerDown={(e) => e.preventDefault()}>
        {results.map((h) => <li key={h.key}><button onClick={() => pick(h)}><i>{h.tab === 'people' && h.id ? <Face p={PERSON.get(h.id)!} limit={limit} /> : <Icon name={h.place ? 'globe' : 'book'} size={22} />}</i><span><strong>{h.name}</strong><small>{h.why}</small></span></button></li>)}
        {!results.length && <li className="none">{t('Rien à ce nom dans ce que tu as déjà vu.')}</li>}
      </ul>}
    </search>
  )
}
