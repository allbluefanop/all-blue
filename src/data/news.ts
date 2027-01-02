/** Page « Nouveautés » : la plus récente en premier. Ajouter une ligne en haut à chaque mise à jour, avec un `id` jamais utilisé. */
export interface News { id: string; title: string; text: string; go?: [tab: string, id?: string] }
export const NEWS: News[] = [
  { id: 'appli', title: 'ALL BLUE s\'installe comme une application', text: "Le bouton est dans les Réglages. Le site s'ouvre ensuite depuis une icône, en plein écran, sur ordinateur comme sur téléphone." },
  { id: 'pierres', title: 'Les Ponéglyphes vérifiés un par un', text: "Toutes les pierres montrées dans l'œuvre sont là, à l'endroit donné par le manga. La liste complète s'ouvre dans le menu Calques.", go: ['dossiers', 'poneglyphes'] },
  { id: 'quiz5', title: 'Un quiz à cinq niveaux', text: "De Mousse à Roi des pirates : chronomètre, visages en gros plan, chapitres exacts et noms à écrire soi-même. Le défi du jour monte lui aussi en difficulté.", go: ['quiz'] },
  { id: 'iles', title: 'Les îles refaites d\'après l\'œuvre', text: "Chaque île a été comparée aux descriptions de l'œuvre. Plus de trente ont été resculptées, dont Ballon Terminal et ses ballons, Boin, Navarone, Elegia et le Pays de Kano.", go: ['place', 'balloon'] },
  { id: 'carnet', title: 'Quiz, carnet et comparateur', text: "Teste tes connaissances, garde la trace de ce que tu as exploré, gagne des exploits et place deux personnages face à face.", go: ['quiz'] },
  { id: 'mariejoie', title: 'Marie-Joie reconstruite', text: "Le château Pangée, le Domaine des dieux et, au pied de la falaise, les deux Ports Rouges avec leurs Bondolas qui montent et descendent.", go: ['place', 'marygeoise'] },
  { id: 'histoires', title: 'Des centaines de récits en plus', text: "Presque tous les personnages du grand livre ont maintenant leur histoire, relue chapitre par chapitre.", go: ['people'] },
  { id: 'combats', title: 'Les batailles racontées en entier', text: "Début, moment décisif, fin et suites de chaque combat, avec les chapitres et les épisodes pour les retrouver.", go: ['battles'] },
]
