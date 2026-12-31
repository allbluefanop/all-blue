import { useEffect, useState } from 'react'
import { CLIPS, CLIPS_ON } from '../data/clips.ts'
import { lang, t } from '../i18n/index.ts'
import { setSound } from '../sound.ts'
import { loadAmbience } from './AmbiencePanel.tsx'
import { Icon } from './Icon.tsx'

export const hasClip = (id: string, limit: number) => CLIPS_ON && !!CLIPS[id] && CLIPS[id].ch <= limit

/** Extrait officiel. Rien n'est demandé à YouTube avant le clic ; l'ambiance se tait pendant la lecture. */
export function ClipPlayer({ id, title, poster, limit }: { id: string; title: string; poster?: string; limit: number }) {
  const [on, setOn] = useState(false), c = CLIPS_ON ? CLIPS[id] : undefined
  useEffect(() => {
    if (!on || !loadAmbience().sound) return
    setSound(false)
    return () => { if (loadAmbience().sound) setSound(true) }
  }, [on])
  if (!c || c.ch > limit) return null
  return <figure className="clip">
    {on ? <iframe src={`https://www.youtube-nocookie.com/embed/${c.yt}?autoplay=1&rel=0&playsinline=1${c.cut ? `&start=${c.cut[0]}&end=${c.cut[1]}` : ''}`} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      : <button onClick={() => setOn(true)}>{poster && <img src={poster} alt="" width="960" height="540" />}<span><Icon name="play" size={34} />{t("Voir l'extrait")}</span></button>}
    <figcaption>{!on && <>{t('En lançant la vidéo, tu acceptes que YouTube reçoive ton adresse IP et enregistre des traceurs (statistiques, publicité).')} <a href={`https://policies.google.com/privacy?hl=${lang}`} target="_blank" rel="noreferrer">{t('Confidentialité de YouTube')}</a><br /></>}{t(c.trailer ? "Bande-annonce officielle de l'épisode, publiée par {name} sur YouTube." : 'Extrait officiel publié par {name} sur YouTube.', { name: c.by })} <a href={`https://www.youtube.com/watch?v=${c.yt}${c.cut ? `&t=${c.cut[0]}s` : ''}`} target="_blank" rel="noreferrer">{t('Ouvrir sur YouTube')}</a></figcaption>
  </figure>
}
