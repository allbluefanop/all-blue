import { useEffect, useMemo, useState } from 'react'
import { PLACE, type Crew, type Step } from '../data/index.ts'
import { IMAGES, creditOf } from '../data/images.ts'
import { logOf } from '../data/logbook.ts'
import { TALES } from '../data/tales.ts'
import type { Phase } from '../globe/Globe.ts'
import { knownSteps, noteOf } from '../globe/timeline.ts'
import { t } from '../i18n/index.ts'
import { EntryLine } from './Logbook.tsx'
import { Icon } from './Icon.tsx'
import { useMusic } from './Music.tsx'
import { SCORE } from '../data/music.ts'
import { appleLink } from '../music.ts'

export type Mode = 'short' | 'full'
const base = `${import.meta.env.BASE_URL}images/`
const still = matchMedia('(prefers-reduced-motion: reduce)').matches

/** Ce qui se lit pendant une phase du voyage, limité à ce que le visiteur connaît. */
export function pagesOf(crew: Crew, { step, sailing }: Phase, limit: number, mode: Mode): [ch: number, text: string][] {
  const tale = TALES[crew.id]?.[`${step.place}@${step.ch}`], note = noteOf(step, limit)
  if (sailing) return mode === 'full' && tale?.mer && tale.mer[0] <= limit ? [tale.mer] : []
  const story = mode === 'full' ? (tale?.story ?? []).filter(([ch]) => ch <= limit) : []
  return story.length ? story : note ? [[step.until ?? step.ch, note]] : []
}
export const readingTime = (text: string) => 1.2 + text.length / 21

function imageFor(step: Step, ch: number, limit: number) {
  const near = (IMAGES[step.place] ?? []).filter((i) => i.ep && (i.ch ?? 0) <= limit && (step.ch < 1 || ((i.ch ?? step.ch) >= step.ch - 4 && (i.ch ?? 0) <= (step.until ?? step.ch) + 12)))
  return near.sort((a, b) => Math.abs((a.ch ?? 0) - ch) - Math.abs((b.ch ?? 0) - ch))[0]
}

/** Le texte s'écrit lettre après lettre. La version complète reste lisible par les lecteurs d'écran. */
function Typed({ text, done, onDone }: { text: string; done: boolean; onDone(): void }) {
  const [n, setN] = useState(0)
  const full = done || still || n >= text.length
  useEffect(() => {
    if (full) { onDone(); return }
    const id = setTimeout(() => setN(n + 1), /[.!?…]/.test(text[n - 1] ?? '') ? 230 : /[,;:]/.test(text[n - 1] ?? '') ? 95 : 19)
    return () => clearTimeout(id)
  }, [n, full, text])
  return <p className="typed"><span className="sr">{text}</span><span aria-hidden="true">{full ? text : text.slice(0, n)}{!full && <i />}<span className="ghost">{full ? '' : text.slice(n)}</span></span></p>
}

export function Narrator(p: {
  crew: Crew; phase: Phase; limit: number; mode: Mode; speed: number; page: number; paused: boolean
  onPage(n: number): void; onDepart(): void; onSkip(by: 1 | -1): void; onMode(m: Mode): void; onSpeed(): void; onLog(): void; music: boolean; onMusic(): void
}) {
  const { crew, phase, limit, mode, page } = p, { step, sailing, index, total } = phase
  const stop = PLACE.get(step.place)!
  const pages = useMemo(() => pagesOf(crew, phase, limit, mode), [crew, phase, limit, mode])
  const now = pages[Math.min(page, pages.length - 1)]
  const playing = useMusic(), song = SCORE.find((s) => s.id === playing)
  const [rushed, setRushed] = useState(-1)
  const [written, setWritten] = useState(-1)
  const manual = mode === 'full' && !sailing, end = page >= pages.length - 1, last = index === total - 1
  const steps = knownSteps(crew, limit), before = index ? steps[index - 1] : undefined
  // À la dernière page, le journal résume ce que l'escale a changé
  const log = !sailing && (end || mode === 'short') ? logOf(crew, before ? before.until ?? before.ch : -1, Math.min(limit, step.until ?? step.ch)).filter((e) => e.kind !== 'bounty' || crew.members[0].photo === e.photo || mode === 'full').slice(-6) : []
  const pic = !sailing && now ? imageFor(step, now[0], limit) : undefined

  const next = () => {
    if (!manual) return p.onSkip(1)
    if (now && written !== page) return setRushed(page) // premier appui : le texte s'affiche en entier
    if (!end) return p.onPage(page + 1)
    p.onDepart()
  }
  const prev = () => (manual && page > 0 ? p.onPage(page - 1) : p.onSkip(-1))
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (p.paused || (e.target as HTMLElement).closest('button, input, dialog')) return
      if (['Enter', ' ', 'ArrowRight'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); next() }
      else if (e.key === 'ArrowLeft') { e.stopPropagation(); prev() }
    }
    addEventListener('keydown', key, true)
    return () => removeEventListener('keydown', key, true)
  })

  return (
    <div className={`log ${mode}`}>
      <div className="eyecatch" key={`${index}${sailing}`} data-sea={stop.sea}>
        <p className="leg">{sailing ? t('Cap sur') : t('Escale {n} sur {m}', { n: index + 1, m: total })}{step.guess && ` · ${t('trajet supposé')}`}</p>
        <strong>{stop.name}</strong>
        {step.by && <p className="aboard">{step.by.text}</p>}
      </div>
      {(now || log.length > 0) && <div className={`story${pic ? ' has-pic' : ''}`} key={`s${index}${sailing}`} aria-live="polite">
        {pic && <figure key={pic.src}><img src={base + pic.src} alt={pic.alt} /><figcaption>{creditOf(pic)}</figcaption></figure>}
        <div className="tell">
          {now && <Typed key={page} text={now[1]} done={rushed === page} onDone={() => setWritten(page)} />}
          {log.length > 0 && (written >= page || !now) && <ul className="entries">{log.map((e) => <EntryLine key={e.kind + e.ch + e.text} e={e} />)}</ul>}
        </div>
      </div>}
      {song && <p className="song" key={song.id}><Icon name="note" size={16} /><a href={appleLink(song.id)} target="_blank" rel="noreferrer" title={t('Écouter en entier sur Apple Music')}><b>{t(song.name)}</b><span lang="ja">{song.jp}</span></a></p>}
      <div className="helm">
        <button onClick={prev} aria-label={manual && page > 0 ? t('Page précédente') : t('Escale précédente')}><Icon name="prev" /></button>
        {manual
          ? <button className="go" onClick={next}>{end ? (last ? t('Terminer le voyage') : t("Lever l'ancre")) : t('Suite')}<small>{pages.length > 1 && `${page + 1}/${pages.length}`}</small><Icon name="play" size={16} /></button>
          : <button onClick={next} aria-label={t('Escale suivante')}><Icon name="next" /></button>}
        <div className="modes" role="group" aria-label={t('Récit du voyage')}>
          <button aria-pressed={mode === 'short'} onClick={() => p.onMode('short')}>{t('Résumé')}</button>
          <button aria-pressed={mode === 'full'} onClick={() => p.onMode('full')}>{t('Histoire complète')}</button>
        </div>
        <button onClick={p.onLog} aria-label={t('Journal de bord')} title={t('Journal de bord')}><Icon name="book" /></button>
        <button className="tune" aria-pressed={p.music} onClick={p.onMusic} aria-label={t('Musique en voyage')} title={t('Musique en voyage')}><Icon name="note" /></button>
        {mode === 'short' && <button onClick={p.onSpeed} aria-label={t('Vitesse : {n}. Changer', { n: p.speed })}>×{p.speed}</button>}
      </div>
    </div>
  )
}
