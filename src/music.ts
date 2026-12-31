import { duck } from './sound.ts'
import PREVIEWS from './data/previews.json'

/**
 * Lecteur des extraits officiels (Apple Music, environ 30 secondes chacun). Rien n'est stocké sur le site.
 * Une seule balise audio pour tout le site : en voyage elle enchaîne une liste, dans le grand livre elle joue un titre.
 */
interface Clip { album: number; art: string; play?: string }
const clips = PREVIEWS as Record<string, Clip>
export const clipOf = (id?: number): Clip | undefined => (id ? clips[id] : undefined)
/** Lien qui s'ouvre dans la boutique du pays du visiteur. */
export const appleLink = (id: number) => { const c = clips[id]; return `https://geo.music.apple.com/album/${c.album}${c.album === id ? '' : `?i=${id}`}` }

/** Silence d'un instant : iOS n'autorise la musique que si la balise a déjà joué pendant un geste. */
const HUSH = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='
/** L'intro joue plus fort que le fond d'un voyage. */
let boost = 1
let el: HTMLAudioElement | null = null, ctx: AudioContext, gain: GainNode, queue: number[] = [], now = 0, volume = 0.1, fade = 0, next = 0, wanted = false
const failed = new Set<number>(), retried = new Set<number>()
const listeners = new Set<(id: number) => void>()
/** Suit le titre en cours (0 : silence). */
export const onMusic = (f: (id: number) => void) => { listeners.add(f); f(now); return () => void listeners.delete(f) }
const tell = (id: number) => { now = id; duck(id > 0); for (const f of listeners) f(id) }

function audio() {
  if (el) return el
  el = new Audio()
  el.preload = 'none'
  el.crossOrigin = 'anonymous'
  // Le volume passe par Web Audio : iOS ignore celui de la balise. Le compresseur évite les écarts entre vieux disques et titres récents
  ctx = new AudioContext()
  gain = new GainNode(ctx, { gain: 0 })
  ctx.createMediaElementSource(el).connect(new DynamicsCompressorNode(ctx, { threshold: -24, ratio: 5, attack: 0.01, release: 0.4 })).connect(gain).connect(ctx.destination)
  el.onended = () => { if (el!.src.startsWith('data:')) return; const [first, ...rest] = queue; queue = [...rest, first]; next = window.setTimeout(() => (queue.length ? start(queue[0]) : tell(0)), 900) }
  el.onerror = () => { if (now) void repair(now) }
  document.addEventListener('visibilitychange', () => { if (!now) return; if (document.hidden) el!.pause(); else if (wanted) void el!.play().catch(() => {}) })
  return el
}
/** L'adresse d'un extrait peut changer : on la redemande une fois à Apple, sinon on passe au titre suivant. */
async function repair(id: number) {
  if (!retried.has(id)) {
    retried.add(id)
    try {
      const r = await fetch(`https://itunes.apple.com/lookup?id=${id}&country=jp`), url = (await r.json()).results[0]?.previewUrl as string | undefined
      if (url) { clips[id].play = url; if (now === id && wanted) start(id); return }
    } catch { /* hors ligne */ }
  }
  failed.add(id)
  queue = queue.filter((x) => x !== id)
  if (now === id) { if (wanted && queue.length) start(queue[0]); else tell(0) }
}
const level = (to: number, slow = 0.1) => { gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.setTargetAtTime(to, ctx.currentTime, slow) }
function ramp(to: number, done?: () => void) {
  clearTimeout(fade)
  level(to, 0.25)
  if (done) fade = window.setTimeout(done, 900)
}
function start(id: number) {
  const a = audio()
  clearTimeout(next)
  a.src = clips[id].play!
  void ctx.resume()
  tell(id)
  a.play().then(() => ramp(volume * boost)).catch((e: DOMException) => { if (e.name === 'NotAllowedError') { wanted = false; tell(0) } })
}

/** À appeler dans un clic, avant une musique lancée plus tard. */
export function wakeMusic() {
  const a = audio()
  void ctx.resume()
  if (now) return
  a.src = HUSH
  void a.play().catch(() => {})
}
/** Joue une liste en boucle. Le titre en cours continue s'il en fait partie. */
export function playMusic(ids: number[], power = 1) {
  boost = power
  const list = ids.filter((id) => clips[id]?.play && !failed.has(id))
  if (!list.length) return stopMusic()
  wanted = true
  queue = list
  if (now && list.includes(now)) { queue = [now, ...list.filter((x) => x !== now)]; ramp(volume * boost); return }
  clearTimeout(next)
  if (now && !el!.paused) ramp(0, () => wanted && start(queue[0]))
  else start(list[0])
}
export function stopMusic() {
  wanted = false
  queue = []
  clearTimeout(next)
  if (!now) return
  tell(0)
  ramp(0, () => el!.pause())
}
/** Réglage de 0 à 1. La courbe est douce : la musique reste un fond, même à mi-course. */
export function setMusicVolume(v: number) { volume = v * v * 0.6; if (el && now) level(volume * boost) }
