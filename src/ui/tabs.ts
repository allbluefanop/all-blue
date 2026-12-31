import { t } from '../i18n/index.ts'

/** Les pages du livre, rangées en six familles. */
export const FAMILIES = [
  { name: t('Histoire'), tabs: [['story', t('Récit')], ['history', t('Histoire du monde')], ['dossiers', t('Dossiers')]] },
  { name: t('Personnages'), tabs: [['people', t('Tous les personnages')], ['crews', t('Équipages')], ['peoples', t('Peuples')], ['compare', t('Comparer')]] },
  { name: t('Combats'), tabs: [['battles', t('Batailles')], ['fruits', t('Fruits du démon')], ['weapons', t('Armes')]] },
  { name: t('Encyclopédie'), tabs: [['words', t('Lexique')], ['music', t('Musiques')]] },
  { name: t('Carnet'), tabs: [['notebook', t('Mon carnet')], ['quiz', t('Quiz')], ['news', t('Nouveautés')]] },
  { name: t('Le site'), tabs: [['contact', t('Contact')], ['legal', t('Mentions légales')], ['privacy', t('Vie privée')], ['credits', t('Crédits')]] },
] as const
export type Tab = (typeof FAMILIES)[number]['tabs'][number][0] | 'home'
export const TAB_IDS: Tab[] = FAMILIES.flatMap((f) => f.tabs.map(([id]) => id))
