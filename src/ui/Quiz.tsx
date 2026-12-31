import { useEffect, useRef, useState } from 'react'
import { t } from '../i18n/index.ts'
import { noteQuiz, today, useNotebook } from '../notebook.ts'
import { Icon } from './Icon.tsx'
import { Face } from './PersonPage.tsx'
import { LEVELS, ROUND, THEMES, isName, makeDaily, makeRound, type Ask, type Level, type Pick } from './quiz.ts'
import type { Tab } from './tabs.ts'

const VERDICTS: [number, string][] = [[1, t('Sans faute ! Même Robin prendrait des notes.')], [0.8, t('Très solide. Il ne manque presque rien.')], [0.5, t('Bon cap. Quelques îles restent à découvrir.')], [0, t('La mer est encore longue. Les réponses sont juste en dessous.')]]

/** Réponse donnée : un choix (`i`), un nom écrit (`said`), ou rien si le temps est passé. */
interface Given { ok: boolean; i?: number; said?: string }

/** Temps restant. Il repart de zéro à chaque question (`key`) et s'arrête quand la page est cachée. */
function Timer({ time, onEnd }: { time: number; onEnd(): void }) {
  const [left, setLeft] = useState(time), end = useRef(onEnd)
  end.current = onEnd
  useEffect(() => { const id = setInterval(() => { if (!document.hidden) setLeft((n) => Math.max(0, n - 0.25)) }, 250); return () => clearInterval(id) }, [])
  useEffect(() => { if (left === 0) end.current() }, [left])
  return <div className="timer" role="timer" aria-label={t('Temps restant : {n} secondes', { n: Math.ceil(left) })} data-low={left < 6 || undefined}><i style={{ transform: `scaleX(${left / time})` }} /><b>{Math.ceil(left)}</b></div>
}

/** Quiz du grand livre : jamais une question au-delà de la progression du lecteur. */
export function Quiz({ limit, onGo, onPlace }: { limit: number; onGo(tab: Tab, id: string): void; onPlace(id: string): void }) {
  const book = useNotebook()
  const [theme, setTheme] = useState<Pick>('all'), [level, setLevel] = useState<Level>('easy')
  const [round, setRound] = useState<{ asks: Ask[]; daily: boolean } | null>(null)
  const [given, setGiven] = useState<Given[]>([]), [at, setAt] = useState(0), [said, setSaid] = useState(''), [timed, setTimed] = useState(true)
  const top = useRef<HTMLHeadingElement>(null), next = useRef<HTMLButtonElement>(null)
  const asks = round?.asks ?? [], ask = asks[at], pick = given[at], over = !!round && at >= asks.length
  const right = given.filter((g) => g.ok).length, played = book.daily?.day === today()
  useEffect(() => { if (round) { (document.getElementById('quiz-said') ?? top.current)?.focus(); top.current?.closest('dialog')?.scrollTo(0, 0) } }, [round, at])
  useEffect(() => { if (pick) next.current?.focus() }, [pick])
  const answer = (g: Given) => { if (!pick) setGiven([...given, g]) }
  const start = (daily: boolean) => { setGiven([]); setAt(0); setSaid(''); setRound({ daily, asks: daily ? makeDaily(limit, `jour ${today()}`) : makeRound(theme, level, limit, `${Date.now()} ${Math.random()}`) }) }
  const onward = () => { if (at === asks.length - 1) noteQuiz(round!.daily ? 'daily' : theme, round!.daily ? 'daily' : level, right, asks.length); setSaid(''); setAt(at + 1) }

  if (!round || !asks.length) return <div className="page quiz">
    <h3 className="huge">{t('Quiz')}</h3>
    <p className="lead">{t("{n} questions tirées de ce que tu as déjà lu ou vu. Aucune ne parle de la suite.", { n: ROUND })}</p>
    {round && <p className="hidden-note">{t("Il n'y a pas encore assez de matière pour ce thème à ton stade de l'histoire. Essaie « Tout mélangé » ou avance un peu.")}</p>}
    <section className="daily"><div><h4><Icon name="spark" />{t('Le défi du jour')}</h4><p>{played ? t('Fait : {n} sur {all}. Reviens demain.', { n: book.daily!.right, all: ROUND }) : t('Une partie par jour, la même pour tous ceux qui en sont au même chapitre. Deux questions par niveau, de Mousse à Roi des pirates.')}</p>{!!book.daily && (played || book.daily.day === today(1)) && book.daily.streak > 1 && <small>{t('{n} jours de suite', { n: book.daily.streak })}</small>}</div>
      <button className="primary" disabled={played} onClick={() => start(true)}>{played ? t('Terminé') : t('Relever le défi')}</button></section>
    <fieldset><legend>{t('Thème')}</legend><div className="choices">{THEMES.map(([id, name]) => <button key={id} aria-pressed={theme === id} onClick={() => setTheme(id)}>{name}</button>)}</div></fieldset>
    <fieldset><legend>{t('Niveau')}</legend><div className="choices wide">{LEVELS.map(({ id, name, note, time }, rank) => { const best = book.quiz.best[`${theme}-${id}`]; return <button key={id} aria-pressed={level === id} onClick={() => setLevel(id)}><b>{name}</b><span className="rank" aria-hidden="true">{LEVELS.map((l, i) => <i key={l.id} data-on={i <= rank || undefined} />)}</span><small>{note}</small>{time > 0 && <small>{timed ? t('Temps limité') : t('Sans chrono')}</small>}{best !== undefined && <small className="best">{t('Ton record : {n} sur {all}', { n: best, all: ROUND })}</small>}</button> })}</div>
      <label className="tick"><input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} />{t('Chronomètre à partir du niveau Supernova')}</label></fieldset>
    <button className="primary big-go" onClick={() => start(false)}><Icon name="play" />{t('Commencer')}</button>
  </div>

  if (over) return <div className="page quiz">
    <h3 className="huge" ref={top} tabIndex={-1}>{t('{n} sur {all}', { n: right, all: asks.length })}</h3>
    <p className="lead">{VERDICTS.find(([n]) => right / asks.length >= n)![1]}</p>
    <div className="gos"><button className="primary" onClick={() => (round.daily ? setRound(null) : start(false))}><Icon name="play" />{round.daily ? t('Faire un autre quiz') : t('Rejouer')}</button>{!round.daily && <button className="quiet" onClick={() => setRound(null)}>{t('Changer de thème')}</button>}</div>
    <ol className="answers">{asks.map((a, i) => <li key={a.key} data-ok={given[i].ok}><span className="mark-ok"><Icon name={given[i].ok ? 'check' : 'close'} size={20} /></span><div><p>{a.ask}{(a.clue?.name) && <b> {a.clue.name}</b>}</p><p><strong>{a.options[a.right].label}</strong>{!given[i].ok && <small> {told(a, given[i]) ? t('Ta réponse : {name}', { name: told(a, given[i])! }) : t('Pas de réponse')}</small>}</p></div>{a.go && <button className="go-place" onClick={() => jump(a)}><Icon name={'place' in a.go ? 'globe' : 'book'} size={18} />{t('Voir la page')}</button>}</li>)}</ol>
  </div>

  const done = !!pick, c = ask.clue
  return <div className="page quiz">
    <div className="steps" role="img" aria-label={t('Question {n} sur {all}', { n: at + 1, all: asks.length })}>{asks.map((a, i) => <i key={a.key} data-on={i === at || undefined} data-ok={given[i]?.ok} />)}</div>
    {ask.time > 0 && timed && (done ? <div className="timer" aria-hidden="true" /> : <Timer key={`chrono ${ask.key}`} time={ask.time} onEnd={() => answer({ ok: false })} />)}
    <p className="meta">{t('Question {n} sur {all}', { n: at + 1, all: asks.length })} · {LEVELS.find((l) => l.id === ask.level)!.name}</p>
    <h3 ref={top} tabIndex={-1}>{ask.ask}</h3>
    <div className={c?.img || c?.face ? 'riddle pictured' : 'riddle'} key={ask.key}>
      {c && <div className="clue">{c.img ? <span className="shot" data-zoom={(c.zoom && !done) || undefined}><img style={c.zoom && !done ? { transform: `scale(${c.zoom[0]})`, transformOrigin: `${c.zoom[1]}% ${c.zoom[2]}%` } : undefined} src={`${import.meta.env.BASE_URL}images/${c.img}`} alt={t('Image à reconnaître')} /></span> : c.face && <Face p={c.face} limit={limit} />}{(c.name || c.text) && <div>{c.name && <b>{c.name}</b>}{c.text && <p>{c.text}</p>}</div>}</div>}
      {ask.typed && !done ? <form className="write" onSubmit={(e) => { e.preventDefault(); if (said.trim()) answer({ ok: isName(said, ask.typed!), said: said.trim() }) }}>
        <label htmlFor="quiz-said">{t('Écris le nom')}</label>
        <input id="quiz-said" value={said} onChange={(e) => setSaid(e.target.value)} autoComplete="off" autoCapitalize="words" spellCheck={false} enterKeyHint="done" />
        <small>{t('Les petites fautes passent. Un nom de famille partagé ne suffit pas.')}</small>
        <div><button className="primary" disabled={!said.trim()}>{t('Valider')}</button><button type="button" className="quiet" onClick={() => answer({ ok: false })}>{t('Je ne sais pas')}</button></div>
      </form> : ask.typed ? <p className="written" data-ok={pick!.ok}>{ask.options[ask.right].label}{pick!.said && !pick!.ok && <small>{t('Ta réponse : {name}', { name: pick!.said })}</small>}</p> : <ul className="options" data-long={ask.options.some((o) => o.label.length > 60) || undefined}>{ask.options.map((o, i) => <li key={o.label}><button disabled={done} data-state={!done ? undefined : i === ask.right ? 'right' : i === pick.i ? 'wrong' : 'off'} onClick={() => answer({ ok: i === ask.right, i })}>{o.face && <Face p={o.face} limit={limit} />}<span>{o.label}</span>{done && (i === ask.right || i === pick.i) && <Icon name={i === ask.right ? 'check' : 'close'} />}</button></li>)}</ul>}
    </div>
    <div className="reply" role="status">{done && <><p><strong>{pick.ok ? t('Bonne réponse.') : told(ask, pick) ? t('Raté. La réponse : {name}.', { name: ask.options[ask.right].label.replace(/\.$/, '') }) : t('Pas de réponse. Il fallait dire : {name}.', { name: ask.options[ask.right].label.replace(/\.$/, '') })}</strong> {ask.why}</p><button ref={next} className="primary" onClick={onward}>{at === asks.length - 1 ? t('Voir le résultat') : t('Question suivante')}<Icon name="on" /></button></>}</div>
  </div>

  function told(a: Ask, g: Given) { return g.said ?? (g.i === undefined ? undefined : a.options[g.i].label) }
  function jump(a: Ask) { if (a.go) { if ('place' in a.go) onPlace(a.go.place); else onGo(a.go.tab, a.go.id) } }
}
