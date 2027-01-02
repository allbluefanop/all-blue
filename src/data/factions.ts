import type { Nation } from './peoples.ts'
import { pic } from './pictures.ts'

/** Un équipage ou un clan. `group` = groupe de `cast.ts` dont la page montre tous les membres ; `since` = chapitre où l'on apprend l'appartenance d'une personne. */
export interface Crowd extends Nation { group?: string; since?: Record<string, number> }

export const FACTIONS: Crowd[] = [
  { id: "mugiwara", ch: 1, title: "L'équipage du Chapeau de Paille", place: "egghead", group: "mugiwara", folk: ["luffy", "zoro", "nami", "usopp", "sanji", "chopper", "robin", "franky", "brook", "jinbe"], since: {"chopper": 154, "robin": 218, "franky": 436, "brook": 489, "jinbe": 976}, intro: "Des gens que tout oppose, chacun avec son rêve. Personne n'y obéit vraiment, et tous mourraient pour les autres.", img: pic("hist/45"),
    facts: [{ ch: 1, k: "À sa tête", v: "Monkey D. Luffy" }, { ch: 41, k: "Son navire", v: "Le Vogue Merry" }, { ch: 435, k: "Son navire", v: "Le Thousand Sunny" }, { ch: 1, k: "Son but", v: "Trouver le One Piece, et que chacun réalise son rêve" }], parts: [
      { ch: 100, title: "Des rêves, pas des ordres", text: "Zoro veut être le meilleur sabreur, Nami dessiner toutes les mers, Usopp devenir brave, Sanji trouver All Blue. Luffy ne choisit que des gens qui ont un but à eux." },
      { ch: 438, title: "Une place qui se mérite", text: "Zoro veille aux règles : on ne quitte pas l'équipage pour revenir sans s'excuser. Les deux qui sont partis, Usopp et Sanji, ont dû le dire tout haut." },
      { ch: 597, title: "Deux ans séparés", text: "Kuma les a envoyés là où chacun pouvait devenir plus fort. Ils se retrouvent le jour dit." },
      { ch: 977, title: "Chacun à sa place", text: "Une navigatrice, un cuisinier, un médecin, un charpentier, un musicien, un timonier : Luffy n'a pas choisi des soldats, mais de quoi vivre ensemble en mer." },
      { ch: 1058, title: "Tous recherchés", text: "Après Wano, les dix primes dépassent huit milliards au total. Celle de Chopper reste à mille berrys." },
    ] },
  { id: "roger", ch: 506, title: "L'équipage de Roger", place: "laughtale", folk: ["roger", "rayleigh", "gabanscopper", "crocus", "oden", "shanks", "baggy"], since: {"oden": 966}, intro: "Les seuls à avoir conquis Grand Line jusqu'au bout. Ils se sont séparés au sommet de leur gloire.", img: pic("laughtale-968"),
    facts: [{ ch: 506, k: "À sa tête", v: "Gol D. Roger" }, { ch: 506, k: "Son navire", v: "L'Oro Jackson" }, { ch: 506, k: "Son but", v: "Faire le tour du monde" }], parts: [
      { ch: 506, title: "Le bras droit", text: "Rayleigh a été le premier compagnon de Roger. Il vit caché à Sabaody comme simple artisan." },
      { ch: 506, title: "Une maladie sans remède", text: "Crocus, le médecin du phare, a suivi Roger trois ans pour le soulager. Il cherchait aussi l'équipage qui avait laissé Laboon." },
      { ch: 966, title: "Le dernier tour", text: "Oden rejoint l'équipage pour lire les Ponéglyphes. Shanks et Baggy ne sont alors que des mousses.", img: pic("hist/965") },
      { ch: 966, title: "Ennemis et amis", text: "Leur grand rival était Barbe Blanche. Les deux équipages se battaient des jours entiers, puis mangeaient ensemble et s'échangeaient des cadeaux." },
      { ch: 968, title: "La séparation", text: "Roger dissout l'équipage et part seul, sans adieux trop longs. Un an plus tard, il se rend à la Marine.", img: pic("laughtale-968") },
    ] },
  { id: "rocks", ch: 957, title: "Les pirates de Rocks", place: "godvalley", folk: ["rocks", "whitebeard", "bigmom", "kaido", "shiki", "captainjohn", "ganzui", "streusen"], intro: "Un équipage de monstres qui s'entretuaient à bord, et dont le Gouvernement a effacé le nom.", img: pic("godvalley-958"),
    facts: [{ ch: 957, k: "À sa tête", v: "Rocks D. Xebec" }, { ch: 957, k: "Son repaire", v: "Hachinosu, l'île aux pirates" }, { ch: 957, k: "Son but", v: "Que Rocks devienne le roi du monde" }], parts: [
      { ch: 957, title: "Une école de tyrans", text: "Barbe Blanche, Big Mom, Kaido, Shiki, le capitaine John : tous ont servi Rocks avant de se faire un nom." },
      { ch: 957, title: "La chute", text: "Garp et Roger les ont arrêtés à God Valley. L'équipage s'est dispersé le jour même." },
      { ch: 957, title: "Pas de compagnons", text: "Ils ne sont pas réunis par l'amitié, mais par l'argent et la peur. Les disputes à bord finissent souvent par un mort." },
      { ch: 1166, title: "Le nom caché", text: "Rocks était un Davy, une famille que le Gouvernement traque depuis des siècles. Il était venu à God Valley sauver sa femme et son fils." },
    ] },
  { id: "whitebeard", ch: 159, title: "L'équipage de Barbe Blanche", place: "marineford", group: "whitebeard", folk: ["whitebeard", "marco", "ace", "jozu", "vista", "thatch"], intro: "Mille six cents hommes qui appellent leur capitaine « père ».", img: pic("hist/962"),
    facts: [{ ch: 159, k: "À sa tête", v: "Barbe Blanche" }, { ch: 434, k: "À sa tête", v: "Edward Newgate, dit Barbe Blanche" }, { ch: 434, k: "Son navire", v: "Le Moby Dick et trois navires jumeaux" }, { ch: 434, k: "Son but", v: "Une famille, rien de plus" }], parts: [
      { ch: 434, title: "Seize divisions", text: "Chaque commandant mène cent hommes. Marco dirige la première, Ace la deuxième, Jozu la troisième." },
      { ch: 552, title: "On ne tue pas ses frères", text: "C'est la seule loi du navire. Teach l'a brisée pour un fruit, et Ace est parti la faire respecter." },
      { ch: 590, title: "Deux tombes", text: "Shanks enterre Barbe Blanche et Ace côte à côte sur une île tranquille.", img: pic("hist/485") },
      { ch: 909, title: "La fin", text: "Un an après, Marco affronte Barbe Noire et perd. Depuis, il protège l'île natale du vieux." },
    ] },
  { id: "shanks", ch: 1, title: "L'équipage du Roux", place: "elbaph", group: "shanks", folk: ["shanks", "benbeckman", "luckyroo", "yasopp"], intro: "Un équipage qui boit, qui rit, et dont le monde entier surveille le moindre mouvement.", img: pic("marineford-489"),
    facts: [{ ch: 1, k: "À sa tête", v: "Shanks" }, { ch: 1, k: "Son navire", v: "Le Red Force" }, { ch: 1054, k: "Son but", v: "Trouver le One Piece, depuis la victoire de Luffy" }], parts: [
      { ch: 1, title: "Trois hommes de tête", text: "Ben Beckman, le second au fusil, Lucky Roo, toujours un gigot en main, et Yasopp, le tireur et père d'Usopp." },
      { ch: 580, title: "L'équilibre", text: "Avant la guerre, Shanks arrête Kaido, puis arrive à Marineford avec son navire intact dès le lendemain." },
      { ch: 1054, title: "La course", text: "Il annonce à ses hommes qu'il est temps d'aller chercher le One Piece." },
      { ch: 1054, title: "Petit et redouté", text: "C'est l'équipage d'Empereur le moins nombreux, mais le plus équilibré. Aucun de ses officiers n'a de faiblesse évidente." },
    ] },
  { id: "teach", ch: 223, title: "L'équipage de Barbe Noire", place: "hachinosu", group: "teach", folk: ["teach", "shiliew", "kuzan", "burgess", "vanauger", "laffitte", "docq", "catarinadevon", "pizarro"], since: {"shiliew": 576, "kuzan": 1063, "catarinadevon": 575, "pizarro": 575}, intro: "Un petit équipage que personne ne remarque, mené par un homme qui attend son heure.", img: pic("hist/151"),
    facts: [{ ch: 223, k: "À sa tête", v: "Marshall D. Teach, dit Barbe Noire" }, { ch: 925, k: "Son repaire", v: "Hachinosu, l'île aux pirates" }, { ch: 576, k: "Son but", v: "Devenir le roi des pirates" }], parts: [
      { ch: 234, title: "Cinq hommes sur un radeau", text: "Burgess le lutteur, Van Augur le tireur, Laffitte, Doc Q et son cheval malade. Voilà tout l'équipage au début.", img: pic("hist/151") },
      { ch: 576, title: "Le recrutement", text: "Teach a laissé les détenus du sixième étage s'entretuer. Shiliew et quatre survivants l'ont suivi à Marineford." },
      { ch: 925, title: "Les chasseurs de pouvoirs", text: "Ils tuent des mangeurs de fruits pour reprendre leurs pouvoirs. Leur île devient le repaire de tous les pirates." },
      { ch: 1063, title: "Dix capitaines titanesques", text: "Chacun commande un navire, et presque tous ont reçu un fruit. L'ancien amiral Kuzan est l'un d'eux." },
    ] },
  { id: "bigmom", ch: 651, title: "L'équipage de Big Mom", place: "wholecake", group: "bigmom", folk: ["bigmom", "katakuri", "smoothie", "cracker", "perospero", "brulee", "pudding", "streusen"], intro: "Une famille de quatre-vingt-cinq enfants et de quarante-trois maris, où l'on se marie sur ordre.", img: pic("wholecake-795"),
    facts: [{ ch: 651, k: "À sa tête", v: "Charlotte Linlin, dite Big Mom" }, { ch: 827, k: "Son repaire", v: "Totto Land, trente-quatre îles autour de Whole Cake" }, { ch: 827, k: "Son but", v: "Réunir tous les peuples du monde à une même table" }], parts: [
      { ch: 827, title: "Le prix de la paix", text: "Chaque habitant donne un mois de sa vie tous les six mois. Ces morceaux d'âme font vivre les arbres, les portes et les gâteaux." },
      { ch: 827, title: "Une famille avant tout", text: "Presque tous les officiers sont ses enfants. Chacun gouverne une île, et chaque mariage sert à gagner un nouvel allié." },
      { ch: 846, title: "Trois généraux", text: "Katakuri, Smoothie et Cracker commandent l'armée. Le reste de la fratrie gouverne les îles comme ministres." },
      { ch: 1040, title: "Sans mère", text: "Big Mom tombe à Wano. Ses enfants doivent tenir seuls un territoire que d'autres convoitent." },
    ] },
  { id: "kaido", ch: 795, title: "L'équipage aux Cent Bêtes", place: "onigashima", group: "kaido", folk: ["kaido", "king", "queen", "jack", "ulti", "pageone", "whoswho", "blackmaria", "sasaki"], intro: "Une armée où la force fait le rang, nourrie de fruits artificiels.", img: pic("hist/972"),
    facts: [{ ch: 795, k: "À sa tête", v: "Kaido, « la plus forte créature du monde »" }, { ch: 921, k: "Son repaire", v: "Onigashima, au large de Wano" }, { ch: 795, k: "Son but", v: "Déclencher la plus grande guerre de l'histoire" }], parts: [
      { ch: 795, title: "Il ne meurt pas", text: "Kaido a été capturé dix-huit fois et condamné quarante fois. Les armes se brisent sur lui. Il saute du ciel par ennui." },
      { ch: 943, title: "Manger, plaisir, rire", text: "Ceux qui mangent un SMILE raté ne peuvent plus que rire. On les appelle les Pleasures et ils sont au bas de l'échelle." },
      { ch: 977, title: "Désastres et Tobi Roppo", text: "King, Queen et Jack sont ses trois Désastres. Six combattants à fruit antique viennent juste après." },
      { ch: 1057, title: "La chute", text: "Après la défaite de Kaido, son armée se rend ou s'enfuit. Le pays qu'elle occupait depuis vingt ans est libre." },
    ] },
  { id: "heart", ch: 498, title: "Les pirates du Heart", place: "winner", folk: ["law", "bepo", "penguin", "shachi", "jeanbart"], intro: "Des médecins, des mécaniciens et un ours, à bord d'un sous-marin jaune.", img: pic("punk-585"),
    facts: [{ ch: 498, k: "À sa tête", v: "Trafalgar Law" }, { ch: 580, k: "Son navire", v: "Le Polar Tang, un sous-marin" }, { ch: 767, k: "Son but", v: "Honorer la mémoire de Corazon, puis comprendre la volonté du D." }], parts: [
      { ch: 504, title: "À la salle des ventes", text: "Law libère Jean Bart, un ancien capitaine devenu esclave, qui le suit depuis." },
      { ch: 580, title: "Un ennemi soigne Luffy", text: "Law recueille Luffy et Jinbe mourants à Marineford, sans vraiment dire pourquoi." },
      { ch: 1064, title: "Contre Barbe Noire", text: "En quittant Wano, Law tombe sur Teach. Le combat ravage une île entière. Chacun veut les Ponéglyphes de l'autre." },
      { ch: 1081, title: "Dispersés", text: "Barbe Noire coule leur navire. Law s'enfuit avec Bepo ; le sort des autres reste inconnu." },
    ] },
  { id: "kid", ch: 498, title: "Les pirates de Kid", place: "elbaph", folk: ["kid", "killer", "heat", "wire"], intro: "Bruyants, violents et fidèles les uns aux autres.", img: pic("sabaody-394"),
    facts: [{ ch: 498, k: "À sa tête", v: "Eustass Kid" }, { ch: 1079, k: "Son navire", v: "Le Victoria Punk" }, { ch: 498, k: "Son but", v: "Le One Piece, et faire taire ceux qui en rient" }], parts: [
      { ch: 594, title: "Un bras perdu", text: "En voulant affronter un Empereur, Kid a perdu un bras. Il s'en est fabriqué un de métal." },
      { ch: 944, title: "Le rire de Killer", text: "Prisonnier à Wano, Killer a dû manger un SMILE raté. Lui qui détestait son rire ne peut plus s'arrêter." },
      { ch: 1057, title: "Deux contre une Impératrice", text: "À Onigashima, Kid et Law unissent leurs pouvoirs éveillés contre Big Mom. Aucun des deux ne veut dire merci à l'autre." },
      { ch: 1079, title: "Écrasés", text: "Shanks les met hors de combat en un seul coup, devant Elbaph.", img: pic("hist/1112") },
    ] },
  { id: "fleet", ch: 800, title: "La Grande Flotte du Chapeau de Paille", place: "dressrosa", group: "fleet", folk: ["cavendish", "bartolomeo", "sai", "ideo", "leo", "hajrudin", "orlumbus"], intro: "Sept équipages qui se sont donnés à un capitaine qui n'en voulait pas.", img: pic("hist/726"),
    facts: [{ ch: 800, k: "À sa tête", v: "Personne : Luffy a refusé" }, { ch: 800, k: "Son but", v: "Répondre si Luffy appelle, et l'appeler en cas de besoin" }], parts: [
      { ch: 800, title: "Sept capitaines", text: "Cavendish, Bartolomeo, Sai, Ideo, Leo, Hajrudin et Orlumbus : cinq mille six cents hommes en tout." },
      { ch: 800, title: "Une phrase pour plus tard", text: "Le récit annonce que ces hommes provoqueront un jour un événement qui restera dans l'histoire." },
      { ch: 801, title: "La coupe qu'on boit quand même", text: "Luffy refuse d'être leur chef : il veut rester libre. Les sept capitaines boivent la coupe sans lui et se déclarent ses hommes." },
    ] },
  { id: "donquixote", ch: 690, title: "La famille Donquixote", place: "dressrosa", group: "donquixote", folk: ["doflamingo", "trebol", "diamante", "pica", "vergo", "monet", "sugar", "baby5", "senorpink"], intro: "Des enfants perdus recueillis par un monstre qui les aimait vraiment.", img: pic("dressrosa-704"),
    facts: [{ ch: 690, k: "À sa tête", v: "Donquixote Doflamingo, dit Joker" }, { ch: 700, k: "Son repaire", v: "Le royaume de Dressrosa" }, { ch: 764, k: "Son but", v: "Détruire le monde qui l'a rejeté" }], parts: [
      { ch: 700, title: "Le courtier", text: "Armes, esclaves, fruits artificiels : tout passe par Joker. Kaido est son plus gros client." },
      { ch: 763, title: "Un dragon déchu", text: "Son père a renoncé à être Dragon céleste. La foule s'est vengée sur ses enfants. À dix ans, Doflamingo l'a tué." },
      { ch: 768, title: "Une famille pour de vrai", text: "Doflamingo nourrit, soigne et venge les siens. Il tue aussi sans hésiter celui qui les trahit, même son frère." },
      { ch: 801, title: "La fin", text: "La famille est arrêtée avec lui. La plupart de ses cadres partent en prison." },
    ] },
  { id: "cross", ch: 1056, title: "La Cross Guild", place: "karaibari", folk: ["baggy", "mihawk", "crocodile", "dazbones", "alvida", "galdino"], intro: "Deux des hommes les plus dangereux du monde, et le clown qu'on prend pour leur chef.", img: pic("karaibari-1086"),
    facts: [{ ch: 1056, k: "À sa tête", v: "Baggy sur l'affiche, Crocodile et Mihawk en vérité" }, { ch: 1058, k: "Son repaire", v: "Karai Bari" }, { ch: 1056, k: "Son but", v: "Mettre la Marine à prix" }], parts: [
      { ch: 1058, title: "Un malentendu", text: "Crocodile prête de l'argent à Baggy et fonde sa société avec Mihawk. Les hommes du clown font une affiche où il trône au milieu. Le monde y croit." },
      { ch: 1058, title: "Des primes sur les marines", text: "Le principe est simple : plus un marine est gradé, plus sa tête rapporte. Pour la première fois, ce sont les chasseurs qu'on chasse." },
      { ch: 1082, title: "Le rêve de Baggy", text: "Battu et humilié, Baggy crie enfin ce qu'il veut depuis l'enfance : le One Piece. Ses hommes le suivent." },
    ] },
  { id: "baroque", ch: 106, title: "Baroque Works", place: "alabasta", group: "baroque", folk: ["crocodile", "robin", "dazbones", "bentham", "galdino", "gem", "mikita", "zala", "marianne"], since: {"crocodile": 155, "robin": 114}, intro: "Deux mille agents qui ne connaissent ni leur chef, ni le but de leur travail.", img: pic("hist/110"),
    facts: [{ ch: 106, k: "À sa tête", v: "Mr. 0, dont presque personne ne connaît le visage" }, { ch: 155, k: "À sa tête", v: "Mr. 0, c'est-à-dire Crocodile" }, { ch: 155, k: "Son repaire", v: "Rainbase, sous un casino" }, { ch: 155, k: "Son but", v: "Prendre le trône d'Alabasta et l'arme Pluton" }], parts: [
      { ch: 106, title: "Des numéros et des jours", text: "Les hommes portent un numéro, les femmes un jour ou une fête. Plus le numéro est bas, plus l'agent est fort. Mr. 2 n'a pas de partenaire." },
      { ch: 155, title: "Utopia", text: "Voler la pluie, armer les rebelles, se faire passer pour l'armée du roi : le plan a pris des années." },
      { ch: 217, title: "Après la chute", text: "Plusieurs agents arrêtés s'évadent ensuite, mais Crocodile et Mr. 1 restent dans leur cellule. Robin, elle, monte à bord du Merry." },
    ] },
  { id: "kuja", ch: 514, title: "Les pirates Kuja", place: "amazonlily", group: "kuja", folk: ["hancock", "sandersonia", "marigold", "gloriosa", "marguerite"], intro: "Des guerrières d'élite et leur impératrice, sur un navire tiré par des serpents de mer.", img: pic("amazonlily-409"),
    facts: [{ ch: 516, k: "À sa tête", v: "Boa Hancock" }, { ch: 516, k: "Son navire", v: "Le Perfume Yuda" }, { ch: 514, k: "Son but", v: "Piller, et rapporter à l'île ce qui lui manque" }], parts: [
      { ch: 514, title: "Une impératrice pirate", text: "Devenue Grande Corsaire à dix-huit ans, Hancock a ainsi éloigné la Marine de l'île." },
      { ch: 524, title: "Nées guerrières", text: "Sur l'île, chaque fille apprend à se battre. Les flèches des Kuja, chargées de Haki, percent la pierre." },
      { ch: 1059, title: "Sans protection", text: "Quand le titre disparaît, la Marine et Barbe Noire arrivent le même jour. Rayleigh les fait partir." },
    ] },
  { id: "sunpirates", ch: 621, title: "Les pirates du Soleil", place: "gyojin", folk: ["fishertiger", "jinbe", "arlong", "hatchan", "kuroobi", "smack"], intro: "Le soleil sur leur poitrine cache la marque des esclaves.", img: pic("hist/541"),
    facts: [{ ch: 621, k: "À sa tête", v: "Fisher Tiger, puis Jinbe" }, { ch: 621, k: "Son but", v: "Rester libres" }], parts: [
      { ch: 621, title: "Un même dessin pour tous", text: "Les anciens esclaves étaient marqués au fer. Tiger a fait tatouer un soleil à tout le monde, pour qu'on ne puisse plus les distinguer." },
      { ch: 624, title: "La cassure", text: "Quand Jinbe devient Grand Corsaire, Arlong le prend pour une trahison et part vers East Blue." },
      { ch: 653, title: "Sans tuer personne", text: "Tiger interdit de tuer des humains : il ne veut pas donner raison à ceux qui les traitent de monstres." },
      { ch: 976, title: "Le départ de Jinbe", text: "Jinbe rejoint Luffy avec l'accord des siens." },
    ] },
  { id: "rumbar", ch: 486, title: "Les pirates de Rumbar", place: "thriller", folk: ["yorki", "brook", "laboon"], intro: "Des musiciens qui avaient promis à un bébé baleine de revenir.", img: pic("hist/379"),
    facts: [{ ch: 486, k: "À sa tête", v: "Yorki, puis Brook" }, { ch: 486, k: "Son but", v: "Faire le tour du monde et retrouver Laboon" }], parts: [
      { ch: 486, title: "La promesse", text: "Laboon, trop jeune, est confié à Crocus au pied de la montagne. Deux ou trois ans, disaient-ils." },
      { ch: 487, title: "Le dernier concert", text: "Empoisonnés, ils enregistrent une dernière chanson pour Laboon et s'éteignent l'un après l'autre. Brook finit seul." },
      { ch: 489, title: "La promesse tenue", text: "Cinquante ans plus tard, Brook apprend que Laboon attend toujours. Il garde la chanson de ses amis dans son crâne, sur un Dial." },
    ] },
  { id: "germa", ch: 825, title: "Le Germa 66", place: "wholecake", group: "germa", folk: ["judge", "reiju", "ichiji", "niji", "yonji", "sanji", "sora"], since: {"sanji": 832}, intro: "Un royaume sans terre, qui loue ses soldats à qui paie.", img: pic("hist/860"),
    facts: [{ ch: 832, k: "À sa tête", v: "Vinsmoke Judge" }, { ch: 832, k: "Son repaire", v: "Un royaume posé sur des escargots géants" }, { ch: 832, k: "Son but", v: "Reprendre North Blue" }], parts: [
      { ch: 832, title: "Des enfants fabriqués", text: "Judge a modifié ses enfants avant leur naissance pour leur ôter la peur et la pitié. Seul Sanji a échappé au procédé." },
      { ch: 852, title: "Sora", text: "Leur mère a pris un poison pour arrêter l'expérience. Elle en est morte, et Sanji est resté humain." },
      { ch: 869, title: "Trahis", text: "Big Mom voulait les tuer au mariage. C'est Sanji, l'enfant rejeté, qui les a sauvés." },
    ] },
  { id: "scabbards", ch: 818, title: "Les Fourreaux rouges", place: "wano", folk: ["kinemon", "denjiro", "ashuradoji", "kawamatsu", "inuarashi", "nekomamushi", "raizo", "kikunojo", "kanjuro", "izo"], intro: "Les fidèles d'Oden. Il est mort, et ils ne vivent que pour tenir parole.", img: pic("wano-948"),
    facts: [{ ch: 818, k: "À sa tête", v: "Kozuki Oden, puis son fils Momonosuke" }, { ch: 920, k: "Son but", v: "Venger Oden et ouvrir Wano" }], parts: [
      { ch: 963, title: "Des bandits et des égarés", text: "Oden n'a choisi aucun d'eux. Un voleur, un kappa, deux Minks échoués : ils se sont attachés à lui." },
      { ch: 974, title: "Le traître", text: "Kanjuro travaillait pour Orochi depuis le début. Il jouait un rôle, et l'aimait trop pour en sortir." },
      { ch: 1052, title: "Après la victoire", text: "Ashura Doji et Izo sont morts à Onigashima. Wano a retrouvé son shogun." },
    ] },
  { id: "giantwarriors", ch: 115, title: "Les guerriers géants", place: "elbaph", folk: ["dorry", "brogy", "oimo", "kaashii"], since: {"oimo": 378, "kaashii": 378}, intro: "Il y a un siècle, leur nom vidait les ports. Puis leurs deux capitaines se sont disputés.", img: pic("hist/1142"),
    facts: [{ ch: 115, k: "À sa tête", v: "Dorry et Brogy" }, { ch: 115, k: "Son repaire", v: "Elbaph" }], parts: [
      { ch: 117, title: "Cent millions chacun", text: "Leurs primes d'autrefois sont toujours valables. C'est ce qui attire Mr. 3 à Little Garden." },
      { ch: 378, title: "Cinquante ans pour rien", text: "Leurs hommes Oimo et Kaashii ont gardé une porte du Gouvernement en échange d'une promesse fausse." },
      { ch: 1106, title: "Le retour", text: "Un siècle après, ils reprennent la mer ensemble pour aller chercher Luffy à Egghead." },
    ] },
  { id: "sword", ch: 956, title: "SWORD", place: "hachinosu", folk: ["koby", "helmeppo", "drake", "grus", "hibari", "kujaku"], since: {"koby": 1080, "helmeppo": 1080, "grus": 1080, "hibari": 1080, "kujaku": 1080}, intro: "Une unité secrète de la Marine. Ses membres ont déjà rendu leur insigne.", img: pic("hist/1122"),
    facts: [{ ch: 956, k: "À sa tête", v: "X Drake, infiltré chez Kaido" }, { ch: 1080, k: "Son but", v: "Agir quand la Marine n'en a pas le droit" }], parts: [
      { ch: 956, title: "L'espion", text: "Drake a quitté la Marine et rejoint Kaido. C'était une mission." },
      { ch: 1080, title: "Ni aidés, ni retenus", text: "Ils peuvent combattre un Empereur sans ordre. En échange, la Marine peut les abandonner. Koby en fait l'expérience." },
      { ch: 1088, title: "Sauver Koby", text: "Quand Barbe Noire enlève Koby, la Marine ne bouge pas. Ses camarades de SWORD partent le chercher, avec Garp." },
    ] },
  { id: "foxypirates", ch: 304, title: "Les pirates de Foxy", place: "longring", folk: ["foxy", "porche", "hamburg"], intro: "Une fête foraine flottante de cinq cents joueurs, tous gagnés aux autres.", img: pic("longring-209"),
    facts: [{ ch: 304, k: "À sa tête", v: "Foxy, le renard argenté" }, { ch: 304, k: "Son navire", v: "Le Sexy Foxy" }, { ch: 304, k: "Son but", v: "Agrandir l'équipage en gagnant au Davy Back Fight" }], parts: [
      { ch: 305, title: "Invaincu, ou presque", text: "Foxy disait avoir gagné des centaines de matchs. Tous les coups lui étaient permis." },
      { ch: 321, title: "Une défaite en perruque", text: "Luffy gagne la dernière manche et choisit le drapeau de Foxy comme prix. Il leur en dessine un autre, très laid." },
    ] },
]
