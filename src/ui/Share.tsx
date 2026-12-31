import { useEffect, useState } from 'react'
import { t } from '../i18n/index.ts'
import { Icon } from './Icon.tsx'

/** Partage l'adresse de la page ouverte : menu du téléphone, ou copie sur ordinateur. */
export function Share() {
  const [copied, setCopied] = useState(false)
  useEffect(() => { if (!copied) return; const id = setTimeout(() => setCopied(false), 2200); return () => clearTimeout(id) }, [copied])
  const share = async () => {
    const url = location.href
    if (matchMedia('(pointer: coarse)').matches && navigator.share) return navigator.share({ title: document.title, url }).catch(() => { /* partage annulé */ })
    try { await navigator.clipboard.writeText(url); setCopied(true) } catch { prompt(t('Copie ce lien'), url) }
  }
  return <><button className="icon share" data-done={copied || undefined} onClick={share} aria-label={t('Partager cette page')} title={t('Partager cette page')}><Icon name={copied ? 'check' : 'share'} /></button>
    <span className="copied" role="status">{copied && t('Lien copié')}</span></>
}
