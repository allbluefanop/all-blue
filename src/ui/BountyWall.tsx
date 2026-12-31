import { useEffect, useMemo, useRef, useState } from 'react'
import { GROUPS } from '../data/cast.ts'
import { num, t } from '../i18n/index.ts'
import { arcAt } from '../data/index.ts'
import { Icon } from './Icon.tsx'
import { roleOf } from './PersonPage.tsx'
import { Poster, memberOf, noticesOf } from './Poster.tsx'
import { PEOPLE, groupName, groupOf, matches, nameOf } from './family.ts'

/** Mur des primes : toutes les affiches connues à ce stade de l'histoire, avec leurs anciennes versions. */
export function BountyWall({ limit, onClose, onVoyage, onWho }: { limit: number; onClose(): void; onVoyage(crew: string): void; onWho(id: string): void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [group, setGroup] = useState('')
  const [q, setQ] = useState('')
  /** Une affiche par personne, ou toutes les versions côte à côte. */
  const [every, setEvery] = useState(false)
  const [open, setOpen] = useState<{ id: string; at: number } | null>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  const known = useMemo(() => PEOPLE.filter((p) => p.ch <= limit).map((p) => ({ p, list: noticesOf(p, limit) })).filter((x) => x.list.length), [limit])
  const groups = Object.keys(GROUPS).filter((g) => known.some(({ p }) => groupOf(p, limit) === g))
  const all = known.filter(({ p }) => (!group || groupOf(p, limit) === group) && (!q || matches(p, q, limit)))
  const shown = all.flatMap(({ p, list }) => (every ? list : list.slice(-1)).map((n) => ({ p, n, at: list.indexOf(n), of: list.length }))).sort((a, b) => b.n.sum - a.n.sum)
  const total = all.reduce((s, { list }) => s + list.at(-1)!.sum, 0)
  const big = open && known.find((x) => x.p.id === open.id), now = big?.list[open!.at], crew = big && memberOf(big.p.id)?.crew
  return (
    <dialog ref={ref} className="wall" aria-label={t('Mur des primes')} onCancel={(e) => { e.preventDefault(); if (open) setOpen(null); else onClose() }}>
      <header>
        <h2>{t('Mur des primes')}</h2>
        <p>{known.length ? <>{t('{n} têtes mises à prix', { n: all.length })} · <strong>{num(total)}</strong> {t('berrys en tout')}</> : t('Aucune prime connue')}</p>
        <button className="icon" onClick={onClose} aria-label={t('Fermer')}><Icon name="close" /></button>
        {known.length > 0 && <div className="sift">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Chercher un personnage')} aria-label={t('Chercher un personnage')} />
          <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label={t('Groupe')}><option value="">{t('Tous les groupes')}</option>{groups.map((g) => <option key={g} value={g}>{groupName(g)}</option>)}</select>
          <button aria-pressed={every} onClick={() => setEvery(!every)}>{t('Toutes les versions')}</button>
        </div>}
      </header>
      {shown.length > 0
        ? <ul className="posters">{shown.map(({ p, n, at, of }, i) => <li key={p.id + at} style={{ '--i': Math.min(i, 24), '--r': `${((i * 37) % 7) - 3}deg` } as React.CSSProperties}><button className={!every && of > 1 ? 'pile' : ''} onClick={() => setOpen({ id: p.id, at })}><Poster n={n} />{of > 1 && <em>{every ? `${at + 1} / ${of}` : t('{n} versions', { n: of })}</em>}</button></li>)}</ul>
        : <p className="empty">{known.length ? t('Personne de ce nom dans ce que tu as déjà vu.') : t("La Marine n'a encore mis aucune tête à prix. La première affiche arrive bientôt dans l'histoire.")}</p>}
      <p className="wall-note">{t("{n} de ces affiches sont les vraies : posters officiels de Toei Animation, Ichiban Kuji et Ensky, ou image de l'anime. Pour les autres, aucune affiche officielle n'a été trouvée : elles sont recomposées pour ce site, avec les portraits d'AniList et de Kitsu. Un personnage sans affiche ici n'a pas de prime connue avec certitude.", { n: known.reduce((s, { list }) => s + list.filter((x) => x.real).length, 0) })}</p>
      {big && now && <div className="big" onClick={(e) => e.target === e.currentTarget && setOpen(null)}>
        <Poster key={open!.at} n={now} />
        <div className="history">
          <h3>{nameOf(big.p, limit)}</h3><p>{roleOf(big.p, limit)}</p>
          {big.list.some((n) => n.least) && <p>{t("Seule une ancienne prime est connue : la vraie valeur aujourd'hui est sans doute plus haute.")}</p>}
          <ol>{big.list.map((n, i) => <li key={i}><button aria-current={open!.at === i} onClick={() => setOpen({ id: big.p.id, at: i })}><Poster n={n} /><span><strong>{num(n.sum)} ฿</strong>
            {n.guild ? t('Prime de la Cross Guild') : n.dated ? `${arcAt(n.ch).name}, ${t('chapitre {n}', { n: n.ch })}` : i === big.list.length - 1 ? t('Dernière prime connue') : t('Ancienne prime')}
            <small>{n.real ? t('Affiche officielle') : t('Affiche recomposée')}</small>
            {n.alive && <small>{t('Vivant seulement')}</small>}</span></button></li>)}</ol>
          <button className="primary" autoFocus onClick={() => onWho(big.p.id)}><Icon name="book" />{t('Voir sa fiche')}</button>
          {crew && <button className="primary" onClick={() => onVoyage(crew.id)}><Icon name="play" />{t('Suivre son voyage')}</button>}
          <button className="quiet" onClick={() => setOpen(null)}>{t('Retour au mur')}</button>
        </div>
      </div>}
    </dialog>
  )
}
