import { useEffect, useState } from 'react'
import { arcAt, episodeToChapter } from '../data/arcs.ts'
import { ALBUMS, SCORE, THEMES, type Theme } from '../data/music.ts'
import { t } from '../i18n/index.ts'
import { appleLink, clipOf, onMusic, playMusic, stopMusic } from '../music.ts'
import { Icon } from './Icon.tsx'

export const useMusic = () => { const [id, set] = useState(0); useEffect(() => onMusic(set), []); return id }
const SITES: [string, (q: string) => string][] = [['YouTube', (q) => `https://www.youtube.com/results?search_query=${q}`], ['Spotify', (q) => `https://open.spotify.com/search/${q}`], ['Deezer', (q) => `https://www.deezer.com/search/${q}`]]

/** Où écouter un titre en entier : lien direct quand Apple Music l'a, recherche toute prête ailleurs. */
function Links({ id, q }: { id?: number; q: string }) {
  return <p className="listen">
    {id && <a href={appleLink(id)} target="_blank" rel="noreferrer">Apple Music</a>}
    {SITES.map(([name, url]) => <a key={name} href={url(encodeURIComponent(q))} target="_blank" rel="noreferrer">{name}</a>)}
  </p>
}
function Disc({ id, name, now }: { id?: number; name: string; now: number }) {
  const clip = clipOf(id), on = !!id && now === id
  if (!clip) return <span className="disc bare"><Icon name="note" size={30} /></span>
  if (!clip.play) return <span className="disc"><img src={clip.art} alt="" loading="lazy" width="300" height="300" /></span>
  return <button className="disc" aria-pressed={on} aria-label={on ? t("Arrêter l'extrait") : t("Écouter un extrait de « {name} »", { name })} onClick={() => (on ? stopMusic() : playMusic([id!]))}><img src={clip.art} alt="" loading="lazy" width="300" height="300" /><i><Icon name={on ? 'pause' : 'play'} size={24} /></i></button>
}
const Row = ({ x, now, seen }: { x: Theme; now: number; seen: boolean }) => <li>
  <Disc id={x.id} name={x.title} now={now} />
  <div><h4><small>{x.n}</small>{x.title}</h4><p>{x.by} · {x.year}</p>
    <p className="meta">{x.ep[1] && seen ? t('Épisodes {a} à {b}', { a: x.ep[0], b: x.ep[1] }) : t("Dès l'épisode {a}", { a: x.ep[0] })} · {arcAt(episodeToChapter(x.ep[0])).name}</p>
    <Links id={x.id} q={`One Piece ${x.title} ${x.by}`} /></div>
</li>

/** Page « Musiques » du grand livre. */
export function MusicPage({ limit }: { limit: number }) {
  const now = useMusic()
  useEffect(() => stopMusic, [])
  const at = (ep: number) => episodeToChapter(ep), themes = THEMES.filter((x) => at(x.ep[0]) <= limit)
  const albums = ALBUMS.filter((a) => a.ch <= limit), score = SCORE.filter((s) => s.ch <= limit)
  return <div className="page music">
    <h3 className="huge">{t('Musiques')}</h3>
    <p className="lead">{t("Les génériques et les musiques de l'anime. Touche une pochette pour entendre un extrait officiel d'environ 30 secondes, puis ouvre le titre entier sur le service de ton choix.")}</p>
    {(['op', 'ed'] as const).map((kind) => { const list = themes.filter((x) => x.kind === kind); return list.length > 0 && <section key={kind}><h3>{kind === 'op' ? t('Génériques de début') : t('Génériques de fin')}<small>{list.length}</small></h3>
      <ol className="songs">{list.map((x) => <Row key={x.n} x={x} now={now} seen={!!x.ep[1] && at(x.ep[1]) <= limit} />)}</ol></section> })}
    <section><h3>{t('Albums de musiques de fond')}<small>{albums.length}</small></h3>
      <ul className="songs">{albums.map((a) => <li key={a.id}><Disc id={a.id} name={a.title} now={now} /><div><h4>{a.title}</h4><p lang="ja">{a.jp}</p><p className="meta">{t("Mis en ligne ou sorti en {n}", { n: a.year })}</p><Links id={a.id} q={`One Piece ${a.title} soundtrack`} /></div></li>)}</ul></section>
    <section><h3>{t('Musiques du voyage')}<small>{score.length}</small></h3>
      <p>{t('Ces morceaux accompagnent les voyages sur le globe. Le titre japonais est celui du disque, sa traduction est faite pour ce site.')}</p>
      <ul className="songs">{score.map((s) => <li key={s.id}><Disc id={s.id} name={t(s.name)} now={now} /><div><h4>{t(s.name)}</h4><p lang="ja">{s.jp}</p><Links id={s.id} q={`One Piece ${s.jp}`} /></div></li>)}</ul></section>
    <p className="hidden-note">{t("Extraits fournis par Apple Music. La liste des génériques vient de Wikipédia. Quand un original n'est pas chez Apple Music, seuls les liens de recherche sont proposés.")}</p>
  </div>
}
