import { num, t } from '../i18n/index.ts'
import { CREWS, type Member } from '../data/index.ts'
import { POSTERS, TORN } from '../data/posters.ts'
import { nameOf, type Person } from './family.ts'

const berry = new Intl.NumberFormat('en-US') // les affiches de la Marine séparent les milliers par des virgules
const file = (path: string) => `${import.meta.env.BASE_URL}images/${path}.webp`
export const photoOf = (m: Member) => file(`primes/${m.photo}`)
const MEMBERS = new Map(CREWS.flatMap((c) => c.members.map((m) => [m.photo, { m, crew: c }] as const)))
export const memberOf = (id: string) => MEMBERS.get(id)
/** La Cross Guild commence à payer pour des marines. */
const GUILD = 1060

/** Une version d'affiche : la somme, le nom imprimé et le portrait de l'époque. */
export interface Notice { ch: number; sum: number; name: string; img?: string; alive?: boolean; guild?: boolean; /** Montant minimum. */ least?: boolean; /** Chapitre exact connu. */ dated: boolean; /** Vraie affiche, et si elle est déchirée sur la somme. */ real?: string; torn?: boolean }

/** Toutes les affiches connues d'une personne, de la plus ancienne à la plus récente. */
export function noticesOf(p: Person, limit: number): Notice[] {
  const m = MEMBERS.get(p.id)?.m
  const list: Notice[] = (m?.bounties ?? p.bounty ?? []).filter(([ch]) => ch <= limit).map(([ch, sum]) => {
    const at = <T,>(l?: [number, T][]) => l?.findLast(([c]) => c <= ch)?.[1]
    return { ch, sum, dated: !!m, name: at(m?.aliases) ?? m?.name ?? nameOf(p, limit), img: m ? file(`primes/${at(m.looks) ?? m.photo}`) : p.img && file(p.img), alive: !!m?.alive && ch >= m.alive[0] && ch < m.alive[1], least: !!p.least, real: POSTERS.has(`${p.id}-${ch}`) ? file(`affiches/${p.id}-${ch}`) : undefined, torn: TORN.has(`${p.id}-${ch}`) }
  })
  if (p.guild && limit >= GUILD) list.push({ ch: GUILD, sum: p.guild, name: nameOf(p, limit), img: p.img && file(p.img), guild: true, dated: false })
  return list
}

/** Avis de recherche. Tout est dimensionné en largeur d'affiche (cqw) : il reste net à toutes les tailles. */
export function Poster({ n }: { n: Notice }) {
  const sum = `${berry.format(n.sum)}-`
  if (n.real) return <span className="poster real"><img src={n.real} alt={`${t('Avis de recherche de {name}', { name: n.name })}, ${num(n.sum)} ฿`} loading="lazy" width="480" height="682" />{n.torn && <b>฿ {sum}</b>}</span>
  return (
    <span className={`poster${n.guild ? ' guild' : ''}`} role="img" aria-label={`${t('Avis de recherche de {name}', { name: n.name })}, ${num(n.sum)} ฿`}>
      <span className="p-wanted">WANTED</span>
      <span className="p-photo">{n.img ? <img src={n.img} alt="" loading="lazy" width="370" height="400" /> : <span className="no-face">?</span>}</span>
      <span className="p-doa">{n.alive ? 'ONLY ALIVE' : 'DEAD OR ALIVE'}</span>
      <span className="p-name" style={{ '--fit': Math.min(1, 8.6 / n.name.length) } as React.CSSProperties}>{n.name}</span>
      <span className="p-sum" style={{ '--fit': Math.min(1, 12 / (sum.length + 1)) } as React.CSSProperties}><i>฿</i>{sum}</span>
      <span className="p-foot"><span>{n.guild ? t('Récompense promise par la Cross Guild à qui livrera ce marine.') : t('Affiche émise par le quartier général. Toute information doit être transmise à la base la plus proche.')}</span><b>{n.guild ? 'GUILD' : 'MARINE'}</b></span>
    </span>
  )
}
