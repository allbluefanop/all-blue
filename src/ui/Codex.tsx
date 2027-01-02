import { useEffect, useRef, useState } from 'react'
import { GROUPS } from '../data/cast.ts'
import { BATTLES } from '../data/battles.ts'
import { PLACE, placeName } from '../data/index.ts'
import { t } from '../i18n/index.ts'
import { BattleList, BattlePage } from './Battles.tsx'
import { Catalogue } from './Catalogue.tsx'
import { Compare } from './Compare.tsx'
import { NewsPage, NotebookPage, NotebookStrip } from './Notebook.tsx'
import { Quiz } from './Quiz.tsx'
import { Cover, Files, History } from './Chronicle.tsx'
import { Icon } from './Icon.tsx'
import { Lookup } from './Lookup.tsx'
import { MusicPage } from './Music.tsx'
import { Share } from './Share.tsx'
import { Errata, ContactPage, CreditsPage, LegalPage, PrivacyPage } from './Site.tsx'
import type { Spot } from './link.ts'
import { FAMILIES, type Tab } from './tabs.ts'

/** Pages où l'on cherche un mot au lieu d'ouvrir une fiche. */
const SHELVES = new Set<Tab>(['fruits', 'weapons', 'words', 'history'])
const fileOf = (s: Spot | null) => (s && s.tab !== 'people' && s.tab !== 'battles' && !SHELVES.has(s.tab) ? s.id ?? null : null)
import { Face, PersonPage, roleOf } from './PersonPage.tsx'
import { PEOPLE, PERSON, groupName, groupOf, matches, nameOf } from './family.ts'

/** Le grand livre : tout ce qui ne tient pas sur une île. */
export function Codex({ limit, spot, onSpot, onClose, onPlace }: { limit: number; /** Page demandée de l'extérieur : lien, recherche, bouton retour. */ spot: Spot | null; onSpot(s: Spot): void; onClose(): void; onPlace(id: string): void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [tab, setTab] = useState<Tab>(spot?.tab ?? 'home')
  /** Fiches ouvertes l'une depuis l'autre : « retour » les remonte. */
  const [trail, setTrail] = useState<string[]>(spot?.tab === 'people' && spot.id ? [spot.id] : [])
  const [group, setGroup] = useState('')
  const who = trail.at(-1), hero = who ? PERSON.get(who) : undefined
  const [file, setFile] = useState<string | null>(fileOf(spot))
  const [fight, setFight] = useState<string | null>(spot?.tab === 'battles' ? spot.id ?? null : null)
  const page = (tab === 'people' ? who : tab === 'battles' ? fight : file) ?? undefined
  useEffect(() => onSpot({ tab, id: page }), [tab, page, onSpot])
  useEffect(() => {
    if (!spot || (spot.tab === tab && spot.id === page)) return
    const id = spot.id
    setTab(spot.tab); setWord(SHELVES.has(spot.tab) ? id ?? '' : '')
    if (spot.tab === 'history' && id) reveal(id)
    setTrail((l) => (spot.tab !== 'people' || !id ? [] : l.at(-2) === id ? l.slice(0, -1) : [id]))
    setFight(spot.tab === 'battles' ? id ?? null : null); setFile(fileOf(spot))
  }, [spot]) // seulement quand l'extérieur demande une page
  /** Mot trouvé par la recherche générale, à montrer dans son catalogue. */
  const [word, setWord] = useState(spot && SHELVES.has(spot.tab) ? spot.id ?? '' : '')
  const reveal = (title: string) => setTimeout(() => [...ref.current!.querySelectorAll('.ages h4')].find((h) => h.textContent === title)?.scrollIntoView({ block: 'center' }), 60)
  const bout = BATTLES.find((b) => b.id === fight && b.ch <= limit)
  const [q, setQ] = useState('')
  const family = FAMILIES.find((f) => f.tabs.some(([id]) => id === tab))
  /** Chaque famille rouvre la dernière page qu'on y a lue. */
  const lastIn = useRef(new Map<string, Tab>())
  if (family) lastIn.current.set(family.name, tab)
  useEffect(() => { ref.current?.showModal() }, [])
  useEffect(() => { ref.current?.scrollTo(0, 0) }, [tab, who, file, fight])
  useEffect(() => { const row = ref.current?.querySelector('.tabs'), on = row?.querySelector<HTMLElement>('[aria-selected="true"]'); if (row && on) row.scrollLeft = on.offsetLeft - row.clientWidth / 2 + on.clientWidth / 2 }, [tab])

  const Go = ({ id }: { id?: string }) => { const p = id && PLACE.get(id); return p && p.ch <= limit ? <button className="go-place" onClick={() => onPlace(p.id)}><Icon name="globe" size={18} />{placeName(p, limit)}</button> : null }
  const seen = <T extends { ch: number }>(l: readonly T[]) => l.filter((x) => x.ch <= limit)
  const visit = (id: string) => { setTab('people'); setTrail((l) => [...(tab === 'people' ? l : []), id]) }
  const back = () => setTrail((l) => l.slice(0, -1))
  const turn = (id: Tab) => { setTab(id); setTrail([]); setFile(null); setFight(null); setWord('') }
  const fightAt = (id: string) => { turn('battles'); setFight(id) }
  const go = (to: Tab, id?: string) => {
    if (to === 'people' && id) return visit(id)
    turn(to)
    if (!id) return
    if (to === 'battles') setFight(id)
    else if (to === 'history') reveal(id)
    else if (to === 'fruits' || to === 'weapons' || to === 'words') setWord(id)
    else setFile(id)
  }
  const known = seen(PEOPLE), found = known.filter((p) => (!group || groupOf(p, limit) === group) && (!q || matches(p, q, limit)))
  const sections = Object.keys(GROUPS).map((g) => [g, found.filter((p) => groupOf(p, limit) === g).sort((a, b) => +!!b.sheet - +!!a.sheet || +!!b.img - +!!a.img)] as const).filter(([, l]) => l.length)

  return (
    <dialog ref={ref} className="codex" aria-label={t('Grand livre')} onCancel={(e) => { e.preventDefault(); if (hero && tab === 'people') back(); else if (file && tab !== 'people' && tab !== 'battles') setFile(null); else if (fight && tab === 'battles') setFight(null); else onClose() }}>
      <header>
        <h2><button onClick={() => turn('home')} aria-current={tab === 'home'} title={t('Accueil du grand livre')}><Icon name="book" size={30} />{t('Grand livre')}</button></h2>
        <Share />
        <button className="icon" onClick={onClose} aria-label={t('Fermer')}><Icon name="close" /></button>
        <nav className="families" aria-label={t('Grand livre')}>{FAMILIES.map((f) => <button key={f.name} aria-current={f === family || undefined} onClick={() => turn(lastIn.current.get(f.name) ?? f.tabs[0][0])}>{f.name}</button>)}</nav>
        {family && <div className="tabs" role="tablist" aria-label={family.name}>{family.tabs.map(([id, name]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => turn(id)}>{name}</button>)}</div>}
      </header>

      {tab === 'home' && <Errata onTab={turn} />}
      {tab === 'home' && <Lookup {...{ limit, onPlace }} onGo={go}><NotebookStrip limit={limit} onTab={turn} /><Cover limit={limit} people={known.length} battles={seen(BATTLES).length} onOpen={turn} /></Lookup>}
      {tab === 'history' && <History {...{ limit, Go }} onWho={visit} />}
      {(tab === 'story' || tab === 'crews' || tab === 'dossiers' || tab === 'peoples') && <Files key={tab} kind={tab} {...{ limit, Go }} onWho={visit} onFight={fightAt} open={file} onOpen={setFile} />}
      {(tab === 'fruits' || tab === 'weapons' || tab === 'words') && <Catalogue key={tab + word} shelf={tab} limit={limit} start={word} onWho={visit} />}

      {tab === 'people' && !hero && <div className="page">
        <div className="finder">
          <input className="find" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Chercher un personnage')} aria-label={t('Chercher un personnage')} />
          <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label={t('Groupe')}><option value="">{t('Tous les groupes')}</option>{Object.keys(GROUPS).filter((g) => known.some((p) => groupOf(p, limit) === g)).map((g) => <option key={g} value={g}>{groupName(g)}</option>)}</select>
          <button className="go-place" onClick={() => visit(known[Math.floor(Math.random() * known.length)].id)}>{t('Au hasard')}</button>
          <span>{t('{n} personnages connus à ce stade', { n: known.length })}</span>
        </div>
        {sections.map(([g, list]) => <section key={g} className="group"><h3>{groupName(g)}<small>{list.length}</small></h3>
          <ul className="cast">{list.map((p) => <li key={p.id}><button onClick={() => visit(p.id)}><Face p={p} limit={limit} /><b>{nameOf(p, limit)}</b>{(p.sheet || p.film) && <small>{roleOf(p, limit)}</small>}</button></li>)}</ul></section>)}
        {!found.length && <p>{t('Personne de ce nom dans ce que tu as déjà vu.')}</p>}
      </div>}
      {tab === 'people' && hero && <PersonPage key={hero.id} p={hero} {...{ limit, Go }} back={trail.length > 1 ? nameOf(PERSON.get(trail.at(-2)!)!, limit) : t('Tous les personnages')} onBack={back} onWho={visit} onDossier={(id) => { setFile(id); setTrail([]); setTab('dossiers') }} onFight={fightAt} onCompare={(id) => { turn('compare'); setFile(`${id}+`) }} />}
      {tab === 'compare' && <Compare limit={limit} open={file} onOpen={setFile} onWho={visit} onFight={fightAt} />}
      {tab === 'notebook' && <NotebookPage {...{ limit, onPlace }} onGo={go} onTab={turn} />}
      {tab === 'quiz' && <Quiz {...{ limit, onPlace }} onGo={go} />}
      {tab === 'news' && <NewsPage {...{ limit, onPlace }} onGo={go} onTab={turn} />}

      {tab === 'contact' && <ContactPage onTab={turn} />}
      {tab === 'legal' && <LegalPage onTab={turn} />}
      {tab === 'privacy' && <PrivacyPage />}
      {tab === 'credits' && <CreditsPage />}
      {tab === 'music' && <MusicPage limit={limit} />}
      {tab === 'battles' && !bout && <BattleList limit={limit} onOpen={setFight} />}
      {tab === 'battles' && bout && <BattlePage key={bout.id} b={bout} {...{ limit, Go }} onOpen={setFight} onBack={() => setFight(null)} onWho={visit} />}
      {family && !family.tabs.some(([id]) => id === 'contact') && <Errata onTab={turn} />}
    </dialog>
  )
}
