import type { Crew } from './types.ts'

/** Un évènement du journal de bord. `photo` : portrait dans `images/primes/`. */
export interface Entry { ch: number; kind: 'join' | 'leave' | 'bounty' | 'ship'; text: string; photo?: string; berries?: number }

/** Arrivées et départs. Les primes et les navires viennent directement de `crews.ts`. */
export const CREW_LOG: Record<string, Omit<Entry, 'berries'>[]> = {
  mugiwara: [
    { ch: 1, kind: 'join', photo: 'luffy', text: 'Luffy prend la mer' },
    { ch: 6, kind: 'join', photo: 'zoro', text: "Zoro rejoint l'équipage" },
    { ch: 21, kind: 'join', photo: 'nami', text: 'Nami fait équipe, sans se dire pirate' },
    { ch: 41, kind: 'join', photo: 'usopp', text: "Usopp rejoint l'équipage" },
    { ch: 68, kind: 'join', photo: 'sanji', text: "Sanji rejoint l'équipage" },
    { ch: 95, kind: 'join', photo: 'nami', text: 'Nami revient, cette fois pour de bon' },
    { ch: 153, kind: 'join', photo: 'chopper', text: "Chopper rejoint l'équipage" },
    { ch: 217, kind: 'join', photo: 'robin', text: "Robin rejoint l'équipage" },
    { ch: 333, kind: 'leave', photo: 'usopp', text: "Usopp quitte l'équipage" },
    { ch: 437, kind: 'join', photo: 'franky', text: "Franky rejoint l'équipage" },
    { ch: 439, kind: 'join', photo: 'usopp', text: "Usopp s'excuse et revient" },
    { ch: 489, kind: 'join', photo: 'brook', text: "Brook rejoint l'équipage" },
    { ch: 513, kind: 'leave', photo: 'luffy', text: "L'équipage est dispersé par Kuma" },
    { ch: 602, kind: 'join', photo: 'luffy', text: "L'équipage est de nouveau au complet" },
    { ch: 812, kind: 'leave', photo: 'sanji', text: 'Sanji part, contraint, pour Totto Land' },
    { ch: 856, kind: 'join', photo: 'sanji', text: 'Sanji choisit de revenir' },
    { ch: 977, kind: 'join', photo: 'jinbe', text: "Jinbe rejoint l'équipage" },
  ],
}

/** Le journal d'un équipage entre deux chapitres, dans l'ordre. */
export function logOf(crew: Crew, from: number, to: number): Entry[] {
  const all: Entry[] = [
    ...(CREW_LOG[crew.id] ?? []),
    ...crew.ships.slice(crew.id === 'mugiwara' ? 0 : 1).map(([ch, text]) => ({ ch, kind: 'ship' as const, text })),
    ...crew.members.flatMap((m) => m.bounties.map(([ch, berries]) => ({ ch, kind: 'bounty' as const, text: m.name, photo: m.photo, berries }))),
  ]
  return all.filter((e) => e.ch > from && e.ch <= to).sort((a, b) => a.ch - b.ch)
}
