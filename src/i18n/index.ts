/**
 * Langues du site. Le français est la source : chaque texte sert de clé dans `en.json`, `es.json`…
 * Une valeur vide signifie « identique au français » (noms propres). `npm run check` signale les oublis.
 */
export const LANGS = { fr: 'Français', en: 'English', es: 'Español' } as const
export type Lang = keyof typeof LANGS
const KEY = 'op-globe-lang'
const known = (l: string | null | undefined): l is Lang => !!l && l in LANGS

const read = () => { try { return localStorage.getItem(KEY) } catch { return null } }
const wanted = typeof navigator === 'undefined' ? 'fr' : [read(), ...navigator.languages.map((l) => l.slice(0, 2))].find(known)
export const lang: Lang = wanted ?? 'en'
/** Le visiteur n'a encore rien choisi : la langue vient de son navigateur, ou de l'anglais par défaut. */
export const langGuessed = () => !known(read())
export const keepLang = (l: Lang = lang) => { try { localStorage.setItem(KEY, l) } catch { /* navigation privée */ } }

let dict: Record<string, string> = {}
/** Traduit un texte ; `{nom}` est remplacé par la valeur donnée. */
export const t = (fr: string, vars?: Record<string, string | number>) =>
  (dict[fr] || fr).replace(/\{(\w+)\}/g, (all, k) => String(vars?.[k] ?? all))
export const num = (n: number) => n.toLocaleString(lang)

export function setLang(l: Lang) {
  keepLang(l)
  location.reload()
}

/** Champs qui servent au code, jamais à l'affichage direct. */
export const CODE_KEYS = new Set(['id', 'group', 'moves', 'g', 'blood', 'birth', 'seiyu', 'haki', 'place', 'sea', 'biome', 'kind', 'pos', 'photo', 'src', 'color', 'face', 'faces', 'era', 'looks', 'aliases', 'folk', 'jp', 'owners', 'since'])

/** Traduit les données sur place, avant le premier affichage : le reste du site n'a pas à s'en soucier. */
function localize(x: unknown): void {
  if (typeof x !== 'object' || x === null) return
  const o = x as Record<string, unknown>
  for (const k of Object.keys(o)) {
    if (CODE_KEYS.has(k)) continue
    const v = o[k]
    if (typeof v === 'string') o[k] = t(v)
    else localize(v)
  }
}

export async function loadLang() {
  document.documentElement.lang = lang
  if (lang === 'fr') return
  const files = import.meta.glob<{ default: Record<string, string> }>('./*.json')
  dict = (await files[`./${lang}.json`]?.())?.default ?? {}
  const { TEXTS } = await import('../data/all.ts')
  localize(TEXTS)
  document.title = t('ALL BLUE : la carte du monde de One Piece en 3D')
}
