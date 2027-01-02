/**
 * Pages lisibles par les moteurs de recherche : une par île, personnage et bataille, dans chaque langue.
 * Google ne lit pas ce qui suit le « # » d'une adresse ; ces pages donnent le même contenu à une vraie adresse, puis renvoient vers le globe.
 * Fabriquées à la construction, à partir des mêmes données : rien à tenir à jour ici.
 * Anti-spoiler : seul ce que l'on sait à la première apparition est visible. La suite est repliée, chapitre par chapitre, et exclue des extraits de Google.
 */
import { readFileSync } from 'node:fs'
import { ARCS, PLACES, stonesAt } from '../src/data/index.ts'
import { BATTLES } from '../src/data/battles.ts'
import { CAST, GROUPS } from '../src/data/cast.ts'
import { CHARACTERS } from '../src/data/codex.ts'
import { DEPTH } from '../src/data/depth.ts'
import { IMAGES } from '../src/data/images.ts'
import { SITE } from '../src/data/site.ts'
import { LANGS, type Lang } from '../src/i18n/index.ts'

type Kind = 'place' | 'people' | 'battle'
interface Part { ch: number; title?: string; text: string }
interface Sheet { kind: Kind; id: string; ch: number; name: string; lead: string; facts: [string, string][]; parts: Part[]; img?: { src: string; alt: string } }

/** Mots de ces pages. Le reste vient des données, avec leurs traductions. */
const WORDS = {
  fr: { dirs: { place: 'iles', people: 'personnages', battle: 'batailles' }, plural: { place: 'Îles et lieux', people: 'Personnages', battle: 'Batailles' }, home: 'Le monde de One Piece, page par page',
    tail: { place: 'île et lieu de One Piece', people: 'personnage de One Piece', battle: 'combat de One Piece' }, open: 'Voir sur le globe 3D', book: 'Ouvrir dans le grand livre', globe: 'Explorer le globe 3D',
    warn: "Attention aux spoilers : chaque passage est replié. Ouvre seulement les chapitres que tu as déjà lus.", more: "Toute l'histoire", chapter: 'Chapitre', sea: 'Mer', first: 'Première apparition', group: 'Groupe', height: 'Taille', birth: 'Anniversaire', where: 'Lieu', voice: 'Voix japonaise',
    who: '{name} apparaît pour la première fois au chapitre {ch} de One Piece. Groupe : {group}.', all: 'Toutes les pages', about: 'ALL BLUE est un site de fan gratuit et non officiel. Il peut y avoir des erreurs : merci de les signaler. One Piece © Eiichiro Oda / Shueisha, Toei Animation.', intro: "ALL BLUE est une carte du monde de One Piece sur un globe 3D : les îles, leur histoire, les personnages, les combats et les voyages des équipages, sans spoiler au-delà de ta progression." },
  en: { dirs: { place: 'islands', people: 'characters', battle: 'battles' }, plural: { place: 'Islands and places', people: 'Characters', battle: 'Battles' }, home: 'The world of One Piece, page by page',
    tail: { place: 'One Piece island and location', people: 'One Piece character', battle: 'One Piece fight' }, open: 'See it on the 3D globe', book: 'Open in the great book', globe: 'Explore the 3D globe',
    warn: 'Spoiler warning: every passage is folded. Only open the chapters you have already read.', more: 'The whole story', chapter: 'Chapter', sea: 'Sea', first: 'First appearance', group: 'Group', height: 'Height', birth: 'Birthday', where: 'Place', voice: 'Japanese voice',
    who: '{name} first appears in chapter {ch} of One Piece. Group: {group}.', all: 'All pages', about: 'ALL BLUE is a free, unofficial fan site. There may be mistakes: please report them. One Piece © Eiichiro Oda / Shueisha, Toei Animation.', intro: 'ALL BLUE is a map of the One Piece world on a 3D globe: islands, their history, characters, fights and the voyages of the crews, with no spoilers beyond your progress.' },
  es: { dirs: { place: 'islas', people: 'personajes', battle: 'batallas' }, plural: { place: 'Islas y lugares', people: 'Personajes', battle: 'Batallas' }, home: 'El mundo de One Piece, página a página',
    tail: { place: 'isla y lugar de One Piece', people: 'personaje de One Piece', battle: 'combate de One Piece' }, open: 'Ver en el globo 3D', book: 'Abrir en el gran libro', globe: 'Explorar el globo 3D',
    warn: 'Cuidado con los spoilers: cada pasaje está plegado. Abre solo los capítulos que ya has leído.', more: 'Toda la historia', chapter: 'Capítulo', sea: 'Mar', first: 'Primera aparición', group: 'Grupo', height: 'Altura', birth: 'Cumpleaños', where: 'Lugar', voice: 'Voz japonesa',
    who: '{name} aparece por primera vez en el capítulo {ch} de One Piece. Grupo: {group}.', all: 'Todas las páginas', about: 'ALL BLUE es un sitio de fans gratuito y no oficial. Puede haber errores: gracias por avisar. One Piece © Eiichiro Oda / Shueisha, Toei Animation.', intro: 'ALL BLUE es un mapa del mundo de One Piece en un globo 3D: las islas, su historia, los personajes, los combates y los viajes de las tripulaciones, sin spoilers más allá de tu progreso.' },
} as const

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const cut = (s: string) => (s.length <= 158 ? s : `${s.slice(0, 157).replace(/\s+\S*$/, '')}…`)
/** Une page n'est utile à personne si elle ne dit presque rien. */
const ENOUGH = 180

function sheets(l: Lang, tr: (s: string) => string): Sheet[] {
  const w = WORDS[l], sheet = new Map(CHARACTERS.map((c) => [c.id, c])), place = new Map(PLACES.map((p) => [p.id, p]))
  const parts = (list: readonly Part[]) => list.map((p) => ({ ch: p.ch, title: p.title && tr(p.title), text: tr(p.text) })).sort((a, b) => a.ch - b.ch)
  const lands = PLACES.map((p): Sheet => {
    const img = [...(IMAGES[p.id] ?? [])].sort((a, b) => (a.ch ?? 0) - (b.ch ?? 0))[0]
    return { kind: 'place', id: p.id, ch: p.ch, name: tr(p.name), lead: tr(p.short), img: img && { src: img.src, alt: tr(img.alt) }, parts: parts([...p.lore, ...(DEPTH[p.id] ?? []), ...stonesAt(Infinity).filter((s) => s.place === p.id).flatMap((s) => [{ ch: s.ch, title: s.name, text: s.text }, ...(s.later ?? []).map((x) => ({ ch: x.ch, title: s.name, text: x.text }))])]),
      facts: [[w.sea, tr(p.sea)], [w.first, `${w.chapter} ${p.ch}`], ...(p.facts ?? []).filter(([, , ch]) => !ch || ch <= p.ch).map(([k, v]): [string, string] => [tr(k), tr(v)])] }
  })
  /** Longueur mesurée en français : la même liste dans toutes les langues. */
  const told = (c: (typeof CAST)[number]) => { const big = sheet.get(c.id); return [...(big?.past ?? []), ...(c.past ?? []), ...(big?.powers ?? [])].reduce((n, p) => n + p.text.length, 0) }
  const folk = CAST.filter((c) => !c.film && told(c) >= ENOUGH).map((c): Sheet => {
    const big = sheet.get(c.id), name = tr(big?.name ?? c.name!), face = big?.face ?? (c.face && `persos/${c.face}`), group = tr(GROUPS[c.group])
    const [m, d] = (c.birth ?? '').split('-').map(Number)
    return { kind: 'people', id: c.id, ch: c.ch, name, lead: w.who.replace('{name}', name).replace('{ch}', String(c.ch)).replace('{group}', group), img: face ? { src: `${face}.webp`, alt: name } : undefined, parts: parts([...(big?.past ?? []), ...(c.past ?? []), ...(big?.powers ?? [])]),
      facts: [[w.first, `${w.chapter} ${c.ch}`], [w.group, group], ...(c.cm ? [[w.height, `${c.cm[0]} cm`] as [string, string]] : []), ...(m ? [[w.birth, new Date(Date.UTC(2000, m - 1, d)).toLocaleDateString(l, { day: 'numeric', month: 'long', timeZone: 'UTC' })] as [string, string]] : []), ...(c.seiyu ? [[w.voice, c.seiyu] as [string, string]] : [])] }
  })
  const fights = BATTLES.map((b): Sheet => ({ kind: 'battle', id: b.id, ch: b.ch, name: tr(b.title), lead: tr(b.stakes), img: b.img && { src: b.img.src, alt: tr(b.img.alt) },
    parts: [...parts(b.phases), ...(b.turn ? parts([b.turn]) : []), { ch: b.end ?? b.ch, text: tr(b.result) }, ...parts(b.after ?? [])],
    facts: [[w.first, `${w.chapter} ${b.ch}`], ...(b.place && place.has(b.place) ? [[w.where, tr(place.get(b.place)!.name)] as [string, string]] : [])] }))
  return [...lands, ...folk, ...fights]
}

const CSS = `body{margin:0;background:#fff6e3;color:#140f1f;font:1.06rem/1.6 system-ui,sans-serif}a{color:#1258b8;text-underline-offset:3px}header{background:#0a1a55;padding:16px 20px;display:flex;flex-wrap:wrap;gap:8px 24px;align-items:center}header a{color:#fff;font-weight:700}header a:first-child{font-size:1.3rem;color:#ffc91f;text-decoration:none}main{max-width:820px;margin:0 auto;padding:28px 20px 60px}h1{font-size:clamp(1.9rem,6vw,3rem);line-height:1.1;margin:0 0 12px}h2{border-bottom:3px solid;padding-bottom:6px;margin:40px 0 14px}h3{margin:0 0 4px;font-size:1.05rem}img{display:block;max-width:100%;max-height:420px;border:4px solid #140f1f;margin:20px 0}dl{display:grid;grid-template-columns:minmax(120px,220px) 1fr;gap:8px 20px}dt{font-weight:800}dd{margin:0}.go{display:inline-block;margin:10px 12px 10px 0;padding:14px 22px;background:#d42d1c;color:#fff;font-weight:800;border:3px solid #140f1f}details{background:#fff;border:3px solid #140f1f;margin:10px 0}summary{padding:12px 16px;font-weight:800;cursor:pointer}details>div{padding:0 16px 14px}ul{padding-left:1.2em;columns:2 260px}li{margin:4px 0;padding:3px 0;break-inside:avoid}footer{max-width:820px;margin:0 auto;padding:20px;border-top:3px solid;font-size:.95rem}`

/** `site` : adresse complète du site, avec un « / » à la fin. */
export function pages(site: string): { file: string; html: string }[] {
  const out: { file: string; html: string }[] = [], langs = Object.keys(LANGS) as Lang[]
  const dir = (l: Lang, k: Kind) => `${l === 'fr' ? '' : `${l}/`}${WORDS[l].dirs[k]}/`, hub = (l: Lang) => (l === 'fr' ? 'pages/' : `${l}/`)
  /** `path(l)` : la même page dans chaque langue. */
  const add = (l: Lang, path: (l: Lang) => string, title: string, desc: string, body: string, o: { img?: string; crumb?: [string, string]; name?: string } = {}) => {
    const w = WORDS[l], here = path(l), up = '../'.repeat(here.split('/').length - 1), at = (p: string) => site + p
    const crumbs = [['ALL BLUE', ''], [w.home, hub(l)], ...(o.crumb ? [o.crumb] : []), ...(o.name ? [[o.name, here]] : [])]
    const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: at(p) })) }
    out.push({ file: here.endsWith('/') ? `${here}index.html` : here, html: `<!doctype html>
<html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<meta name="description" content="${esc(cut(desc))}"><link rel="canonical" href="${at(here)}">
${langs.map((x) => `<link rel="alternate" hreflang="${x}" href="${at(path(x))}">`).join('')}<link rel="alternate" hreflang="x-default" href="${at(path('en'))}">
<meta property="og:type" content="article"><meta property="og:site_name" content="ALL BLUE"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(cut(desc))}"><meta property="og:url" content="${at(here)}"><meta property="og:image" content="${at(`images/${o.img ?? 'apercu.jpg'}`)}">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script><link rel="icon" type="image/svg+xml" href="${site}icons/chapeau.svg"><link rel="icon" type="image/png" sizes="48x48" href="${site}icons/chapeau-48.png"><link rel="manifest" href="${site}manifest.webmanifest"><link rel="apple-touch-icon" href="${site}icons/chapeau-180.png"><style>${CSS}</style>${COUNT}</head>
<body><header><a href="${up}">ALL BLUE</a>${(['place', 'people', 'battle'] as const).map((k) => `<a href="${up}${dir(l, k)}">${w.plural[k]}</a>`).join('')}${langs.filter((x) => x !== l).map((x) => `<a href="${up}${path(x)}" hreflang="${x}" lang="${x}">${LANGS[x]}</a>`).join('')}</header>
<main>${body.replaceAll('{up}', up)}</main><footer>${esc(w.about)} <a href="${up}#livre/contact">Contact</a> · <a href="${up}#livre/legal">${{ fr: 'Mentions légales', en: 'Legal notice', es: 'Aviso legal' }[l]}</a></footer></body></html>
` })
  }
  for (const l of langs) {
    const dict: Record<string, string> = l === 'fr' ? {} : JSON.parse(readFileSync(new URL(`../src/i18n/${l}.json`, import.meta.url), 'utf8'))
    const tr = (s: string) => dict[s] || s, w = WORDS[l], all = sheets(l, tr)
    const file = (s: Sheet) => (x: Lang) => `${dir(x, s.kind)}${s.id}.html`
    for (const s of all) add(l, file(s), `${s.name} : ${w.tail[s.kind]} | ALL BLUE`, s.lead, `<h1>${esc(s.name)}</h1><p>${esc(s.lead)}</p>
<a class="go" href="{up}#${s.kind === 'place' ? 'ile' : s.kind === 'people' ? 'livre/people' : 'livre/battles'}/${s.id}">${s.kind === 'place' ? w.open : w.book}</a>
${s.img ? `<img src="{up}images/${s.img.src}" alt="${esc(s.img.alt)}" loading="lazy">` : ''}
<dl>${s.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
<h2>${w.more}</h2><p>${w.warn}</p>
${s.parts.map((p) => `<details data-nosnippet><summary>${w.chapter} ${p.ch}</summary><div>${p.title ? `<h3>${esc(p.title)}</h3>` : ''}${p.text.split('\n').map((x) => `<p>${esc(x)}</p>`).join('')}</div></details>`).join('\n')}`, { img: s.img?.src, crumb: [w.plural[s.kind], dir(l, s.kind)], name: s.name })
    for (const k of ['place', 'people', 'battle'] as const) {
      const list = all.filter((s) => s.kind === k).sort((a, b) => a.ch - b.ch), sagas = [...new Set(ARCS.map((a) => a.saga))]
      const sagaOf = (ch: number) => (ARCS.findLast((a) => a.ch[0] <= ch) ?? ARCS[0]).saga
      add(l, (x) => dir(x, k), `${w.plural[k]} : One Piece | ALL BLUE`, `${w.plural[k]}. ${w.intro}`, `<h1>${w.plural[k]}</h1><p>${w.warn}</p>${sagas.map((g, i) => { const in_ = list.filter((s) => sagaOf(s.ch) === g); return in_.length ? `<details${i ? '' : ' open'} data-nosnippet><summary>${esc(tr(g))}</summary><div><ul>${in_.map((s) => `<li><a href="${s.id}.html">${esc(s.name)}</a></li>`).join('')}</ul></div></details>` : '' }).join('')}`, { crumb: [w.plural[k], dir(l, k)] })
    }
    add(l, hub, `${w.home} | ALL BLUE`, w.intro, `<h1>${w.home}</h1><p>${w.intro}</p><a class="go" href="{up}">${w.globe}</a>${(['place', 'people', 'battle'] as const).map((k) => `<h2><a href="{up}${dir(l, k)}">${w.plural[k]}</a></h2>`).join('')}`)
  }
  return out
}

/** Accueil : ce que Google lit de la page du globe. */
/** Même compteur que `src/visits.ts`, pour les pages sans globe. */
const COUNT = SITE.stats ? `<script>(function(){var n=navigator,o;try{o=localStorage.getItem('op-globe-sans-compteur')}catch(e){}if(o||n.webdriver||n.globalPrivacyControl||n.doNotTrack==='1'||location.href.indexOf('${SITE.home}'))return;n.sendBeacon&&n.sendBeacon('https://${SITE.stats}.goatcounter.com/count?'+new URLSearchParams({p:location.pathname,r:document.referrer,s:screen.width,q:location.search,rnd:Math.random().toString(36).slice(2,7)}))})()</script>` : ''

export const homeHead = (site: string) => `<link rel="canonical" href="${site}" /><meta property="og:url" content="${site}" />${SITE.google ? `<meta name="google-site-verification" content="${esc(SITE.google)}" />` : ''}<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'ALL BLUE', url: site, inLanguage: Object.keys(LANGS), description: WORDS.fr.intro })}</script>`
export const homeBody = () => `<div class="avant"><h1>ALL BLUE : la carte du monde de One Piece en 3D</h1><p>${WORDS.fr.intro}</p><p>${(['place', 'people', 'battle'] as const).map((k) => `<a href="./${WORDS.fr.dirs[k]}/">${WORDS.fr.plural[k]}</a>`).join(' · ')} · <a href="./en/" lang="en">English</a> · <a href="./es/" lang="es">Español</a></p></div>`
export const sitemap = (site: string, list: { file: string }[]) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...list.map((p) => p.file.replace(/index\.html$/, ''))].map((p) => `<url><loc>${site}${p}</loc></url>`).join('\n')}\n</urlset>\n`
