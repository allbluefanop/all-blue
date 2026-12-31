import { useState } from 'react'
import { t } from '../i18n/index.ts'
import { ARCS, CREWS, PLACE, arcAt } from '../data/index.ts'
import { knownSteps } from '../globe/timeline.ts'
import { Icon } from './Icon.tsx'
import { photoOf } from './Poster.tsx'

export function Timeline(p: { limit: number; view: number; playing: boolean; follow: string; onView(ch: number): void; onPlay(): void; onVoyage(crew: string): void }) {
  const [pick, setPick] = useState(false)
  const arc = arcAt(p.view), max = Math.max(p.limit, 2)
  const crews = CREWS.filter((c) => c.ch <= p.limit), crew = CREWS.find((c) => c.id === p.follow)!
  // Petit écran : une bande par saga, et deux boutons qui sautent d'une escale à l'autre
  const known = ARCS.filter((a) => a.ch[0] <= p.limit), sagas = [...new Set(known.map((a) => a.saga))].map((s) => { const l = known.filter((a) => a.saga === s); return { s, from: l[0].ch[0], to: Math.min(l.at(-1)!.ch[1], p.limit) } })
  const steps = knownSteps(crew, p.limit).filter((s) => s.ch >= 1), here = steps.findLast((s) => s.ch <= p.view)
  const before = steps.findLast((s) => Math.ceil(s.ch) < p.view), after = steps.find((s) => s.ch > p.view)
  const hop = (s: (typeof steps)[number] | undefined, back: boolean) => <button className={`hop ${back ? 'back' : 'on'}`} disabled={!s} onClick={() => s && p.onView(Math.min(p.limit, Math.ceil(s.ch)))} aria-label={s ? (back ? t('Escale précédente : {name}', { name: PLACE.get(s.place)!.name }) : t('Escale suivante : {name}', { name: PLACE.get(s.place)!.name })) : back ? t('Première escale') : t('Dernière escale connue')}><Icon name={back ? 'back' : 'on'} size={24} /></button>
  const at = (ch: number) => `${((ch - 1) / (max - 1)) * 100}%`
  return (
    <section className="timeline" aria-label={t('Frise chronologique')} style={{ '--c': crew.color } as React.CSSProperties} onKeyDown={(e) => e.key === 'Escape' && setPick(false)}>
      {pick && !p.playing && <div className="picker" role="group" aria-label={t("Choisir l'équipage à suivre")}>
        <p>{t('Qui veux-tu suivre ?')}</p>
        <ul>{crews.map((c) => <li key={c.id}><button style={{ '--c': c.color } as React.CSSProperties} aria-pressed={c.id === p.follow} onClick={() => { setPick(false); p.onVoyage(c.id) }}><img src={photoOf(c.members[0])} alt="" width="370" height="400" /><span>{c.captain}</span></button></li>)}</ul>
      </div>}
      {/* Log Pose : lance le voyage */}
      <button className="play" onClick={() => { setPick(false); p.onPlay() }} aria-label={p.playing ? t('Mettre le voyage en pause') : t('Suivre le voyage de {name}', { name: crew.captain })}>
        <span className="pose"><i className={p.playing ? 'needle spin' : 'needle'} /><Icon name={p.playing ? 'pause' : 'play'} size={26} /></span>
      </button>
      <button className="who" aria-expanded={pick} onClick={() => setPick(!pick)}><img src={photoOf(crew.members[0])} alt="" width="370" height="400" /><span><small>{t('Voyage de')}</small><strong>{crew.captain}</strong></span></button>
      <div className="track">
        <p><strong>{arc.name}</strong><span>{t('Chapitre')} <b>{p.view}</b>{here && PLACE.get(here.place)!.name !== arc.name && <em>{PLACE.get(here.place)!.name}</em>}</span></p>
        {hop(before, true)}
        <div className="rail" aria-hidden="true">
          <div className="arcs">{ARCS.filter((a) => a.ch[0] <= p.limit).map((a) => <i key={a.id} className={a.id === arc.id ? 'now' : ''} style={{ flexGrow: Math.min(a.ch[1], p.limit) - a.ch[0] + 1 }} />)}</div>
          <div className="done" style={{ width: at(p.view) }} />
          <div className="sagas">{sagas.map((x) => <i key={x.s} style={{ flexGrow: x.to - x.from + 1, '--f': `${Math.max(0, Math.min(1, (p.view - x.from + 1) / (x.to - x.from + 1))) * 100}%` } as React.CSSProperties} />)}</div>
          {steps.map((s) => <b key={s.place + s.ch} className={s.ch <= p.view ? 'past' : ''} style={{ left: at(s.ch) }} title={PLACE.get(s.place)!.name} />)}
        </div>
        <input type="range" min={1} max={max} value={p.view} aria-label={t('Chapitre affiché')} aria-valuetext={`${t('Chapitre {n}', { n: p.view })}, ${arc.name}`} onChange={(e) => p.onView(Math.min(p.limit, +e.target.value))} />
        {hop(after, false)}
      </div>
    </section>
  )
}
