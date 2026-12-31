import { DOSSIERS, type Dossier } from '../data/dossiers.ts'
import { FACTIONS, type Crowd } from '../data/factions.ts'
import { PEOPLES } from '../data/peoples.ts'
import { SAGA } from '../data/saga.ts'
import { BATTLES } from '../data/battles.ts'
import { ERAS, HISTORY, type Age } from '../data/history.ts'
import { creditOf, type PlaceImage } from '../data/images.ts'
import { t } from '../i18n/index.ts'
import { ARCS, episodeToChapter } from '../data/arcs.ts'
import { THEMES } from '../data/music.ts'
import { clipOf } from '../music.ts'
import { ClipPlayer, hasClip } from './ClipPlayer.tsx'
import { items } from './Catalogue.tsx'
import { FAMILIES, type Tab } from './tabs.ts'
import { Icon } from './Icon.tsx'
import { Face, Text } from './PersonPage.tsx'
import { PEOPLE, PERSON, groupOf, linkify, nameOf, type Person } from './family.ts'

const file = (src: string) => `${import.meta.env.BASE_URL}images/${src}`
/** Une image peut montrer plus tard que son texte : elle attend alors son propre chapitre. */
export const visible = (i: PlaceImage | undefined, limit: number) => (i && (i.ch ?? 0) <= limit ? i : undefined)
const seen = <T extends { ch: number }>(l: readonly T[] | undefined, limit: number) => (l ?? []).filter((x) => x.ch <= limit)

interface Links { limit: number; onWho(id: string): void }
export const Picture = ({ img, limit }: { img?: PlaceImage; limit: number }) => visible(img, limit)
  ? <figure className="plate"><img src={file(img!.src)} alt={img!.alt} loading="lazy" width="960" height="540" /><figcaption>{img!.alt}<small>{creditOf(img!)}</small></figcaption></figure> : null

/** Portraits des personnes citées dans des textes. */
function Cited({ texts, limit, onWho }: Links & { texts: string[] }) {
  const ids = [...new Set(texts.flatMap((x) => linkify(x, limit)).flatMap((x) => (typeof x === 'string' ? [] : [x.id])))].filter((id) => PERSON.get(id)!.img).slice(0, 8)
  return ids.length ? <ul className="cited">{ids.map((id) => { const p = PERSON.get(id)!; return <li key={id}><button onClick={() => onWho(id)}><Face p={p} limit={limit} /><b>{nameOf(p, limit)}</b></button></li> })}</ul> : null
}

/** Frise du monde, époque par époque. */
export function History({ limit, onWho, Go }: Links & { Go(p: { id?: string }): React.ReactNode }) {
  const known = seen(HISTORY, limit), eras = (Object.keys(ERAS) as Age['era'][]).map((e) => [e, known.filter((h) => h.era === e)] as const).filter(([, l]) => l.length)
  return <div className="page">
    <h3 className="huge">{t('Histoire du monde')}</h3>
    <p className="lead">{t("L'histoire du monde telle que tu la connais à ce stade. De nouvelles dates apparaissent à mesure que tu avances.")}</p>
    {!known.length && <p>{t("L'histoire commence à peine.")}</p>}
    {eras.length > 1 && <nav className="eras" aria-label={t('Époques')}>{eras.map(([e, l]) => <button key={e} onClick={() => document.getElementById(`era-${e}`)?.scrollIntoView({ behavior: 'smooth' })}>{ERAS[e]}<small>{l.length}</small></button>)}</nav>}
    {eras.map(([e, l]) => <section key={e} id={`era-${e}`} className="era"><h3>{ERAS[e]}</h3>
      <ol className="ages">{l.map((h) => { const more = seen(h.more, limit); return <li key={h.title} className={visible(h.img, limit) ? 'shown' : ''}>
        <Picture img={h.img} limit={limit} />
        <div className="told"><p className="when">{h.when}</p><h4>{h.title}</h4><p><Text {...{ limit, onWho }}>{h.text}</Text></p>
          {more.map((x) => <p key={x.text} className="detail"><Text {...{ limit, onWho }}>{x.text}</Text></p>)}
          <Cited texts={[h.text, ...more.map((x) => x.text)]} {...{ limit, onWho }} />
          <p className="meta">{t('Révélé vers le chapitre {n}', { n: h.ch })}</p><Go id={h.place} /></div>
      </li> })}</ol></section>)}
  </div>
}

/** Les quatre étagères de pages longues. */
export const SHELVES = {
  story: { list: SAGA as Dossier[], title: t('Le récit, arc par arc'), lead: t("L'aventure de Luffy racontée étape par étape, dans l'ordre. Les arcs que tu n'as pas atteints n'apparaissent pas."), all: t('Tous les arcs'), next: (title: string) => t('Arc suivant : {title}', { title }), rest: t('La suite de cet arc dépasse ta progression.') },
  crews: { list: FACTIONS as Dossier[], title: t('Équipages et clans'), lead: t("Qui les mène, ce qu'ils cherchent, comment ils sont nés et comment certains ont fini."), all: t('Tous les équipages'), next: (title: string) => t('Équipage suivant : {title}', { title }), rest: t('La suite de cette page dépasse ta progression.') },
  peoples: { list: PEOPLES as Dossier[], title: t('Peuples'), lead: t("Les humains sont les plus nombreux, mais ils ne sont pas seuls. Beaucoup d'autres peuples ont été chassés, vendus ou oubliés."), all: t('Tous les peuples'), next: (title: string) => t('Peuple suivant : {title}', { title }), rest: t('La suite de cette page dépasse ta progression.') },
  dossiers: { list: DOSSIERS, title: t('Dossiers'), lead: t('Les grands sujets du monde, expliqués pas à pas. Un dossier se complète quand tu avances.'), all: t('Tous les dossiers'), next: (title: string) => t('Dossier suivant : {title}', { title }), rest: t('La suite de ce dossier dépasse ta progression.') },
}

const People = ({ list, limit, onWho }: Links & { list: Person[] }) => list.length ? <ul className="cited">{list.map((p) => <li key={p.id}><button onClick={() => onWho(p.id)}><Face p={p} limit={limit} /><b>{nameOf(p, limit)}</b></button></li>)}</ul> : null

/** Une étagère de pages (récit, équipages, peuples ou dossiers), puis la page ouverte. */
export function Files({ kind, limit, onWho, onFight, open, onOpen, Go }: Links & { kind: keyof typeof SHELVES; open: string | null; onOpen(id: string | null): void; onFight(id: string): void; Go(p: { id?: string }): React.ReactNode }) {
  const shelf = SHELVES[kind], files = seen(shelf.list, limit), at = files.findIndex((d) => d.id === open), d = files[at]
  if (!d) return <div className="page">
    <h3 className="huge">{shelf.title}</h3>
    <p className="lead">{shelf.lead}</p>
    <ul className="shelf">{files.map((x) => <li key={x.id}><FileCard d={x} limit={limit} onClick={() => onOpen(x.id)} /></li>)}</ul>
  </div>
  const nation = kind === 'dossiers' ? undefined : (d as Crowd), arc = kind === 'story' ? ARCS.find((a) => a.id === d.id) : undefined
  const folk = (nation?.folk ?? []).map((id) => PERSON.get(id)!).filter((p) => Math.max(p.ch, nation!.since?.[p.id] ?? 0) <= limit)
  const facts = arc ? [[t('Saga'), arc.saga], [t('Dans le manga'), t('Chapitres {a} à {b}', { a: arc.ch[0], b: Math.min(arc.ch[1], limit) })], [t("Dans l'anime"), t('Épisodes {a} à {b}', { a: arc.ep[0], b: arc.ep[1] })]]
    : [...new Map(seen(nation?.facts, limit).map((x) => [x.k, x.v]))] // un repère plus récent remplace l'ancien
  const others = nation?.group ? PEOPLE.filter((p) => p.ch <= limit && groupOf(p, limit) === nation.group && !folk.includes(p)) : []
  const fights = arc ? BATTLES.filter((b) => b.ch >= arc.ch[0] && b.ch <= Math.min(arc.ch[1], limit)) : []
  const parts = seen(d.parts, limit), next = files[(at + 1) % files.length]
  return <article className="page file">
    <button className="quiet" onClick={() => onOpen(null)}><Icon name="prev" size={16} />{shelf.all}</button>
    <header className={visible(d.img, limit) ? 'banner' : 'banner bare'}>{visible(d.img, limit) && <img src={file(d.img!.src)} alt={d.img!.alt} width="960" height="540" />}<div><h3 className="huge">{d.title}</h3><p>{d.intro}</p></div></header>
    {nation && <div className="nation"><dl className="marks">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><Go id={nation.place} /><People list={folk} {...{ limit, onWho }} /></div>}
    <ol className="parts">{parts.map((x) => <li key={x.title} className={visible(x.img, limit) ? 'shown' : ''}>
      <Picture img={x.img} limit={limit} />
      <div className="told"><h4>{x.title}</h4><p><Text {...{ limit, onWho }}>{x.text}</Text></p><Cited texts={[x.text]} {...{ limit, onWho }} /><p className="meta">{t('Chapitre {n}', { n: x.ch })}</p></div>
    </li>)}</ol>
    {parts.length < d.parts.length && <p className="hidden-note">{shelf.rest}</p>}
    {fights.length > 0 && <section className="mates"><h4>{t('Les combats de cet arc')}</h4><ul className="gos">{fights.map((b) => <li key={b.id}><button className="go-place" onClick={() => onFight(b.id)}>{b.title}</button></li>)}</ul></section>}
    {fights.some((b) => hasClip(b.id, limit)) && <section className="mates"><h4>{t('En vidéo')}</h4><ul className="reels">{fights.filter((b) => hasClip(b.id, limit)).map((b) => <li key={b.id}><b>{b.title}</b><ClipPlayer id={b.id} title={b.title} poster={visible(b.img, limit) && file(b.img!.src)} limit={limit} /></li>)}</ul></section>}
    {others.length > 0 && <section className="mates"><h4>{t('Tous ses membres connus')}</h4><People list={others} {...{ limit, onWho }} /></section>}
    {next.id !== d.id && <button className="primary" onClick={() => onOpen(next.id)}><Icon name="book" />{shelf.next(next.title)}</button>}
  </article>
}

function FileCard({ d, limit, onClick }: { d: Dossier; limit: number; onClick(): void }) {
  const [n, all] = [seen(d.parts, limit).length, d.parts.length], img = visible(d.img, limit) ?? d.parts.filter((x) => x.ch <= limit).map((x) => visible(x.img, limit)).find(Boolean)
  return <button onClick={onClick}>{img ? <img src={file(img.src)} alt="" loading="lazy" width="960" height="540" /> : <span className="no-face" aria-hidden="true"><Icon name="book" size={44} /></span>}
    <b>{d.title}</b><small>{n < all ? t('{n} parties sur {all}', { n, all }) : t('{n} parties', { n })}</small></button>
}

/** Accueil du grand livre : une entrée illustrée par section, avec la dernière image que le visiteur a le droit de voir. */
export function Cover({ limit, people, battles, onOpen }: { limit: number; people: number; battles: number; onOpen(tab: Tab): void }) {
  const ages = seen(HISTORY, limit)
  const latest = (l: { ch: number; img?: PlaceImage }[]) => l.filter((x) => visible(x.img, limit)).sort((a, b) => Math.max(b.ch, b.img!.ch ?? 0) - Math.max(a.ch, a.img!.ch ?? 0)).map((x) => x.img!)
  const used = new Set<string>(), pick = (l: PlaceImage[]) => { const i = l.find((x) => !used.has(x.src)); used.add(i?.src ?? ''); return i }
  const about = (id: string) => pick(latest(DOSSIERS.find((d) => d.id === id)!.parts))
  const cards: [Tab, string, string, PlaceImage | undefined][] = [
    ['story', t('Récit'), t('{n} arcs racontés étape par étape', { n: seen(SAGA, limit).length }), pick(latest(SAGA))],
    ['history', t('Histoire du monde'), t('{n} dates connues, dans l’ordre', { n: ages.length }), pick(latest(ages))],
    ['people', t('Personnages'), t('{n} fiches reliées entre elles', { n: people }), undefined],
    ['crews', t('Équipages'), t('{n} équipages, leur but et leurs membres', { n: seen(FACTIONS, limit).length }), pick(latest(FACTIONS))],
    ['battles', t('Batailles'), t('{n} combats qui ont compté', { n: battles }), pick(latest(ages.filter((x) => ['luffy', 'now'].includes(x.era) && x.ch <= 1050)))],
    ['peoples', t('Peuples'), t('{n} peuples, leurs coutumes et leur sort', { n: seen(PEOPLES, limit).length }), pick(latest(PEOPLES))],
    ['compare', t('Comparer'), t('Deux personnages face à face'), undefined],
    ['dossiers', t('Dossiers'), t('{n} sujets expliqués', { n: seen(DOSSIERS, limit).length }), pick(latest(DOSSIERS))],
    ['fruits', t('Fruits du démon'), t('{n} pouvoirs et leurs porteurs', { n: items('fruits', limit).length }), about('fruits')],
    ['weapons', t('Armes'), t('{n} armes qui portent un nom', { n: items('weapons', limit).length }), about('lames')],
    ['words', t('Lexique'), t('{n} mots expliqués simplement', { n: items('words', limit).length }), about('naviguer')],
    ['music', t('Musiques'), t("Génériques et musiques de l'anime, à écouter"), undefined],
  ]
  return <>
    <p className="lead">{t('Tout ce que tu sais du monde à ce stade. Le livre se remplit avec ta lecture et ne dévoile jamais la suite.')}</p>
    {FAMILIES.filter((f) => cards.some(([id]) => f.tabs.some(([x]) => x === id))).map((f) => <section key={f.name} className="family"><h3>{f.name}</h3><ul className="doors">{cards.filter(([id]) => f.tabs.some(([x]) => x === id)).map(([id, name, note, i]) => <li key={id}><button onClick={() => onOpen(id)}>
      {id === 'people' ? <span className="crowd">{['luffy', 'zoro', 'nami', 'usopp', 'sanji', 'chopper', 'robin', 'franky', 'brook', 'jinbe'].map((x) => PERSON.get(x)!).filter((p) => p.ch <= limit).slice(0, 6).map((p) => <Face key={p.id} p={p} limit={limit} />)}</span>
        : id === 'music' ? <span className="crowd discs">{THEMES.filter((x) => x.id && episodeToChapter(x.ep[0]) <= limit).slice(-6).map((x) => <img key={x.id} src={clipOf(x.id)!.art} alt="" width="300" height="300" />)}</span>
        : i ? <img src={file(i.src)} alt="" width="960" height="540" /> : <span className="no-face"><Icon name={id === 'compare' ? 'versus' : 'book'} size={64} /></span>}
      <span><b>{name}</b><small>{note}</small></span></button></li>)}</ul></section>)}
  </>
}
