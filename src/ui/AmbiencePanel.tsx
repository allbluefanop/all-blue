import { lang, t } from '../i18n/index.ts'
import type { Quality } from '../globe/Globe.ts'
import { DEFAULT_VOLUMES, type Volumes } from '../sound.ts'
import { useState, useSyncExternalStore } from 'react'
import { install, installWay, onInstall, type Way } from '../install.ts'
import { Icon } from './Icon.tsx'
import { SiteLinks } from './Site.tsx'
import type { Tab } from './tabs.ts'
import { setIntro, wantsIntro } from './Intro.tsx'
import { Langs } from './Tongue.tsx'

export interface Ambience { sound: boolean; volumes: Volumes; /** Musique de l'anime pendant les voyages. */ music: boolean; /** Heure figée, ou `null` : les journées défilent. */ hour: number | null; quality: Quality }
const KEY = 'op-globe-ambiance-2'
export const DEFAULT_AMBIENCE: Ambience = { sound: true, volumes: DEFAULT_VOLUMES, music: true, hour: null, quality: 'auto' }
export const loadAmbience = (): Ambience => {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Ambience>, v = { ...DEFAULT_VOLUMES }
    for (const k of Object.keys(v) as (keyof Volumes)[]) { const n = a.volumes?.[k]; if (typeof n === 'number' && n >= 0 && n <= 1) v[k] = n }
    return { sound: a.sound !== false, volumes: v, music: a.music !== false, hour: typeof a.hour === 'number' && a.hour >= 0 && a.hour <= 24 ? a.hour : null, quality: a.quality === 'high' || a.quality === 'light' ? a.quality : 'auto' }
  } catch { return DEFAULT_AMBIENCE }
}
export const saveAmbience = (a: Ambience) => { try { localStorage.setItem(KEY, JSON.stringify(a)) } catch { /* navigation privée */ } }

const SLIDERS: [Exclude<keyof Volumes, 'music'>, string][] = [['all', t('Volume général')], ['sea', t('Mer')], ['wind', t('Vent')], ['life', t('Îles, oiseaux, pluie, combats')]]
const MOMENTS: [number, string][] = [[6.2, t('Aube')], [12, t('Midi')], [19.6, t('Coucher')], [23, t('Nuit')]]
const QUALITIES: [Quality, string, string][] = [['auto', t('Automatique'), t('La netteté suit la vitesse de ton appareil')], ['high', t('Belle'), t('Toujours nette, pour un ordinateur puissant')], ['light', t('Légère'), t('Sans ombres et moins nette : pour un petit appareil ou pour économiser la batterie')]]
const clock = (h: number) => `${Math.floor(h) % 24}${lang === 'fr' ? ' h ' : ':'}${String(Math.round((h % 1) * 60) % 60).padStart(2, '0')}`

const HOW: Record<Exclude<Way, 'button' | null>, string> = {
  iphone: t("Dans Safari, touche le bouton Partager, puis « Sur l'écran d'accueil »."),
  mac: t('Dans Safari, ouvre le menu Fichier, puis « Ajouter au Dock ».'),
  menu: t("Ouvre le menu du navigateur, puis « Installer » ou « Ajouter à l'écran d'accueil »."),
}
function Install() {
  const way = useSyncExternalStore(onInstall, installWay)
  return way && <><h3>{t('Application')}</h3>
    {way === 'button' ? <button className="setting" onClick={install}><span>{t('Installer ALL BLUE sur cet appareil')}</span><Icon name="plus" size={18} /></button> : <p className="hint">{HOW[way]}</p>}</>
}

export function AmbiencePanel({ value, onChange, onClose, progress, onProgress, onIntro, onTab }: { value: Ambience; onChange(a: Ambience): void; onClose(): void; progress: string; onProgress(): void; onIntro(): void; onTab(tab: Tab): void }) {
  const [intro, keepIntro] = useState(wantsIntro)
  const { sound, volumes, hour, quality } = value
  return (
    <section className="panel ambience" aria-label={t('Réglages')} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <header><h2>{t('Réglages')}</h2><button className="icon" onClick={onClose} aria-label={t('Fermer')}><Icon name="close" /></button></header>
      <div className="body">
        <h3>{t('Langue')}</h3>
        <Langs />
        <h3>{t('Ma progression')}</h3>
        <button className="setting" onClick={onProgress}><span>{progress}</span><b>{t('Changer')}</b></button>
        <h3>{t('Son')}</h3>
        <ul className="layers"><li><label className="show"><span><strong>{t('Sons')}</strong><small>{t("L'ambiance change selon l'île que tu regardes")}</small></span><input type="checkbox" role="switch" checked={sound} onChange={() => onChange({ ...value, sound: !sound })} /><i /></label></li></ul>
        <div className="sliders" data-off={!sound || undefined}>{SLIDERS.map(([k, name]) => <label key={k}><span>{name}<b>{Math.round(volumes[k] * 100)} %</b></span>
          <input type="range" min="0" max="1" step="0.05" value={volumes[k]} onChange={(e) => onChange({ ...value, volumes: { ...volumes, [k]: +e.target.value } })} /></label>)}</div>
        <ul className="layers"><li><label className="show"><span><strong>{t('Musique en voyage')}</strong><small>{t("Extraits officiels des musiques de l'anime")}</small></span><input type="checkbox" role="switch" checked={value.music} onChange={() => onChange({ ...value, music: !value.music })} /><i /></label></li></ul>
        <div className="sliders" data-off={!value.music || undefined}><label><span>{t('Musique')}<b>{Math.round(volumes.music * 100)} %</b></span><input type="range" min="0" max="1" step="0.05" value={volumes.music} onChange={(e) => onChange({ ...value, volumes: { ...volumes, music: +e.target.value } })} /></label></div>
        <h3>{t('Qualité du globe')}</h3>
        <div className="choice" role="group" aria-label={t('Qualité du globe')}>{QUALITIES.map(([k, name]) => <button key={k} aria-pressed={quality === k} onClick={() => onChange({ ...value, quality: k })}>{name}</button>)}</div>
        <p className="hint">{QUALITIES.find(([k]) => k === quality)![2]}</p>
        <h3>{t('Heure')}</h3>
        <ul className="layers"><li><label className="show"><span><strong>{t('Les journées défilent')}</strong><small>{t('Un jour complet dure quatre minutes')}</small></span><input type="checkbox" role="switch" checked={hour === null} onChange={() => onChange({ ...value, hour: hour === null ? 12 : null })} /><i /></label></li></ul>
        <div className="sliders" data-off={hour === null || undefined}><label><span>{t('Heure choisie')}<b>{hour === null ? '–' : clock(hour)}</b></span><input type="range" min="0" max="24" step="0.25" value={hour ?? 12} onChange={(e) => onChange({ ...value, hour: +e.target.value })} /></label></div>
        <div className="choice" role="group" aria-label={t('Heure')}>{MOMENTS.map(([h, name]) => <button key={name} aria-pressed={hour === h} onClick={() => onChange({ ...value, hour: h })}>{name}</button>)}</div>
        <h3>{t('Intro')}</h3>
        <ul className="layers"><li><label className="show"><span><strong>{t("Jouer l'intro à l'arrivée")}</strong><small>{t('Une fois par visite')}</small></span><input type="checkbox" role="switch" checked={intro} onChange={() => { setIntro(!intro); keepIntro(!intro) }} /><i /></label></li></ul>
        <button className="setting" onClick={onIntro}><span>{t("Revoir l'intro maintenant")}</span><Icon name="play" size={18} /></button>
        <button className="quiet" onClick={() => onChange({ ...DEFAULT_AMBIENCE, quality })}>{t('Remettre le son et l’heure comme au début')}</button>
        <Install />
        <h3>{t('Le site')}</h3>
        <SiteLinks onTab={onTab} />
      </div>
    </section>
  )
}
