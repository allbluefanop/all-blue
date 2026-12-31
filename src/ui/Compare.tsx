import { useEffect, useState } from 'react'
import { BATTLES } from '../data/battles.ts'
import { num, t } from '../i18n/index.ts'
import { noteCompare } from '../notebook.ts'
import { Icon } from './Icon.tsx'
import { Face, HAKI, day, roleOf } from './PersonPage.tsx'
import { noticesOf } from './Poster.tsx'
import { PEOPLE, PERSON, groupName, groupOf, matches, nameOf, ties, type Person } from './family.ts'

/** Duels proposés à l'ouverture. */
const PAIRS: [string, string][] = [['luffy', 'shanks'], ['zoro', 'mihawk'], ['roger', 'whitebeard'], ['ace', 'sabo'], ['nami', 'robin'], ['kaido', 'bigmom'], ['luffy', 'teach'], ['sanji', 'zoro']]
export const split = (id?: string | null) => (id ?? '').split('+').map((x) => PERSON.get(x))

function Seat({ p, limit, side, onPick }: { p?: Person; limit: number; side: string; onPick(id: string): void }) {
  const [q, setQ] = useState(''), hits = q.trim().length > 1 ? PEOPLE.filter((x) => x.ch <= limit && matches(x, q.trim(), limit)).sort((a, b) => +!!b.sheet - +!!a.sheet || +!!b.img - +!!a.img).slice(0, 6) : []
  return <div className="seat">
    {p ? <div className="who-card"><Face p={p} limit={limit} /><div><h4>{nameOf(p, limit)}</h4><p>{roleOf(p, limit)}</p></div></div> : <div className="who-card"><span className="no-face" aria-hidden="true">?</span><div><h4>{t('À choisir')}</h4></div></div>}
    <input className="find" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={p ? t("Changer pour quelqu'un d'autre") : t('Chercher un personnage')} aria-label={side} />
    {q.trim().length > 1 && <ul className="cited">{hits.map((x) => <li key={x.id}><button onClick={() => { onPick(x.id); setQ('') }}><Face p={x} limit={limit} /><b>{nameOf(x, limit)}</b></button></li>)}{!hits.length && <li>{t('Personne de ce nom dans ce que tu as déjà vu.')}</li>}</ul>}
  </div>
}

/** Deux personnages face à face, avec les seuls faits connus du lecteur. */
export function Compare({ limit, open, onOpen, onWho, onFight }: { limit: number; open: string | null; onOpen(id: string | null): void; onWho(id: string): void; onFight(id: string): void }) {
  const [a, b] = split(open).map((p) => (p && p.ch <= limit ? p : undefined)), ready = a && b
  useEffect(() => { if (ready) noteCompare() }, [open]) // une fois par duel ouvert
  const put = (i: 0 | 1, id: string) => { const l = [a?.id ?? '', b?.id ?? '']; l[i] = id; onOpen(l.join('+')) }
  const pairs = PAIRS.filter((l) => l.every((id) => (PERSON.get(id)?.ch ?? Infinity) <= limit))
  return <div className="page compare">
    <h3 className="huge">{t('Comparer deux personnages')}</h3>
    <p className="lead">{t('Leur taille, leurs primes, leurs pouvoirs et ce qui les relie, à ton stade de l’histoire.')}</p>
    <div className="seats"><Seat p={a} limit={limit} side={t('Premier personnage')} onPick={(id) => put(0, id)} /><span className="vs" aria-hidden="true">VS</span><Seat p={b} limit={limit} side={t('Second personnage')} onPick={(id) => put(1, id)} /></div>
    {ready ? a === b ? <p className="hidden-note">{t('C’est la même personne des deux côtés. Choisis-en une autre.')}</p> : <Duel {...{ a, b, limit, onWho, onFight }} />
      : pairs.length > 0 && <section><h4>{t('Pour commencer')}</h4><ul className="gos">{pairs.map(([x, y]) => <li key={x + y}><button className="go-place" onClick={() => onOpen(`${x}+${y}`)}>{nameOf(PERSON.get(x)!, limit)} · {nameOf(PERSON.get(y)!, limit)}</button></li>)}</ul></section>}
  </div>
}

function Duel({ a, b, limit, onWho, onFight }: { a: Person; b: Person; limit: number; onWho(id: string): void; onFight(id: string): void }) {
  const two = (v?: number[]) => (v ? v[1] && limit >= 598 ? v[1] : v[0] : undefined), ok = ([ch]: readonly [number, ...unknown[]]) => ch <= limit
  const dead = (p: Person) => !!p.dead && p.dead[0] <= limit, tall = (n: number) => (n >= 1000 ? `${num(n / 100)} m` : `${num(n)} cm`)
  const sum = (p: Person) => noticesOf(p, limit).filter((n) => !n.guild).at(-1)
  const scale = (name: string, get: (p: Person) => number | undefined, show: (n: number, p: Person) => string) => { const [x, y] = [get(a), get(b)]; return x || y ? { name, x, y, show } : undefined }
  const scales = [scale(t('Taille'), (p) => two(p.cm), tall), scale(t('Prime'), (p) => sum(p)?.sum, (n, p) => `${sum(p)!.least ? t('au moins {n}', { n: num(n) }) : num(n)} ฿`), scale(t('Âge'), (p) => (dead(p) ? p.dead![1] : two(p.age)), (n, p) => (dead(p) ? t('{n} ans à sa mort', { n }) : t('{n} ans', { n })))].filter((x) => !!x)
  const facts: [string, (p: Person) => React.ReactNode][] = [
    [t('Groupe'), (p) => groupName(groupOf(p, limit))],
    [t('Surnoms'), (p) => p.nick?.filter(ok).map(([, n]) => n).join(' · ')],
    [t('Fruit du démon'), (p) => p.fruit?.filter(ok).map(([, n, k]) => [n || t('Nom inconnu'), k].filter(Boolean).join(' · ')).join(', ')],
    [t('Haki'), (p) => (limit >= 1060 ? [...p.haki ?? ''].map((k) => HAKI[k as 'o']).join(', ') : '')],
    [t('Armes'), (p) => (p.arms && ok(p.arms) ? p.arms[1].join(' · ') : '')],
    [t('Techniques'), (p) => (p.arts && ok(p.arts) ? p.arts[1].join(' · ') : '')],
    [t('Anniversaire'), (p) => p.birth && day(p.birth)],
    [t('Première apparition'), (p) => p.film ?? t('Chapitre {n}', { n: p.ch })],
  ]
  const all = (p: Person) => { const x = ties(p.id, limit); return [...x.family, ...x.others] }, mine = all(a), theirs = all(b)
  const link = mine.filter((x) => x.p === b), shared = [...new Set(mine.map((x) => x.p))].filter((p) => p !== b && theirs.some((y) => y.p === p))
  const fights = BATTLES.filter((x) => x.ch <= limit && x.faces.flat().includes(a.id) && x.faces.flat().includes(b.id)), same = groupOf(a, limit) === groupOf(b, limit)
  return <>
    {scales.map((s) => { const top = Math.max(s.x ?? 0, s.y ?? 0); return <section key={s.name} className="scale"><h4>{s.name}</h4>{([[a, s.x], [b, s.y]] as const).map(([p, n], i) => <div key={i}><span><b>{nameOf(p, limit)}</b> {n ? s.show(n, p) : t('inconnu')}</span><i style={{ transform: `scaleX(${(n ?? 0) / top})` }} /></div>)}</section> })}
    <table><thead><tr><th scope="col"><span className="sr">{t('Fait')}</span></th><th scope="col">{nameOf(a, limit)}</th><th scope="col">{nameOf(b, limit)}</th></tr></thead>
      <tbody>{facts.map(([k, get]) => [k, get(a), get(b)] as const).filter(([, x, y]) => x || y).map(([k, x, y]) => <tr key={k}><th scope="row">{k}</th><td>{x || '—'}</td><td>{y || '—'}</td></tr>)}</tbody></table>
    <section><h4>{t('Ce qui les relie')}</h4>
      {link.map((x) => <p key={x.rel}><b>{x.label}</b> : {t('{b} pour {a}', { a: nameOf(a, limit), b: nameOf(b, limit) })}</p>)}
      {same && <p>{t('Même groupe : {name}', { name: groupName(groupOf(a, limit)) })}</p>}
      {fights.length > 0 && <ul className="gos">{fights.map((x) => <li key={x.id}><button className="go-place" onClick={() => onFight(x.id)}>{x.title}</button></li>)}</ul>}
      {shared.length > 0 && <><p>{t('Ils connaissent tous les deux :')}</p><ul className="cited">{shared.slice(0, 12).map((p) => <li key={p.id}><button onClick={() => onWho(p.id)}><Face p={p} limit={limit} /><b>{nameOf(p, limit)}</b></button></li>)}</ul></>}
      {!link.length && !same && !fights.length && !shared.length && <p>{t('Aucun lien direct connu à ce stade.')}</p>}
    </section>
    <div className="gos">{[a, b].map((p) => <button key={p.id} className="go-place" onClick={() => onWho(p.id)}><Icon name="book" size={18} />{t('Fiche de {name}', { name: nameOf(p, limit) })}</button>)}</div>
  </>
}
