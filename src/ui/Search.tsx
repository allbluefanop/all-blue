import { useMemo, useState } from 'react'
import { t } from '../i18n/index.ts'
import { CREWS, PLACES, placeName } from '../data/index.ts'
import { Icon } from './Icon.tsx'
import { Face, roleOf } from './PersonPage.tsx'
import { PEOPLE, PERSON, nameOf, plain } from './family.ts'

interface Hit { id: string; who?: boolean; name: string; why: string; rank: number }
/** 0 : le nom commence ainsi, 1 : un de ses mots, 2 : au milieu d'un mot, -1 : absent. */
const rankOf = (name: string, k: string) => { const n = plain(name), i = n.indexOf(k); return i < 0 ? -1 : i === 0 ? 0 : /[^\p{L}\p{N}]/u.test(n[i - 1]) ? 1 : 2 }

/** Recherche du globe : les îles y mènent, les personnages ouvrent leur fiche. */
export function Search({ limit, horsSerie, onPick, onWho }: { limit: number; horsSerie: boolean; onPick(id: string): void; onWho(id: string): void }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const results = useMemo(() => {
    const k = plain(q.trim()), visible = PLACES.filter((p) => p.ch <= limit && (horsSerie || !p.horsSerie)).map((p) => (p.known ? { ...p, name: placeName(p, limit) } : p))
    if (!k) return visible.filter((p) => p.prio === 1).slice(0, 30).map((p): Hit => ({ id: p.id, name: p.name, why: t(p.sea), rank: 0 }))
    const out: Hit[] = []
    for (const p of visible) {
      const add = (why: string, rank: number) => out.push({ id: p.id, name: p.name, why, rank }), r = rankOf(p.name, k)
      if (r >= 0) { add(t(p.sea), r); continue }
      if (k.length < 3) continue // deux lettres se trouvent dans presque tous les textes
      const fact = p.facts?.find(([, v, ch]) => (ch ?? 0) <= limit && rankOf(v, k) >= 0)
      if (fact) { add(`${fact[0]} : ${fact[1]}`, 4); continue }
      const crew = CREWS.find((c) => c.ch <= limit && rankOf(c.captain + ' ' + c.name, k) >= 0 && c.steps.some((s) => s.place === p.id && Math.max(s.ch, s.reveal ?? 0) <= limit))
      if (crew) { add(t('Étape de {name}', { name: crew.captain }), 5); continue }
      const lore = p.lore.find((l) => l.ch <= limit && rankOf(l.title + ' ' + l.text, k) >= 0)
      if (lore) add(lore.title, 6)
    }
    for (const p of PEOPLE) {
      if (p.ch > limit) continue
      const name = nameOf(p, limit), r = rankOf(name, k)
      // Les plus connus d'abord : ceux qui ont une grande fiche passent devant
      if (r >= 0) out.push({ id: p.id, who: true, name, why: roleOf(p, limit), rank: (p.sheet ? Math.min(r, 1) - 0.5 : r + 0.2) + (p.img ? 0 : 0.1) })
    }
    return out.sort((a, b) => a.rank - b.rank).slice(0, 30)
  }, [q, limit, horsSerie])
  const pick = (h: Hit) => { setOpen(false); setQ(''); (document.activeElement as HTMLElement)?.blur(); (h.who ? onWho : onPick)(h.id) }

  return (
    <search className="search" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <form onSubmit={(e) => { e.preventDefault(); if (results[0]) pick(results[0]) }}>
        <Icon name="search" />
        <input type="search" value={q} placeholder={t('Une île, un personnage…')} aria-label={t('Rechercher une île ou un personnage')} onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true) }} />
        {q && <button type="button" className="clear" aria-label={t('Effacer')} onClick={() => setQ('')}><Icon name="close" size={16} /></button>}
      </form>
      {open && <ul onPointerDown={(e) => e.preventDefault()}>
        {results.map((h) => <li key={(h.who ? 'p-' : '') + h.id}><button onClick={() => pick(h)}><i>{h.who ? <Face p={PERSON.get(h.id)!} limit={limit} /> : <Icon name="globe" size={22} />}</i><span><strong>{h.name}</strong><small>{h.why}</small></span></button></li>)}
        {!results.length && <li className="none">{t('Rien à ce nom dans ce que tu as déjà vu.')}</li>}
      </ul>}
    </search>
  )
}
