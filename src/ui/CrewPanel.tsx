import { useState } from 'react'
import { t } from '../i18n/index.ts'
import { CREWS } from '../data/index.ts'
import { Icon } from './Icon.tsx'
import { Poster, noticesOf, photoOf } from './Poster.tsx'
import { SPLIT } from '../data/scatter.ts'
import { PERSON } from './family.ts'

export function CrewPanel(props: {
  limit: number; crews: ReadonlySet<string>
  onCrews(c: Set<string>): void; onVoyage(id: string): void; onLog(id: string): void; /** Montre où chacun était pendant les deux ans. */ onApart(): void; onClose(): void
}) {
  const { limit, crews } = props
  const [open, setOpen] = useState<string | null>(null)
  const toggle = (id: string) => { const n = new Set(crews); if (!n.delete(id)) n.add(id); props.onCrews(n) }
  const known = CREWS.filter((c) => c.ch <= limit)
  return (
    <section className="panel" aria-label={t('Équipages')} onKeyDown={(e) => e.key === 'Escape' && props.onClose()}>
      <header><h2>{t('Équipages')}</h2><button className="icon" onClick={props.onClose} aria-label={t('Fermer')}><Icon name="close" /></button></header>
      <div className="body">
        <p className="legend"><span className="solid" />{t('Trajet montré')}<span className="dash" />{t('Trajet supposé')}</p>
        <ul className="crews">
          {known.map((c) => {
            const members = c.members.filter((m) => m.ch <= limit)
            const ship = c.ships.findLast(([ch]) => ch <= limit)
            return (
              <li key={c.id} className={crews.has(c.id) ? 'on' : ''} style={{ '--c': c.color } as React.CSSProperties}>
                <button className="face" aria-expanded={open === c.id} onClick={() => setOpen(open === c.id ? null : c.id)}>
                  {members[0] && <img src={photoOf(members[0])} alt="" width="370" height="400" />}
                  <span><strong>{c.captain}</strong><small>{c.name}</small></span>
                </button>
                <label className="show"><input type="checkbox" role="switch" checked={crews.has(c.id)} onChange={() => toggle(c.id)} /><i /><span className="sr">{t('Afficher le trajet de {name}', { name: c.captain })}</span></label>
                {open === c.id && <div className="crew-more">
                  <p>{c.about}</p>
                  {ship && <p className="meta">{t('Navire')} : {ship[1]}</p>}
                  <ul className="mini">{members.map((m) => [m.photo, noticesOf(PERSON.get(m.photo)!, limit).at(-1)] as const).map(([id, n]) => n && <li key={id}><Poster n={n} /></li>)}</ul>
                  <button className="primary" onClick={() => props.onVoyage(c.id)}><Icon name="play" />{t('Suivre son voyage')}</button>
                  <button className="quiet" onClick={() => props.onLog(c.id)}><Icon name="book" size={18} />{t('Journal de bord')}</button>
                  {c.id === 'mugiwara' && limit >= SPLIT.from && <button className="quiet" onClick={props.onApart}><Icon name="eye" size={18} />{t('Où étaient-ils pendant les deux ans ?')}</button>}
                </div>}
              </li>
            )
          })}
        </ul>
        {known.length > 1 && <button className="quiet" onClick={() => props.onCrews(new Set(crews.size === known.length ? ['mugiwara'] : known.map((c) => c.id)))}>{crews.size === known.length ? t('Garder seulement les Mugiwara') : t('Afficher tous les équipages')}</button>}
      </div>
    </section>
  )
}
