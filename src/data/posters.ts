/**
 * Vraies affiches de prime (`public/images/affiches/<personnage>-<chapitre de la prime>.webp`) : produits officiels de Toei Animation,
 * Ichiban Kuji (Bandai Spirits) et Ensky, ou image de l'anime. Pour en ajouter une : déposer le fichier et compléter la liste.
 * Les primes absentes d'ici s'affichent sur une affiche recomposée.
 */
export const POSTERS: ReadonlySet<string> = new Set([
  'ace-551', 'baggy-1060', 'bepo-802', 'bigmom-957', 'brogy-1106', 'brook-1058', 'brook-801', 'chopper-1058',
  'chopper-801', 'crocodile-1060', 'dorry-1106', 'franky-1058', 'franky-801', 'jinbe-1058', 'jinbe-528', 'kaido-957',
  'kid-1053', 'kid-594', 'law-1053', 'law-659', 'luffy-1053', 'luffy-801', 'luffy-903', 'luffy-96',
  'marco-1060', 'mihawk-1060', 'nami-1058', 'nami-801', 'robin-1058', 'robin-801', 'roger-957', 'sanji-1058',
  'sanji-801', 'shanks-1060', 'teach-1063', 'usopp-1058', 'usopp-801', 'whitebeard-957', 'zoro-1058', 'zoro-801',
])
/** Affiches officielles volontairement déchirées : la somme n'y est pas lisible, on l'écrit à côté. */
export const TORN: ReadonlySet<string> = new Set(['marco-1060', 'whitebeard-957'])
