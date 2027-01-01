import type { Place } from '../types.ts'

/** Films et épisodes originaux de l'anime. `ch` sert seulement à placer l'œuvre sur la frise. */
export const HORS_SERIE: Place[] = [
  { id: 'warship', name: 'Île du Navire de guerre', sea: 'East Blue', biome: 'plaine', lon: 15, lat: 17.5, size: 1, prio: 3, ch: 100, pos: 'estimee', horsSerie: 'Anime, épisodes 54 à 61',
    short: "L'île d'Apis, une fillette qui comprend les animaux et protège un vieux dragon.",
    lore: [{ ch: 100, title: 'Le dragon millénaire', text: "Apis veut ramener Ryu sur l'île perdue où les siens renaissent. La Marine convoite ses os, censés donner la vie éternelle." }] },
  { id: 'navarone', name: 'Navarone (G-8)', sea: 'Paradise', biome: 'forteresse', lon: 91, lat: 1, size: 1.1, prio: 3, ch: 302, pos: 'estimee', marine: true, horsSerie: 'Anime, épisodes 196 à 206',
    short: "Une forteresse de la Marine où le Merry tombe tout droit depuis le ciel.",
    lore: [{ ch: 302, title: 'Évasion au G-8', text: "Dispersé et déguisé dans la base, l'équipage affronte la patience du vice-amiral Jonathan. L'un des épisodes originaux les plus appréciés." }] },
  { id: 'omatsuri', name: "Île d'Omatsuri", sea: 'Paradise', biome: 'plaine', lon: 102, lat: 1.2, size: 1, prio: 3, ch: 321, pos: 'estimee', horsSerie: 'Film 6 (2005)',
    short: "Une île de fête dont le baron soumet l'équipage à de drôles d'épreuves.",
    lore: [{ ch: 321, title: 'Le Baron et la fleur', text: "Ayant perdu ses compagnons, le baron Omatsuri détruit les liens des autres équipages. Un film sombre, réalisé par Mamoru Hosoda." }] },
  { id: 'lovely', name: 'Lovely Land', sea: 'Paradise', biome: 'neige', lon: 127, lat: 0, size: 0.9, prio: 3, ch: 441, pos: 'estimee', horsSerie: 'Anime, épisodes 326 à 335',
    short: "Une mer de glace et la famille de chasseurs de primes Accino.",
    lore: [{ ch: 441, title: 'Les voleurs de drapeaux', text: "La famille Accino collectionne les pavillons des pirates vaincus et vole celui du Sunny. L'équipage traverse les glaces pour le reprendre." }] },
  { id: 'merveille', name: 'Merveille', sea: 'Paradise', biome: 'nuage', lon: 160, lat: 0.3, size: 1.4, prio: 3, ch: 489, pos: 'estimee', level: { kind: 'ciel', label: 'Îles flottantes' }, horsSerie: 'Film Strong World (2009)',
    short: "Les îles volantes de Shiki le Lion d'or, premier évadé d'Impel Down.",
    lore: [{ ch: 489, title: "La vengeance de Shiki", text: "Shiki enlève Nami et prépare la destruction d'East Blue avec des bêtes modifiées. L'histoire du film est signée Eiichiro Oda." }] },
  { id: 'grantesoro', name: 'Gran Tesoro', sea: 'Nouveau Monde', biome: 'navire', lon: -145, lat: -6, size: 1.2, prio: 3, ch: 801, pos: 'estimee', horsSerie: 'Film Gold (2016)',
    short: "Un navire-casino grand comme une ville, où tout s'achète.",
    lore: [{ ch: 801, title: "L'homme d'or", text: "Ancien esclave, Gild Tesoro contrôle l'or qu'il a touché et ceux qui en sont couverts. L'équipage tente le casse du siècle." }] },
  { id: 'delta', name: 'Île de Delta', sea: 'Nouveau Monde', biome: 'roche', lon: -158, lat: -5.5, size: 1.1, prio: 3, ch: 902, pos: 'estimee', horsSerie: 'Film Stampede (2019)',
    short: "Le lieu du grand Festival des pirates organisé par Buena Festa.",
    lore: [{ ch: 902, title: 'Douglas Bullet', text: "La chasse au trésor de Roger est un piège. Bullet, ancien de l'équipage, y affronte à la fois pirates, marines et révolutionnaires." }] },
  { id: 'elegia', name: 'Elegia', sea: 'Nouveau Monde', biome: 'ville', lon: -119.5, lat: 6.5, size: 1.2, prio: 3, ch: 1057, pos: 'estimee', horsSerie: 'Film Red (2022)',
    short: "L'ancienne île de la musique, où la chanteuse Uta donne son premier concert public.",
    lore: [{ ch: 1057, title: 'La fille de Shanks', text: "Uta, amie d'enfance de Luffy, veut enfermer le monde dans un rêve sans souffrance. Son chant peut aussi réveiller Tot Musica." }] },
]
