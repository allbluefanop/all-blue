import { useEffect, useRef, useState } from 'react'
import { t } from '../i18n/index.ts'
import { DEPTH } from '../data/depth.ts'
import { CREWS, placeName, stonesAt, type Place } from '../data/index.ts'
import { IMAGES, creditOf } from '../data/images.ts'
import { PEOPLE } from '../data/people.ts'
import { BY_FACE, PERSON } from './family.ts'
import { knownSteps, noteOf } from '../globe/timeline.ts'
import { Icon } from './Icon.tsx'
import { Share } from './Share.tsx'

export function PlaceSheet({ place, limit, onClose, onWho, onJump, onReport }: { place: Place; limit: number; onClose(): void; onWho(id: string): void; onJump(ch: number, crew: string): void; onReport(): void }) {
  const [more, setMore] = useState(false)
  const ref = useRef<HTMLElement>(null), name = placeName(place, limit)
  useEffect(() => { ref.current?.focus({ preventScroll: true }) }, [])

  const lore = place.lore.filter((l) => l.ch <= limit).sort((a, b) => a.ch - b.ch)
  const deep = (DEPTH[place.id] ?? []).filter((l) => l.ch <= limit)
  const hidden = place.lore.length - lore.length + (DEPTH[place.id]?.length ?? 0) - deep.length
  const facts = (place.facts ?? []).filter(([, , ch]) => (ch ?? 0) <= limit)
  const stones = stonesAt(limit).filter((p) => p.place === place.id)
  const images = (IMAGES[place.id] ?? []).filter((i) => (i.ch ?? 0) <= limit)
  const people = (PEOPLE[place.id] ?? []).filter(([, , ch]) => ch <= limit)
  const base = `${import.meta.env.BASE_URL}images/`
  const visits = CREWS.filter((c) => c.ch <= limit)
    .flatMap((c) => knownSteps(c, limit).filter((s) => s.place === place.id).map((s) => ({ c, s })))

  const [hero, ...others] = images
  const shot = (i: (typeof images)[number]) => <figure key={i.src} className={i.ep ? '' : 'film'}><img src={base + i.src} alt={i.alt} loading="lazy" /><figcaption><b>{i.alt}</b>{creditOf(i)}</figcaption></figure>
  return (
    <aside className={`sheet${hero?.ep ? ' has-hero' : ''}`} ref={ref} tabIndex={-1} aria-label={name} data-sea={place.sea} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <Share />
      <button className="icon" onClick={onClose} aria-label={t('Fermer')}><Icon name="close" /></button>
      <div className="scroll">
      <header>
        {hero?.ep && <img className="hero" src={base + hero.src} alt={hero.alt} />}
        <div className="title"><p className="where">{t(place.sea)}{place.level && ` · ${place.level.label}`}</p>
        <h2 style={{ '--fit': Math.min(1, 13 / Math.max(...name.split(' ').map((w) => w.length), name.length * 0.55)) } as React.CSSProperties}>{name}</h2></div>
      </header>
      <div className="body">
        {hero?.ep && <p className="credit">{hero.alt}. {creditOf(hero)}</p>}
        <p className="short">{place.short}</p>
        <p className="tags">
          <span title={place.pos === 'repere' ? t("L'histoire situe ce lieu par rapport à un repère connu (Red Line, Calm Belt, île voisine).") : t("L'œuvre ne précise pas la position : emplacement choisi pour rester cohérent avec les trajets.")}>
            {place.pos === 'repere' ? t('Position tirée de l’œuvre') : t('Position estimée')}
          </span>
          {place.horsSerie && <span className="extra">{t('Non canon')} · {place.horsSerie}</span>}
          {place.marine && <span>{t('Marine')}</span>}
          {place.territory && place.territory.ch <= limit && <span className="terr">{(place.territory.end ?? Infinity) <= limit ? t('Ancien territoire') : t('Territoire')} : {place.territory.who}</span>}
        </p>
        {facts.length > 0 && <dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}

        {(hero?.ep ? others : images).length > 0 && <div className={`shots${(hero?.ep ? others : images).length > 1 ? ' many' : ''}`} tabIndex={others.length > 1 ? 0 : undefined} role="group" aria-label={t('Images du lieu')}>{(hero?.ep ? others : images).map(shot)}</div>}

        {people.length > 0 && <section><h3>{t('Personnages liés')}</h3><ul className="people">
          {people.map(([src, name]) => { const id = BY_FACE.get(`persos/${src}`), body = <><img src={`${base}persos/${src}.webp`} alt="" width="78" height="104" loading="lazy" />{name}</>; return <li key={src}>{id && PERSON.get(id)!.ch <= limit ? <button onClick={() => onWho(id)}>{body}</button> : body}</li> })}
        </ul></section>}

        {stones.length > 0 && <section><h3>{t('Ponéglyphes')}</h3>
          {stones.map((p) => <div key={p.id} className={`stone ${p.kind}`}><h4>{p.name}</h4><p className="meta">{p.status}</p><p>{[p.text, ...(p.later ?? []).filter((l) => l.ch <= limit).map((l) => l.text)].join(' ')}</p></div>)}
        </section>}

        {lore.length > 0 && !more && <button className="primary" onClick={() => setMore(true)}>{t('En savoir plus')} ({lore.length + deep.length})</button>}
        {more && deep.length > 0 && <section className="deep"><h3>{t('En profondeur')}</h3>{deep.map((l) => <article key={l.title}><h4>{l.title}</h4>{l.text.split('\n').map((x) => <p key={x}>{x}</p>)}</article>)}</section>}
        {more && <section className="lore"><h3>{t('Moments clés')}</h3>
          {lore.map((l) => <article key={l.title}>{!place.horsSerie && <p className="num-ch">{t('Ch.')} <b>{l.ch}</b></p>}<h4>{l.title}</h4><p>{l.text}</p></article>)}
        </section>}
        {hidden > 0 && <p className="hidden-note">{t("La suite de l'histoire de ce lieu dépasse ta progression.")}</p>}

        {visits.length > 0 && <section><h3>{t('Équipages passés ici')}</h3><ul className="visits">
          {visits.map(({ c, s }) => <li key={c.id + s.ch}>
            <button onClick={() => onJump(Math.max(s.ch, c.ch), c.id)} style={{ '--c': c.color } as React.CSSProperties}>
              <strong>{c.captain}</strong><span>{s.ch < 1 ? t('Avant le début du récit') : t('Vers le chapitre {n}', { n: Math.round(s.ch) })}{s.guess && ` · ${t('trajet supposé')}`}</span>
              {s.by && <span>{s.by.text}</span>}
              {noteOf(s, limit) && <em>{s.note}</em>}
            </button></li>)}
        </ul></section>}
        <p className="report">{t("Il reste sûrement des erreurs. Si tu en vois une, merci de nous la signaler : elle sera corrigée.")}<br /><button onClick={onReport}>{t('Signaler une erreur ou une image')}</button></p>
      </div>
      </div>
    </aside>
  )
}
