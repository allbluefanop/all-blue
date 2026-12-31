/** Va chercher chez Apple l'adresse des extraits officiels et des pochettes, et les range dans `src/data/previews.json`. */
import { writeFileSync } from 'node:fs'
import { ALBUMS, SCORE, THEMES } from '../src/data/music.ts'

const ids = [...new Set([...THEMES.flatMap((x) => x.id ?? []), ...ALBUMS.map((a) => a.id), ...SCORE.map((s) => s.id)])]
const out: Record<string, { album: number; art: string; play?: string }> = {}
for (const country of ['fr', 'jp']) {
  const missing = ids.filter((id) => !out[id])
  for (let i = 0; i < missing.length; i += 50) {
    const r = await fetch(`https://itunes.apple.com/lookup?id=${missing.slice(i, i + 50)}&country=${country}`)
    if (!r.ok) throw new Error(`Apple répond ${r.status} : réessaie dans une minute`)
    for (const x of (await r.json()).results) out[x.trackId ?? x.collectionId] = { album: x.collectionId, art: x.artworkUrl100.replace('100x100', '300x300'), play: x.previewUrl }
  }
}
const lost = ids.filter((id) => !out[id])
writeFileSync(new URL('../src/data/previews.json', import.meta.url), JSON.stringify(out, null, 1) + '\n')
console.log(`${Object.keys(out).length} morceaux et albums${lost.length ? `, introuvables : ${lost}` : ''}`)
