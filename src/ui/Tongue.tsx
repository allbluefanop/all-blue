import { useEffect, useRef, useState } from 'react'
import { LANGS, keepLang, lang, setLang, t, type Lang } from '../i18n/index.ts'
import { Icon } from './Icon.tsx'

/** Choix de la langue, dans la barre du haut. */
export function Tongue() {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    addEventListener('pointerdown', away)
    return () => removeEventListener('pointerdown', away)
  }, [open])
  return <div className="tongue" ref={box} onKeyDown={(e) => { if (e.key === 'Escape' && open) { setOpen(false); box.current?.querySelector('button')?.focus() } }} onBlur={(e) => e.relatedTarget && !box.current?.contains(e.relatedTarget) && setOpen(false)}>
    <button className="now" aria-expanded={open} aria-label={`${t('Langue')} : ${LANGS[lang]}`} title={t('Langue')} onClick={() => setOpen(!open)}><Icon name="globe" size={20} /><b>{lang.toUpperCase()}</b></button>
    {open && <ul aria-label={t('Langue')}>{(Object.entries(LANGS) as [Lang, string][]).map(([id, name]) => <li key={id}><button lang={id} aria-pressed={id === lang} onClick={() => (id === lang ? setOpen(false) : setLang(id))}><b>{id.toUpperCase()}</b><span>{name}</span></button></li>)}</ul>}
  </div>
}

/** Les mêmes langues en boutons, pour l'accueil et les réglages. */
export const Langs = ({ before }: { /** Juste avant que la page se recharge. */ before?(): void }) => <div className="langs" role="group" aria-label={t('Langue')}>{(Object.entries(LANGS) as [Lang, string][]).map(([id, name]) => <button key={id} type="button" lang={id} aria-pressed={lang === id} onClick={() => { if (id === lang) return keepLang(); before?.(); setLang(id) }}>{name}</button>)}</div>
