import { SITE } from './data/site.ts'

/**
 * Compteur de visites GoatCounter : ni cookie, ni script extérieur, juste l'adresse de la page ouverte.
 * Les essais en local, les robots et les visiteurs qui refusent ne sont pas comptés.
 */
export const NO_COUNT = 'op-globe-sans-compteur'
const asked = () => { const n = navigator as Navigator & { globalPrivacyControl?: boolean }; return n.globalPrivacyControl === true || n.doNotTrack === '1' }
/** Le navigateur demande déjà à ne pas être suivi : le réglage du site n'a plus d'effet. */
export const refusedByBrowser = asked
export const counted = () => { try { return !asked() && localStorage.getItem(NO_COUNT) === null } catch { return !asked() } }
export const setCounted = (on: boolean) => { try { if (on) localStorage.removeItem(NO_COUNT); else localStorage.setItem(NO_COUNT, '1') } catch { /* navigation privée */ } }

export function countVisit(page: string) {
  if (!SITE.stats || !location.href.startsWith(SITE.home) || navigator.webdriver || !counted()) return
  // `q` : la fin de l'adresse (« ?ref=tiktok »), pour savoir quel lien amène du monde
  const q = new URLSearchParams({ p: page, r: document.referrer, s: String(screen.width), q: location.search, rnd: Math.random().toString(36).slice(2, 7) })
  navigator.sendBeacon?.(`https://${SITE.stats}.goatcounter.com/count?${q}`)
}
