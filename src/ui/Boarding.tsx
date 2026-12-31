import { useEffect, useState } from 'react'
import { t } from '../i18n/index.ts'
import { Logo } from './Logo.tsx'

/** Écran d'attente : les îles se préparent maintenant pour que rien ne ralentisse ensuite. */
export function Boarding({ load, again, onDone }: { /** De 0 à 1. */ load: number; /** Le visiteur était déjà entré : l'écran ne paraît que s'il faut vraiment attendre. */ again: boolean; onDone(): void }) {
  const [leaving, setLeaving] = useState(false), [slow, setSlow] = useState(false), full = load >= 1
  useEffect(() => { const id = setTimeout(() => setSlow(true), 15000); return () => clearTimeout(id) }, [])
  // Un court délai : après un changement de progression, le globe recompte d'abord ses îles
  useEffect(() => { if (!full) return; const id = setTimeout(() => setLeaving(true), 200); return () => clearTimeout(id) }, [full])
  useEffect(() => { if (!leaving) return; const id = setTimeout(onDone, 450); return () => clearTimeout(id) }, [leaving, onDone])
  const n = Math.round(load * 100)
  return <div className={`boarding${again ? ' again' : ''}${leaving ? ' out' : ''}`} role="status">
    <Logo />
    <div className="gauge" role="progressbar" aria-label={t('Chargement des îles')} aria-valuenow={n}><i style={{ transform: `scaleX(${load})` }} /></div>
    <p>{t('Les îles se préparent… {n} %', { n })}</p>
    {slow && !leaving && <button className="quiet" onClick={() => setLeaving(true)}>{t('Entrer sans attendre')}</button>}
  </div>
}
