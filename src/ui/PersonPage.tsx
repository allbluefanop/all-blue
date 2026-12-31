import { useState } from 'react'
import { GROUPS } from '../data/cast.ts'
import { BATTLES } from '../data/battles.ts'
import type { Character } from '../data/codex.ts'
import { DOSSIERS } from '../data/dossiers.ts'
import { CREWS, LATEST_CHAPTER, PLACE } from '../data/index.ts'
import { PEOPLE as AT } from '../data/people.ts'
import { knownSteps } from '../globe/timeline.ts'
import { lang, num, t } from '../i18n/index.ts'
import { Icon } from './Icon.tsx'
import { BY_FACE, LEVEL, PEOPLE, groupName, groupOf, last, linkify, nameOf, ties, type Person, type Tie } from './family.ts'

const url = (src: string) => `${import.meta.env.BASE_URL}images/${src}.webp`
const title = (c: Character, limit: number) => last(c.titles, limit) ?? c.role
export const roleOf = (p: Person, limit: number) => (p.sheet ? title(p.sheet, limit) : p.film ?? groupName(groupOf(p, limit)))
/** Portrait, ou initiale quand on n'a pas d'image sûre. */
export const Face = ({ p, limit }: { p: Person; limit: number }) => (p.img ? <img src={url(p.img)} alt="" loading="lazy" /> : <span className="no-face" aria-hidden="true">{nameOf(p, limit).replace(/^\P{L}+/u, '')[0]}</span>)

/** Texte où chaque nom connu mène à sa fiche. */
export const Text = ({ children, limit, self, onWho }: { children: string; limit: number; self?: string; onWho(id: string): void }) =>
  <>{linkify(children, limit, self).map((x, i) => (typeof x === 'string' ? x : <button key={i} className="wiki" onClick={() => onWho(x.id)}>{x.text}</button>))}</>

export const HAKI = { o: t("Haki de l'observation"), a: t("Haki de l'armement"), r: t('Haki des Rois') }
export const day = (d: string) => new Date(`2000-${d}T12:00`).toLocaleDateString(lang, { day: 'numeric', month: 'long' })
const FEW = 14

function Kin({ list, limit, self, onWho }: { list: Tie[]; limit: number; self?: Person; onWho(id: string): void }) {
  const [all, setAll] = useState(false)
  const shown = all ? list : list.slice(0, FEW)
  return <ul className="kin">
    {self && <li className="me"><Face p={self} limit={limit} /><b>{nameOf(self, limit)}</b></li>}
    {shown.map((x) => <li key={x.p.id + x.rel}><button onClick={() => onWho(x.p.id)}><Face p={x.p} limit={limit} /><span><small>{x.label}</small><b>{nameOf(x.p, limit)}</b></span></button></li>)}
    {list.length > shown.length && <li><button className="more" onClick={() => setAll(true)}>{t('Voir les {n} autres', { n: list.length - shown.length })}</button></li>}
  </ul>
}

export function PersonPage({ p, limit, back, onBack, onWho, onDossier, onFight, onCompare, Go }: { p: Person; limit: number; back: string; onBack(): void; onWho(id: string): void; onDossier(id: string): void; onFight(id: string): void; onCompare(id: string): void; Go(p: { id?: string }): React.ReactNode }) {
  const c = p.sheet, ok = ([ch]: readonly [number, ...unknown[]]) => ch <= limit
  const crew = CREWS.find((x) => x.members.some((m) => m.photo === p.id)), member = crew?.members.find((m) => m.photo === p.id)
  // Un compagnon n'a visité que les escales suivant son arrivée ; le capitaine les a toutes
  const visited = crew ? knownSteps(crew, limit).filter((s) => crew.members[0] === member || (s.until ?? s.ch) >= (member?.ch ?? 0)).filter((s) => !c?.skip?.some(([a, b]) => s.ch >= a && s.ch <= b)).map((s) => s.place) : []
  const seenAt = Object.entries(AT).filter(([, l]) => l.some(([face, , ch]) => ch <= limit && BY_FACE.get(`persos/${face}`) === p.id)).map(([id]) => id)
  const places = [...new Set([...visited, ...(c?.places ?? []).filter(([, ch]) => ch <= limit).map(([id]) => id), ...seenAt])].filter((id) => PLACE.get(id)!.ch <= limit)
  const bounties = (member?.bounties ?? p.bounty ?? []).filter(ok)
  const past = p.past.filter((x) => x.ch <= limit), powers = c?.powers.filter((x) => x.ch <= limit) ?? []
  const { family, others } = ties(p.id, limit)
  const rows = [-3, -2, -1, 0, 1, 2, 3].map((n) => [n, family.filter((x) => LEVEL[x.rel] === n)] as const).filter(([n, l]) => l.length || (n === 0 && family.length))
  const fights = BATTLES.filter((b) => b.ch <= limit && b.faces.flat().includes(p.id))
  const files = DOSSIERS.filter((d) => d.ch <= limit && d.parts.some((x) => x.ch <= limit && linkify(x.text, limit).some((y) => typeof y !== 'string' && y.id === p.id)))
  const group = groupOf(p, limit), mates = PEOPLE.filter((x) => x.id !== p.id && x.ch <= limit && x.img && groupOf(x, limit) === group)
  const dead = p.dead && p.dead[0] <= limit, fruits = p.fruit?.filter(ok) ?? [], nick = p.nick?.filter(ok).map(([, n]) => n) ?? []
  const born = p.born && ok(p.born) ? p.born[1] : undefined, two = (v?: number[]) => (v ? v[1] && limit >= 598 ? v[1] : v[0] : undefined)
  const age = two(p.age), cm = two(p.cm)
  const facts: [string, React.ReactNode][] = [
    [t('Surnoms'), nick.join(' · ')], [t('Nom de naissance'), born], [t('Autre nom'), p.aka?.join(' · ')], [t('Groupe'), GROUPS[group]],
    [t('Statut'), dead ? t('Mort connue au chapitre {n}', { n: p.dead![0] }) + (p.dead![1] ? ` · ${t('{n} ans', { n: p.dead![1] })}` : '') : null],
    [t('Âge'), !dead && age ? t('{n} ans', { n: age }) : null], [t('Taille'), cm ? (cm >= 1000 ? `${num(cm / 100)} m` : `${num(cm)} cm`) : null],
    [t('Anniversaire'), p.birth && day(p.birth)], [t('Groupe sanguin'), p.blood],
    [t('Fruit du démon'), fruits.length ? fruits.map(([, n, k]) => <span key={n + k}>{n || t('Nom inconnu')}{k && <small> {k}</small>}</span>) : null],
    [t('Haki'), p.haki && limit >= 1060 ? [...p.haki].map((k) => <span key={k}>{HAKI[k as 'o']}</span>) : null],
    [t('Techniques'), p.arts && ok(p.arts) ? p.arts[1].join(' · ') : null], [t('Armes'), p.arms && ok(p.arms) ? p.arms[1].join(' · ') : null],
    [t('Prime de la Cross Guild'), p.guild && limit >= 1060 ? `${num(p.guild)} ฿` : null],
    [t('Rang dans la fratrie'), p.child ? t('Enfant n° {n} de Big Mom', { n: p.child }) : null],
    [t('Première apparition'), p.film ? p.film : <>{t('Chapitre {n}', { n: p.ch })}{p.ep && <span>{t('Épisode {n}', { n: p.ep })}</span>}</>],
    [t('Voix japonaise'), p.seiyu],
  ]
  const roles = limit >= LATEST_CHAPTER - 30 ? p.roles ?? [] : []
  return (
    <div className="page person">
      <button className="quiet" onClick={onBack}><Icon name="prev" size={16} />{back}</button>
      <div className="who-card"><Face p={p} limit={limit} /><div><h3 className="huge">{nameOf(p, limit)}</h3><p>{roleOf(p, limit)}</p><button className="go-place" onClick={() => onCompare(p.id)}><Icon name="versus" size={18} />{t('Comparer')}</button></div></div>
      <div className="cols">
        <div className="tale">
          <section><h4>{t('Son histoire')}</h4>
            {past.map((x) => <p key={x.text}><Text {...{ limit, onWho }} self={p.id}>{x.text}</Text></p>)}
            {!p.past.length && <p className="hidden-note">{t("Pas encore de récit pour ce personnage : seuls les faits connus sont affichés.")}</p>}
            {past.length < p.past.length && <p className="hidden-note">{t('La suite de son histoire dépasse ta progression.')}</p>}
          </section>
          {rows.length > 0 && <section><h4>{t('Sa famille')}</h4><div className="tree">{rows.map(([n, l]) => <Kin key={n} list={l} {...{ limit, onWho }} self={n === 0 ? p : undefined} />)}</div></section>}
          {others.length > 0 && <section><h4>{t('Ses liens')}</h4><Kin list={others} {...{ limit, onWho }} /></section>}
          {powers.length > 0 && <section><h4>{t('Ses pouvoirs')}</h4><ul className="powers">{powers.map((x) => <li key={x.text}><Text {...{ limit, onWho }} self={p.id}>{x.text}</Text></li>)}</ul></section>}
          {fights.length > 0 && <section><h4>{t('Ses batailles')}</h4><ul className="powers">{fights.map((b) => <li key={b.title}><button className="wiki" onClick={() => onFight(b.id)}>{b.title}</button>{(b.end ?? 0) <= limit && <><br /><Text {...{ limit, onWho }} self={p.id}>{b.result}</Text></>}</li>)}</ul></section>}
        </div>
        <aside>
          <dl className="facts">{facts.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          {bounties.length > 0 && <section><h4>{t('Ses primes')}</h4><ul className="powers">{bounties.map(([ch, n]) => <li key={ch}><b>{num(n)} ฿</b>{member && <> · {t('chapitre {n}', { n: ch })}</>}</li>)}</ul></section>}
          {roles.length > 0 && <section><h4>{t('Appartenances')}</h4><ul className="powers">{roles.map(([org, role, old]) => <li key={org + role}><b>{org}</b>{(role || old) && <><br /><small>{[role, old && t('autrefois')].filter(Boolean).join(' · ')}</small></>}</li>)}</ul></section>}
          {places.length > 0 && <section><h4>{t('Lieux visités')}</h4><div className="gos">{places.map((id) => <Go key={id} id={id} />)}</div></section>}
          {files.length > 0 && <section><h4>{t('Dossiers qui en parlent')}</h4><div className="gos">{files.map((d) => <button key={d.id} className="go-place" onClick={() => onDossier(d.id)}><Icon name="book" size={18} />{d.title}</button>)}</div></section>}
        </aside>
      </div>
      {mates.length > 0 && <section className="mates"><h4>{GROUPS[group]}</h4><Kin key={p.id} list={mates.map((x) => ({ p: x, rel: 'friend', label: '' }))} {...{ limit, onWho }} /></section>}
    </div>
  )
}
