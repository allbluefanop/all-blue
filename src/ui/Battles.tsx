import { useState } from 'react'
import { BATTLES, type Battle } from '../data/battles.ts'
import { arcAt } from '../data/arcs.ts'
import { num, t } from '../i18n/index.ts'
import { Picture, visible } from './Chronicle.tsx'
import { ClipPlayer, hasClip } from './ClipPlayer.tsx'
import { Icon } from './Icon.tsx'
import { Face, Text } from './PersonPage.tsx'
import { noticesOf } from './Poster.tsx'
import { PERSON, nameOf, type Person } from './family.ts'

const file = (src: string) => `${import.meta.env.BASE_URL}images/${src}`
const chapters = ([a, b]: readonly [number, number]) => (a === b ? t('Chapitre {n}', { n: a }) : t('Chapitres {a} à {b}', { a, b }))
const episodes = ([a, b]: readonly [number, number]) => (a === b ? t('Épisode {n}', { n: a }) : t('Épisodes {a} à {b}', { a, b }))
/** Ce que le visiteur a le droit de savoir des dates d'un combat. */
function datesOf(b: Battle, limit: number) {
  const rounds = b.rounds.filter((r) => r.ch[0] <= limit), last = rounds.at(-1), over = b.end !== undefined && b.end <= limit
  const aired = rounds.flatMap((r) => (r.ep ? [r.ep] : [])), done = over && (!last || last.ch[1] <= limit)
  return { rounds, over, done, ch: [rounds[0]?.ch[0] ?? b.ch, last?.ch[1] ?? b.ch] as [number, number], ep: aired.length ? [aired[0][0], aired.at(-1)![1]] as [number, number] : undefined, unaired: rounds.length > 0 && rounds.every((r) => r.ep === 0), partly: aired.length > 0 && rounds.some((r) => r.ep === 0) }
}
const sideOf = (ids: string[], limit: number) => ids.map((id) => PERSON.get(id)!).filter((p) => p.ch <= limit)
const Corner = ({ people, limit, max = 3 }: { people: Person[]; limit: number; max?: number }) => <span className="corner">{people.slice(0, max).map((p) => <Face key={p.id} p={p} limit={limit} />)}</span>

/** L'affiche de tous les combats, saga par saga. */
export function BattleList({ limit, onOpen }: { limit: number; onOpen(id: string): void }) {
  const [filmed, setFilmed] = useState(false), all = BATTLES.filter((b) => b.ch <= limit).sort((a, b) => a.ch - b.ch), clips = all.filter((b) => hasClip(b.id, limit))
  const known = filmed ? clips : all, sagas = [...new Set(known.map((b) => arcAt(b.ch).saga))]
  return <div className="page">
    <h3 className="huge">{t('Batailles')}</h3>
    <p className="lead">{t("Chaque grand combat, coup par coup : où il commence et où il finit dans le manga et dans l'anime, ce qui le fait basculer et ce qu'il change.")}</p>
    {clips.length > 0 && <button className="filmed" aria-pressed={filmed} onClick={() => setFilmed(!filmed)}><Icon name="play" size={20} />{t('Combats avec extrait vidéo : {n}', { n: clips.length })}</button>}
    {!known.length && <p>{t('Aucune grande bataille pour le moment.')}</p>}
    {sagas.map((s) => <section key={s} className="era"><h3>{s}</h3>
      <ul className="bouts">{known.filter((b) => arcAt(b.ch).saga === s).map((b) => { const d = datesOf(b, limit), img = visible(b.img, limit); return <li key={b.id}><button onClick={() => onOpen(b.id)}>
        <span className="still">{img && <img src={file(img.src)} alt="" loading="lazy" width="960" height="540" />}<Corner people={sideOf(b.faces[0], limit)} limit={limit} max={2} /><Corner people={sideOf(b.faces[1], limit)} limit={limit} max={2} /><i>VS</i>{hasClip(b.id, limit) && <em><Icon name="play" size={14} />{t('Extrait vidéo')}</em>}</span>
        <b>{b.title}</b><small>{d.done ? chapters(d.ch) : t('Depuis le chapitre {n}', { n: d.ch[0] })}{d.done && d.ep ? ` · ${episodes(d.ep)}` : d.unaired ? ` · ${t('pas encore animé')}` : ''}</small></button></li> })}</ul>
    </section>)}
  </div>
}

/** Les deux adversaires principaux, face à face, tels qu'ils étaient ce jour-là. */
function Tape({ b, a, z, limit }: { b: Battle; a: Person; z: Person; limit: number }) {
  const at = Math.min(limit, b.end ?? limit), two = (v?: number[]) => (v ? v[1] && at >= 598 ? v[1] : v[0] : undefined)
  const size = (p: Person) => { const cm = two(p.cm); return cm ? (cm >= 1000 ? `${num(cm / 100)} m` : `${num(cm)} cm`) : undefined }
  const bounty = (p: Person) => { const all = noticesOf(p, limit).filter((x) => !x.guild), n = all.findLast((x) => x.ch <= at) ?? all.find((x) => !x.dated); return n && `${n.least ? '> ' : ''}${num(n.sum)} ฿` }
  const rows: [string, (p: Person) => string | undefined][] = [
    ...(b.when ? [] : [[t('Prime à ce moment'), bounty], [t('Âge'), (p: Person) => { const n = two(p.age); return n ? t('{n} ans', { n }) : undefined }]] as [string, (p: Person) => string | undefined][]),
    [t('Taille'), size], [t('Fruit du démon'), (p) => p.fruit?.filter(([ch, n]) => ch <= at && n).slice(p.id === 'teach' ? 0 : -1).map(([, n]) => n).join(' · ') || undefined],
    [t('Armes'), (p) => (p.arms && p.arms[0] <= at ? p.arms[1].slice(0, 3).join(' · ') : undefined)],
  ]
  return <table className="tape"><caption className="sr">{t('Les adversaires comparés')}</caption>
    <thead><tr><th scope="col">{nameOf(a, limit)}</th><td /><th scope="col">{nameOf(z, limit)}</th></tr></thead>
    <tbody>{rows.map(([k, f]) => [k, f(a), f(z)]).filter(([, x, y]) => x || y).map(([k, x, y]) => <tr key={k}><td>{x ?? '–'}</td><th scope="row">{k}</th><td>{y ?? '–'}</td></tr>)}</tbody></table>
}

/** Un combat, du premier coup à ses conséquences. */
export function BattlePage({ b, limit, onOpen, onBack, onWho, Go }: { b: Battle; limit: number; onOpen(id: string): void; onBack(): void; onWho(id: string): void; Go(p: { id?: string }): React.ReactNode }) {
  const known = BATTLES.filter((x) => x.ch <= limit).sort((x, y) => x.ch - y.ch), i = known.findIndex((x) => x.id === b.id), prev = known[i - 1], next = known[i + 1]
  const d = datesOf(b, limit), sides = b.faces.map((f) => sideOf(f, limit)), phases = b.phases.filter((x) => x.ch <= limit), after = b.after.filter((x) => x.ch <= limit)
  const img = visible(b.img, limit), say = (x: string) => <Text {...{ limit, onWho }}>{x}</Text>
  const [again, setAgain] = useState(0)
  return <article className="page fight">
    <button className="quiet" onClick={onBack}><Icon name="prev" size={16} />{t('Tous les combats')}</button>
    <header className="splash" key={again} onClick={() => setAgain(again + 1)}>
      {img && <img className="scene" src={file(img.src)} alt="" width="960" height="540" />}
      <Corner people={sides[0]} limit={limit} /><Corner people={sides[1]} limit={limit} /><i aria-hidden="true">VS</i>
    </header>
    <h3 className="huge">{b.title}</h3>
    <p className="meta">{[arcAt(b.ch).name, b.when].filter(Boolean).join(' · ')}</p>
    <ClipPlayer id={b.id} title={b.title} poster={(img ?? phases.map((x) => visible(x.img, limit)).find(Boolean)) && file((img ?? phases.map((x) => visible(x.img, limit)).find(Boolean))!.src)} limit={limit} />
    <dl className="bounds">
      <div><dt>Manga</dt><dd><b>{t('Chapitre {n}', { n: d.ch[0] })}</b><Icon name="play" size={14} /><b>{d.done ? t('Chapitre {n}', { n: d.ch[1] }) : t('En cours')}</b></dd></div>
      <div><dt>Anime</dt><dd>{d.ep ? <><b>{t('Épisode {n}', { n: d.ep[0] })}</b><Icon name="play" size={14} /><b>{d.done && !d.partly ? t('Épisode {n}', { n: d.ep[1] }) : t('À suivre')}</b></> : <b>{d.unaired ? t('Pas encore animé') : t('Épisode non vérifié')}</b>}</dd></div>
    </dl>
    {d.rounds.length > 1 && <ol className="rounds">{d.rounds.map((r) => <li key={r.ch[0]}><b>{r.name}</b><span>{r.ch[1] <= limit ? chapters(r.ch) : t('Depuis le chapitre {n}', { n: r.ch[0] })}</span>{r.ep !== undefined && <span>{r.ep ? (r.ch[1] <= limit ? episodes(r.ep) : t('Dès l’épisode {n}', { n: r.ep[0] })) : t('Pas encore animé')}</span>}</li>)}</ol>}
    <section className="stakes"><h4>{t('Ce qui est en jeu')}</h4><p>{say(b.stakes)}</p><Go id={b.place} /></section>
    {sides[0][0] && sides[1][0] && <Tape b={b} a={sides[0][0]} z={sides[1][0]} limit={limit} />}
    <h4 className="band">{t('Le combat, coup par coup')}</h4>
    <ol className="blows">{phases.map((x) => <li key={x.title} className={visible(x.img, limit) ? 'shown' : ''}>
      <div className="told"><h4>{x.title}</h4><p>{say(x.text)}</p><p className="meta">{t('Chapitre {n}', { n: x.ch })}</p></div><Picture img={x.img} limit={limit} /></li>)}</ol>
    {phases.length < b.phases.length && <p className="hidden-note">{t('La suite de ce combat dépasse ta progression.')}</p>}
    {b.turn && b.turn.ch <= limit && <blockquote className="turn"><h4>{t('Le tournant')}</h4><p>{say(b.turn.text)}</p></blockquote>}
    {(d.over || b.end === undefined) && <section className="verdict" data-win={d.over ? b.win ?? 'none' : 'none'}>
      <strong>{!d.over ? t('En cours') : b.win === undefined ? t('Sans vainqueur') : t('Victoire')}</strong>
      <div>{d.over && b.win !== undefined && <Corner people={sides[b.win]} limit={limit} max={6} />}<p>{say(b.result)}</p></div></section>}
    {after.length > 0 && d.over || b.end === undefined && after.length > 0 ? <section className="after"><h4>{t('Ce que ça change')}</h4><ul>{after.map((x) => <li key={x.text}><p>{say(x.text)}</p><small>{t('Chapitre {n}', { n: x.ch })}</small></li>)}</ul></section> : null}
    <section><h4>{t('Les combattants')}</h4><ul className="cited">{sides.flat().map((p) => <li key={p.id}><button onClick={() => onWho(p.id)}><Face p={p} limit={limit} /><b>{nameOf(p, limit)}</b></button></li>)}</ul></section>
    <nav className="turns" aria-label={t('Batailles')}>{prev && <button onClick={() => onOpen(prev.id)}><Icon name="prev" size={18} /><span><small>{t('Combat précédent')}</small>{prev.title}</span></button>}{next && <button onClick={() => onOpen(next.id)}><span><small>{t('Combat suivant')}</small>{next.title}</span><Icon name="next" size={18} /></button>}</nav>
  </article>
}
