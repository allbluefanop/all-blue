// Vérifie la cohérence des données : `npm run check`
import { ARCS, CREWS, LATEST_CHAPTER, LATEST_EPISODE, PLACE, PLACES, PONEGLYPHS } from '../src/data/index.ts'
import { existsSync } from 'node:fs'
import { SCATTER } from '../src/data/scatter.ts'
import { IMAGES } from '../src/data/images.ts'
import { PEOPLE } from '../src/data/people.ts'
import { TALES } from '../src/data/tales.ts'
import { CREW_LOG } from '../src/data/logbook.ts'
import { BATTLES } from '../src/data/battles.ts'
import { CLIPS } from '../src/data/clips.ts'
import { CHARACTERS } from '../src/data/codex.ts'
import { DOSSIERS } from '../src/data/dossiers.ts'
import { PEOPLES } from '../src/data/peoples.ts'
import { FACTIONS } from '../src/data/factions.ts'
import { FRUITS, WEAPONS, WORDS } from '../src/data/catalogue.ts'
import { SAGA } from '../src/data/saga.ts'
import { UNKNOWN } from '../src/data/pictures.ts'
import { QUESTIONS } from '../src/data/questions.ts'
import { NEWS } from '../src/data/news.ts'
import { SCENES } from '../src/data/scenes.ts'
import { HISTORY } from '../src/data/history.ts'
import { ALBUMS, SCORE, THEMES } from '../src/data/music.ts'
import { POSTERS } from '../src/data/posters.ts'
import PREVIEWS from '../src/data/previews.json' with { type: 'json' }
import { CAST, GROUPS } from '../src/data/cast.ts'
import { blanks } from '../src/data/site.ts'
import { SOUND_CREDITS } from '../src/data/credits.ts'
import { LINKS } from '../src/data/links.ts'
import { DEPTH } from '../src/data/depth.ts'
import { pagesOf } from '../src/ui/story.ts'
import { knownSteps } from '../src/globe/timeline.ts'
import { LANGS } from '../src/i18n/index.ts'
import { load, sources } from './i18n.ts'

const errors: string[] = []
const fail = (m: string) => errors.push(m)

if (PLACE.size !== PLACES.length) fail('ids de lieux en double')
for (const p of PLACES) {
  if (p.lon < -180 || p.lon > 180 || Math.abs(p.lat) > 80) fail(`${p.id} : coordonnées hors limites`)
  if (!p.lore.length) fail(`${p.id} : aucun lore`)
  for (const q of PLACES) {
    if (p.id >= q.id || !p.size || !q.size) continue
    const d = Math.hypot((p.lon - q.lon) * Math.cos((p.lat * Math.PI) / 180), p.lat - q.lat)
    if (d < (p.size + q.size) * 0.95 && !p.level && !q.level) fail(`${p.id} et ${q.id} se chevauchent`)
  }
}
for (const c of CREWS) {
  let last = -1
  for (const s of c.steps) {
    if (!PLACE.has(s.place)) fail(`${c.id} : lieu inconnu « ${s.place} »`)
    if (s.ch < last) fail(`${c.id} : étape ${s.place} (${s.ch}) avant la fin de la précédente (${last})`)
    last = s.until ?? s.ch
    if (last < s.ch || last > LATEST_CHAPTER) fail(`${c.id} : durée invalide à ${s.place}`)
    const seen = Math.max(s.ch, s.reveal ?? 0, c.ch)
    const place = PLACE.get(s.place)
    if (place && place.ch > seen) fail(`${c.id} : ${s.place} est révélé (${place.ch}) après l'étape (${seen})`)
  }
}
for (const p of PONEGLYPHS) if (p.place && !PLACE.has(p.place)) fail(`${p.id} : lieu inconnu`); else if (p.place && PLACE.get(p.place)!.ch > p.ch) fail(`${p.id} : connu avant son lieu`)
const file = (path: string) => { if (!existsSync(new URL(`../public/images/${path}`, import.meta.url))) fail(`image absente : ${path}`) }
for (const c of CREWS) for (const m of c.members) {
  if (!CAST.some((p) => p.id === m.photo)) fail(`${m.name} : absent de cast.ts`)
  for (const f of [m.photo, ...(m.looks ?? []).map((l) => l[1])]) file(`primes/${f}.webp`)
}
for (const k of UNKNOWN) fail(`image « ${k} » : aucune image de ce nom`)
for (const i of SCENES) file(i.src)
for (const [id, list] of Object.entries(IMAGES)) { if (!PLACE.has(id)) fail(`images : lieu inconnu « ${id} »`); for (const i of list) file(i.src) }
for (const [id, list] of Object.entries(PEOPLE)) { if (!PLACE.has(id)) fail(`personnages : lieu inconnu « ${id} »`); for (const [src] of list) file(`persos/${src}.webp`) }
ARCS.forEach((a, i) => {
  const n = ARCS[i + 1]
  if (n && (n.ch[0] !== a.ch[1] + 1 || n.ep[0] !== a.ep[1] + 1)) fail(`trou entre les arcs ${a.id} et ${n.id}`)
})

// Récits, journal et grand livre
for (const c of CREWS) {
  const tales = TALES[c.id] ?? {}, keys = c.steps.map((s) => `${s.place}@${s.ch}`)
  for (const k of keys) if (!tales[k]) fail(`récit absent : ${c.id} ${k}`)
  for (const [k, t] of Object.entries(tales)) {
    if (!keys.includes(k)) fail(`récit sans étape : ${c.id} ${k}`)
    for (const [ch] of [...t.story, ...(t.mer ? [t.mer] : [])]) if (ch > LATEST_CHAPTER) fail(`récit trop tardif : ${c.id} ${k}`)
  }
}
// « Laugh Tale » est une révélation du chapitre 967 : aucun texte plus ancien ne doit le dire
const early = (x: unknown, ch: number, at: string): void => {
  if (typeof x === 'string') { if (ch < 967 && /Laugh ?Tale/.test(x)) fail(`nom révélé trop tôt : ${at} « ${x.slice(0, 60)} »`) }
  else if (Array.isArray(x)) for (const y of x) early(y, typeof x[0] === 'number' ? x[0] : ch, at)
  else if (x && typeof x === 'object') { const o = x as Record<string, unknown>, c = typeof o.ch === 'number' ? o.ch : ch; for (const k in o) if (!['name', 'known', 'id'].includes(k) || (k === 'name' && !o.known)) early(o[k], c, `${at} ${o.id ?? ''}`) }
}
for (const [at, list] of Object.entries({ PLACES, DOSSIERS, FACTIONS, WORDS, QUESTIONS, CHARACTERS, BATTLES, HISTORY, TALES, DEPTH })) early(list, 0, at)
// Un voyage ne se tait jamais, quelle que soit la progression du visiteur, et ne raconte rien de plus tardif
for (const c of CREWS) for (let limit = c.ch; limit <= LATEST_CHAPTER; limit++) for (const step of knownSteps(c, limit)) for (const sailing of [true, false]) for (const mode of ['short', 'full'] as const) {
  const pages = pagesOf(c, { step, sailing }, limit, mode), at = `${c.id} ${step.place}@${step.ch}, chapitre ${limit}, ${mode}${sailing ? ', en mer' : ''}`
  if (!pages.length || pages.some(([, text]) => !text)) fail(`voyage muet : ${at}`)
  if (pages.some(([ch]) => ch > limit) || PLACE.get(step.place)!.ch > limit) fail(`voyage trop bavard : ${at}`)
}
for (const s of SCATTER) { file(`primes/${s.photo}.webp`); if ((PLACE.get(s.place)?.ch ?? Infinity) > s.from || s.notes[0].ch > s.from) fail(`deux ans : ${s.name} à « ${s.place} » est montré trop tôt ou sans texte`) }
for (const id of Object.keys(CREW_LOG)) if (!CREWS.some((c) => c.id === id)) fail(`journal : équipage inconnu « ${id} »`)
for (const id of Object.keys(DEPTH)) if (!PLACE.has(id)) fail(`en profondeur : lieu inconnu « ${id} »`)
const who = new Set(CHARACTERS.map((c) => c.id))
for (const c of CHARACTERS) { file(`${c.face}.webp`); for (const [p] of c.places ?? []) if (!PLACE.has(p)) fail(`${c.id} : lieu inconnu « ${p} »`) }
for (const e of [...HISTORY, ...BATTLES]) if (e.place && !PLACE.has(e.place)) fail(`« ${e.title} » : lieu inconnu « ${e.place} »`)
for (const [id, c] of Object.entries(CLIPS)) if (!BATTLES.some((b) => b.id === id && c.ch >= b.ch) || !/^[\w-]{11}$/.test(c.yt) || (c.cut && c.cut[0] >= c.cut[1])) fail(`extrait ${id} : combat inconnu, chapitre trop tôt ou adresse fausse`)
if (new Set(BATTLES.map((b) => b.id)).size !== BATTLES.length) fail('combats : ids en double')
for (const b of BATTLES) {
  const bad = (m: string) => fail(`combat ${b.id} : ${m}`)
  for (const f of b.faces.flat()) if (!CAST.some((c) => c.id === f)) bad(`personnage inconnu « ${f} »`)
  let ch = 0, ep = 0
  for (const r of b.rounds) {
    if (r.ch[0] < ch || r.ch[1] < r.ch[0] || r.ch[1] > LATEST_CHAPTER) bad(`chapitres ${r.ch} dans le désordre`)
    if (r.ep && (r.ep[0] < ep || r.ep[1] < r.ep[0] || r.ep[1] > LATEST_EPISODE)) bad(`épisodes ${r.ep} dans le désordre`)
    ch = r.ch[1]; if (r.ep) { ep = r.ep[1]; const arc = ARCS.find((a) => r.ch[0] >= a.ch[0] && r.ch[0] <= a.ch[1])!; if (r.ep[0] < arc.ep[0] - 2 || r.ep[0] > arc.ep[1] + 2) bad(`épisode ${r.ep[0]} hors de l'arc ${arc.id}`) }
  }
  if (b.end && b.end < b.ch) bad('finit avant de commencer')
  for (const l of [b.phases, b.after]) if (l.some((x, i) => x.ch < b.ch || x.ch > LATEST_CHAPTER || (i > 0 && x.ch < l[i - 1].ch))) bad('récit dans le désordre')
  if (b.turn && b.turn.ch < b.ch) bad('tournant avant le début')
  for (const i of [b.img, ...b.phases.map((x) => x.img)]) if (i) file(i.src)
}
const LONG = [...PEOPLES, ...SAGA, ...FACTIONS]
for (const x of [...HISTORY, ...DOSSIERS, ...DOSSIERS.flatMap((d) => d.parts), ...LONG, ...LONG.flatMap((d) => d.parts)]) {
  if (x.ch > LATEST_CHAPTER) fail(`« ${x.title} » : chapitre trop tardif`)
  if (x.img) { file(x.img.src); if ((x.img.ch ?? 0) > LATEST_CHAPTER) fail(`« ${x.title} » : image trop tardive`) }
}
for (const d of LONG) {
  if (d.place && !PLACE.has(d.place)) fail(`page ${d.id} : lieu inconnu « ${d.place} »`)
  for (const f of d.folk) if (!CAST.some((c) => c.id === f)) fail(`page ${d.id} : personnage inconnu « ${f} »`)
  for (const f of d.facts) if (f.ch < d.ch) fail(`page ${d.id} : « ${f.k} » précède la page`)
}
for (const d of [...DOSSIERS, ...LONG]) d.parts.reduce((ch, p) => { if (p.ch < ch) fail(`${d.id} : « ${p.title} » dans le désordre`); return p.ch }, 0)
for (const d of [...DOSSIERS, ...LONG]) for (const p of d.parts) if (p.ch < d.ch) fail(`${d.id} : « ${p.title} » précède le dossier`)
for (const h of HISTORY) for (const m of h.more ?? []) if (m.ch < h.ch || m.ch > LATEST_CHAPTER) fail(`« ${h.title} » : détail au mauvais chapitre (${m.ch})`)

for (const a of ARCS) {
  const d = SAGA.find((x) => x.id === a.id)
  if (!d) fail(`récit : arc ${a.id} absent`)
  else for (const p of d.parts) if (p.ch > a.ch[1]) fail(`récit ${a.id} : « ${p.title} » sort de l'arc`)
}
for (const f of FACTIONS) if (f.group && !GROUPS[f.group]) fail(`équipage ${f.id} : groupe inconnu « ${f.group} »`)
const eaten = new Set(CAST.flatMap((c) => (c.fruit ?? []).map(([, name]) => name)).filter(Boolean))
for (const f of FRUITS) if (!eaten.delete(f.name)) fail(`fruit « ${f.name} » : aucun porteur, ou en double`)
for (const name of eaten) fail(`fruit « ${name} » : absent de catalogue.ts`)
for (const w of WEAPONS) for (const o of w.owners) if (!CAST.some((c) => c.id === o)) fail(`arme « ${w.name} » : personnage inconnu « ${o} »`)
for (const x of [...WEAPONS, ...WORDS]) if (x.ch > LATEST_CHAPTER || x.more?.some((m) => m.ch <= x.ch || m.ch > LATEST_CHAPTER)) fail(`« ${x.name} » : chapitre faux`)

// Personnages et liens du grand livre
const cast = new Map(CAST.map((c) => [c.id, c]))
if (cast.size !== CAST.length) fail('personnages : ids en double')
for (const c of CAST) {
  if (!who.has(c.id) && !c.name) fail(`${c.id} : ni nom ni grande fiche`)
  if (c.face) file(`persos/${c.face}.webp`)
  for (const g of [c.group, ...(c.moves ?? []).map((m) => m[1])]) if (!GROUPS[g]) fail(`${c.id} : groupe inconnu « ${g} »`)
  for (const p of c.past ?? []) if (p.ch < c.ch || p.ch > LATEST_CHAPTER) fail(`${c.id} : récit au mauvais chapitre (${p.ch})`)
  for (const f of [c.names, c.moves, c.nick, c.bounty]) if (f && f.some(([ch], i) => ch > LATEST_CHAPTER || (i > 0 && ch < f[i - 1][0]))) fail(`${c.id} : faits en désordre`)
}
for (const c of CHARACTERS) if (!cast.has(c.id)) fail(`${c.id} : grande fiche sans ligne dans cast.ts`)
const pairs = new Set<string>()
for (const [a, kind, b] of LINKS) {
  for (const x of [a, b]) if (!cast.has(x)) fail(`lien : personnage inconnu « ${x} »`)
  if (a === b || pairs.has(`${a} ${kind} ${b}`)) fail(`lien en double : ${a} ${kind} ${b}`)
  pairs.add(`${a} ${kind} ${b}`)
}
// Quiz et nouveautés : chaque renvoi mène quelque part, et une question n'arrive pas avant la page qu'elle cite
const twice = new Set<string>()
for (const q of QUESTIONS) {
  if (twice.has(q.id) || new Set(q.a).size !== 4) fail(`question ${q.id} : id ou réponse en double`)
  twice.add(q.id)
  const target = !q.go ? { ch: 0 } : q.go[0] === 'people' ? CAST.find((p) => p.id === q.go![1]) : q.go[0] === 'place' ? PLACE.get(q.go[1]) : q.go[0] === 'words' ? WORDS.find((w) => w.name === q.go![1]) : undefined
  if (!target) fail(`question ${q.id} : page inconnue « ${q.go} »`)
  else if (target.ch > q.ch) fail(`question ${q.id} (${q.ch}) : sa page n'apparaît qu'au chapitre ${target.ch}`)
}
if (new Set(NEWS.map((x) => x.id)).size !== NEWS.length) fail('nouveautés : id en double')
// Musiques et vraies affiches
for (const id of [...THEMES.flatMap((x) => x.id ?? []), ...SCORE.map((x) => x.id), ...ALBUMS.map((x) => x.id)]) if (!(id in PREVIEWS)) fail(`musique ${id} : absente de previews.json (node scripts/music.ts)`)
for (const x of SCORE) for (const p of x.places ?? []) if (!PLACE.has(p)) fail(`musique « ${x.name} » : lieu inconnu « ${p} »`)
for (const x of SCORE) if (x.crew && !CREWS.some((c) => c.id === x.crew)) fail(`musique « ${x.name} » : équipage inconnu`)
for (const key of POSTERS) {
  file(`affiches/${key}.webp`)
  const [id, ch] = [key.slice(0, key.lastIndexOf('-')), +key.slice(key.lastIndexOf('-') + 1)]
  const sums = CREWS.flatMap((c) => c.members).find((m) => m.photo === id)?.bounties ?? cast.get(id)?.bounty ?? []
  if (!sums.some(([at]) => at === ch)) fail(`affiche ${key} : aucune prime à ce chapitre`)
}
if (!SOUND_CREDITS.length) fail('sons : aucun crédit')
for (const s of ['sea', 'wind', 'gulls', 'snow', 'forest', 'jungle', 'marsh', 'night', 'rain', 'under', 'fire', 'gull1', 'gull2', 'gull3', 'thunder1', 'thunder2', 'thunder3']) if (!existsSync(new URL(`../public/sounds/${s}.mp3`, import.meta.url))) fail(`son absent : ${s}`)

// Traductions : rien d'oublié, mêmes variables et mêmes paragraphes que le français
const texts = sources(), marks = (s: string) => (s.match(/\{\w+\}|\n/g) ?? []).sort().join()
for (const lang of Object.keys(LANGS).filter((l) => l !== 'fr')) {
  const dict = load(lang), lost = texts.filter((s) => !(s in dict))
  if (lost.length) fail(`${lang} : ${lost.length} textes à traduire (node scripts/i18n.ts ${lang})`)
  for (const s of texts) if (dict[s] && marks(dict[s]) !== marks(s)) fail(`${lang} : variables ou paragraphes différents pour « ${s.slice(0, 50)} »`)
}

// En ligne, le site doit dire qui le tient et où il est hébergé
if (process.env.SITE_URL && blanks().length) fail(`src/data/site.ts à remplir avant la mise en ligne : ${blanks().join(', ')}`)

if (errors.length) { console.error(errors.join('\n')); process.exit(1) }
console.log(`Données valides : ${PLACES.length} lieux, ${PLACES.reduce((n, p) => n + p.lore.length, 0)} passages de lore, ${CREWS.length} équipages, ${CAST.length} personnages, ${LINKS.length} liens.`)
