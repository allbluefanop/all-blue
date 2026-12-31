import { CAST, GROUPS, type Fact, type Folk } from '../data/cast.ts'
import { CHARACTERS, type Character } from '../data/codex.ts'
import { LINKS, type Kind } from '../data/links.ts'
import { lang, t } from '../i18n/index.ts'

/** Une personne du grand livre : ses faits, et sa grande fiche quand elle existe. */
export interface Person extends Omit<Folk, 'name' | 'past'> { full: string; img?: string; sheet?: Character; past: { ch: number; text: string }[] }

export const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const sheets = new Map(CHARACTERS.map((c) => [c.id, c]))
export const PEOPLE: Person[] = CAST.map((f) => {
  const sheet = sheets.get(f.id)
  return { ...f, full: sheet?.name ?? f.name!, sheet, img: sheet?.face ?? (f.face && `persos/${f.face}`), past: [...(sheet?.past ?? []), ...(f.past ?? [])] }
}).sort((a, b) => a.full.localeCompare(b.full, lang))
export const PERSON = new Map(PEOPLE.map((p) => [p.id, p]))
/** Portrait → personne : les autres pages du site renvoient ainsi vers la bonne fiche. */
export const BY_FACE = new Map(PEOPLE.filter((p) => p.img).map((p) => [p.img!, p.id]))

export const last = <T,>(facts: Fact<T>[] | undefined, limit: number) => facts?.findLast(([ch]) => ch <= limit)?.[1]
export const nameOf = (p: Person, limit: number) => last(p.names, limit) ?? p.full
export const groupOf = (p: Person, limit: number) => last(p.moves, limit) ?? p.group
export const groupName = (id: string) => GROUPS[id]
export const matches = (p: Person, q: string, limit: number) => plain([nameOf(p, limit), ...(p.aka ?? []), ...(p.nick ?? []).filter(([ch]) => ch <= limit).map(([, n]) => n)].join(' ')).includes(plain(q))

export type Rel = Kind | 'child' | 'adopted' | 'grandchild' | 'descendant' | 'pupil' | 'vassal' | 'creation' | 'clone' | 'saved' | 'half' | 'fostered'
const INVERSE: Record<Kind, Rel> = {
  parent: 'child', adopt: 'adopted', grandparent: 'grandchild', ancestor: 'descendant', spouse: 'spouse', partner: 'partner', sibling: 'sibling', sworn: 'sworn',
  master: 'pupil', lord: 'vassal', creator: 'creation', model: 'clone', savior: 'saved', friend: 'friend', love: 'love', rival: 'rival', enemy: 'enemy',
}
const BLOOD = new Set<Rel>(['parent', 'adopt', 'grandparent', 'ancestor', 'spouse', 'partner', 'sibling', 'sworn', 'half', 'fostered', 'child', 'adopted', 'grandchild', 'descendant'])
const NAMES: Record<Rel, [m: string, f: string, n: string]> = {
  parent: [t('Père'), t('Mère'), t('Parent')], adopt: [t('Père adoptif'), t('Mère adoptive'), t('Parent adoptif')], grandparent: [t('Grand-père'), t('Grand-mère'), t('Grand-parent')],
  ancestor: [t('Ancêtre'), t('Ancêtre'), t('Ancêtre')], spouse: [t('Mari'), t('Femme'), t('Conjoint')], partner: [t('Compagnon'), t('Compagne'), t('Partenaire')],
  sibling: [t('Frère'), t('Sœur'), t('Frère ou sœur')], half: [t('Demi-frère'), t('Demi-sœur'), t('Demi-frère ou demi-sœur')], fostered: [t('Frère adoptif'), t('Sœur adoptive'), t('Adelphe adoptif')],
  sworn: [t('Frère juré'), t('Sœur jurée'), t('Frère juré')], child: [t('Fils'), t('Fille'), t('Enfant')], adopted: [t('Fils adoptif'), t('Fille adoptive'), t('Enfant adoptif')],
  grandchild: [t('Petit-fils'), t('Petite-fille'), t('Petit-enfant')], descendant: [t('Descendant'), t('Descendante'), t('Descendance')],
  master: [t('Maître'), t('Maître'), t('Maître')], pupil: [t('Élève'), t('Élève'), t('Élève')], lord: [t('Son chef'), t('Sa cheffe'), t('À sa tête')], vassal: [t('À ses ordres'), t('À ses ordres'), t('À ses ordres')],
  creator: [t('Créateur'), t('Créatrice'), t('Origine')], creation: [t('Sa création'), t('Sa création'), t('Sa création')], model: [t('Modèle du clone'), t('Modèle du clone'), t('Modèle du clone')], clone: [t('Son clone'), t('Son clone'), t('Son clone')],
  savior: [t('A sauvé sa vie'), t('A sauvé sa vie'), t('A sauvé sa vie')], saved: [t('Vie sauvée'), t('Vie sauvée'), t('Vie sauvée')],
  friend: [t('Ami'), t('Amie'), t('Proche')], love: [t('Lien amoureux'), t('Lien amoureux'), t('Lien amoureux')], rival: [t('Rival'), t('Rivale'), t('Rivalité')], enemy: [t('Ennemi'), t('Ennemie'), t('Ennemi')],
}
export interface Tie { p: Person; rel: Rel; label: string }

const direct = new Map<string, { to: string; rel: Rel; ch: number }[]>()
const put = (a: string, rel: Rel, b: string, ch: number) => { const l = direct.get(b) ?? []; l.push({ to: a, rel, ch }); direct.set(b, l) }
for (const [a, kind, b, ch] of LINKS) { put(a, kind, b, ch); put(b, INVERSE[kind], a, ch) }

for (const p of PEOPLE) if (p.child) { put('bigmom', 'parent', p.id, p.ch); put(p.id, 'child', 'bigmom', p.ch) }

/** Tous les liens connus d'une personne, fratrie et grands-parents compris. */
export function ties(id: string, limit: number): { family: Tie[]; others: Tie[] } {
  const known = (x: string) => (direct.get(x) ?? []).filter((l) => l.ch <= limit && (PERSON.get(l.to)?.ch ?? Infinity) <= limit)
  const found = new Map<string, Rel>(), others: Tie[] = []
  const tie = (x: string, rel: Rel): Tie => { const p = PERSON.get(x)!; return { p, rel, label: NAMES[rel][p.g === 'f' ? 1 : p.g === 'n' ? 2 : 0] } }
  const mine = known(id)
  for (const l of mine) if (BLOOD.has(l.rel)) { if (!found.has(l.to)) found.set(l.to, l.rel) } else others.push(tie(l.to, l.rel))
  const up = mine.filter((l) => l.rel === 'parent' || l.rel === 'adopt')
  for (const p of up) for (const l of known(p.to)) {
    if (l.to === id || found.has(l.to)) continue
    if (l.rel === 'parent' && p.rel === 'parent') found.set(l.to, 'grandparent')
    if (l.rel === 'child' || l.rel === 'adopted') {
      const theirs = known(l.to).filter((x) => x.rel === 'parent').map((x) => x.to), ours = up.filter((x) => x.rel === 'parent').map((x) => x.to)
      const shared = ours.filter((x) => theirs.includes(x)).length
      found.set(l.to, !shared ? 'fostered' : shared === 1 && ours.length > 1 && theirs.length > 1 ? 'half' : 'sibling')
    }
  }
  for (const c of mine) if (c.rel === 'child') for (const l of known(c.to)) if (l.rel === 'child' && !found.has(l.to)) found.set(l.to, 'grandchild')
  return { family: [...found].map(([x, rel]) => tie(x, rel)), others }
}

/** Génération par rapport à la personne : -3 ancêtres … 0 fratrie et conjoint … 2 petits-enfants. */
export const LEVEL: Partial<Record<Rel, number>> = { ancestor: -3, grandparent: -2, parent: -1, adopt: -1, spouse: 0, partner: 0, sibling: 0, half: 0, fostered: 0, sworn: 0, child: 1, adopted: 1, grandchild: 2, descendant: 3 }

/** Noms à repérer dans les textes : nom entier, puis chaque mot assez rare pour ne désigner qu'une personne. */
const COMMON = new Set('giant gigante monkey gol portgas nefertari vinsmoke charlotte kozuki kurozumi shimotsuki donquixote saint sainte figarland docteur capitaine baron miss sorbet roi king queen red doc jack page one black maria whos who boo bas and road heat wire merry carotte piment rock joy boy big mom speed sham pearl alpha doll sword east blue hack urban monster chef shandia sun wolf barbe brune rose robot geant soldat jouet papa brief billy gatz jean bart nora atlas york edison ministre maya saga toma dice bill amazon den hera alber baby cho citron angel noisette marble mobile brownie cannelle poire creme panna raisin tablet prim compo snack opera pudding cracker oven mash duval bonk punch bully tank brew daifuku galette amande dug bobbin charlotte ann carina tom carmel lao rika don gang roger edward portgas rocks davy jones teach marshall apis ida eris oz law sage trebuchet pound sadi disco crow bobby kelly funk lion merveille'.split(' '))
const index = (() => {
  const words = new Map<string, string | null>()
  const add = (w: string, id: string, sure = false) => { const o = words.get(w); if (sure || o === undefined) words.set(w, id); else if (o !== id) words.set(w, null) }
  for (const p of PEOPLE) for (const n of [p.full, ...(p.names ?? []).map(([, x]) => x)]) for (const w of n.split(/[\s.]+/)) if (w.length > 3 && !COMMON.has(plain(w)) && /^\p{Lu}/u.test(w)) add(w, p.id)
  for (const [w, id] of [['Law', 'law'], ['Ace', 'ace'], ['Kid', 'kid'], ['Oden', 'oden'], ['Imu', 'imu'], ['Teach', 'teach'], ['Roger', 'roger'], ['Barbe Blanche', 'whitebeard'], ['Whitebeard', 'whitebeard'], ['Barbablanca', 'whitebeard'], ['Barbe Noire', 'teach'], ['Blackbeard', 'teach'], ['Barbanegra', 'teach'], ['Big Mom', 'bigmom'], ['Tom', 'tom'], ['Rocks', 'rocks'], ['Pudding', 'pudding'], ['Baby 5', 'baby5'], ['Joy Boy', 'joyboy'], ['King', 'king'], ['Queen', 'queen'], ['Loki', 'loki'], ['Gin', 'gin'], ['Akainu', 'akainu'], ['Aokiji', 'kuzan'], ['Kizaru', 'borsalino'], ['Fujitora', 'issho'], ['Lola', 'lola'], ['Ida', 'ida'], ['Eris', 'eris'], ['Bege', 'bege']] as const) add(w, id, true)
  for (const p of PEOPLE) if (p.full.includes(' ')) add(p.full, p.id, true)
  return new Map([...words].filter((e): e is [string, string] => !!e[1]))
})()
const NEEDLE = new RegExp(`(?<![\\p{L}'-])(${[...index.keys()].sort((a, b) => b.length - a.length).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}-])`, 'gu')
/** Découpe un texte en morceaux : texte simple, ou nom qui renvoie à une fiche connue. */
export function linkify(text: string, limit: number, self?: string): (string | { id: string; text: string })[] {
  const out: (string | { id: string; text: string })[] = [], used = new Set<string>()
  let from = 0
  for (const m of text.matchAll(NEEDLE)) {
    const id = index.get(m[1])!, p = PERSON.get(id)!
    if (id === self || used.has(id) || p.ch > limit || (/^(King|Queen)$/.test(m[1]) && /^ (\p{Lu}|of )/u.test(text.slice(m.index + m[1].length)))) continue // « King Cobra » en anglais est un titre
    used.add(id)
    out.push(text.slice(from, m.index), { id, text: m[1] })
    from = m.index + m[1].length
  }
  out.push(text.slice(from))
  return out
}
