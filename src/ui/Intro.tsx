import { useEffect, useRef, useState } from 'react'
import { keepLang, langGuessed, t } from '../i18n/index.ts'
import { Doors } from './Doors.tsx'
import { Icon } from './Icon.tsx'
import { Logo } from './Logo.tsx'
import { Langs } from './Tongue.tsx'

const KING = `${import.meta.env.BASE_URL}images/persos/roger-gold.webp`

const SEEN = 'op-globe-intro-vue', OFF = 'op-globe-intro-non'
const get = (s: () => Storage, k: string) => { try { return s().getItem(k) } catch { return null } }
/** L'intro joue une fois par visite, sauf si le visiteur l'a coupée dans les réglages. */
export const wantsIntro = () => !get(() => localStorage, OFF)
export const introDue = () => wantsIntro() && !get(() => sessionStorage, SEEN)
/** À ne noter qu'une fois la progression choisie : recharger l'accueil ne doit pas faire perdre l'intro. */
export const introSeen = () => { try { sessionStorage.setItem(SEEN, '1') } catch { /* navigation privée */ } }
export const setIntro = (on: boolean) => { try { if (on) localStorage.removeItem(OFF); else localStorage.setItem(OFF, '1') } catch { /* navigation privée */ } }

/** Durée de chaque plan avant le titre, en ms. Rien ici ne dépasse le premier chapitre. */
const SHOTS = [2900, 4300, 3300]

export function Intro({ music, onMusic, onShot, onDone }: { /** Musique permise par les réglages. */ music: boolean; /** Appelé pendant un clic : aucun navigateur n'accepte de son avant. */ onMusic(): void; /** Numéro du plan : le globe bouge avec le texte. */ onShot(n: number): void; onDone(): void }) {
  const [shot, setShot] = useState(-1), [leaving, setLeaving] = useState(false)
  const go = useRef<HTMLButtonElement>(null), end = shot >= SHOTS.length, gate = shot < 0
  /** Première visite : on demande la langue avant de commencer. Lancer ou passer l'intro confirme celle affichée. */
  const [ask] = useState(langGuessed)
  const begin = (loud: boolean) => { keepLang(); if (loud && music) onMusic(); setShot(0) }
  /** Un double clic ne doit pas avaler un plan. */
  const since = useRef(0), next = () => { if (performance.now() - since.current > 700) setShot(shot + 1) }
  useEffect(() => {
    since.current = performance.now()
    onShot(shot)
    if (end || shot < 0) return go.current?.focus({ preventScroll: true })
    const id = setTimeout(() => setShot(shot + 1), SHOTS[shot])
    return () => clearTimeout(id)
  }, [shot, end, onShot])
  const leave = () => { if (leaving) return; keepLang(); setLeaving(true); setTimeout(onDone, 480) }
  // Échap passe l'intro où que soit le curseur
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === 'Escape') leave() }; addEventListener('keydown', key); return () => removeEventListener('keydown', key) })
  return <div className={`opening shot-${Math.max(0, shot)}${leaving ? ' out' : ''}`} role="dialog" aria-modal="true" aria-label={t('Introduction')} onClick={() => (gate ? begin(true) : !end && next())}>
    {gate && <div className="gate" key="gate">{ask && <div className="tongues" onClick={(e) => e.stopPropagation()}><b>{t('Ta langue ?')}</b><Langs /></div>}<p>{music ? t('Monte le son.') : t('Prêt à partir ?')}</p><button ref={go} className="primary" onClick={(e) => { e.stopPropagation(); begin(true) }}><Icon name="play" />{t("Lancer l'intro")}</button>{music && <button className="quiet" onClick={(e) => { e.stopPropagation(); begin(false) }}>{t('Sans musique')}</button>}<div className="about"><h1>{t('ALL BLUE : la carte du monde de One Piece en 3D')}</h1><p>{t('Les îles, leur histoire, les personnages, les combats et les voyages des équipages, sans spoiler au-delà de ta progression.')}</p><Doors /></div></div>}
    {shot >= 0 && shot < 2 && <div className="king" key="king"><img src={KING} alt="" width="370" height="400" /></div>}
    {shot === 0 && <p key="a" className="line"><span>{t('Un homme a')}</span><span>{t('tout conquis.')}</span><small>{t('Gol D. Roger, le roi des pirates')}</small></p>}
    {shot === 1 && <p key="b" className="line"><span>{t('« Mon trésor ?')}</span><span>{t('Cherchez-le !')}</span><span>{t("J'ai tout laissé là-bas. »")}</span></p>}
    {shot === 2 && <p key="c" className="line wide"><span>{t('Alors le monde entier')}</span><span>{t('a pris la mer.')}</span></p>}
    {end && <div className="title" key="d"><Logo /><p>{t('Tout le monde de One Piece, sur un globe.')}</p><button ref={go} className="primary" onClick={leave}>{t('Embarquer')}</button></div>}
    {!end && <button className="skip" onClick={(e) => { e.stopPropagation(); leave() }}>{t("Passer l'intro")}</button>}
  </div>
}
