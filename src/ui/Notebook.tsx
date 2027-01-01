import { useEffect, useMemo, useRef, useState } from 'react'
import { ARCS, PLACES, placeName } from '../data/index.ts'
import { BATTLES } from '../data/battles.ts'
import { DOSSIERS } from '../data/dossiers.ts'
import { NEWS } from '../data/news.ts'
import { LATEST_CHAPTER, LATEST_EPISODE } from '../data/arcs.ts'
import { num, t } from '../i18n/index.ts'
import { clearNotebook, note, noteNews, useNotebook } from '../notebook.ts'
import { items } from './Catalogue.tsx'
import { FEATS, fields, reached, share, type Field } from './feats.ts'
import { Icon } from './Icon.tsx'
import { Face } from './PersonPage.tsx'
import { noticesOf } from './Poster.tsx'
import { PEOPLE, nameOf } from './family.ts'
import type { Tab } from './tabs.ts'

interface Doors { limit: number; onGo(tab: Tab, id: string): void; onTab(tab: Tab): void; onPlace(id: string): void }
/** Jamais « 0 % » une fois la première page ouverte, ni « 100 % » avant la dernière. */
const percent = (n: number) => (n > 0 ? Math.max(1, Math.floor(n * 100 + 1e-9)) : 0)
const Bar = ({ n, all, label }: { n: number; all: number; label: string }) => <span className="bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={all} aria-valuenow={Math.min(n, all)}><i style={{ transform: `scaleX(${Math.min(1, n / Math.max(1, all))})` }} /></span>

/** Mon carnet : ce que le visiteur a exploré, ses exploits, et de quoi continuer. */
export function NotebookPage({ limit, onGo, onTab, onPlace }: Doors) {
  const b = useNotebook(), l = useMemo(() => fields(b, limit), [b, limit]), part = percent(share(l))
  const [sure, setSure] = useState(false), [draw, setDraw] = useState(0)
  // Quelques pages jamais ouvertes, différentes à chaque visite
  const ideas = useMemo(() => l.filter((f) => f.id !== 'trips').flatMap((f) => { const rest = f.all.filter((x) => !f.done.has(x.id)); return rest.length ? [{ f, x: rest[Math.floor(Math.random() * rest.length)] }] : [] }).slice(0, 7), [draw, limit]) // tiré une fois : la liste ne bouge pas sous le doigt
  const open = (f: Field, id: string) => (f.id === 'places' ? onPlace(id) : onGo(f.id as Tab, id))
  const feats = FEATS.map((f) => ({ f, won: b.won.includes(f.id), dark: (f.ch ?? 0) > limit })), won = feats.filter((x) => x.won).length
  return <div className="page notebook">
    <h3 className="huge">{t('Mon carnet')}</h3>
    <div className="whole"><strong>{part} %</strong><div><p>{t('du monde que tu connais est exploré.')}</p><Bar n={part} all={100} label={t('Part du monde explorée')} /></div></div>
    <ul className="fields">{l.map((f) => <li key={f.id}><b>{f.name}</b><span>{f.done.size} / {f.all.length}</span><Bar n={f.done.size} all={f.all.length} label={f.name} /></li>)}</ul>
    {ideas.length > 0 && <section><header><h4>{t("Jamais ouvert jusqu'ici")}</h4><button className="go-place" onClick={() => setDraw(draw + 1)}>{t("D'autres idées")}</button></header>
      <ul className="hits">{ideas.map(({ f, x }) => { const p = f.id === 'people' ? PEOPLE.find((y) => y.id === x.id) : undefined; return <li key={f.id + x.id}><button onClick={() => open(f, x.id)}>{p && <Face p={p} limit={limit} />}<span><b>{p ? nameOf(p, limit) : x.name}</b><small>{f.name}</small></span></button></li> })}</ul></section>}
    <section><header><h4>{t('Exploits')}</h4><span>{t('{n} sur {all}', { n: won, all: FEATS.length })}</span></header>
      <ul className="feats">{feats.sort((x, y) => +y.won - +x.won || +x.dark - +y.dark).map(({ f, won, dark }) => { const [n, all] = f.at(b, limit); return <li key={f.id} data-won={won || undefined}><i><Icon name={won ? f.icon : 'lock'} size={28} /></i><div>{dark && !won ? <><b>{t('Exploit caché')}</b><small>{t('Il apparaîtra quand tu auras avancé.')}</small></> : <><b>{f.name}</b><small>{f.text}</small>{!won && all > 1 && <Bar n={n} all={all} label={`${f.name} : ${Math.min(n, all)} / ${all}`} />}</>}</div></li> })}</ul></section>
    <section><header><h4>{t('Au quiz')}</h4></header>
      {b.quiz.asked ? <p>{t('{n} parties, {right} bonnes réponses sur {asked}.', { n: num(b.quiz.rounds), right: num(b.quiz.right), asked: num(b.quiz.asked) })}</p> : <p>{t("Pas encore de partie jouée.")}</p>}
      <button className="primary" onClick={() => onTab('quiz')}><Icon name="quiz" />{t('Aller au quiz')}</button></section>
    <section className="forget"><p>{t('Ce carnet reste dans ton navigateur. Rien n’est envoyé, et il disparaît si tu effaces les données du site.')}</p>
      {sure ? <p><b>{t('Effacer tout le carnet ? On ne pourra pas revenir en arrière.')}</b> <button className="quiet" onClick={() => { clearNotebook(); setSure(false) }}>{t('Oui, tout effacer')}</button> <button className="quiet" onClick={() => setSure(false)}>{t('Garder')}</button></p> : <button className="quiet" onClick={() => setSure(true)}>{t('Effacer mon carnet')}</button>}</section>
  </div>
}

/** Nouveautés : ce que la dernière avancée a débloqué, puis les ajouts du site. */
export function NewsPage({ limit, onGo, onTab, onPlace }: Doors) {
  const b = useNotebook(), from = b.from
  useEffect(() => noteNews(NEWS[0].id), [])
  const fresh = <T extends { ch: number }>(l: readonly T[]) => (from === undefined ? [] : l.filter((x) => x.ch > from && x.ch <= limit))
  const people = fresh(PEOPLE).sort((x, y) => +!!y.sheet - +!!x.sheet || +!!y.img - +!!x.img), wanted = from === undefined ? [] : PEOPLE.filter((p) => p.ch <= from && noticesOf(p, limit).some((n) => n.dated && n.ch > from))
  const rows: [string, { id: string; name: string; go(): void }[]][] = [
    [t('Arcs du récit'), from === undefined ? [] : ARCS.filter((a) => a.ch[0] > from && a.ch[0] <= limit).map((a) => ({ id: a.id, name: a.name, go: () => onGo('story', a.id) }))],
    [t('Lieux du globe'), fresh(PLACES).map((p) => ({ id: p.id, name: placeName(p, limit), go: () => onPlace(p.id) }))],
    [t('Batailles'), fresh(BATTLES).map((x) => ({ id: x.id, name: x.title, go: () => onGo('battles', x.id) }))],
    [t('Dossiers'), fresh(DOSSIERS).map((x) => ({ id: x.id, name: x.title, go: () => onGo('dossiers', x.id) }))],
    [t('Dossiers complétés'), from === undefined ? [] : DOSSIERS.filter((d) => d.ch <= from && fresh(d.parts).length).map((d) => ({ id: d.id, name: d.title, go: () => onGo('dossiers', d.id) }))],
    [t('Fruits du démon'), fresh(items('fruits', limit)).map((x) => ({ id: x.name, name: x.name, go: () => onGo('fruits', x.name) }))],
    [t('Primes qui ont changé'), wanted.map((p) => ({ id: p.id, name: nameOf(p, limit), go: () => onGo('people', p.id) }))],
  ]
  const some = people.length > 0 || rows.some(([, l]) => l.length)
  return <div className="page notebook">
    <h3 className="huge">{t('Nouveautés')}</h3>
    {from !== undefined && from < limit && <section><header><h4>{t('Débloqué par ta dernière avancée')}</h4><span>{t('Du chapitre {a} au chapitre {b}', { a: from, b: limit })}</span></header>
      {!some && <p>{t('Rien de nouveau entre ces deux chapitres.')}</p>}
      {rows.filter(([, l]) => l.length).map(([name, l]) => <Unlocked key={name} {...{ name, l }} />)}
      {people.length > 0 && <div className="unlocked"><h5>{t('Personnages')}<small>{people.length}</small></h5><ul className="cited">{people.slice(0, 24).map((p) => <li key={p.id}><button onClick={() => onGo('people', p.id)}><Face p={p} limit={limit} /><b>{nameOf(p, limit)}</b></button></li>)}</ul>{people.length > 24 && <button className="go-place" onClick={() => onTab('people')}>{t('Voir tous les personnages')}</button>}</div>}
    </section>}
    <section><header><h4>{t('Sur le site')}</h4><span>{t("L'histoire est suivie jusqu'au chapitre {n} et à l'épisode {e}.", { n: num(LATEST_CHAPTER), e: num(LATEST_EPISODE) })}</span></header>
      <ol className="changes">{NEWS.map((x) => { const [tab, id] = x.go ?? [], shut = tab === 'place' && (PLACES.find((p) => p.id === id)?.ch ?? 0) > limit; return shut ? null : <li key={x.id}><h5>{x.title}</h5><p>{x.text}</p>{tab && <button className="go-place" onClick={() => (tab === 'place' ? onPlace(id!) : id ? onGo(tab as Tab, id) : onTab(tab as Tab))}>{t('Aller voir')}</button>}</li> })}</ol></section>
  </div>
}
function Unlocked({ name, l }: { name: string; l: { id: string; name: string; go(): void }[] }) {
  const [all, setAll] = useState(false), shown = all ? l : l.slice(0, 12)
  return <div className="unlocked"><h5>{name}<small>{l.length}</small></h5><ul className="gos">{shown.map((x) => <li key={x.id}><button className="go-place" onClick={x.go}>{x.name}</button></li>)}{shown.length < l.length && <li><button className="go-place more" onClick={() => setAll(true)}>{t('Voir les {n} autres', { n: l.length - shown.length })}</button></li>}</ul></div>
}

/** Rappel en tête du grand livre. */
export function NotebookStrip({ limit, onTab }: { limit: number; onTab(tab: Tab): void }) {
  const b = useNotebook(), part = percent(share(fields(b, limit)))
  return <nav className="strip" aria-label={t('Carnet')}>
    <button onClick={() => onTab('notebook')}><Icon name="medal" /><span><b>{t('Mon carnet')}</b><small>{t('{n} % du monde exploré', { n: part })}</small></span></button>
    <button onClick={() => onTab('quiz')}><Icon name="quiz" /><span><b>{t('Quiz')}</b><small>{t('Teste ce que tu sais, sans spoiler')}</small></span></button>
    <button onClick={() => onTab('news')} data-new={b.news !== NEWS[0].id || undefined}><Icon name="spark" /><span><b>{t('Nouveautés')}</b><small>{b.news !== NEWS[0].id ? t('Du nouveau depuis ta visite') : t('Tu as tout vu')}</small></span></button>
  </nav>
}

/** Annonce un exploit gagné, au-dessus de tout, même du grand livre. */
export function FeatToast({ limit }: { limit: number }) {
  const b = useNotebook(), box = useRef<HTMLDivElement>(null), [queue, setQueue] = useState<string[]>([])
  useEffect(() => {
    const gained = FEATS.filter((f) => !b.won.includes(f.id) && reached(f, b, limit)).map((f) => f.id)
    if (!gained.length) return
    note('won', ...gained); setQueue((q) => [...q, ...gained])
  }, [b, limit])
  const f = FEATS.find((x) => x.id === queue[0])
  useEffect(() => {
    if (!f) return
    try { box.current?.showPopover() } catch { /* vieux navigateur : l'annonce reste sous le livre */ }
    const id = setTimeout(() => setQueue((q) => q.slice(1)), 4600)
    return () => clearTimeout(id)
  }, [f])
  return f ? <div className="feat-toast" ref={box} popover="manual" role="status" key={f.id}><i><Icon name={f.icon} size={30} /></i><span><small>{t('Exploit gagné')}</small><b>{f.name}</b></span></div> : null
}
