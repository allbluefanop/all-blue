import { Doors } from './Doors.tsx'
import { useEffect, useRef, useState } from 'react'
import { t } from '../i18n/index.ts'
import { LATEST_CHAPTER, arcAt, episodeToChapter } from '../data/index.ts'
import { introSeen } from './Intro.tsx'
import { Langs } from './Tongue.tsx'
import { Logo } from './Logo.tsx'
import { limitOf, maxOf, type Progress } from './progress.ts'

export function ProgressDialog({ current, onDone }: { current: Progress | null; onDone(p: Progress | null): void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [p, setP] = useState<Progress>(current ?? { medium: 'anime', value: 1 })
  useEffect(() => { ref.current?.showModal() }, [])
  const [leaving, setLeaving] = useState(false)
  const finish = (v: Progress) => {
    if (current || matchMedia('(prefers-reduced-motion: reduce)').matches) return onDone(v)
    setLeaving(true) // le titre s'ouvre et on plonge vers le globe
    setTimeout(() => onDone(v), 720)
  }
  const max = maxOf(p.medium), limit = limitOf(p)
  const set = (v: number) => setP({ ...p, value: Math.min(max, Math.max(1, Math.round(v) || 1)) })
  const swap = (medium: Progress['medium']) => {
    if (medium === p.medium) return
    // On garde le même point de l'histoire en changeant de support
    const arc = arcAt(limit)
    let value = limit
    if (medium === 'anime') { value = 1; while (value < maxOf('anime') && episodeToChapter(value) < limit) value++; value = Math.max(value, Math.min(arc.ep[0], maxOf('anime'))) }
    setP({ medium, value: Math.min(value, maxOf(medium)) })
  }
  return (
    <dialog ref={ref} className={`progress${current ? '' : ' welcome'}${leaving ? ' leaving' : ''}`} onCancel={(e) => { e.preventDefault(); if (current) onDone(null) }}>
      {!current && <div className="intro"><Logo as="h1" /><p>{t('Tout le monde de One Piece sur un globe : ses îles, son histoire et le voyage de la pire génération.')}</p>
        <Langs before={introSeen} /></div>}
      <form onSubmit={(e) => { e.preventDefault(); finish(p) }}>
        <h2>{current ? t('Ma progression') : t('Où en es-tu ?')}</h2>
        <p>{t("Tout ce qui arrive plus tard dans l'histoire reste caché. Tu peux changer ce réglage à tout moment.")}</p>
        <div className="seg" role="group" aria-label={t('Support')}>
          <button type="button" aria-pressed={p.medium === 'anime'} onClick={() => swap('anime')}>Anime</button>
          <button type="button" aria-pressed={p.medium === 'manga'} onClick={() => swap('manga')}>Manga</button>
        </div>
        <label className="num">
          <span>{p.medium === 'anime' ? t('Dernier épisode vu') : t('Dernier chapitre lu')}</span>
          <input type="number" inputMode="numeric" min={1} max={max} value={p.value} onChange={(e) => set(+e.target.value)} onFocus={(e) => e.target.select()} />
        </label>
        <input type="range" aria-label={t('Progression')} min={1} max={max} value={p.value} onChange={(e) => set(+e.target.value)} />
        <p className="arc-hint">{t('Arc')} : <strong>{arcAt(limit).name}</strong></p>
        <button className="primary">{current ? t('Enregistrer') : t('Prendre la mer')}</button>
        <button type="button" className="quiet" onClick={() => finish({ medium: 'manga', value: LATEST_CHAPTER })}>{t('Je suis à jour, tout afficher')}</button>
        {current && <button type="button" className="quiet" onClick={() => onDone(null)}>{t('Annuler')}</button>}
        {!current && <p className="legal notice">{t('Il peut y avoir des erreurs : merci de les signaler depuis la page Contact.')}</p>}
        {!current && <p className="legal">{t('Site de fan, gratuit et non officiel. One Piece © Eiichiro Oda / Shueisha, Toei Animation.')}</p>}
      </form>
      {!current && <Doors />}
    </dialog>
  )
}
