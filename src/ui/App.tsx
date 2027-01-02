import { useCallback, useEffect, useRef, useState } from 'react'
import { t } from '../i18n/index.ts'
import { setMood, setSound, setVolumes } from '../sound.ts'
import { playMusic, setMusicVolume, stopMusic, wakeMusic } from '../music.ts'
import { THEME_SONG, tracksFor } from '../data/music.ts'
import { CREWS, PLACE } from '../data/index.ts'
import { Globe, type Layers, type Phase } from '../globe/Globe.ts'
import { AmbiencePanel, loadAmbience, saveAmbience, type Ambience } from './AmbiencePanel.tsx'
import { BountyWall } from './BountyWall.tsx'
import { CrewPanel } from './CrewPanel.tsx'
import { Codex } from './Codex.tsx'
import { Logbook } from './Logbook.tsx'
import { Narrator } from './Narrator.tsx'
import { pagesOf, readingTime, type Mode } from './story.ts'
import { Intro, introDue, introSeen } from './Intro.tsx'
import { Boarding } from './Boarding.tsx'
import { Icon, type IconName } from './Icon.tsx'
import { LayerPanel } from './LayerPanel.tsx'
import { Logo } from './Logo.tsx'
import { PlaceSheet } from './PlaceSheet.tsx'
import { ProgressDialog } from './ProgressDialog.tsx'
import { Search } from './Search.tsx'
import { Tongue } from './Tongue.tsx'
import { Locked } from './Locked.tsx'
import { entry, parse, remember, write, type Route, type Spot } from './link.ts'
import type { Tab } from './tabs.ts'
import { FeatToast } from './Notebook.tsx'
import { note, noteAdvance } from '../notebook.ts'
import { knownSteps } from '../globe/timeline.ts'
import { Timeline } from './Timeline.tsx'
import { Scattered } from './Scattered.tsx'
import { SPLIT, straysAt } from '../data/scatter.ts'
import { countVisit } from '../visits.ts'
import { labelOf, limitOf, loadProgress, saveProgress, type Progress } from './progress.ts'

type Menu = 'crews' | 'bounties' | 'codex' | 'layers' | 'ambience' | null
const MENU: [Exclude<Menu, 'ambience' | null>, IconName, string][] = [['crews', 'crew', t('Équipages')], ['bounties', 'poster', t('Primes')], ['codex', 'book', t('Grand livre')], ['layers', 'layers', t('Calques')]]
/** Même limite que dans `style.css` : un téléphone couché garde la disposition large. */
const isPhone = () => innerWidth < 600 || (innerWidth < 760 && innerHeight > 500)
const MODE = 'op-globe-recit'
const savedMode = (): Mode => { try { return localStorage.getItem(MODE) === 'short' ? 'short' : 'full' } catch { return 'full' } }

export function App() {
  const [progress, setProgress] = useState<Progress | null>(loadProgress)
  const [asking, setAsking] = useState(progress === null)
  const limit = progress ? limitOf(progress) : 1
  const [view, setView] = useState(limit)
  const [crews, setCrews] = useState<ReadonlySet<string>>(() => new Set(['mugiwara']))
  const [layers, setLayers] = useState<Layers>({ horsSerie: false, poneglyphs: false, territories: false, marine: false })
  const [selected, setSelected] = useState<string | null>(null)
  const [menu, setMenu] = useState<Menu>(null)
  const [playing, setPlaying] = useState(false)
  const [follow, setFollow] = useState('mugiwara')
  const [phase, setPhase] = useState<Phase | null>(null)
  const [speed, setSpeed] = useState(1)
  const [mode, setMode] = useState<Mode>(savedMode)
  const [page, setPage] = useState(0)
  const [log, setLog] = useState<string | null>(null)
  const [ambience, setAmbience] = useState(loadAmbience)
  const { sound } = ambience
  /** Page ouverte dans le grand livre, et adresse reçue qui attend d'être affichée. */
  const [spot, setSpot] = useState<Spot | null>(null)
  const [want, setWant] = useState<{ to: Route } | null>(() => ({ to: parse(location.hash) }))
  const [opening, setOpening] = useState(introDue)
  /** Part des îles prêtes ; `entered` dit pour quelle progression le visiteur est déjà entré. */
  const [load, setLoad] = useState(0)
  const [entered, setEntered] = useState(0)
  const boarding = !!progress && !opening && !asking && limit > entered
  const [failed, setFailed] = useState(false)
  const modeRef = useRef(mode)
  modeRef.current = mode
  /** Voyage regardé jusqu'à la dernière escale : il entre dans le carnet. */
  const ended = useRef(() => {})
  ended.current = () => { if (knownSteps(CREWS.find((c) => c.id === follow)!, limit).length > 1) note('trips', follow) }
  const host = useRef<HTMLDivElement>(null)
  const globe = useRef<Globe | null>(null)

  const select = useCallback((id: string) => {
    setPlaying(false)
    setSelected(id)
    if (isPhone()) setMenu(null)
    globe.current?.focusPlace(id)
  }, [])

  useEffect(() => {
    try {
      const g = new Globe(host.current!, { onSelect: select, onView: setView, onPhase: (p) => { setPage(0); setPhase(p) }, onPlayEnd: () => { setPlaying(false); ended.current() }, onLoad: setLoad })
      g.camera.onGesture = () => (modeRef.current === 'full' ? g.look() : setPlaying(false))
      globe.current = g
      setFailed(false)
      if (import.meta.env.DEV) Object.assign(window, { globe: g })
      return () => { g.dispose(); globe.current = null }
    } catch (e) {
      console.error(e)
      setFailed(true)
      setOpening(false) // sans globe, l'intro n'a plus de décor
    }
  }, [select])

  const crew = CREWS.find((c) => c.id === follow)!
  const pages = phase ? pagesOf(crew, phase, limit, mode) : []
  const manual = mode === 'full' && !!phase && !phase.sailing
  // Les deux ans de séparation : le temps de voir où chacun est parti
  const apart = !!phase && !phase.sailing && follow === 'mugiwara' && phase.step.place === 'rusukaina'
  /** Une vue d'ensemble : le globe glisse à droite du récit, pour que tout le monde se voie. */
  const broad = apart || (!!phase?.sailing && !!phase.step.by?.air)
  const hold = manual ? Infinity : Math.max(pages[0] ? readingTime(pages[0][1]) : 0, apart ? 15 : 0)
  const strays = crews.has('mugiwara') && !(playing && follow !== 'mugiwara') ? straysAt(view, limit) : []
  const read = manual && pages.length > 1 ? page / (pages.length - 1) : 0
  useEffect(() => { globe.current?.set({ limit, view, crews, layers, hour: ambience.hour, quality: ambience.quality, covered: menu === 'codex', waiting: opening || asking || boarding, selected, playing: playing && !log, follow, speed: mode === 'full' ? 1 : speed, hold, read }) }, [limit, view, crews, layers, ambience.hour, ambience.quality, menu, selected, playing, follow, speed, hold, read, mode, log, opening, asking, boarding])
  useEffect(() => { setVolumes(ambience.volumes); setMusicVolume(ambience.volumes.music) }, [ambience.volumes])
  // Musique du voyage : elle change avec l'étape, sans rien annoncer de plus tardif que le récit
  const scored = playing && !!phase && ambience.music, step = phase?.step, sailing = !!phase?.sailing
  useEffect(() => {
    if (!scored || !step) return
    const list = tracksFor(follow, step.place, PLACE.get(step.place)!.biome, sailing, Math.min(limit, sailing ? step.ch : step.until ?? step.ch)).map((x) => x.id)
    const from = Math.floor(Math.random() * list.length)
    playMusic([...list.slice(from), ...list.slice(0, from)])
  }, [scored, step, sailing, follow, limit])
  useEffect(() => { if (scored) return stopMusic }, [scored])
  useEffect(() => {
    if (!sound) return
    // Allumé d'office, mais un navigateur ne laisse jouer du son qu'après un premier geste
    const events = ['pointerup', 'click', 'keydown'], stop = () => events.forEach((e) => removeEventListener(e, wake, true))
    const wake = () => { setSound(true); if (navigator.userActivation?.hasBeenActive !== false) stop() }
    events.forEach((e) => addEventListener(e, wake, true))
    return stop
  }, [sound])
  useEffect(() => {
    if (!sound) return
    const id = setInterval(() => { if (globe.current) setMood(globe.current.mood()) }, 250)
    return () => clearInterval(id)
  }, [sound])

  useEffect(() => {
    const place = () => {
      const phone = isPhone()
      if (opening) return globe.current?.camera.setInset(0, 0)
      if (asking && !progress) return globe.current?.camera.setInset(phone ? 0 : -innerWidth * 0.42, phone ? innerHeight * 0.5 : 0) // accueil : le globe laisse la place au titre
      // Fiche ou carte d'escale : le sujet se décale dans la partie libre de l'écran
      globe.current?.camera.setInset(selected && !phone ? Math.min(440, innerWidth * 0.5) : broad && !phone ? -innerWidth * 0.2 : 0, selected && phone ? innerHeight * 0.5 : playing ? innerHeight * (phone && mode === 'full' ? 0.42 : 0.3) : 0)
    }
    place()
    addEventListener('resize', place)
    return () => removeEventListener('resize', place)
  }, [selected, asking, progress, playing, mode, opening, broad])

  const done = (p: Progress | null) => {
    setAsking(false)
    if (!p) return
    if (progress && limitOf(p) > limit) noteAdvance(limit)
    saveProgress(p)
    setProgress(p)
    const l = limitOf(p)
    setView(l)
    setPlaying(false)
    if (selected && PLACE.get(selected)!.ch > l) setSelected(null)
    const known = (id: string) => CREWS.find((c) => c.id === id)!.ch <= l
    setCrews((c) => new Set([...c].filter(known)))
    if (!known(follow)) setFollow('mugiwara')
    if (!progress) { // premier départ : on plonge vers la dernière escale connue de Luffy
      const last = CREWS[0].steps.findLast((x) => x.ch <= l)!
      const at = PLACE.get(last.place)!
      globe.current?.camera.flyTo(at.lon, at.lat - 1, 7)
    }
  }
  const voyage = (crew: string, restart = false) => {
    setSelected(null)
    setMenu(null)
    setCrews((c) => new Set(c).add(crew))
    setFollow(crew)
    if (restart) globe.current?.restart()
    if (ambience.music) wakeMusic()
    setPlaying(true)
  }
  // L'intro rase les vagues de Loguetown, prend de la hauteur, puis montre le monde entier
  const shoot = useCallback((n: number) => {
    const cam = globe.current?.camera, at = PLACE.get('loguetown')!
    if (n >= 2) cam?.home(); else cam?.flyTo(at.lon + 9 - n * 5, at.lat + 2, n ? 7 : 4)
  }, [])
  const place = selected ? PLACE.get(selected) : undefined
  const openBook = (tab: Tab) => { setPlaying(false); setSpot({ tab }); setMenu('codex') }

  // L'adresse suit la page ouverte : elle se partage, et le bouton retour du navigateur fonctionne
  const ready = !!progress && !opening && !asking && !boarding
  // La musique de l'intro accompagne le visiteur jusqu'au globe, puis s'efface
  const theme = useRef(false)
  useEffect(() => { if (ready && theme.current) { theme.current = false; stopMusic() } }, [ready])
  useEffect(() => { if (ready) introSeen() }, [ready])
  const arrived = useRef(false)
  const locked = ready && !!want && (entry(want.to)?.ch ?? 0) > limit
  useEffect(() => {
    const read = () => setWant({ to: parse(location.hash) })
    addEventListener('popstate', read)
    return () => removeEventListener('popstate', read)
  }, [])
  useEffect(() => {
    if (!ready || !want || locked) return
    const to = want.to
    arrived.current = true
    setWant(null)
    if (to && 'place' in to) {
      setMenu(null); setSpot(null)
      if (PLACE.get(to.place)!.horsSerie) setLayers((l) => ({ ...l, horsSerie: true }))
      select(to.place)
    } else {
      setSelected(null); setPlaying(false)
      setSpot(to ? to.book : null); setMenu(to ? 'codex' : null)
    }
  }, [ready, want, locked, select])
  const here: Route = menu === 'codex' ? { book: spot ?? { tab: 'home' } } : selected ? { place: selected } : null, hash = write(here)
  useEffect(() => {
    if (!ready || want) return
    remember(here)
    // Une adresse reçue puis corrigée est remplacée, sinon « retour » y retomberait sans fin
    if (location.hash !== hash) history[arrived.current ? 'replaceState' : 'pushState'](null, '', hash || location.pathname + location.search)
    arrived.current = false
    const title = entry(here)?.title(limit)
    document.title = title ? `${title} · ALL BLUE` : t('ALL BLUE : la carte du monde de One Piece en 3D')
  }, [ready, want, hash, limit])

  // Le compteur de visites ne reçoit que l'adresse de la page ouverte
  useEffect(() => { if (ready && !want && hash) countVisit(`/${hash.slice(1)}`) }, [ready, want, hash])
  // Le carnet retient les pages réellement ouvertes, et les escales atteintes en voyage
  const landed = phase && !phase.sailing ? phase.step.place : undefined
  useEffect(() => { if (ready && !want && hash) { if (selected) note('places', selected); else if (spot?.id && spot.tab !== 'compare') note('pages', `${spot.tab}/${spot.id}`) } }, [ready, want, hash])
  useEffect(() => { if (landed) note('places', landed) }, [landed])

  const changeMode = (m: Mode) => { setPage(0); setMode(m); try { localStorage.setItem(MODE, m) } catch { /* navigation privée */ } }
  const changeAmbience = (a: Ambience) => { if (a.sound !== sound) setSound(a.sound); setAmbience(a); saveAmbience(a) }

  return (
    <main className={[place && 'has-sheet', playing && 'sailing', playing && mode === 'full' && 'telling', (opening || (asking && !progress)) && 'at-door'].filter(Boolean).join(' ')}>
      <div className="globe" ref={host} tabIndex={0} role="application" aria-label={t('Globe de One Piece. Flèches pour tourner, plus et moins pour zoomer. La recherche liste tous les lieux.')} />
      {failed && <p className="failed">{t('Le globe a besoin de WebGL, qui semble désactivé dans ce navigateur. La recherche et les fiches restent utilisables.')}</p>}

      <div className="top">
        <Logo />
        <Search limit={limit} horsSerie={layers.horsSerie} onPick={select} onBook={(tab, id) => { setPlaying(false); setSpot({ tab, id }); setMenu('codex') }} />
        <Tongue />
        <button className="mine" onClick={() => { setPlaying(false); setAsking(true) }} title={t('Changer ma progression')}><Icon name="eye" /><span><small>{t('Ma progression')}</small>{progress ? labelOf(progress) : t('À choisir')}</span></button>
      </div>

      <nav className="menu" aria-label={t('Menu')}>
        {MENU.map(([id, icon, name]) => <button key={id} aria-expanded={menu === id} onClick={() => { setPlaying(false); if (isPhone()) setSelected(null); setMenu(menu === id ? null : id) }}><Icon name={icon} size={26} /><span>{name}</span></button>)}
      </nav>

      {menu === 'crews' && <CrewPanel {...{ limit, crews }} onCrews={setCrews} onVoyage={(id) => voyage(id, true)} onLog={setLog} onApart={() => { setMenu(null); setSelected(null); setPlaying(false); setCrews((c) => new Set(c).add('mugiwara')); setView(Math.min(limit, SPLIT.to - 1)); globe.current?.overview() }} onClose={() => setMenu(null)} />}
      {menu === 'layers' && <LayerPanel limit={limit} onPlace={(id) => { setMenu(null); select(id) }} layers={layers} onLayers={setLayers} onTab={openBook} onClose={() => setMenu(null)} />}
      {menu === 'ambience' && <AmbiencePanel value={ambience} onChange={changeAmbience} onClose={() => setMenu(null)} progress={progress ? labelOf(progress) : t('À choisir')} onProgress={() => setAsking(true)} onTab={openBook} onIntro={() => { setMenu(null); setSelected(null); setOpening(true) }} />}
      {menu === 'bounties' && <BountyWall limit={limit} onClose={() => setMenu(null)} onVoyage={(id) => voyage(id, true)} onWho={(id) => { setSpot({ tab: 'people', id }); setMenu('codex') }} />}

      {menu === 'codex' && <Codex limit={limit} spot={spot} onSpot={setSpot} onClose={() => { setMenu(null); setSpot(null) }} onPlace={(id) => { setMenu(null); setSpot(null); select(id) }} />}
      {log && <Logbook crew={CREWS.find((c) => c.id === log)!} limit={playing ? Math.min(limit, Math.max(view, phase?.step.reveal ? limit : 0)) : limit} onClose={() => setLog(null)} />}

      <div className="zoom">
        <button onClick={() => { if (isPhone()) setSelected(null); setMenu(menu === 'ambience' ? null : 'ambience') }} aria-expanded={menu === 'ambience'} aria-label={t('Réglages')} title={t('Réglages')}><Icon name="gear" /></button>
        <button onClick={() => globe.current?.camera.zoom(0.62)} aria-label={t('Zoomer')}><Icon name="plus" /></button>
        <button onClick={() => globe.current?.camera.zoom(1.6)} aria-label={t('Dézoomer')}><Icon name="minus" /></button>
        <button onClick={() => { setPlaying(false); globe.current?.camera.home() }} aria-label={t('Voir tout le globe')}><Icon name="globe" /></button>
      </div>

      {strays.length > 0 && !menu && !selected && !asking && !opening && !boarding && !(playing && phase?.sailing) && <Scattered key={String(playing)} list={strays} limit={limit} onGo={(id) => globe.current?.focusPlace(id)} onAll={() => globe.current?.overview()} onReplay={playing ? undefined : () => globe.current?.replay()} />}

      {playing && phase && <Narrator {...{ crew, phase, limit, mode, speed, page }} paused={!!log} onPage={setPage} onDepart={() => globe.current?.depart()} onSkip={(by) => globe.current?.skip(by)}
        onMode={changeMode} onSpeed={() => setSpeed(speed === 4 ? 1 : speed * 2)} onLog={() => setLog(follow)} music={ambience.music} onMusic={() => { if (!ambience.music) wakeMusic(); changeAmbience({ ...ambience, music: !ambience.music }) }} />}

      <Timeline {...{ limit, view, playing, follow }} onView={(ch) => { setPlaying(false); setView(ch) }} onPlay={() => (playing ? setPlaying(false) : voyage(follow))} onVoyage={(id) => voyage(id, true)} />

      {place && <PlaceSheet key={place.id} onReport={() => openBook('contact')} place={place} limit={limit} onClose={() => setSelected(null)} onWho={(id) => { setSpot({ tab: 'people', id }); setMenu('codex') }}
        onJump={(ch, crew) => { setView(Math.min(limit, Math.round(ch))); setCrews((c) => new Set(c).add(crew)) }} />}
      {ready && <FeatToast limit={limit} />}
      {opening && <Intro music={ambience.music} onMusic={() => { theme.current = true; playMusic(THEME_SONG, 2.5) }} onShot={shoot} onDone={() => setOpening(false)} />}
      {boarding && !failed && <Boarding key={limit} load={load} again={entered > 0} onDone={() => setEntered(limit)} />}
      {locked && <Locked onProgress={() => setAsking(true)} onClose={() => setWant({ to: null })} />}
      {asking && !opening && <ProgressDialog current={progress} onDone={done} />}
    </main>
  )
}
