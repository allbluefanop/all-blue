/**
 * Où étaient les Mugiwara entre leur dispersion par Kuma et leurs retrouvailles à Sabaody.
 * `notes` : ce que l'on sait, du plus ancien au plus récent ; seul le dernier texte connu du lecteur s'affiche.
 */
export interface Stray { /** Portrait et fiche du membre. */ photo: string; name: string; place: string; /** Chapitres [début, fin[ de sa présence. */ from: number; to: number; notes: { ch: number; text: string }[] }
export const SPLIT = { from: 524, to: 598 }
/** L'ordre dans lequel Kuma les fait disparaître, chapitre 513. Luffy reste le dernier. */
export const LAUNCH = ['zoro', 'brook', 'usopp', 'sanji', 'franky', 'nami', 'chopper', 'robin', 'luffy']

export const SCATTER: Stray[] = [
  { photo: 'luffy', name: 'Luffy', place: 'rusukaina', from: 597, to: 598, notes: [{ ch: 597, text: "Rayleigh lui apprend le Haki sur une île déserte." }] },
  { photo: 'zoro', name: 'Zoro', place: 'kuraigana', from: 524, to: 598, notes: [{ ch: 524, text: "Il tombe chez des babouins guerriers et y retrouve Perona." }, { ch: 597, text: "Il s'agenouille devant Mihawk et devient son élève." }] },
  { photo: 'nami', name: 'Nami', place: 'weatheria', from: 524, to: 598, notes: [{ ch: 524, text: "Elle atterrit sur une île du ciel peuplée de savants du climat." }, { ch: 597, text: "Elle étudie le climat du Nouveau Monde avec Haredas." }] },
  { photo: 'usopp', name: 'Usopp', place: 'boin', from: 524, to: 598, notes: [{ ch: 524, text: "Il rencontre Heracles au milieu de plantes carnivores." }, { ch: 597, text: "Heracles lui apprend à se battre avec les Pop Greens." }] },
  { photo: 'sanji', name: 'Sanji', place: 'momoiro', from: 524, to: 598, notes: [{ ch: 524, text: "Il se réveille au royaume de Kamabakka." }, { ch: 597, text: "Il affronte 99 maîtres pour gagner leurs recettes." }] },
  { photo: 'chopper', name: 'Chopper', place: 'torino', from: 524, to: 598, notes: [{ ch: 524, text: "Il tombe au pays des oiseaux géants, dans South Blue." }, { ch: 597, text: "Il étudie les livres de médecine des habitants." }] },
  { photo: 'robin', name: 'Robin', place: 'tequila', from: 524, to: 593, notes: [{ ch: 524, text: "Forcée à travailler sur le pont, elle est libérée par les révolutionnaires." }] },
  { photo: 'robin', name: 'Robin', place: 'baltigo', from: 593, to: 598, notes: [{ ch: 593, text: "Après Tequila Wolf, elle rejoint Dragon et l'armée révolutionnaire." }] },
  { photo: 'franky', name: 'Franky', place: 'baltimore', from: 524, to: 598, notes: [{ ch: 524, text: "Il tombe sur une île d'hiver pleine de machines." }, { ch: 592, text: "Il étudie les plans du jeune Vegapunk." }] },
  { photo: 'brook', name: 'Brook', place: 'namakura', from: 524, to: 598, notes: [{ ch: 524, text: "Des villageois en pleine cérémonie le prennent pour un démon." }, { ch: 598, text: "Enlevé et exhibé par les Longs-Bras, il devient la star Soul King." }] },
]

/** Les membres à montrer au chapitre `view`, pour un lecteur arrivé au chapitre `limit`. */
export const straysAt = (view: number, limit: number) => (limit < SPLIT.from ? [] : SCATTER.filter((s) => (s.from === SPLIT.from ? 514 : s.from) <= view && view < s.to && s.from <= limit))
export const strayNote = (s: Stray, limit: number) => s.notes.findLast((n) => n.ch <= limit)!.text
