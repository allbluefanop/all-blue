import { useState } from 'react'
import { PLACE } from '../data/index.ts'
import { strayNote, type Stray } from '../data/scatter.ts'
import { t } from '../i18n/index.ts'

/** Les deux ans de séparation : qui est où. Un appui emmène le globe vers l'île. */
export function Scattered({ list, limit, onGo, onAll, onReplay }: { list: Stray[]; limit: number; onGo(place: string): void; onAll(): void; /** Absent pendant le voyage : la scène fait alors partie du trajet. */ onReplay?(): void }) {
  const [at, setAt] = useState<string | null>(null), now = list.find((s) => s.photo === at)
  return (
    <section className="scattered" aria-label={t('Où sont les Mugiwara ?')}>
      <div className="apart"><button className="split" onClick={() => { setAt(null); onAll() }}><strong>{t('Deux ans séparés')}</strong><small>{t('Voir tout le monde')}</small></button>{onReplay && <button className="split" onClick={() => { setAt(null); onReplay() }}><small>{t('Revoir le départ')}</small></button>}</div>
      <ul>{list.map((s) => <li key={s.photo}><button aria-pressed={at === s.photo} onClick={() => { setAt(s.photo); onGo(s.place) }}>
        <img src={`${import.meta.env.BASE_URL}images/primes/${s.photo}.webp`} alt="" width="370" height="400" /><b>{s.name}</b><small>{PLACE.get(s.place)!.name}</small></button></li>)}</ul>
      <p aria-live="polite">{now && <><b>{now.name}, {PLACE.get(now.place)!.name}.</b> {strayNote(now, limit)}</>}</p>
    </section>
  )
}
