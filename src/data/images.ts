/**
 * Images des fiches, rangées dans `public/images/`. La clé est l'`id` du lieu.
 * Pour en retirer une : supprimer sa ligne et son fichier. Pour tout retirer : vider l'objet.
 * `ep` = épisode dont l'image est tirée (affiché dans le crédit) ; `ch` masque l'image avant ce chapitre.
 */
import { t } from '../i18n/index.ts'

export interface PlaceImage { src: string; alt: string; ep?: number; ch?: number }

export const creditOf = (i: PlaceImage) => `${i.ep ? `${t('Épisode {n}', { n: i.ep })} · ` : ''}© Eiichiro Oda / Shueisha, Toei Animation`

/** Vue d'un épisode, rangée dans `public/images/hist/` sauf si `src` dit autre chose. */
export const still = (ep: number, alt: string, ch?: number, src = `hist/${ep}`): PlaceImage => ({ src: `${src}.webp`, alt, ep, ...(ch && { ch }) })

export const IMAGES: Record<string, PlaceImage[]> = {
  dawn: [
    { src: 'dawn-495.webp', ep: 495, ch: 587, alt: "Ace, Luffy et Sabo enfants" },
  ],
  shells: [
    { src: 'shells-3.webp', ep: 3, ch: 9, alt: "Zoro encerclé par les marines" },
  ],
  shimotsuki: [
    { src: 'shimotsuki-19.webp', ep: 19, ch: 46, alt: "Kuina et Zoro, le duel sous la lune" },
  ],
  orange: [
    { src: 'orange-6.webp', ep: 6, ch: 18, alt: "Luffy en cage, Zoro devant l'animalerie" },
  ],
  rare: [
    { src: 'rare-18.webp', ep: 18, ch: 22, alt: "Gaimon, coincé dans son coffre" },
  ],
  syrup: [
    { src: 'syrup-9.webp', ep: 9, ch: 27, alt: "Usopp, capitaine autoproclamé" },
  ],
  baratie: [
    { src: 'baratie-25.webp', ep: 25, ch: 59, alt: "Sanji et Zeff" },
  ],
  cocoyasi: [
    { src: 'cocoyasi-31.webp', ep: 31, ch: 73, alt: "Arlong" },
    { src: 'cocoyasi-38.webp', ep: 38, ch: 86, alt: "Zoro, Usopp, Luffy et Sanji face à Arlong" },
  ],
  loguetown: [
    { src: 'loguetown-45.webp', ep: 45, ch: 96, alt: "Usopp montre à Luffy sa toute première prime" },
    { src: 'loguetown-48.webp', ep: 48, ch: 99, alt: "Le colonel Smoker" },
    { src: 'loguetown-400.webp', ep: 400, ch: 508, alt: "Gol D. Roger mené à l'échafaud" },
  ],
  twincape: [
    { src: 'twincape-63.webp', ep: 63, ch: 107, alt: "Luffy après sa promesse à Laboon" },
  ],
  whisky: [
    { src: 'whisky-64.webp', ep: 64, ch: 110, alt: "Igaram, le maire trop accueillant" },
  ],
  littlegarden: [
    { src: 'littlegarden-70.webp', ep: 70, ch: 121, alt: "Sanji nez à nez avec un dinosaure" },
  ],
  drum: [
    { src: 'drum-86.webp', ep: 86, ch: 147, alt: "Chopper et le docteur Hiluluk" },
    { src: 'drum-89.webp', ep: 89, ch: 153, alt: "Les habitants de Drum et le câble du château" },
  ],
  alabasta: [
    { src: 'alabasta-95.webp', ep: 95, ch: 162, alt: "Luffy et Ace, bras de fer" },
    { src: 'alabasta-102.webp', ep: 102, ch: 170, alt: "Vivi et Nami dans le désert" },
  ],
  jaya: [
    { src: 'jaya-149.webp', ep: 149, ch: 232, alt: "Luffy, Zoro, Nami et l'or de Cricket" },
  ],
  skypiea: [
    { src: 'skypiea-164.webp', ep: 164, ch: 253, alt: "Wiper et les guerriers shandia" },
    { src: 'skypiea-179.webp', ep: 179, ch: 272, alt: "Le combat dans les ruines de Shandora" },
  ],
  longring: [
    { src: 'longring-209.webp', ep: 209, ch: 307, alt: "Foxy et son équipage" },
  ],
  water7: [
    { src: 'water7-229.webp', ep: 229, ch: 325, alt: "Les canaux de Water Seven" },
    { src: 'water7-247.webp', ep: 247, ch: 352, alt: "Les agents du CP9" },
  ],
  ohara: [
    { src: 'ohara-276.webp', ep: 276, ch: 392, alt: "Robin enfant devant l'Arbre de la Connaissance" },
  ],
  enies: [
    { src: 'enies-283.webp', ep: 283, ch: 399, alt: "Robin à Enies Lobby" },
    { src: 'enies-309.webp', ep: 309, ch: 429, alt: "Luffy contre Lucci" },
  ],
  banaro: [
    { src: 'banaro-325.webp', ep: 325, ch: 441, alt: "Le choc entre Ace et Barbe Noire" },
  ],
  thriller: [
    { src: 'thriller-337.webp', ep: 337, ch: 445, alt: "Brook dans la brume" },
  ],
  sabaody: [
    { src: 'sabaody-394.webp', ep: 394, ch: 502, alt: "Kid et son équipage dans la salle des ventes" },
  ],
  amazonlily: [
    { src: 'amazonlily-409.webp', ep: 409, ch: 517, alt: "Luffy prisonnier des Kuja" },
  ],
  impeldown: [
    { src: 'impeldown-436.webp', ep: 436, ch: 537, alt: "Magellan" },
    { src: 'impeldown-452.webp', ep: 452, ch: 548, alt: "Les évadés devant Impel Down" },
  ],
  marineford: [
    { src: 'marineford-472.webp', ep: 472, ch: 567, alt: "Barbe Blanche" },
    { src: 'marineford-489.webp', ep: 489, ch: 582, alt: "Shanks et son équipage mettent fin à la guerre" },
  ],
  kuraigana: [
    { src: 'kuraigana-509.webp', ep: 509, ch: 595, alt: "Zoro face aux Humandrills" },
  ],
  boin: [
    { src: 'boin-506.webp', ep: 506, ch: 593, alt: "Usopp dans l'archipel Boin" },
  ],
  rusukaina: [
    { src: 'rusukaina-516.webp', ep: 516, ch: 599, alt: "L'entraînement de Luffy" },
  ],
  gyojin: [
    { src: 'gyojin-528.webp', ep: 528, ch: 610, alt: "Le lagon des sirènes" },
    { src: 'gyojin-531.webp', ep: 531, ch: 613, alt: "Le roi Neptune" },
  ],
  punk: [
    { src: 'punk-579.webp', ep: 579, ch: 657, alt: "Chopper et Nami devant l'île en feu" },
    { src: 'punk-585.webp', ep: 585, ch: 662, alt: "Law dans le couloir de glace" },
  ],
  flevance: [
    { src: 'flevance-701.webp', ep: 701, ch: 763, alt: "Le petit Law dans Flevance en ruine" },
  ],
  minion: [
    { src: 'minion-705.webp', ep: 705, ch: 767, alt: "Law et Corazon" },
  ],
  dressrosa: [
    { src: 'dressrosa-631.webp', ep: 631, ch: 704, alt: "Le Colisée Corrida" },
    { src: 'dressrosa-704.webp', ep: 704, ch: 765, alt: "Doflamingo et ses cadres" },
  ],
  zou: [
    { src: 'zou-753.webp', ep: 753, ch: 806, alt: "L'ascension de Zunesha" },
    { src: 'zou-768.webp', ep: 768, ch: 819, alt: "Le ninja Raizo" },
  ],
  wholecake: [
    { src: 'wholecake-795.webp', ep: 795, ch: 838, alt: "Big Mom" },
    { src: 'wholecake-808.webp', ep: 808, ch: 848, alt: "Luffy contre Sanji" },
  ],
  cacao: [
    { src: 'cacao-868.webp', ep: 868, ch: 897, alt: "Charlotte Katakuri" },
  ],
  marygeoise: [
    { src: 'marygeoise-884.webp', ep: 884, ch: 908, alt: "Vivi et Rebecca avant la Rêverie" },
  ],
  newmarineford: [
    { src: 'newmarineford-881.webp', ep: 881, ch: 907, alt: "Le nouveau quartier général" },
  ],
  wano: [
    { src: 'wano-892.webp', ep: 892, ch: 913, alt: "Robin en geisha" },
    { src: 'wano-948.webp', ep: 948, ch: 956, alt: "Luffy et les neuf Fourreaux rouges" },
    { src: 'wano-1085.webp', ep: 1085, ch: 1059, alt: "La fête après la victoire" },
  ],
  onigashima: [
    { src: 'onigashima-1051.webp', ep: 1051, ch: 1033, alt: "Luffy face à Kaido sous la lune" },
    { src: 'onigashima-1071.webp', ep: 1071, ch: 1048, alt: "Le Gear Fifth" },
  ],
  godvalley: [
    { src: 'godvalley-958.webp', ep: 958, ch: 963, alt: "Garp raconte le passé" },
  ],
  laughtale: [
    { src: 'laughtale-968.webp', ep: 968, ch: 971, alt: "Le rire de Gol D. Roger" },
  ],
  lodestar: [
    { src: 'lodestar-967.webp', ep: 967, ch: 970, alt: "Roger et Rayleigh" },
  ],
  winner: [
    { src: 'winner-1093.webp', ep: 1093, ch: 1068, alt: "Trafalgar Law" },
  ],
  karaibari: [
    { src: 'karaibari-1086.webp', ep: 1086, ch: 1061, alt: "Mihawk, Baggy et Crocodile" },
  ],
  egghead: [
    { src: 'egghead-1100.webp', ep: 1100, ch: 1074, alt: "Luffy contre Lucci" },
    { src: 'egghead-1139.webp', ep: 1139, ch: 1112, alt: "Le docteur Vegapunk" },
  ],
  hachinosu: [
    { src: 'hachinosu-1114.webp', ep: 1114, ch: 1088, alt: "Le poing de Garp" },
    { src: 'hachinosu-1121.webp', ep: 1121, ch: 1094, alt: "Garp contre Kuzan" },
  ],
  sorbet: [
    { src: 'sorbet-1131.webp', ep: 1131, ch: 1104, alt: "Kuma jeune" },
  ],
  elbaph: [
    { src: 'elbaph-1161.webp', ep: 1161, ch: 1134, alt: "Luffy en Gear Fourth face à Loki" },
    { src: 'elbaph-1165.webp', ep: 1165, ch: 1138, alt: "L'équipage en tenue de guerriers" },
  ],
  warship: [
    { src: 'warship-56.webp', ep: 56, ch: 100, alt: "Luffy, Usopp et le vieux dragon" },
  ],
  navarone: [
    { src: 'navarone-199.webp', ep: 199, ch: 302, alt: "Un officier de Navarone" },
  ],
  lovely: [
    { src: 'lovely-329.webp', ep: 329, ch: 441, alt: "Chasseurs de primes sur la glace" },
  ],
  merveille: [
    { src: 'film-merveille.webp', alt: "Affiche du film Strong World" },
  ],
  grantesoro: [
    { src: 'film-grantesoro.webp', alt: "Affiche du film Gold" },
  ],
  delta: [
    { src: 'film-delta.webp', alt: "Affiche du film Stampede" },
  ],
  elegia: [
    { src: 'film-elegia.webp', alt: "Affiche du film Red" },
  ],
  omatsuri: [
    { src: 'film-omatsuri.webp', alt: "Affiche du film Le Baron Omatsuri et l'île aux secrets" },
  ],
}
