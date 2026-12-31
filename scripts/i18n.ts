// Textes à traduire. `node scripts/i18n.ts en` liste les oublis d'une langue ; `node scripts/i18n.ts en import fichier.txt` ajoute des traductions.
// Format du fichier : « numéro|traduction » par ligne, dans l'ordre de la liste (\n = retour à la ligne). Rien après la barre : identique au français.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { CODE_KEYS } from '../src/i18n/index.ts'
import { TEXTS } from '../src/data/all.ts'

const root = fileURLToPath(new URL('../src/', import.meta.url))

/** Tous les textes français du site, sans doublon : données, puis appels à `t()` dans l'interface. */
export function sources(): string[] {
  const found = new Set<string>()
  // Un mot seul en minuscules est un code, sauf dans les rôles (« capitaine »).
  const walk = (x: unknown, word = false) => {
    if (typeof x === 'string') { if (/\p{L}{2}/u.test(x) && (word || !/^[a-z0-9-]+$/.test(x)) && !/^(persos|primes)\//.test(x) && !/\.webp$/.test(x)) found.add(x) }
    else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) if (!CODE_KEYS.has(k)) walk(v, word || k === 'roles')
  }
  TEXTS.forEach((x) => walk(x))
  for (const s of ['East Blue', 'North Blue', 'South Blue', 'West Blue', 'Paradise', 'Nouveau Monde', 'Calm Belt', 'Red Line', 'Grand Line · Paradise', 'Grand Line · Nouveau Monde', 'Chapitre {n}', 'Épisode {n}']) found.add(s)
  for (const dir of ['ui', 'data', 'i18n']) for (const f of readdirSync(root + dir).filter((n) => /\.tsx?$/.test(n))) {
    const code = readFileSync(`${root}${dir}/${f}`, 'utf8')
    for (const m of code.matchAll(/\bt\((?:[^'"()]*\? )?(['"])((?:\\.|(?!\1).)+)\1(?: : (['"])((?:\\.|(?!\3).)+)\3)?/g)) for (const s of [m[2], m[4]]) if (s) found.add(s.replace(/\\(['"])/g, '$1'))
  }
  return [...found]
}
export const load = (lang: string): Record<string, string> => { try { return JSON.parse(readFileSync(`${root}i18n/${lang}.json`, 'utf8')) } catch { return {} } }
export const missing = (lang: string) => { const d = load(lang); return sources().filter((s) => !(s in d)) }

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [, , lang, action, file] = process.argv
  if (action === 'import') {
    const all = sources(), old = load(lang), lines = new Map(readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => /^\d+\|/.test(l)).map((l) => { const i = l.indexOf('|'); return [+l.slice(0, i), l.slice(i + 1).replaceAll('\\n', '\n')] as const }))
    const out: Record<string, string> = {}
    all.forEach((s, i) => { if (lines.has(i)) out[s] = lines.get(i) === s ? '' : lines.get(i)!; else if (s in old) out[s] = old[s] })
    writeFileSync(`${root}i18n/${lang}.json`, JSON.stringify(out, null, 0).replaceAll('","', '",\n"') + '\n')
    console.log(`${lang} : ${Object.keys(out).length} / ${all.length}`)
  } else {
    const want = new Set(missing(lang))
    sources().forEach((s, i) => want.has(s) && console.log(`${i}|${s.replaceAll('\n', '\\n')}`))
  }
}
