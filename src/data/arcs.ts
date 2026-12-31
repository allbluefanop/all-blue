import type { Arc } from './types.ts'

/** Dernier chapitre couvert par la frise. À augmenter au fil des sorties. */
export const LATEST_CHAPTER = 1202
/** Dernier épisode couvert, et chapitre correspondant (approximatif). */
export const LATEST_EPISODE = 1180
const LATEST_EPISODE_CHAPTER = 1150

export const ARCS: Arc[] = [
  { id: 'romance', name: 'Romance Dawn', saga: 'East Blue', ch: [1, 7], ep: [1, 3] },
  { id: 'orange', name: 'Orange Town', saga: 'East Blue', ch: [8, 22], ep: [4, 8] },
  { id: 'syrup', name: 'Village de Sirop', saga: 'East Blue', ch: [23, 41], ep: [9, 18] },
  { id: 'baratie', name: 'Baratie', saga: 'East Blue', ch: [42, 68], ep: [19, 30] },
  { id: 'arlong', name: 'Arlong Park', saga: 'East Blue', ch: [69, 95], ep: [31, 44] },
  { id: 'logue', name: 'Loguetown', saga: 'East Blue', ch: [96, 100], ep: [45, 60] },
  { id: 'reverse', name: 'Reverse Mountain', saga: 'Alabasta', ch: [101, 105], ep: [61, 63] },
  { id: 'whisky', name: 'Whisky Peak', saga: 'Alabasta', ch: [106, 114], ep: [64, 67] },
  { id: 'garden', name: 'Little Garden', saga: 'Alabasta', ch: [115, 129], ep: [68, 77] },
  { id: 'drum', name: 'Île de Drum', saga: 'Alabasta', ch: [130, 154], ep: [78, 91] },
  { id: 'alabasta', name: 'Alabasta', saga: 'Alabasta', ch: [155, 217], ep: [92, 143] },
  { id: 'jaya', name: 'Jaya', saga: 'Île céleste', ch: [218, 236], ep: [144, 152] },
  { id: 'skypiea', name: 'Skypiea', saga: 'Île céleste', ch: [237, 302], ep: [153, 206] },
  { id: 'longring', name: 'Long Ring Long Land', saga: 'Water Seven', ch: [303, 321], ep: [207, 228] },
  { id: 'water7', name: 'Water Seven', saga: 'Water Seven', ch: [322, 374], ep: [229, 263] },
  { id: 'enies', name: 'Enies Lobby', saga: 'Water Seven', ch: [375, 430], ep: [264, 312] },
  { id: 'postenies', name: 'Après Enies Lobby', saga: 'Water Seven', ch: [431, 441], ep: [313, 336] },
  { id: 'thriller', name: 'Thriller Bark', saga: 'Thriller Bark', ch: [442, 489], ep: [337, 384] },
  { id: 'sabaody', name: 'Archipel Sabaody', saga: 'Guerre au Sommet', ch: [490, 513], ep: [385, 407] },
  { id: 'amazon', name: 'Amazon Lily', saga: 'Guerre au Sommet', ch: [514, 524], ep: [408, 421] },
  { id: 'impel', name: 'Impel Down', saga: 'Guerre au Sommet', ch: [525, 549], ep: [422, 456] },
  { id: 'marineford', name: 'Marineford', saga: 'Guerre au Sommet', ch: [550, 580], ep: [457, 489] },
  { id: 'postwar', name: "L'après-guerre", saga: 'Guerre au Sommet', ch: [581, 597], ep: [490, 516] },
  { id: 'return', name: 'Retour à Sabaody', saga: 'Île des Hommes-Poissons', ch: [598, 602], ep: [517, 522] },
  { id: 'fishman', name: 'Île des Hommes-Poissons', saga: 'Île des Hommes-Poissons', ch: [603, 653], ep: [523, 578] },
  { id: 'punk', name: 'Punk Hazard', saga: 'Dressrosa', ch: [654, 699], ep: [579, 628] },
  { id: 'dressrosa', name: 'Dressrosa', saga: 'Dressrosa', ch: [700, 801], ep: [629, 750] },
  { id: 'zou', name: 'Zou', saga: 'Quatre Empereurs', ch: [802, 824], ep: [751, 782] },
  { id: 'wci', name: 'Whole Cake Island', saga: 'Quatre Empereurs', ch: [825, 902], ep: [783, 877] },
  { id: 'reverie', name: 'Rêverie', saga: 'Quatre Empereurs', ch: [903, 908], ep: [878, 889] },
  { id: 'wano', name: 'Pays de Wano', saga: 'Quatre Empereurs', ch: [909, 1057], ep: [890, 1085] },
  { id: 'egghead', name: 'Egghead', saga: 'Saga finale', ch: [1058, 1125], ep: [1086, 1155] },
  { id: 'elbaph', name: 'Elbaph', saga: 'Saga finale', ch: [1126, LATEST_CHAPTER], ep: [1156, LATEST_EPISODE] },
]

export const arcAt = (ch: number): Arc =>
  ARCS.findLast((a) => ch >= a.ch[0]) ?? ARCS[0]

/** Conversion épisode → chapitre, par interpolation à l'intérieur de l'arc (approximative). */
export function episodeToChapter(ep: number): number {
  const arc = ARCS.findLast((a) => ep >= a.ep[0]) ?? ARCS[0]
  const lastCh = arc.id === 'elbaph' ? LATEST_EPISODE_CHAPTER : arc.ch[1]
  const t = (ep - arc.ep[0] + 1) / (arc.ep[1] - arc.ep[0] + 1)
  return Math.round(arc.ch[0] + Math.min(1, t) * (lastCh - arc.ch[0]))
}
