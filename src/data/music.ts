import type { Biome } from './types.ts'

/**
 * Musiques de l'anime. Aucun fichier n'est copié sur le site : `id` est le numéro du morceau officiel chez Apple Music,
 * et l'on n'y joue que l'extrait gratuit d'une trentaine de secondes. `node scripts/music.ts` met à jour `previews.json`.
 */
export interface Theme { kind: 'op' | 'ed'; n: number; title: string; by: string; year: number; /** Premier et dernier épisode (absent : générique en cours). */ ep: [number, number?]; id?: number }
/** Génériques : titres, artistes et épisodes d'après la liste des épisodes de Wikipédia. Sans `id`, l'original n'est pas au catalogue. */
export const THEMES: Theme[] = [
  { kind: 'op', n: 1, title: 'We Are!', by: 'Hiroshi Kitadani', year: 1999, ep: [1, 47], id: 1772211459 },
  { kind: 'op', n: 2, title: 'Believe', by: 'Folder 5', year: 2000, ep: [48, 115], id: 1456259599 },
  { kind: 'op', n: 3, title: 'Hikari E', by: 'The Babystars', year: 2002, ep: [116, 168], id: 1536927138 },
  { kind: 'op', n: 4, title: 'Bon Voyage!', by: 'Bon-Bon Blanco', year: 2003, ep: [169, 206] },
  { kind: 'op', n: 5, title: 'Kokoro no Chizu', by: 'BOYSTYLE', year: 2004, ep: [207, 263], id: 1838960991 },
  { kind: 'op', n: 6, title: 'Brand New World', by: 'D-51', year: 2006, ep: [264, 278], id: 263363256 },
  { kind: 'op', n: 7, title: 'We Are! (Straw Hat Pirate Version)', by: 'Straw Hat Pirates', year: 2006, ep: [279, 283], id: 1456259600 },
  { kind: 'op', n: 8, title: 'Crazy Rainbow', by: 'Tackey & Tsubasa', year: 2006, ep: [284, 325] },
  { kind: 'op', n: 9, title: 'Jungle P', by: '5050', year: 2007, ep: [326, 372], id: 267003562 },
  { kind: 'op', n: 10, title: 'We Are! (Remix)', by: 'TVXQ', year: 2008, ep: [373, 394] },
  { kind: 'op', n: 11, title: 'Share the World', by: 'TVXQ', year: 2009, ep: [395, 425] },
  { kind: 'op', n: 12, title: 'Kaze wo Sagashite', by: 'Mari Yaguchi', year: 2009, ep: [426, 458], id: 1456259602 },
  { kind: 'op', n: 13, title: 'One day', by: 'THE ROOTLESS', year: 2010, ep: [459, 491], id: 465036713 },
  { kind: 'op', n: 14, title: 'Fight Together', by: 'Namie Amuro', year: 2011, ep: [493, 516], id: 1456259726 },
  { kind: 'op', n: 15, title: 'We Go!', by: 'Hiroshi Kitadani', year: 2011, ep: [517, 589], id: 477654422 },
  { kind: 'op', n: 16, title: 'HANDS UP!', by: 'Kota Shinzato', year: 2013, ep: [591, 628], id: 996892107 },
  { kind: 'op', n: 17, title: 'Wake up!', by: 'AAA', year: 2014, ep: [629, 686], id: 890355478 },
  { kind: 'op', n: 18, title: 'Hard Knock Days', by: 'GENERATIONS from EXILE TRIBE', year: 2015, ep: [687, 746], id: 1024336457 },
  { kind: 'op', n: 19, title: 'We Can!', by: 'Kishidan x Hiroshi Kitadani', year: 2016, ep: [747, 806], id: 1134405773 },
  { kind: 'op', n: 20, title: 'Hope', by: 'Namie Amuro', year: 2017, ep: [807, 855], id: 1456261118 },
  { kind: 'op', n: 21, title: 'Super Powers', by: 'V6', year: 2018, ep: [856, 891], id: 1847217826 },
  { kind: 'op', n: 22, title: 'OVER THE TOP', by: 'Hiroshi Kitadani', year: 2019, ep: [892, 934], id: 1479568065 },
  { kind: 'op', n: 23, title: 'DREAMIN\' ON', by: 'Da-iCE', year: 2020, ep: [935, 1004], id: 1523971847 },
  { kind: 'op', n: 24, title: 'PAINT', by: 'I Don\'t Like Mondays.', year: 2022, ep: [1005, 1073], id: 1600252842 },
  { kind: 'op', n: 25, title: 'Saiko Totatsuten', by: 'SEKAI NO OWARI', year: 2023, ep: [1074, 1088], id: 1706781383 },
  { kind: 'op', n: 26, title: 'UUUUUS!', by: 'Hiroshi Kitadani', year: 2024, ep: [1089, 1122], id: 1722889678 },
  { kind: 'op', n: 27, title: 'Tenshi to Akuma', by: 'GRe4N BOYZ', year: 2025, ep: [1123, 1138], id: 1804775913 },
  { kind: 'op', n: 28, title: 'Carmine', by: 'ELLEGARDEN', year: 2025, ep: [1139, 1155], id: 1831200054 },
  { kind: 'op', n: 29, title: 'Luminous', by: 'AiNA THE END', year: 2026, ep: [1156], id: 1888276097 },
  { kind: 'ed', n: 1, title: 'Memories!', by: 'Maki Otsuki', year: 1999, ep: [1, 30], id: 1536964688 },
  { kind: 'ed', n: 2, title: 'RUN! RUN! RUN!', by: 'Maki Otsuki', year: 2000, ep: [31, 63], id: 1536963963 },
  { kind: 'ed', n: 3, title: 'Watashi ga iru yo!', by: 'TOMATO CUBE', year: 2001, ep: [64, 73], id: 41277841 },
  { kind: 'ed', n: 4, title: 'Shouchi no Suke', by: 'Suitei Shojo', year: 2001, ep: [74, 81] },
  { kind: 'ed', n: 5, title: 'Before Dawn', by: 'AI-SACHI', year: 2001, ep: [82, 94], id: 1456261119 },
  { kind: 'ed', n: 6, title: 'Fish', by: 'The Kaleidoscope', year: 2002, ep: [95, 106], id: 1830117795 },
  { kind: 'ed', n: 7, title: 'Glory - Kimi ga iru kara', by: 'Takako Uehara', year: 2002, ep: [107, 118], id: 992712555 },
  { kind: 'ed', n: 8, title: 'Shining Ray', by: 'Janne da Arc', year: 2002, ep: [119, 132], id: 730852298 },
  { kind: 'ed', n: 9, title: 'Free Will', by: 'Ruppina', year: 2002, ep: [133, 156], id: 1456261123 },
  { kind: 'ed', n: 10, title: 'Faith', by: 'Ruppina', year: 2003, ep: [157, 168], id: 1456261124 },
  { kind: 'ed', n: 11, title: 'A to Z', by: 'ZZ', year: 2003, ep: [169, 181], id: 1651824876 },
  { kind: 'ed', n: 12, title: 'Tsuki to Taiyou', by: 'Shela', year: 2004, ep: [182, 195], id: 1637816557 },
  { kind: 'ed', n: 13, title: 'Dreamship', by: 'Aiko Ikuta', year: 2004, ep: [196, 206], id: 1456260368 },
  { kind: 'ed', n: 14, title: 'Mirai Koukai', by: 'Tackey & Tsubasa', year: 2004, ep: [207, 230] },
  { kind: 'ed', n: 15, title: 'Eternal Pose', by: 'Asia Engineer', year: 2005, ep: [231, 246], id: 1456260373 },
  { kind: 'ed', n: 16, title: 'Dear Friends', by: 'TRIPLANE', year: 2005, ep: [247, 255], id: 110834140 },
  { kind: 'ed', n: 17, title: 'Asu wa Kurukara', by: 'TVXQ', year: 2006, ep: [256, 263], id: 131535649 },
  { kind: 'ed', n: 18, title: 'Adventure World', by: 'Delicatessen', year: 2006, ep: [264, 278], id: 1456260375 },
  { kind: 'ed', n: 19, title: 'Raise', by: 'Chilli Beans.', year: 2023, ep: [1071, 1088], id: 1696578818 },
  { kind: 'ed', n: 20, title: 'Dear Sunrise', by: 'Maki Otsuki', year: 2024, ep: [1089, 1122], id: 1722889598 },
  { kind: 'ed', n: 21, title: 'The 1', by: 'muque', year: 2025, ep: [1123, 1138], id: 1805797422 },
  { kind: 'ed', n: 22, title: 'Punks', by: 'Chameleon Lime Whoopiepie', year: 2025, ep: [1139, 1155], id: 1825365845 },
  { kind: 'ed', n: 23, title: 'Sono Mirai', by: 'Jisoku 36km/h', year: 2026, ep: [1156], id: 1886305316 },
]

/** Intro du site : « We Are! », le premier générique, puis deux thèmes de mer si le visiteur s'attarde. */
export const THEME_SONG = [1772211459, 1830952638, 1830952643]

export interface Album { id: number; title: string; jp: string; year: number; ch: number }
/** Albums de musiques de fond, composées surtout par Kohei Tanaka et Shiro Hamaguchi. */
export const ALBUMS: Album[] = [
  { id: 1830952635, title: 'Original Soundtrack, First Voyage', jp: 'オリジナル・サウンドトラック 〜First Voyage〜', year: 2025, ch: 1 },
  { id: 582258705, title: 'Episode of Alabasta', jp: '砂漠の王女と海賊たち', year: 2007, ch: 217 },
  { id: 1817545092, title: 'Episode of Chopper', jp: 'エピソード オブ チョッパー + 冬に咲く、奇跡の桜', year: 2025, ch: 154 },
  { id: 582261263, title: 'Film: Strong World', jp: 'FILM STRONG WORLD', year: 2009, ch: 489 },
  { id: 1537299514, title: 'Film: Z', jp: 'フィルム ゼット', year: 2012, ch: 602 },
  { id: 1131502384, title: 'Original Soundtrack, New World', jp: 'オリジナルサウンドトラック"NEW WORLD"', year: 2016, ch: 801 },
  { id: 1442249333, title: 'Film: Gold', jp: 'FILM GOLD', year: 2016, ch: 801 },
  { id: 1612230398, title: 'Original Soundtrack, Wanokuni', jp: 'オリジナルサウンドトラック"WANOKUNI"', year: 2022, ch: 978 },
  { id: 1636446787, title: "Uta's Songs, Film: Red", jp: 'ウタの歌 FILM RED', year: 2022, ch: 1057 },
  { id: 1725419170, title: 'Original Soundtrack, Gear 5', jp: 'Original Soundtrack"GEAR5"', year: 2024, ch: 1057 },
  { id: 1863580051, title: 'Original Soundtrack, Egghead', jp: 'Original SoundTrack EGGHEAD', year: 2025, ch: 1125 },
]

export interface Track { id: number; jp: string; /** Titre traduit pour le site. */ name: string; ch: number; sea?: 1; places?: string[]; crew?: string; biomes?: Biome[] }
/** Musiques jouées en voyage : en mer, sur une île précise, pour un équipage, ou selon le type d'île. */
export const SCORE: Track[] = [
  { id: 1830952638, jp: '偉大なる海路へ!', name: 'Vers la grande route maritime !', ch: 1, sea: 1 },
  { id: 1830952643, jp: '大海原を行く', name: 'En route sur le grand large', ch: 1, sea: 1 },
  { id: 1830952994, jp: '母なる海', name: 'La mer, notre mère', ch: 1, sea: 1 },
  { id: 1830952651, jp: 'まだまだ、冒険はつづく!', name: 'L\'aventure continue !', ch: 1, sea: 1 },
  { id: 1830953113, jp: 'めざせワンピース!', name: 'Objectif One Piece !', ch: 1, sea: 1 },
  { id: 1817545094, jp: 'サニー号の航海', name: 'La traversée du Sunny', ch: 436, sea: 1, crew: 'mugiwara' },
  { id: 1456260377, jp: 'ビンクスの酒', name: 'Le bon rhum de Binks', ch: 489, sea: 1, crew: 'mugiwara', places: ['thriller'] },
  { id: 1131502672, jp: '新世界へ!!', name: 'Vers le Nouveau Monde !!', ch: 598, sea: 1 },
  { id: 1131502682, jp: '行け行け!麦わらの一味!!', name: 'En avant, l\'équipage au chapeau de paille !!', ch: 598, sea: 1, crew: 'mugiwara' },
  { id: 1830952642, jp: 'ルフィ', name: 'Luffy', ch: 1, places: ['dawn'] },
  { id: 1830952644, jp: 'ゾロ', name: 'Zoro', ch: 3, places: ['shells'] },
  { id: 1830953015, jp: 'ナミ', name: 'Nami', ch: 8, places: ['orange', 'cocoyasi'] },
  { id: 1830953106, jp: 'ウソップ、やばいぞ!', name: 'Usopp, ça sent mauvais !', ch: 23, places: ['syrup'] },
  { id: 1830952786, jp: 'サンジのごちそう', name: 'Le festin de Sanji', ch: 43, places: ['baratie'] },
  { id: 1830952993, jp: '食ったら、さぁグランドライン!', name: 'On mange, puis cap sur Grand Line !', ch: 96, places: ['loguetown', 'reverse', 'twincape'] },
  { id: 1830953115, jp: 'ミス・オールサンデー', name: 'Miss All Sunday', ch: 114, places: ['whisky', 'alabasta'] },
  { id: 582258744, jp: 'バロックワークス', name: 'Baroque Works', ch: 107, places: ['whisky', 'alabasta'] },
  { id: 582258814, jp: 'アラバスタに降る雨', name: 'La pluie tombe sur Alabasta', ch: 212, places: ['alabasta'] },
  { id: 1817545095, jp: '冬島・ドラム島', name: 'Drum, l\'île hivernale', ch: 132, places: ['drum'] },
  { id: 1830953109, jp: 'トニートニー・チョッパー', name: 'Tony Tony Chopper', ch: 134, places: ['drum'] },
  { id: 1817545253, jp: '冬に咲く、奇跡の桜', name: 'Le miracle des cerisiers en fleur en plein hiver', ch: 153, places: ['drum'] },
  { id: 1131502873, jp: 'ブルック~癒しのバイオリン~', name: 'Brook, le violon qui apaise', ch: 489, places: ['thriller'] },
  { id: 1131502736, jp: 'エースの元へ!', name: 'Rejoindre Ace !', ch: 552, places: ['marineford', 'impeldown'] },
  { id: 1131502735, jp: '頂上戦争', name: 'La guerre au Sommet', ch: 552, places: ['marineford'] },
  { id: 1131502673, jp: '海峡のジンベエ', name: 'Jinbe', ch: 608, places: ['gyojin'] },
  { id: 1131502674, jp: '死の外科医', name: 'Le chirurgien de la mort', ch: 658, places: ['punk'], crew: 'heart' },
  { id: 1131502683, jp: '愛と情熱とおもちゃの国ドレスローザ', name: 'Dressrosa, le pays de l\'amour, de la passion et des jouets', ch: 701, places: ['dressrosa'] },
  { id: 1131502684, jp: '熱狂! コロシアム', name: 'Le Colisée en délire !', ch: 704, places: ['dressrosa'] },
  { id: 1131502686, jp: 'ドンキホーテ・ドフラミンゴ', name: 'Donquixote Doflamingo', ch: 701, places: ['dressrosa'] },
  { id: 1131502729, jp: '千年の島 ゾウ', name: 'Zou, l\'île millénaire', ch: 803, places: ['zou'] },
  { id: 1131502732, jp: 'ミンク族の戦い', name: 'Le combat des Minks', ch: 810, places: ['zou'] },
  { id: 1612230541, jp: 'ルフィの思い、戻ってこいサンジ!', name: 'Le vœu de Luffy : reviens, Sanji !', ch: 844, places: ['wholecake'] },
  { id: 1612230552, jp: 'カタクリのテーマ', name: 'Le thème de Katakuri', ch: 863, places: ['wholecake', 'cacao'] },
  { id: 1612230400, jp: 'ワノ国 幕開け、幕引きのテーマ', name: 'Wano, lever et tomber de rideau', ch: 909, places: ['wano'] },
  { id: 1612230408, jp: '楽しい日常~~ワノ国編~~', name: 'Les jours heureux à Wano', ch: 910, places: ['wano'] },
  { id: 1612230421, jp: 'おでんのテーマ ~ワノ国漫遊~', name: 'Le thème d\'Oden, en vadrouille à Wano', ch: 962, places: ['wano'] },
  { id: 1612230402, jp: '鬼ヶ島のテーマ', name: 'Le thème d\'Onigashima', ch: 978, places: ['onigashima'] },
  { id: 1612230403, jp: 'カイドウのテーマ ~龍変化~', name: 'Le thème de Kaido, la forme du dragon', ch: 978, places: ['onigashima'] },
  { id: 1725419609, jp: 'ギア5の戦い', name: 'Le combat en Gear 5', ch: 1044, places: ['onigashima'] },
  { id: 1863580205, jp: '未来島エッグヘッド', name: 'Egghead, l\'île du futur', ch: 1061, places: ['egghead'] },
  { id: 1863580206, jp: '科学の国の冒険', name: 'Aventure au pays de la science', ch: 1061, places: ['egghead'] },
  { id: 1863580289, jp: '巨兵海賊団', name: 'L\'équipage des géants', ch: 1106, places: ['elbaph'] },
  { id: 1131502687, jp: 'トラファルガー・ロー', name: 'Trafalgar Law', ch: 498, crew: 'heart' },
  { id: 1612230409, jp: 'ユースタス・キッドのテーマ', name: 'Le thème d\'Eustass Kid', ch: 498, crew: 'kid' },
  { id: 1612230540, jp: 'カポネ・ギャング・ベッジのテーマ', name: 'Le thème de Capone Bege', ch: 498, crew: 'firetank' },
  { id: 1817545093, jp: '黒ひげ海賊団の猛襲', name: 'L\'assaut de l\'équipage de Barbe Noire', ch: 223, crew: 'blackbeard' },
  { id: 1863580211, jp: '「四皇」黒ひげ海賊団', name: 'L\'équipage de Barbe Noire, Empereur', ch: 925, crew: 'blackbeard' },
  { id: 1830952654, jp: '港村', name: 'Le village du port', ch: 1, biomes: ['plaine', 'ville', 'gateau'] },
  { id: 1830952655, jp: '町へ上陸', name: 'Débarquement en ville', ch: 1, biomes: ['ville', 'techno', 'elephant'] },
  { id: 1830953013, jp: 'ルフィのペース', name: 'Au rythme de Luffy', ch: 1, biomes: ['plaine', 'nuage', 'arbre', 'jungle'] },
  { id: 1830952801, jp: '嵐もあれば星もある', name: 'Il y a des tempêtes, il y a des étoiles', ch: 1, biomes: ['nuage', 'brume', 'mangrove', 'navire'] },
  { id: 1830952646, jp: '海賊', name: 'Les pirates', ch: 1, biomes: ['roche', 'mangrove', 'navire', 'volcan'] },
  { id: 1830952639, jp: '決闘!!', name: 'Duel !!', ch: 1, biomes: ['forteresse', 'japon'] },
  { id: 1830952647, jp: '追いつめられた', name: 'Dos au mur (« Overtaken »)', ch: 1, biomes: ['forteresse', 'volcan'] },
  { id: 1830953112, jp: '静かな怒り', name: 'Une colère silencieuse', ch: 1, biomes: ['brume', 'roche'] },
  { id: 1830953114, jp: 'グランドラインの島々-hot', name: 'Les îles de Grand Line, pays chauds', ch: 101, biomes: ['jungle', 'desert', 'mangrove'] },
  { id: 1830953108, jp: 'グランドラインの島々-cold', name: 'Les îles de Grand Line, pays froids', ch: 101, biomes: ['neige'] },
]

/** Morceaux possibles pour une étape. `upto` : dernier chapitre raconté à ce moment du voyage, pour ne rien dévoiler. */
export function tracksFor(crew: string, place: string, biome: Biome, sailing: boolean, upto: number): Track[] {
  const known = SCORE.filter((s) => s.ch <= Math.max(1, upto) && (!s.crew || s.crew === crew || (!sailing && s.places?.includes(place))))
  if (sailing) return known.filter((s) => s.sea)
  const here = known.filter((s) => s.places?.includes(place)), own = known.filter((s) => s.crew === crew && !s.sea && !here.includes(s))
  return here.length ? [...here, ...own] : [...own, ...known.filter((s) => s.biomes?.includes(biome))]
}
