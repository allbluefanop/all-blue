import { lang, t } from '../i18n/index.ts'

declare const __PAGES__: boolean
const BASE = { fr: ['./iles/', './personnages/', './batailles/', './pages/'], en: ['./en/islands/', './en/characters/', './en/battles/', './en/'], es: ['./es/islas/', './es/personajes/', './es/batallas/', './es/'] }[lang]

/** Accès aux pages simples : pour un appareil trop faible pour le globe, un lecteur d'écran ou un moteur de recherche. */
export function Doors() {
  if (!__PAGES__) return null
  return <nav className="doors" aria-label={t('Lire le site sans le globe')} onClick={(e) => e.stopPropagation()}>
    <b>{t('Lire le site sans le globe')}</b>{[t('Îles'), t('Personnages'), t('Batailles'), t('Toutes les pages')].map((name, i) => <a key={name} href={BASE[i]}>{name}</a>)}
  </nav>
}
