import { t } from '../i18n/index.ts'
import { LATEST_CHAPTER, LATEST_EPISODE, episodeToChapter } from '../data/index.ts'

export interface Progress { medium: 'manga' | 'anime'; value: number }
const KEY = 'op-globe-progress'

export const maxOf = (m: Progress['medium']) => (m === 'manga' ? LATEST_CHAPTER : LATEST_EPISODE)
export const limitOf = (p: Progress) => (p.medium === 'manga' ? p.value : episodeToChapter(p.value))
export const labelOf = (p: Progress) =>
  p.medium === 'manga' && p.value === LATEST_CHAPTER ? t('Tout visible') : t(p.medium === 'manga' ? 'Chapitre {n}' : 'Épisode {n}', { n: p.value })

export function loadProgress(): Progress | null {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Progress | null
    return p && (p.medium === 'manga' || p.medium === 'anime') && p.value >= 1 && p.value <= maxOf(p.medium) ? p : null
  } catch { return null }
}
export function saveProgress(p: Progress) {
  try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* navigation privée : on continue sans mémoriser */ }
}
