export type Sea =
  | 'East Blue' | 'North Blue' | 'South Blue' | 'West Blue'
  | 'Paradise' | 'Nouveau Monde' | 'Calm Belt' | 'Red Line'

export type Biome =
  | 'plaine' | 'ville' | 'jungle' | 'desert' | 'neige' | 'roche' | 'volcan'
  | 'nuage' | 'gateau' | 'mangrove' | 'arbre' | 'elephant' | 'navire'
  | 'forteresse' | 'japon' | 'bulle' | 'techno' | 'brume'

/** Un passage de lore. Il reste masqué tant que le visiteur n'a pas atteint `ch`. */
export interface Lore { ch: number; title: string; text: string }

export interface Place {
  id: string
  name: string
  /** Nom connu du lecteur avant le chapitre donné, quand le vrai est une révélation. */
  known?: [before: number, name: string]
  sea: Sea
  biome: Biome
  lon: number
  lat: number
  /** Rayon approximatif à l'écran, en degrés. */
  size: number
  /** 1 = lieu majeur (étiquette visible de loin) … 3 = secondaire. */
  prio: 1 | 2 | 3
  /** Chapitre où le lieu apparaît : avant, il est absent du globe. */
  ch: number
  /** 'repere' = situé par rapport à un repère donné par l'œuvre ; 'estimee' = placement libre. */
  pos: 'repere' | 'estimee'
  /** Résumé court, sans spoiler au-delà de `ch`. */
  short: string
  facts?: [label: string, value: string, ch?: number][]
  lore: Lore[]
  /** 'ciel' ou 'mer' pour les lieux hors du niveau de la mer. */
  level?: { kind: 'ciel' | 'mer'; label: string }
  /** `end` : chapitre où le territoire est perdu. */
  territory?: { who: string; ch: number; end?: number }
  marine?: boolean
  /** Film, épisode original de l'anime… : non canon. */
  horsSerie?: string
}

export interface Arc { id: string; name: string; saga: string; ch: [number, number]; ep: [number, number] }

export interface Step {
  place: string
  /** Chapitre d'arrivée sur la frise (0 = avant le début de l'histoire). */
  ch: number
  /** Chapitre de départ, si l'escale dure. */
  until?: number
  /** Chapitre où l'on apprend cette étape, si c'est plus tard que `ch`. */
  reveal?: number
  /** Trajet menant ici reconstitué (tracé en pointillés). */
  guess?: boolean
  /** Trajet et escale faits sans le navire de l'équipage : modèle à montrer (clé de `YARD`, dans `ships.ts`) et explication. */
  by?: { ship: string; text: string; /** Chapitre où l'équipage retrouve son propre navire. */ until?: number; /** Trajet par les airs, sans aucun navire. */ air?: true }
  /** Résumé de l'escale. Affiché seulement une fois l'escale terminée (`until`). */
  note?: string
}

export interface Member {
  name: string; role: string; ch: number
  /** Portrait dans `public/images/primes/`. */
  photo: string
  /** Chapitres [début, fin[ où l'affiche demande la capture « vivant seulement ». */
  alive?: [number, number]
  /** Autres portraits (`primes/<nom>.webp`) et autres noms imprimés, à partir d'un chapitre. */
  looks?: [ch: number, photo: string][]
  aliases?: [ch: number, name: string][]
  bounties: [ch: number, berries: number][]
}

export interface Crew {
  id: string
  name: string
  captain: string
  color: string
  /** Chapitre de première apparition. */
  ch: number
  ships: [ch: number, name: string][]
  about: string
  members: Member[]
  steps: Step[]
}

export interface Poneglyph {
  id: string
  name: string
  /** Absent : l'œuvre ne nomme pas l'île. */
  place?: string
  kind: 'road' | 'historique'
  ch: number
  status: string
  text: string
  /** Suite de l'histoire de la pierre, révélée à `ch`. */
  later?: { ch: number; text: string }[]
  /** Chapitre où l'on apprend qu'elle est ailleurs : cette ligne disparaît. */
  until?: number
}
