import type { Biome } from './data/types.ts'

/**
 * Ambiance sonore : de vrais enregistrements libres (`public/sounds`, crédits dans `src/data/credits.ts`), mélangés selon l'endroit regardé.
 * La musique est à part (`src/music.ts`). Les fichiers ne se chargent qu'une fois le son allumé, et seulement ceux dont la zone a besoin.
 */
export interface Mood { alt: number; storm: number; battle: number; sailing: boolean; night: number; /** Île la plus proche, et sa présence de 0 à 1. */ zone: Biome | null; near: number }
export interface Volumes { all: number; sea: number; wind: number; life: number; music: number }
export const DEFAULT_VOLUMES: Volumes = { all: 0.1, sea: 0.2, wind: 0.35, life: 0.55, music: 0.15 }

type Loop = 'sea' | 'wind' | 'gulls' | 'snow' | 'forest' | 'jungle' | 'marsh' | 'night' | 'rain' | 'under' | 'fire'
type Shot = 'gull1' | 'gull2' | 'gull3' | 'thunder1' | 'thunder2' | 'thunder3'
const BUS: Record<Loop, 'sea' | 'wind' | 'life'> = { sea: 'sea', under: 'sea', wind: 'wind', gulls: 'life', snow: 'wind', forest: 'life', jungle: 'life', marsh: 'life', night: 'life', rain: 'life', fire: 'life' }
/**
 * Ce que l'on entend de près sur chaque type d'île : [boucle, force, 'j' de jour seulement ou 'n' de nuit].
 * Les oiseaux suivent le climat : forêt tempérée, oiseaux tropicaux dans la jungle, mouettes au port, aucun dans la neige, le désert ou les cendres.
 */
const ZONES: Record<Biome, [Loop, number, ('j' | 'n')?][]> = {
  plaine: [['forest', 0.7, 'j'], ['night', 0.5, 'n']], arbre: [['forest', 0.9, 'j'], ['night', 0.5, 'n']], japon: [['forest', 0.6, 'j'], ['night', 0.6, 'n']], gateau: [['forest', 0.45, 'j'], ['night', 0.35, 'n']],
  jungle: [['jungle', 0.9, 'j'], ['jungle', 0.3, 'n'], ['night', 0.4, 'n']], elephant: [['jungle', 0.7, 'j'], ['night', 0.5, 'n']], mangrove: [['marsh', 0.6], ['jungle', 0.35, 'j']],
  ville: [['gulls', 0.4, 'j'], ['night', 0.35, 'n']], navire: [['gulls', 0.4, 'j']], forteresse: [['gulls', 0.35, 'j'], ['wind', 0.15]], roche: [['gulls', 0.3, 'j'], ['wind', 0.3]],
  neige: [['snow', 0.8]], desert: [['wind', 0.55]], techno: [['wind', 0.25], ['snow', 0.2]], volcan: [['fire', 0.7], ['wind', 0.3]], brume: [['marsh', 0.45], ['wind', 0.3], ['night', 0.35, 'n']],
  nuage: [['wind', 0.35], ['jungle', 0.35, 'j']], bulle: [['under', 1]],
}

let ctx: AudioContext | null = null
let master: GainNode, noise: AudioBuffer, volumes = DEFAULT_VOLUMES
const buses = {} as Record<'sea' | 'wind' | 'life', GainNode>
const loops = new Map<Loop, GainNode | 'loading'>(), shots = new Map<Shot, AudioBuffer | 'loading'>()
let gull = 0, boom = 0, on = false, under = 1

/** Durée du raccord caché au début et à la fin de chaque fichier (l'encodage MP3 ajoute un blanc). */
const PAD = 0.25
const load = async (name: string) => {
  const r = await fetch(`${import.meta.env.BASE_URL}sounds/${name}.mp3`)
  if (!r.ok) throw new Error(`${name} : ${r.status}`)
  return ctx!.decodeAudioData(await r.arrayBuffer())
}
function level(name: Loop, gain: number, slow = 1.2) {
  const l = loops.get(name)
  if (l && l !== 'loading') { l.gain.setTargetAtTime(gain, ctx!.currentTime, slow); return }
  if (l || gain < 0.01) return
  loops.set(name, 'loading')
  load(name).then((buffer) => {
    const src = new AudioBufferSourceNode(ctx!, { buffer, loop: true, loopStart: PAD, loopEnd: buffer.duration - PAD }), g = new GainNode(ctx!, { gain: 0 })
    src.connect(g).connect(buses[BUS[name]]); src.start(0, PAD + Math.random() * (buffer.duration - PAD * 2))
    loops.set(name, g)
  }).catch((e) => console.warn('Son absent', e)) // le reste de l'ambiance continue
}
function shot(name: Shot, gain: number, rate = 1) {
  const b = shots.get(name)
  if (!b) { shots.set(name, 'loading'); load(name).then((x) => shots.set(name, x)).catch((e) => console.warn('Son absent', e)) }
  if (!b || b === 'loading') return
  const src = new AudioBufferSourceNode(ctx!, { buffer: b, playbackRate: rate }), g = new GainNode(ctx!, { gain }), pan = new StereoPannerNode(ctx!, { pan: Math.random() * 1.4 - 0.7 })
  src.connect(g).connect(pan).connect(buses.life); src.start()
}

function start() {
  ctx = new AudioContext()
  master = new GainNode(ctx, { gain: 0 })
  // Limiteur : jamais de pic, même quand tout sonne en même temps
  master.connect(new DynamicsCompressorNode(ctx, { threshold: -14, ratio: 8, attack: 0.004, release: 0.25 })).connect(ctx.destination)
  for (const b of ['sea', 'wind', 'life'] as const) { buses[b] = new GainNode(ctx, { gain: volumes[b] }); buses[b].connect(master) }
  noise = new AudioBuffer({ length: ctx.sampleRate * 3, sampleRate: ctx.sampleRate })
  const d = noise.getChannelData(0)
  for (let i = 0, low = 0; i < d.length; i++) { low = 0.98 * low + 0.02 * (Math.random() * 2 - 1); d[i] = low * 6 + (Math.random() * 2 - 1) * 0.15 }
}

/** Canon lointain : claquement sec, corps grave, puis écho sur l'eau. */
function cannon(force: number) {
  const now = ctx!.currentTime, out = new GainNode(ctx!, { gain: force }), pan = new StereoPannerNode(ctx!, { pan: Math.random() * 1.6 - 0.8 }), rate = 0.85 + Math.random() * 0.3
  out.connect(pan).connect(buses.life)
  const burst = (at: number, freq: number, end: number, length: number, gain: number) => {
    const src = new AudioBufferSourceNode(ctx!, { buffer: noise, playbackRate: rate }), f = new BiquadFilterNode(ctx!, { type: 'lowpass', frequency: freq }), g = new GainNode(ctx!, { gain: 0 })
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + 0.006); g.gain.exponentialRampToValueAtTime(0.001, at + length); f.frequency.setValueAtTime(freq, at); f.frequency.exponentialRampToValueAtTime(end, at + length)
    src.connect(f).connect(g).connect(out); src.start(at, Math.random(), length)
  }
  burst(now, 2600, 200, 0.18, 0.5); burst(now + 0.01, 420, 50, 1.3, 1); burst(now + 0.45, 240, 50, 1.9, 0.3)
  const o = new OscillatorNode(ctx!, { frequency: 92 * rate }), g = new GainNode(ctx!, { gain: 0.8 })
  o.frequency.exponentialRampToValueAtTime(32, now + 0.3); g.gain.exponentialRampToValueAtTime(0.001, now + 0.55)
  o.connect(g).connect(out); o.start(now); o.stop(now + 0.6)
}

/** Coup de paume de Kuma : un choc sourd, puis l'air qui se déchire en s'éloignant. */
export function blow(force: number) {
  if (!ctx || !on) return
  const now = ctx.currentTime, out = new GainNode(ctx, { gain: force })
  out.connect(buses.life)
  const o = new OscillatorNode(ctx, { frequency: 78 }), g = new GainNode(ctx, { gain: 0 })
  g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(1, now + 0.012); g.gain.exponentialRampToValueAtTime(0.001, now + 0.9); o.frequency.exponentialRampToValueAtTime(27, now + 0.5)
  o.connect(g).connect(out); o.start(now); o.stop(now + 1)
  const src = new AudioBufferSourceNode(ctx, { buffer: noise }), f = new BiquadFilterNode(ctx, { type: 'bandpass', Q: 0.8, frequency: 1500 }), a = new GainNode(ctx, { gain: 0 })
  a.gain.setValueAtTime(0, now); a.gain.linearRampToValueAtTime(0.5, now + 0.05); a.gain.exponentialRampToValueAtTime(0.001, now + 1.8); f.frequency.exponentialRampToValueAtTime(190, now + 1.7)
  src.connect(f).connect(a).connect(out); src.start(now, Math.random(), 1.9)
}

export function setVolumes(v: Volumes) {
  volumes = v
  if (!ctx) return
  for (const b of ['sea', 'wind', 'life'] as const) buses[b].gain.setTargetAtTime(v[b], ctx.currentTime, 0.1)
  if (on) master.gain.setTargetAtTime(v.all * under, ctx.currentTime, 0.1)
}

/** Le navigateur n'autorise le son qu'après un geste : à appeler depuis un clic. */
export function setSound(yes: boolean) {
  on = yes
  if (on && !ctx) start()
  if (!ctx) return
  if (on) void ctx.resume()
  master.gain.setTargetAtTime(on ? volumes.all * under : 0, ctx.currentTime, 0.4)
  if (!on) setTimeout(() => { if (!on) void ctx!.suspend() }, 2500)
}

// Onglet caché : on se tait
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (ctx && on) void (document.hidden ? ctx.suspend() : ctx.resume()) })

/** Baisse l'ambiance pendant qu'une musique joue. */
export function duck(yes: boolean) { under = yes ? 0.4 : 1; if (ctx && on) master.gain.setTargetAtTime(volumes.all * under, ctx.currentTime, 0.5) }

/** Force voulue de chaque boucle pour un endroit donné. En mer, des mouettes accompagnent toujours le vent ; jamais de voix humaines. */
export function mix(m: Mood): Record<Loop, number> {
  const low = Math.max(0, Math.min(1, (13 - m.alt) / 10)), under = m.zone === 'bulle' ? m.near : 0, day = 1 - m.night
  const out: Record<Loop, number> = { sea: (0.12 + low * 0.5) * (1 - m.near * 0.45) + (m.sailing ? 0.12 : 0), wind: 0.05 + (1 - low) * 0.1 + m.storm * 0.35, gulls: (0.2 + low * 0.2) * (0.25 + day * 0.75) * (1 - m.near) * (1 - m.storm * 0.7), snow: 0, forest: 0, jungle: 0, marsh: 0, night: 0, rain: m.storm * 0.55, under: 0, fire: m.battle * 0.7 }
  if (m.zone) for (const [name, force, when] of ZONES[m.zone]) out[name] += force * m.near * (when === 'j' ? day : when === 'n' ? m.night : 1) * (1 - m.storm * 0.5)
  if (m.zone === 'nuage') out.sea *= 1 - m.near * 0.8
  for (const k of Object.keys(out) as Loop[]) if (k !== 'under') out[k] *= 1 - under
  return out
}

/** Appelé quelques fois par seconde : l'ambiance suit la caméra. */
export function setMood(m: Mood) {
  if (!ctx || ctx.state !== 'running') return
  const want = mix(m), now = ctx.currentTime, pick = 1 + Math.floor(Math.random() * 3), sea = m.near < 0.4 || (!!m.zone && ZONES[m.zone].some(([k]) => k === 'gulls'))
  for (const k of Object.keys(want) as Loop[]) level(k, want[k])
  if (now > gull) { gull = now + 9 + Math.random() * 20; if (sea && m.alt < 8 && m.night < 0.5 && m.storm < 0.3) shot(`gull${pick}` as Shot, 0.3 + Math.random() * 0.25, 0.92 + Math.random() * 0.16) }
  if (m.battle > 0 && now > boom) { boom = now + 0.9 + Math.random() * 3; cannon(m.battle * 0.55) }
  else if (m.storm > 0.35 && now > boom) { boom = now + 7 + Math.random() * 11; shot(`thunder${pick}` as Shot, m.storm * 0.8, 0.9 + Math.random() * 0.2) }
}
