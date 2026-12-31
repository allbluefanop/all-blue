/**
 * Extraits vidéo de l'anime, lus depuis YouTube sur les chaînes officielles : aucun fichier vidéo n'est copié ici.
 * Pour en retirer un, supprimer sa ligne. Pour tout retirer d'un coup, passer `CLIPS_ON` à `false`.
 * Chaque vidéo a été essayée en lecture intégrée depuis la France : certaines chaînes bloquent d'autres vidéos ici.
 */
export const CLIPS_ON = true

export interface Clip {
  yt: string
  by: 'Crunchyroll' | 'Crunchyroll FR' | 'Crunchyroll Brasil' | 'Crunchyroll Italia' | 'Toei Animation' | 'ONE PIECE Official'
  /** Chapitre atteint par l'extrait. */
  ch: number
  /** Début et fin en secondes, quand seule une partie de la vidéo concerne ce combat. */
  cut?: [number, number]
  /** Bande-annonce d'épisode, et non scène complète. */
  trailer?: true
}

/** Par identifiant de combat (`battles.ts`). */
export const CLIPS: Record<string, Clip> = {
  'zoro-mihawk': { yt: 'BgKRqGBlttk', by: 'Crunchyroll', ch: 52 },
  'luffy-krieg': { yt: 'dIw_d_r-ZeU', by: 'ONE PIECE Official', ch: 66, cut: [210, 268], trailer: true },
  'luffy-arlong': { yt: 'dIw_d_r-ZeU', by: 'ONE PIECE Official', ch: 94, cut: [630, 688], trailer: true },
  'zoro-mr1': { yt: 'W5wmTqeKe20', by: 'Crunchyroll', ch: 195 },
  'luffy-crocodile': { yt: 'rmRzTBY-8EY', by: 'Crunchyroll', ch: 210 },
  'luffy-ener': { yt: 'nVclBd52tUk', by: 'Crunchyroll', ch: 299 },
  'luffy-aokiji': { yt: 'TBr8YlxqnEs', by: 'ONE PIECE Official', ch: 321, cut: [600, 658], trailer: true },
  'luffy-usopp': { yt: 'zJifxdxLzEA', by: 'ONE PIECE Official', ch: 333, cut: [210, 238], trailer: true },
  'sanji-jabra': { yt: 'mg69gvzi9ss', by: 'ONE PIECE Official', ch: 415, cut: [425, 453], trailer: true },
  'zoro-kaku': { yt: 'mg69gvzi9ss', by: 'ONE PIECE Official', ch: 417, cut: [455, 513], trailer: true },
  'luffy-lucci': { yt: '5gcGW1Ww66M', by: 'Crunchyroll', ch: 427 },
  'ace-teach': { yt: 'HFHH_oW9fwk', by: 'Crunchyroll', ch: 441 },
  'luffy-moria': { yt: '-5oRQrlR_ic', by: 'ONE PIECE Official', ch: 482, cut: [305, 362], trailer: true },
  'zoro-kuma': { yt: 'Pl7UA1eZK7I', by: 'Crunchyroll', ch: 485 },
  sabaody: { yt: 'I_W3EtIzG28', by: 'Crunchyroll', ch: 513 },
  'luffy-magellan': { yt: 'xgjs70Bz0ug', by: 'ONE PIECE Official', ch: 535, cut: [394, 452], trailer: true },
  marineford: { yt: 'gynpQgZX0A4', by: 'Crunchyroll', ch: 580 },
  'luffy-hody': { yt: 'loxwPZLPwOs', by: 'ONE PIECE Official', ch: 645, cut: [64, 122], trailer: true },
  'luffy-doflamingo': { yt: 'BZrm24gEcQM', by: 'Crunchyroll', ch: 790 },
  'zoro-pica': { yt: 'OUzDkLzXY30', by: 'Crunchyroll', ch: 778 },
  'luffy-cracker': { yt: 'bW4zWdjVyRk', by: 'Crunchyroll', ch: 843 },
  'luffy-sanji': { yt: 'TL9Xgqx-Uqg', by: 'Crunchyroll', ch: 844 },
  'luffy-katakuri': { yt: '3aVwpG0vod0', by: 'Crunchyroll Brasil', ch: 895 },
  'luffy-kaido-1': { yt: '-pK_oUEIMWc', by: 'ONE PIECE Official', ch: 923, cut: [0, 30], trailer: true },
  'god-valley': { yt: 'qWlrPjSeMXE', by: 'ONE PIECE Official', ch: 957, cut: [0, 30], trailer: true },
  'roger-barbe-blanche': { yt: 'd9jvFVJuaNM', by: 'ONE PIECE Official', ch: 966, cut: [0, 30], trailer: true },
  'oden-kaido': { yt: 'T9JUprjud2U', by: 'ONE PIECE Official', ch: 970, cut: [0, 30], trailer: true },
  'luffy-kaido': { yt: '63kiupuR7p8', by: 'Crunchyroll FR', ch: 1045 },
  'robin-maria': { yt: 'wYRndFORu-A', by: 'Crunchyroll Italia', ch: 1021 },
  'sanji-queen': { yt: '-7hQNuzysco', by: 'Crunchyroll', ch: 1034 },
  'zoro-king': { yt: 'Zuu6ClXRabE', by: 'Crunchyroll', ch: 1036 },
  bigmom: { yt: 'R_tBf1ByqYo', by: 'Crunchyroll', ch: 1040 },
  'law-teach': { yt: 'QAxaniV3zIM', by: 'Crunchyroll', ch: 1063 },
  'luffy-lucci-2': { yt: 'dNbs0IIiS1E', by: 'Crunchyroll', ch: 1069 },
  'shanks-kid': { yt: 'qmAHP90yhQs', by: 'Crunchyroll', ch: 1079 },
  'garp-kuzan': { yt: '1CyD0cr6k6w', by: 'Crunchyroll', ch: 1080 },
  'luffy-kizaru': { yt: 'nowY_icRZsQ', by: 'Crunchyroll', ch: 1093 },
  egghead: { yt: '5L_Ek_CcREc', by: 'Crunchyroll', ch: 1108 },
  'gaban-chevaliers': { yt: 'U1EvLzXsN-0', by: 'Crunchyroll', ch: 1150 },
}
