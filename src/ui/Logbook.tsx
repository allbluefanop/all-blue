import { useEffect, useRef } from 'react'
import { PLACE, type Crew } from '../data/index.ts'
import { logOf, type Entry } from '../data/logbook.ts'
import { knownSteps, noteOf } from '../globe/timeline.ts'
import { num, t } from '../i18n/index.ts'
import { Icon } from './Icon.tsx'

export const EntryLine = ({ e }: { e: Entry }) => (
  <li className={`entry ${e.kind}`}>
    {e.photo ? <img src={`${import.meta.env.BASE_URL}images/primes/${e.photo}.webp`} alt="" width="44" height="48" /> : <span className="glyph"><Icon name="crew" /></span>}
    <span>{e.kind === 'bounty' ? <><small>{t('Prime de {name}', { name: e.text })}</small><b>{num(e.berries!)} ฿</b></> : e.kind === 'ship' ? <><small>{t('Navire')}</small><b>{e.text}</b></> : <b>{e.text}</b>}</span>
  </li>
)

/** Journal de bord : escales, compagnons, navires et primes, jusqu'au chapitre affiché. */
export function Logbook({ crew, limit, onClose }: { crew: Crew; limit: number; onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  const steps = knownSteps(crew, limit)
  return (
    <dialog ref={ref} className="logbook" aria-label={t('Journal de bord')} style={{ '--c': crew.color } as React.CSSProperties} onCancel={(e) => { e.preventDefault(); onClose() }} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="book">
        <header><h2>{t('Journal de bord')}</h2><p>{crew.name}</p><button className="icon" onClick={onClose} aria-label={t('Fermer')}><Icon name="close" /></button></header>
        <ol>
          {steps.map((s, i) => {
            const prev = i ? steps[i - 1] : undefined, log = logOf(crew, prev ? prev.until ?? prev.ch : -1, Math.min(limit, i === steps.length - 1 ? limit : s.until ?? s.ch))
            return <li key={s.place + s.ch}>
              <h3>{PLACE.get(s.place)!.name}</h3>
              <p className="meta">{s.ch < 1 ? t('Avant le début du récit') : t('Chapitre {n}', { n: Math.round(s.ch) })}{s.guess && ` · ${t('trajet supposé')}`}</p>
              {s.by && <p className="meta">{s.by.text}</p>}
              {noteOf(s, limit) && <p>{s.note}</p>}
              {log.length > 0 && <ul className="entries">{log.map((e) => <EntryLine key={e.kind + e.ch + e.text} e={e} />)}</ul>}
            </li>
          })}
        </ol>
      </div>
    </dialog>
  )
}
