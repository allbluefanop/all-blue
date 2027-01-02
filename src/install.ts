/** Installer le site comme une application : Chrome et Edge le proposent, Safari le fait depuis son menu. */
interface Offer extends Event { prompt(): Promise<unknown> }
let offer: Offer | null = null
const watchers = new Set<() => void>(), set = (o: Offer | null) => { offer = o; for (const f of watchers) f() }

/** À appeler dès l'ouverture : le navigateur n'envoie sa proposition qu'une fois. */
export function watchInstall() {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); set(e as Offer) })
  addEventListener('appinstalled', () => set(null))
}
export const onInstall = (f: () => void) => { watchers.add(f); return () => void watchers.delete(f) }
/** La proposition ne sert qu'une fois : le navigateur en renvoie une autre s'il le souhaite. */
export const install = () => { const o = offer; set(null); void o?.prompt() }

export type Way = 'button' | 'iphone' | 'mac' | 'menu' | null
/** Comment installer ici ; `null` : déjà dans l'application, ou navigateur qui ne sait pas faire. */
export function installWay(): Way {
  if (matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone) return null
  if (offer) return 'button'
  const ua = navigator.userAgent, mac = /Macintosh/.test(ua)
  if (/iPhone|iPad/.test(ua) || (mac && navigator.maxTouchPoints > 1)) return 'iphone'
  if (/Chrome|Android/.test(ua)) return 'menu'
  return mac && /Safari/.test(ua) ? 'mac' : null
}
