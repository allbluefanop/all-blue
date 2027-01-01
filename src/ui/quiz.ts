import { ARCS, PLACES, placeName } from '../data/index.ts'
import { LATEST_CHAPTER, episodeToChapter } from '../data/arcs.ts'
import { BATTLES } from '../data/battles.ts'
import { WEAPONS, WORDS } from '../data/catalogue.ts'
import { HISTORY } from '../data/history.ts'
import { IMAGES } from '../data/images.ts'
import { LINKS } from '../data/links.ts'
import { THEMES as SONGS } from '../data/music.ts'
import { QUESTIONS, type Question, type Theme } from '../data/questions.ts'
import { rng } from '../globe/math.ts'
import { lang, num, t } from '../i18n/index.ts'
import { items } from './Catalogue.tsx'
import { memberOf } from './Poster.tsx'
import type { Tab } from './tabs.ts'
import { PEOPLE, PERSON, groupName, groupOf, nameOf, plain, ties, type Person } from './family.ts'

export type Level = 'easy' | 'mid' | 'nova' | 'hard' | 'king'
export type Pick = Theme | 'all'
export const THEMES: [Pick, string][] = [['all', t('Tout mélangé')], ['people', t('Personnages')], ['world', t('Lieux et navigation')], ['powers', t('Pouvoirs et armes')], ['story', t('Histoire')], ['bounties', t('Primes')]]
/** Du plus simple au plus dur. `time` : secondes par question, hors temps de lecture. */
export const LEVELS: { id: Level; name: string; note: string; time: number }[] = [
  { id: 'easy', name: t('Mousse'), note: t('Les héros et les grands moments. Quatre choix.'), time: 0 },
  { id: 'mid', name: t('Pirate'), note: t('Pour qui suit bien. Les mauvaises réponses se ressemblent.'), time: 0 },
  { id: 'nova', name: t('Supernova'), note: t('Seconds rôles, chiffres et détails.'), time: 30 },
  { id: 'hard', name: t('Empereur'), note: t('Six choix, visages en gros plan, dates et chapitres.'), time: 20 },
  { id: 'king', name: t('Roi des pirates'), note: t("L'infime détail. Une partie des noms est à écrire soi-même."), time: 15 },
]
export const ROUND = 10

export interface Option { label: string; face?: Person }
export interface Clue { name?: string; text?: string; face?: Person; img?: string; /** Gros plan : grossissement, puis point visé en %. */ zoom?: [number, number, number] }
export interface Ask {
  key: string; ask: string; clue?: Clue; options: Option[]; right: number; why?: string; go?: { tab: Tab; id: string } | { place: string }
  /** Réponse à écrire : toutes les personnes acceptées. */
  typed?: Person[]
  /** Niveau réel de la question : le défi du jour les mélange. */
  level: Level; time: number
}

type Draft = Pick2<Ask> & { good: Option; bad: Option[] }
type Pick2<T> = Omit<T, 'options' | 'right' | 'level' | 'time'>
const sums = (p: Person) => memberOf(p.id)?.m.bounties ?? p.bounty ?? []
const latest = (p: Person, limit: number) => (p.least ? undefined : sums(p).findLast(([ch]) => ch <= limit)?.[1])
const VAGUE = new Set(['pirates', 'world', 'eastblue', 'films', 'legends', 'ancient', 'nova']) // des groupes trop larges pour en faire une question
/** Lieux de Grand Line dont l'œuvre ne dit pas la moitié : pas de question sur leur mer. */
const ADRIFT = new Set(['baltigo', 'momoiro', 'boin', 'weatheria', 'namakura', 'baltimore', 'kuraigana', 'lulusia'])
const hides = (text: string, name: string) => !name.split(/[\s'’-]+/).some((w) => w.length > 3 && plain(text).includes(plain(w)))

/** Notoriété : elle range les personnages du plus connu au plus obscur, donc du niveau facile au niveau fou. */
const FAME = (() => {
  const seen = new Map<string, number>(), add = (id: string, n: number) => seen.set(id, (seen.get(id) ?? 0) + n)
  for (const [a, , b] of LINKS) { add(a, 1); add(b, 1) }
  for (const b of BATTLES) for (const id of b.faces.flat()) add(id, 4)
  for (const p of PEOPLE) add(p.id, (p.sheet ? 1000 : 0) + p.past.length * 2 + +!!p.img * 3 + +!!p.nick * 2 + +!!p.fruit * 2 + +!!p.haki * 2 + +!!sums(p).length * 3 + +!!p.seiyu)
  return seen
})()

/** Écart entre deux mots, en lettres changées, ajoutées ou enlevées. */
function gap(a: string, b: string): number {
  let row = [...Array(b.length + 1).keys()]
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + +(a[i - 1] !== b[j - 1])); row = next }
  return row[b.length]
}
const tidy = (s: string) => plain(s).replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
/** Nom entier, autres écritures, surnoms, et chaque mot du nom. */
const callings = (p: Person) => { const whole = [p.full, ...(p.names ?? []).map(([, n]) => n), ...(p.aka ?? []), ...(p.nick ?? []).map(([, n]) => n)].map(tidy); return new Set([...whole, ...[p.full, ...(p.names ?? []).map(([, n]) => n), ...(p.aka ?? [])].flatMap((n) => tidy(n).split(' ')).filter((w) => w.length > 2)]) }
let owners: Map<string, Set<string>> | undefined
/** Une réponse écrite : petites fautes admises, mais un nom porté par plusieurs personnes (« Charlotte ») ne suffit pas. */
export function isName(said: string, good: Person[]): boolean {
  if (!owners) { owners = new Map(); for (const p of PEOPLE) for (const c of callings(p)) owners.set(c, (owners.get(c) ?? new Set()).add(p.id)) }
  const s = tidy(said), ids = new Set(good.map((p) => p.id)), exact = owners.get(s)
  if (s.length < 2) return false
  if (exact) return [...exact].every((id) => ids.has(id)) || good.some((p) => tidy(p.full) === s)
  return good.some((p) => [...callings(p)].some((c) => [...owners!.get(c)!].every((id) => ids.has(id)) && c.length > 3 && gap(s, c) <= (c.length > 8 ? 2 : 1)))
}

const RANK: Record<Level, 1 | 2 | 3 | 4 | 5> = { easy: 1, mid: 2, nova: 3, hard: 4, king: 5 }
/** Part de la liste, du plus connu (0) au plus obscur (1), où chaque niveau pioche ses personnages. */
const SLICE = [[0, 0.07], [0.04, 0.26], [0.18, 0.5], [0.38, 0.75], [0.5, 1]]
/** Les premières apparitions sont sûres quand le chapitre et l'épisode concordent. */
const debut = (p: Person) => !!p.ep && !p.film && Math.abs(episodeToChapter(p.ep) - p.ch) < 14

/** Fabrique une partie. La même graine redonne les mêmes questions : c'est ce qui fait le défi du jour. */
export function makeRound(theme: Pick, level: Level, limit: number, seed: string, size = ROUND, used = new Set<string>()): Ask[] {
  const rand = rng(seed), any = <T,>(l: readonly T[]) => l[Math.floor(rand() * l.length)] as T | undefined
  const mix = <T,>(l: readonly T[]) => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [o[i], o[j]] = [o[j], o[i]] } return o }
  let L: number = RANK[level]
  const known = PEOPLE.filter((p) => p.ch <= limit && !p.film).sort((a, b) => FAME.get(b.id)! - FAME.get(a.id)! || a.ch - b.ch || (a.id < b.id ? -1 : 1)), faces = known.filter((p) => p.img)
  const slice = (from: number, to: number) => { const a = Math.floor(known.length * from), b = Math.ceil(known.length * to); return known.slice(Math.max(0, Math.min(a, b - 12)), Math.max(12, b)) }
  const casts = SLICE.map(([a, b]) => slice(a, b)), cast = () => casts[L - 1]
  /** Pour un détail infime, la personne doit rester connue : sinon la question n'intéresse personne. */
  const stars = () => slice(0, [0.07, 0.15, 0.2, 0.25, 0.45][L - 1])
  const who = (p: Person): Option => ({ label: nameOf(p, limit), face: L < 4 && p.img ? p : undefined }), bare = (p: Person): Option => ({ label: nameOf(p, limit) })
  const page = (p: Person) => ({ tab: 'people' as const, id: p.id })
  const allPlaces = PLACES.filter((p) => p.ch <= limit && !p.horsSerie).map((p) => (p.known ? { ...p, name: placeName(p, limit) } : p)), places = () => { const l = allPlaces.filter((p) => (L === 1 ? p.prio <= 1 : L === 2 ? p.prio <= 2 : L === 3 ? p.prio >= 2 : p.prio >= 3)); return l.length > 5 ? l : allPlaces }
  const fruits = items('fruits', limit), arcs = ARCS.filter((a) => a.ch[1] <= limit), names = (p: Person) => [p.full, ...(p.names ?? []).map(([, n]) => n), ...(p.aka ?? [])]
  const secret = (text: string, p: Person) => names(p).every((n) => hides(text, n))
  /** Des proches d'abord : même camp et même genre rendent le choix plus dur. */
  const near = (p: Person, pool: Person[]) => { const l = mix(pool.filter((x) => x.id !== p.id)), score = (x: Person) => +(x.g === p.g) + (L === 1 ? +!!x.sheet : +(groupOf(x, limit) === groupOf(p, limit)) * (L > 2 ? 2 : 1)); return l.sort((a, b) => score(b) - score(a)).slice(0, 8) }
  const zoom = (): Clue['zoom'] => (L < 4 ? undefined : [L === 4 ? 2 : 2.8, 32 + Math.round(rand() * 36), 22 + Math.round(rand() * 30)])
  const money = (n: number) => ({ label: `${num(n)} ฿` }), chapter = (n: number) => ({ label: t('Chapitre {n}', { n }) })
  /** Faux nombres placés autour du vrai. */
  const around = (n: number, steps: number[], min = 1, max = Infinity) => mix(steps.flatMap((s) => [n - s, n + s])).filter((x) => x >= min && x <= max)
  const day = (md: string) => { const [m, d] = md.split('-').map(Number); return new Date(Date.UTC(2000, m - 1, d)).toLocaleDateString(lang, { day: 'numeric', month: 'long', timeZone: 'UTC' }) }
  const chOf = (ep: number) => episodeToChapter(ep), heard = SONGS.filter((s) => chOf(s.ep[0]) <= limit)

  /** Fabriques : premier et dernier niveau où la question a sa place, puis la question. */
  type Maker = [from: number, to: number, make: () => Draft | undefined]
  const makers: Record<Theme, Maker[]> = {
    people: [
      [1, 5, () => { const p = any(cast().filter((x) => x.img)); return p && { key: `face-${p.id}`, ask: t('Qui est-ce ?'), clue: { img: `${p.img}.webp`, zoom: zoom() }, good: bare(p), bad: near(p, faces).map(bare), typed: [p], go: page(p) } }],
      [1, 5, () => { const p = any(cast()), all = p && ties(p.id, limit).family.filter((x) => ['parent', 'child', 'sibling', 'spouse', 'grandparent'].includes(x.rel)), x = all && any(L < 3 ? all : all.filter((y) => !casts[0].includes(y.p)))
        return p && x && { key: `tie-${p.id}`, ask: t('Qui, dans la famille de ce personnage, a ce lien avec lui ?'), clue: { face: p, name: nameOf(p, limit), text: x.label }, good: who(x.p), bad: near(x.p, known.filter((y) => !all.some((z) => z.p === y) && y !== p)).map(who), why: x.p.past.find((y) => y.ch <= limit)?.text, go: page(x.p) } }],
      [1, 3, () => { const p = any(cast()), g = p && groupOf(p, limit); return p && !VAGUE.has(g!) ? { key: `group-${p.id}`, ask: t('De quel groupe fait-il ou elle partie ?'), clue: { face: p, name: nameOf(p, limit) }, good: { label: groupName(g!) }, bad: mix([...new Set(known.map((x) => groupOf(x, limit)))].filter((x) => x !== g && !VAGUE.has(x) && !p.moves?.some(([, m]) => m === x) && x !== p.group)).map((x) => ({ label: groupName(x) })), go: page(p) } : undefined }],
      [1, 5, () => { const p = any(cast().filter((x) => x.nick?.some(([ch]) => ch <= limit))), n = p?.nick!.findLast(([ch]) => ch <= limit)![1], same = known.filter((x) => x.nick?.some(([, m]) => m === n)); return p && n && secret(n, p) ? { key: `nick-${p.id}`, ask: t('Qui porte ce surnom ?'), clue: { name: n }, good: who(p), bad: near(p, faces.filter((x) => !same.includes(x))).map(who), typed: same, go: page(p) } : undefined }],
      [1, 2, () => { const l = mix(cast().filter((x) => x.cm)).slice(0, 4).sort((a, b) => tall(b) - tall(a)); return l.length === 4 && tall(l[0]) > tall(l[1]) * 1.12 ? { key: `size-${l[0].id}`, ask: t('Qui est le plus grand des quatre ?'), good: who(l[0]), bad: l.slice(1).map(who), why: l.map((p) => `${nameOf(p, limit)} : ${num(tall(p) / 100)} m`).join(' · '), go: page(l[0]) } : undefined }],
      [2, 5, () => { const p = any(cast().filter((x) => x.past.length)), x = p && any(p.past.filter((y) => y.ch <= limit)); return p && x && x.text.length > 60 && secret(x.text, p) ? { key: `tale-${p.id}`, ask: t('De qui parle ce texte ?'), clue: { text: x.text }, good: who(p), bad: near(p, known.filter((y) => secret(x.text, y))).map(who), typed: [p], go: page(p) } : undefined }],
      [3, 5, () => { const p = limit >= LATEST_CHAPTER - 30 ? any(cast().filter((x) => x.roles?.some(([, r, old]) => r && !old))) : undefined, r = p && any(p.roles!.filter(([, x, old]) => x && !old)); return p && r && secret(r.join(' '), p) && known.filter((x) => x.roles?.some(([o, y]) => o === r[0] && y === r[1])).length === 1 ? { key: `role-${p.id}`, ask: t('Qui occupe cette place ?'), clue: { name: r[1], text: r[0] }, good: who(p), bad: near(p, known.filter((x) => !x.roles?.some(([o]) => o === r[0]) || groupOf(x, limit) === groupOf(p, limit))).map(who), typed: [p], go: page(p) } : undefined }],
      [3, 5, () => { const l = mix(stars().filter((x) => debut(x))).slice(0, L === 3 ? 4 : 6).sort((a, b) => a.ch - b.ch); return l.length > 3 && l[1].ch - l[0].ch > (L === 3 ? 25 : 4) ? { key: `first-${l[0].id}`, ask: t("Qui est apparu en premier dans l'œuvre ?"), good: who(l[0]), bad: l.slice(1).map(who), why: l.map((p) => `${nameOf(p, limit)} : ${p.ch}`).join(' · '), go: page(l[0]) } : undefined }],
      [3, 5, () => { const p = any((L === 3 ? stars() : cast()).filter((x) => x.seiyu)), same = known.filter((x) => x.seiyu === p?.seiyu); return p && { key: `voice-${p.id}`, ask: t("Qui a cette voix dans l'anime japonais ?"), clue: { name: p.seiyu }, good: who(p), bad: near(p, faces.filter((x) => x.seiyu && !same.includes(x))).map(who), typed: L === 5 ? undefined : same, go: page(p) } }],
      [4, 5, () => { const p = any(stars().filter((x) => x.birth)); return p && { key: `birth-${p.id}`, ask: t('Quel jour est son anniversaire ?'), clue: { face: p, name: nameOf(p, limit) }, good: { label: day(p.birth!) }, bad: mix([...new Set(known.map((x) => x.birth))].filter((x): x is string => !!x && x !== p.birth && (L === 4 || x.slice(0, 2) === p.birth!.slice(0, 2)))).map((x) => ({ label: day(x) })), go: page(p) } }],
      [4, 5, () => { const p = any(stars().filter((x) => debut(x) && x.ch > 1)); return p && { key: `debut-${p.id}`, ask: t('Dans quel chapitre apparaît ce personnage pour la première fois ?'), clue: { face: p, name: nameOf(p, limit) }, good: chapter(p.ch), bad: around(p.ch, L === 4 ? [17, 38, 61, 90] : [3, 7, 12, 19], 1, limit).map(chapter), go: page(p) } }],
      [5, 5, () => { const p = any(stars().filter((x) => x.cm)), c = p && tall(p); return p && c ? { key: `cm-${p.id}`, ask: t('Combien mesure ce personnage ?'), clue: { face: p, name: nameOf(p, limit) }, good: { label: `${num(c)} cm` }, bad: around(c, [4, 9, 15, 22].map((x) => Math.max(1, Math.round((x * c) / 180))), 20).map((x) => ({ label: `${num(x)} cm` })), go: page(p) } : undefined }],
    ],
    world: [
      [1, 5, () => { const p = any(places()), i = p && any((IMAGES[p.id] ?? []).filter((x) => (x.ch ?? 0) <= limit)); return p && i && { key: `view-${p.id}`, ask: t('Quel est ce lieu ?'), clue: { img: i.src, zoom: zoom() }, good: { label: p.name }, bad: mix(allPlaces.filter((x) => x !== p && (L > 2 ? x.sea === p.sea : x.prio < 3))).map((x) => ({ label: x.name })), why: p.short, go: { place: p.id } } }],
      [1, 5, () => { const p = any(places()); return p && hides(p.short, p.name) ? { key: `place-${p.id}`, ask: t('Quel lieu correspond à cette description ?'), clue: { text: p.short }, good: { label: p.name }, bad: [...mix(allPlaces.filter((x) => x !== p && (L < 3 || x.sea === p.sea))), ...mix(allPlaces.filter((x) => x !== p))].map((x) => ({ label: x.name })), go: { place: p.id } } : undefined }],
      [1, 4, () => { const p = any(places()); return p && p.sea !== 'Red Line' && !ADRIFT.has(p.id) && !['navire', 'elephant'].includes(p.biome) ? { key: `sea-${p.id}`, ask: t('Dans quelle mer se trouve ce lieu ?'), clue: { name: p.name, text: L < 3 ? p.short : undefined }, good: { label: t(p.sea) }, bad: mix(['East Blue', 'North Blue', 'South Blue', 'West Blue', 'Paradise', 'Nouveau Monde', 'Calm Belt'].filter((x) => x !== p.sea)).map((x) => ({ label: t(x) })), go: { place: p.id } } : undefined }],
      [1, 3, () => { const w = any(WORDS.filter((x) => x.ch <= limit)); return w && hides(w.text, w.name) ? { key: `word-${w.name}`, ask: t('Quel mot correspond à cette définition ?'), clue: { text: w.text }, good: { label: w.name }, bad: mix(WORDS.filter((x) => x !== w && x.ch <= limit && x.kind === w.kind)).map((x) => ({ label: x.name })), go: { tab: 'words', id: w.name } } : undefined }],
      [3, 5, () => { const still = allPlaces.filter((x) => x.sea !== 'Red Line' && !ADRIFT.has(x.id) && !['navire', 'elephant'].includes(x.biome) && (L === 3 || x.prio > 1)), p = any(still), sea = p && any(['East Blue', 'North Blue', 'South Blue', 'West Blue', 'Paradise', 'Nouveau Monde'].filter((s) => s !== p.sea && still.filter((x) => x.sea === s).length >= (L === 3 ? 3 : 5))); return p && sea ? { key: `odd-${p.id}`, ask: t('Lequel de ces lieux ne se trouve PAS dans cette mer ?'), clue: { name: t(sea) }, good: { label: p.name }, bad: mix(still.filter((x) => x.sea === sea)).map((x) => ({ label: x.name })), why: t('{name} se trouve ici : {sea}.', { name: p.name, sea: t(p.sea) }), go: { place: p.id } } : undefined }],
      [4, 5, () => { const a = any(arcs), n = a && a.ch[0] + Math.floor(rand() * (a.ch[1] - a.ch[0] + 1)); return a && n ? { key: `inarc-${a.id}`, ask: t('Dans quel arc se trouve ce chapitre ?'), clue: { name: t('Chapitre {n}', { n }) }, good: { label: a.name }, bad: [...arcs].sort((x, y) => Math.abs(arcs.indexOf(x) - arcs.indexOf(a)) - Math.abs(arcs.indexOf(y) - arcs.indexOf(a))).slice(1, 7).map((x) => ({ label: x.name })), why: t('Chapitres {a} à {b}', { a: a.ch[0], b: a.ch[1] }), go: { tab: 'story', id: a.id } } : undefined }],
    ],
    powers: [
      [1, 5, () => { const c = cast(), f = any(fruits.filter((x) => x.who.some((p) => c.includes(p)))), p = f?.who[0]; return f && p && { key: `eater-${f.name}`, ask: t('Qui a mangé ce fruit du démon ?'), clue: { name: f.name }, good: who(p), bad: near(p, faces.filter((x) => !f.who.includes(x) && x.fruit?.some(([ch]) => ch <= limit))).map(who), typed: f.who, why: f.text, go: { tab: 'fruits', id: f.name } } }],
      [1, 5, () => { const c = cast(), f = any(fruits.filter((x) => x.who.some((p) => c.includes(p)))); return f && hides(f.text, f.name) && f.who.every((p) => hides(f.text, nameOf(p, limit))) ? { key: `fruit-${f.name}`, ask: t('Quel fruit du démon donne ce pouvoir ?'), clue: { text: f.text }, good: { label: f.name }, bad: mix(fruits.filter((x) => x !== f && x.kind === f.kind)).map((x) => ({ label: x.name })), go: { tab: 'fruits', id: f.name } } : undefined }],
      [1, 5, () => { const w = any(WEAPONS.filter((x) => x.ch <= limit)), l = w?.owners.map((id) => PERSON.get(id)!).filter((p) => p.ch <= limit), p = l && any(l); return w && p && hides(w.name, nameOf(p, limit)) && (L < 3 ? !!p.sheet : L < 4 || !p.sheet) ? { key: `arm-${w.name}`, ask: t('Qui a tenu cette arme ?'), clue: { name: w.name }, good: who(p), bad: near(p, faces.filter((x) => !w.owners.includes(x.id) && !x.arms?.[1].includes(w.name) && x.arms)).map(who), typed: l, why: w.text, go: { tab: 'weapons', id: w.name } } : undefined }],
      [2, 4, () => { const c = cast(), f = any(fruits.filter((x) => x.kind && x.who.some((p) => c.includes(p)))); return f && hides(f.name, f.kind) ? { key: `kind-${f.name}`, ask: t('De quel type est ce fruit du démon ?'), clue: { name: f.name }, good: { label: f.kind }, bad: mix([...new Set(fruits.map((x) => x.kind))].filter((x) => x && x !== f.kind)).map((label) => ({ label })), why: f.text, go: { tab: 'fruits', id: f.name } } : undefined }],
      [3, 5, () => { const c = [...cast(), ...stars()], f = any(fruits.filter((x) => x.jp && x.who.some((p) => c.includes(p)))); return f && hides(f.jp!, f.name) && plain(f.jp!) !== plain(f.name) ? { key: `jp-${f.name}`, ask: t('Quel fruit porte ce nom en japonais ?'), clue: { name: f.jp }, good: { label: f.name }, bad: mix(fruits.filter((x) => x !== f && x.kind === f.kind && x.jp !== f.jp)).map((x) => ({ label: x.name })), why: f.text, go: { tab: 'fruits', id: f.name } } : undefined }],
      [3, 5, () => { const c = cast(), f = any(fruits.filter((x) => x.who.some((p) => c.includes(p)))), p = f?.who[0]; return f && p && { key: `power-${p.id}`, ask: t('Que peut faire ce personnage grâce à son fruit ?'), clue: { face: L < 4 ? p : undefined, name: nameOf(p, limit) }, good: { label: f.text }, bad: mix(fruits.filter((x) => x !== f && x.kind === f.kind && !x.who.includes(p))).map((x) => ({ label: x.text })), why: f.name, go: { tab: 'fruits', id: f.name } } }],
    ],
    story: [
      [1, 3, () => { const i = 1 + Math.floor(rand() * (arcs.length - 1)), a = arcs[i - 1], b = arcs[i]; return a && b && { key: `arc-${a.id}`, ask: t('Quel arc vient juste après celui-ci ?'), clue: { name: a.name }, good: { label: b.name }, bad: mix(arcs.filter((x) => x !== a && x !== b && Math.abs(arcs.indexOf(x) - i) < [12, 6, 4][L - 1])).map((x) => ({ label: x.name })), why: t('Chapitres {a} à {b}', { a: b.ch[0], b: b.ch[1] }), go: { tab: 'story', id: b.id } } }],
      [1, 2, () => { const b = any(BATTLES.filter((x) => (x.end ?? x.ch) <= limit && x.place)), p = b && allPlaces.find((x) => x.id === b.place); return b && p && hides(b.title, p.name) ? { key: `fight-${b.id}`, ask: t('Où a lieu ce combat ?'), clue: { name: b.title }, good: { label: p.name }, bad: mix(allPlaces.filter((x) => x !== p && BATTLES.some((y) => y.place === x.id))).map((x) => ({ label: x.name })), go: { tab: 'battles', id: b.id } } : undefined }],
      [1, 2, () => { const b = any(BATTLES.filter((x) => (x.end ?? x.ch) <= limit)), l = [...b?.faces.flat() ?? []].map((id) => PERSON.get(id)!), p = any(l.filter((x) => x?.img)); return b && p && hides(b.title, nameOf(p, limit)) ? { key: `in-${b.id}`, ask: t('Qui a participé à ce combat ?'), clue: { name: b.title }, good: who(p), bad: near(p, faces.filter((x) => !l.includes(x) && !JSON.stringify(b).includes(x.full.split(' ').at(-1)!) && Math.abs(x.ch - p.ch) > 60)).map(who), go: { tab: 'battles', id: b.id } } : undefined }],
      [2, 5, () => { const l = DATED.filter((h) => h.ch <= limit), h = any(l), later = h && l.filter((x) => x.ago < h.ago).sort((a, b) => b.ago - a.ago); return h && later && later.length > 4 ? { key: `old-${h.title}`, ask: t('Lequel de ces événements est le plus ancien ?'), good: { label: h.title }, bad: mix(later.slice(0, L === 2 ? 99 : L === 3 ? 12 : 7)).map((x) => ({ label: x.title })), why: `${h.when}.`, go: h.place && allPlaces.some((p) => p.id === h.place) ? { place: h.place } : undefined } : undefined }],
      [3, 4, () => { const s = any(heard); return s && { key: `sing-${s.title}`, ask: t('Qui chante ce générique ?'), clue: { name: s.title, text: s.kind === 'op' ? t('Opening {n}', { n: s.n }) : t('Ending {n}', { n: s.n }) }, good: { label: s.by }, bad: mix(SONGS.filter((x) => x.by !== s.by && !x.by.includes(s.by) && !s.by.includes(x.by) && !heard.some((y) => y !== s && y.title === s.title && y.by === x.by))).map((x) => ({ label: x.by })), go: { tab: 'music', id: s.title } } }],
      [4, 5, () => { const ops = heard.filter((x) => x.kind === 'op' && x.ep[1]), s = any(ops), ep = s && s.ep[0] + Math.floor(rand() * (s.ep[1]! - s.ep[0] + 1)); return s && ep && chOf(ep) <= limit ? { key: `epop-${s.title}`, ask: t("Quel opening accompagne cet épisode ?"), clue: { name: t('Épisode {n}', { n: ep }) }, good: { label: s.title }, bad: (L === 5 ? [...ops].sort((a, b) => Math.abs(a.n - s.n) - Math.abs(b.n - s.n)) : mix(ops)).filter((x) => ep < x.ep[0] || ep > x.ep[1]!).slice(0, 6).map((x) => ({ label: x.title })), why: t('Épisodes {a} à {b}', { a: s.ep[0], b: s.ep[1]! }), go: { tab: 'music', id: s.title } } : undefined }],
      [4, 5, () => { const b = any(BATTLES.filter((x) => (x.end ?? x.ch) <= limit)); return b && { key: `when-${b.id}`, ask: t('À quel chapitre commence ce combat ?'), clue: { name: b.title }, good: chapter(b.ch), bad: around(b.ch, L === 4 ? [24, 52, 88, 130] : [4, 9, 15, 24], 1, limit).map(chapter), go: { tab: 'battles', id: b.id } } }],
      [3, 5, () => { const l = mix(BATTLES.filter((x) => (x.end ?? x.ch) <= limit)).slice(0, L === 3 ? 4 : 6).sort((a, b) => a.ch - b.ch); return l.length > 3 && l[1].ch > (l[0].end ?? l[0].ch) ? { key: `early-${l[0].id}`, ask: t('Lequel de ces combats est raconté en premier ?'), good: { label: l[0].title }, bad: l.slice(1).map((x) => ({ label: x.title })), why: l.map((x) => `${x.title} : ${x.ch}`).join(' · '), go: { tab: 'battles', id: l[0].id } } : undefined }],
    ],
    bounties: [
      [1, 5, () => { const p = any((L > 3 ? known : cast()).filter((x) => latest(x, limit))), b = p && latest(p, limit)!; return p && b ? { key: `sum-${p.id}`, ask: t('Quelle est sa dernière prime connue ?'), clue: { face: p, name: nameOf(p, limit) }, good: money(b), bad: (L === 5 ? around(b, [1, 2, 3, 5].map((x) => x * 10 ** Math.max(0, Math.floor(Math.log10(b)) - 1))) : mix([...new Set(known.map((x) => latest(x, limit)))].filter((x): x is number => !!x)).sort((x, y) => (L === 1 ? 0 : Math.abs(Math.log(x / b)) - Math.abs(Math.log(y / b)))).slice(0, 9)).filter((x) => x !== b && !sums(p).some(([, y]) => y === x)).map(money), go: page(p) } : undefined }],
      [1, 5, () => { const pool = (L > 3 ? known : cast()).filter((x) => latest(x, limit)), a = any(pool), l = (L < 3 ? mix(pool) : [...pool].sort((x, y) => Math.abs(Math.log(latest(x, limit)! / latest(a!, limit)!)) - Math.abs(Math.log(latest(y, limit)! / latest(a!, limit)!)))).slice(0, L > 3 ? 6 : 4).sort((x, y) => latest(y, limit)! - latest(x, limit)!); return l.length > 3 && latest(l[0], limit)! > latest(l[1], limit)! ? { key: `top-${l[0].id}`, ask: t('Qui a la plus grosse prime connue ?'), good: who(l[0]), bad: l.slice(1).map(who), why: l.map((p) => `${nameOf(p, limit)} : ${num(latest(p, limit)!)} ฿`).join(' · '), go: page(l[0]) } : undefined }],
      [1, 5, () => { const p = any((L > 3 ? known : cast()).filter((x) => latest(x, limit) && x.img)), b = p && latest(p, limit)!; return p && b && known.filter((x) => latest(x, limit) === b).length === 1 ? { key: `head-${p.id}`, ask: t('Qui est recherché pour cette somme ?'), clue: { name: `${num(b)} ฿` }, good: who(p), bad: near(p, faces.filter((x) => latest(x, limit) !== b && sums(x).length > 0 && !sums(x).some(([, y]) => y === b))).map(who), typed: [p], go: page(p) } : undefined }],
      [2, 5, () => { const p = any(known.filter((x) => sums(x).filter(([ch]) => ch <= limit).length > 1)), l = p ? sums(p).filter(([ch]) => ch <= limit) : [], x = L < 4 ? l[0] : any(l.slice(0, -1)); return p && x ? { key: `past-${p.id}`, ask: L < 4 ? t('Quelle a été sa toute première prime connue ?') : t('Quelle était sa prime à ce moment du récit ?'), clue: { face: p, name: nameOf(p, limit), text: L < 4 ? undefined : t('Chapitre {n}', { n: x[0] }) }, good: money(x[1]), bad: [...l.filter(([, y]) => y !== x[1]).map(([, y]) => y), ...around(x[1], [2, 4, 5].map((s) => s * 10 ** Math.max(0, Math.floor(Math.log10(x[1])) - 1)))].map(money), why: l.map(([ch, y]) => `${ch} : ${num(y)} ฿`).join(' · '), go: page(p) } : undefined }],
    ],
  }
  const wrote = mix(QUESTIONS.filter((q) => q.lv === L && q.ch <= limit && !used.has(q.id) && (theme === 'all' || q.theme === theme)))
  const out: Ask[] = [], themes = (theme === 'all' ? mix(['people', 'world', 'powers', 'story', 'bounties']) : [theme]) as Theme[], lots = Math.round(size * (theme === 'all' || theme === 'story' ? 0.4 : 0.3))
  const byHand = (q: Question) => { used.add(q.id); return seal({ key: q.id, ask: q.q, good: { label: q.a[0] }, bad: q.a.slice(1).map((label) => ({ label })), why: q.why, go: q.go && (q.go[0] === 'place' ? { place: q.go[1] } : { tab: q.go[0] as Tab, id: q.go[1] }) }) }
  for (const q of wrote.slice(0, lots)) out.push(byHand(q))
  // Pas assez de matière à ce stade de l'histoire : on complète avec le niveau juste en dessous.
  for (; L > 0 && out.length < size; L--) for (let i = 0; i < 250 && out.length < size; i++) {
    const [, , make] = any(makers[themes[i % themes.length]].filter(([from, to]) => L >= from && L <= to))!, d = make()
    if (!d || used.has(d.key)) continue
    const bad = [...new Map(d.bad.map((x) => [x.label, x])).values()].filter((x) => x.label !== d.good.label)
    if (bad.length < (L > 2 ? 3 : 2)) continue
    used.add(d.key); out.push(seal({ ...d, bad }))
  }
  L = RANK[level]
  for (const q of wrote.slice(lots)) if (out.length < size) out.push(byHand(q))
  return mix(out)

  function seal({ good, bad, typed, ...d }: Draft): Ask {
    const options = mix([good, ...bad.slice(0, L > 3 ? 5 : 3)]), write = L === 5 && !!typed && rand() < 0.6
    return { ...d, options, right: options.indexOf(good), typed: write ? typed : undefined, level, time: timeFor(level, d, options, write) }
  }
  function tall(p: Person) { return p.cm ? (p.cm[1] && limit >= 598 ? p.cm[1] : p.cm[0]) : 0 }
}

/** Secondes pour répondre : la base du niveau, le temps de lire, et le double quand il faut écrire. */
function timeFor(level: Level, d: Pick2<Ask>, options: Option[], write: boolean): number {
  const base = LEVELS.find((l) => l.id === level)!.time, read = d.ask.length + (d.clue?.text?.length ?? 0) + (write ? 0 : options.reduce((n, o) => n + o.label.length, 0))
  return base && Math.round(base * (write ? 2 : 1) + read / 20)
}

/** Événements datés d'un seul nombre (« Il y a 800 ans », « 20 ans avant… »), dans toutes les langues. */
const DATED = HISTORY.flatMap((h) => { const n = h.when.replace(/(\d)[\s.,\u202f\u00a0](?=\d{3})/g, '$1').match(/\d+/g); return n?.length === 1 ? [{ ...h, ago: +n[0] }] : [] })

/** Défi du jour : deux questions de chaque niveau, de la plus simple à la plus folle. */
export function makeDaily(limit: number, seed: string): Ask[] {
  const used = new Set<string>()
  return LEVELS.flatMap((l) => makeRound('all', l.id, limit, `${seed} ${l.id}`, ROUND / LEVELS.length, used))
}
