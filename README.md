<h1 align="center"><a href="https://allbluefanop.github.io/all-blue/"><img src=".github/logo.png" alt="ALL BLUE" width="560"></a></h1>

<p align="center"><strong>La carte du monde de One Piece en 3D</strong></p>

<p align="center"><strong>Site :</strong> <a href="https://allbluefanop.github.io/all-blue/">https://allbluefanop.github.io/all-blue/</a></p>

<p align="center">
  <a href="https://allbluefanop.github.io/all-blue/iles/">Îles et lieux</a> ·
  <a href="https://allbluefanop.github.io/all-blue/personnages/">Personnages</a> ·
  <a href="https://allbluefanop.github.io/all-blue/batailles/">Batailles</a> ·
  <a href="https://allbluefanop.github.io/all-blue/en/">English</a> ·
  <a href="https://allbluefanop.github.io/all-blue/es/">Español</a>
</p>

<p align="center"><a href="https://allbluefanop.github.io/all-blue/"><img src="public/images/apercu.jpg" alt="Aperçu du globe" width="720"></a></p>

Site de fan non officiel et gratuit : un globe 3D, le lore de chaque lieu et les trajets des équipages, filtrés selon la progression du visiteur.

Projet vibecodé : idée et choix par ImSamatito, code, modèles 3D et textes produits avec une IA (Claude Code).

Il reste sûrement des erreurs : merci de les signaler depuis la [page Contact](https://allbluefanop.github.io/all-blue/#livre/contact).

One Piece © Eiichiro Oda / Shueisha, Toei Animation. Contact et retrait d'image : [page Contact](https://allbluefanop.github.io/all-blue/#livre/contact).

## Lancer le projet

```
npm install
npm run dev      # développement
npm run telephone # même chose, ouvert aux appareils du même Wi-Fi (l'adresse « Network » s'affiche)
npm run check    # vérifie les données et les traductions
npm run build    # vérifie puis génère dist/ (site statique, hébergeable partout)
```

Mise en ligne : `SITE_URL=https://adresse-du-site npm run build` écrit l'adresse complète de l'image d'aperçu (`public/images/apercu.jpg`), que Discord et WhatsApp exigent.

Adresses à partager : `#ile/water7`, `#livre/people/robin`, `#livre/battles/zoro-mihawk`… (`src/ui/link.ts`). Changer un `id` casse les liens déjà partagés.

## Ajouter du contenu

| Je veux… | Fichier |
| --- | --- |
| Ajouter ou corriger un lieu et son lore | `src/data/places/*.ts` |
| Modifier un trajet, un membre, une prime | `src/data/crews.ts` |
| Un capitaine voyage sans son équipage ou sur un autre navire | `by` sur l'escale, dans `src/data/crews.ts` |
| Ajouter un Ponéglyphe | `src/data/poneglyphs.ts` |
| Suivre les nouveaux chapitres et épisodes | `LATEST_*` et le dernier arc dans `src/data/arcs.ts` |
| Ajouter ou retirer une image | fichier dans `public/images/`, et sa ligne dans `src/data/images.ts` |
| Ajouter ou retirer un portrait | fichier dans `public/images/persos/`, et sa ligne dans `src/data/people.ts` |
| Changer la côte, le relief ou la couleur d'une île | `src/globe/shapes.ts` |
| Changer ses monuments, ses arbres | `src/globe/landmarks.ts` ; partir d'une vue d'ensemble de l'anime quand elle existe |
| Placer ses villes, réserver la place d'un monument | `src/globe/sites.ts` |
| Champs, chemins, ports, rues | `src/globe/layout.ts` (où), `decal.ts` (peinture au sol) |
| Rivières, cascades, lave | `src/globe/water.ts` |
| Changer un navire | `src/globe/ships.ts` (les modèles) ; coque, voiles et cordages communs dans `shipyard.ts`, emblèmes dans `emblems.ts`. Un navire de référence : sa maquette officielle, quand elle existe |
| Animer une île (Buster Call, pluie, feu…) | `SCENES` dans `src/globe/life.ts`, avec le chapitre où la scène apparaît |
| Écrire le récit d'une escale | `src/data/tales.ts` (`story`, et `mer` pour la traversée qui la précède) |
| Ajouter du lore « en profondeur » | `src/data/depth.ts` |
| Frise du monde | `src/data/history.ts` |
| Dossiers | `src/data/dossiers.ts` |
| Le récit, arc par arc | `src/data/saga.ts` (titre, chapitres et épisodes viennent de `arcs.ts`) |
| Images du récit | `src/data/scenes.ts` (légende, épisode, chapitre), puis `pic("hist/épisode")` sur l'étape dans `saga.ts` |
| Peuples | `src/data/peoples.ts` |
| Équipages et clans | `src/data/factions.ts` ; la liste des membres vient de `group` dans `cast.ts` |
| Fruits du démon, armes, lexique | `src/data/catalogue.ts` ; les porteurs d'un fruit viennent de `cast.ts` |
| Batailles | `src/data/battles.ts` |
| Extraits vidéo (lecteurs YouTube officiels) | `src/data/clips.ts` ; `CLIPS_ON = false` les retire tous d'un coup |
| Grandes fiches et combats | `src/data/codex.ts` |
| Tous les personnages du grand livre (faits, surnoms, récits datés) | `src/data/cast.ts` |
| Liens entre personnages (père, mère, élève, ennemi…) | `src/data/links.ts` : frères, sœurs et grands-parents sont déduits |
| Sons et leurs crédits | `public/sounds/*.mp3`, `src/data/credits.ts` ; mélange par zone dans `src/sound.ts` (`ZONES`) |
| Arrivées, départs et navires du journal de bord | `src/data/logbook.ts` |
| Ajouter une version de prime | `bounties` dans `src/data/crews.ts`, ou `bounty` dans `src/data/cast.ts` (`least` si ce n'est qu'un minimum) |
| Ajouter une vraie affiche | fichier `public/images/affiches/<personnage>-<chapitre de la prime>.webp`, et son nom dans `src/data/posters.ts` |
| Génériques, albums, musiques de voyage | `src/data/music.ts`, puis `node scripts/music.ts` |
| Changer le portrait d'une affiche recomposée | fichier dans `public/images/primes/`, et `photo` ou `looks` du membre dans `src/data/crews.ts` |

**Règle anti-spoiler :** chaque texte porte un `ch`, le chapitre à partir duquel il s'affiche. Les champs sans `ch` propre (`short`, `name`, `biome`) sont visibles dès l'apparition du lieu : ils ne doivent rien révéler de la suite.

Un personnage qui change de titre au fil de l'histoire a un `role` de départ et des `titles` datés.

Positions des îles : recoupées avec la [carte du monde de The Library of Ohara](https://thelibraryofohara.com/one-piece-world-map/), un travail de fans. Les grandes terres sans nom (`src/globe/lands.ts`) et le découpage des côtes de Red Line (`src/globe/redcoast.ts`) sont un décor inventé pour ce site.

Visites : comptées par [GoatCounter](https://www.goatcounter.com), sans cookie ni script extérieur (`src/visits.ts`). Le nom du compte est `stats` dans `src/data/site.ts` ; le vider arrête le compteur.

## Langues

Le français est la source : on écrit en français dans les données, ou avec `t('…')` dans l'interface. Un texte modifié est à retraduire ; `npm run check` et le build refusent un oubli.

```
node scripts/i18n.ts en > a-traduire.txt        # liste « numéro|texte » de ce qui manque
node scripts/i18n.ts en import traduit.txt      # range « numéro|traduction » dans src/i18n/en.json
```

Nouvelle langue : l'ajouter dans `LANGS` (`src/i18n/index.ts`), puis faire de même avec son code.

## Organisation

- `src/data` : le contenu, sans code d'affichage
- `src/globe` : le moteur 3D (Three.js), indépendant de React
  - une île est calculée en arrière-plan (`model.ts`, lancé par `mason.ts`), puis mise en scène par `terrain.ts` : la page ne fige pas
- `src/ui` : l'interface (React)
- `src/i18n` : les langues

## Chargement des îles

Toutes les îles visibles sont construites à l'arrivée (`src/ui/Boarding.tsx`, `buildNext` et `warmUp` dans `Globe.ts`) pour que le globe reste fluide ensuite. Ne jamais ajouter ou retirer une lumière en cours de route : tous les matériaux seraient recompilés et l'image se figerait.

Une image déjà décrite ailleurs se réutilise avec `pic('nom')` (`src/data/pictures.ts`) : légende, chapitre et crédit suivent.

## Trajets et voyage

- `src/globe/routes.ts` calcule le chemin entre deux escales : il contourne les îles, remonte le canal du bon Blue à Reverse Mountain (`canals.ts`) et passe sous Red Line par l'Île des Hommes-Poissons.
- Le voyage (`play` dans `Globe.ts`) avance d'escale en escale, au temps réel ; la frise suit. `src/ui/Narrator.tsx` écrit le récit, en résumé ou en histoire complète.
- Nuit, nuages, pluie et orages : `src/globe/weather.ts`. La météo suit son cours toute seule ; l'heure se règle dans le panneau « Son et temps » (`src/ui/AmbiencePanel.tsx`).
- Sons : enregistrements libres de Wikimedia Commons, allumés par défaut (le navigateur attend un premier clic) ; jamais de voix. Chaque boucle a 0,25 s de raccord caché au début et à la fin.
- Musique : `src/music.ts` joue en voyage et pendant l'intro les extraits officiels d'Apple Music (30 s). Aucun fichier musical n'est stocké ici, et chaque titre renvoie vers Apple Music. Si un extrait change d'adresse, le site la redemande ; `node scripts/music.ts` remet tout à jour.
- Noms des mers : peints sur l'eau par `src/globe/seanames.ts`.
- `Globe.ts` limite les images par seconde, baisse la netteté si la carte graphique ne suit pas et s'arrête sous le grand livre.

## Images

Les images viennent de l'anime (épisodes trouvés via TVmaze) et d'AniList et Kitsu (portraits). Elles appartiennent à Eiichiro Oda / Shueisha et Toei Animation. Si un ayant droit le demande, supprimer le fichier et sa ligne ; pour tout retirer d'un coup, vider `IMAGES` et `PEOPLE`, supprimer leurs fichiers, et remplacer les portraits de `public/images/primes/` par des images neutres.

Les vraies affiches de prime sont des photos de produits officiels (posters Toei Animation vus sur AnimateTimes, Ichiban Kuji et Ensky vus chez Jump Ichiban, Japan Figure et Famitsu) ou une image de l'anime. Sans affiche officielle trouvée, `src/ui/Poster.tsx` en recompose une. Ne pas utiliser les recréations de fans : elles sont signées par leurs auteurs.

Mise en ligne sur GitHub Pages : `.github/workflows/pages.yml` contrôle, construit et publie le site à chaque envoi sur la branche `main`, avec la bonne adresse. À faire une seule fois sur GitHub : Settings, Pages, Source : « GitHub Actions ».

Google ne lit pas les adresses en « # » : `scripts/pages.ts` fabrique à la mise en ligne une vraie page par île, personnage et bataille, dans chaque langue, avec `sitemap.xml`. Après la mise en ligne : ajouter le site dans Google Search Console (code à mettre dans `google`, `src/data/site.ts`), puis y envoyer `sitemap.xml`.

Le pseudo, l'adresse de contact et l'hébergeur affichés sont dans `src/data/site.ts`. Le formulaire de contact passe par Web3Forms : sa clé publique (`form`) est au même endroit. Le build avec `SITE_URL` refuse de continuer sans cela. Les pages contact, mentions légales, vie privée et crédits sont dans `src/ui/Site.tsx` : les relire si un nouveau service extérieur est ajouté.
