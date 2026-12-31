/** Où se trouvent les villes et les monuments de chaque île, en rayons d'île. Les côtes et les décors s'y adaptent. */
export interface Town { n: number; roofs: string[]; wall: string; spread: number; cx?: number; cz?: number; style?: 'dome' | 'pagode'; big?: number }

const R1 = ['#c8553a', '#b9472f', '#d2713f', '#8f4a34']
export const TOWN: Record<string, Town[]> = {
  dawn: [{ n: 70, roofs: ['#c8553a', '#d8d0c0', '#5b7fa5'], wall: '#f1e8d4', spread: 0.2, cx: -0.34, cz: 0.02 }, { n: 12, roofs: R1, wall: '#f3e6c8', spread: 0.12, cx: 0.05, cz: 0.5 }],
  shells: [{ n: 90, roofs: ['#c8735a', '#d9cdb0', '#5b87a8'], wall: '#efe9d2', spread: 0.6 }],
  shimotsuki: [{ n: 16, roofs: ['#4c5160', '#5c4a42'], wall: '#f1e9d8', spread: 0.4, style: 'pagode' }],
  orange: [{ n: 70, roofs: ['#9a7ba5', '#b98a98', '#7d8f86', '#a5949c'], wall: '#f6ead0', spread: 0.55 }],
  syrup: [{ n: 18, roofs: ['#d3b273', '#c39a5c', '#b9784a'], wall: '#f3e8cf', spread: 0.35, cz: 0.2 }],
  cocoyasi: [{ n: 22, roofs: ['#b9472f', '#4f86b5'], wall: '#f3e8cf', spread: 0.3, cx: -0.2, cz: -0.05 }],
  loguetown: [{ n: 300, roofs: [...R1, '#5b7fa5'], wall: '#f1e6cf', spread: 0.72 }],
  spidermiles: [{ n: 50, roofs: ['#6a6460', '#8a5a44'], wall: '#b9b0a2', spread: 0.55 }],
  tequila: [], lvneel: [{ n: 60, roofs: ['#8a5a3c', '#a5683f', '#6f4a34'], wall: '#c9a273', spread: 0.4 }],
  flevance: [{ n: 90, roofs: ['#ffffff', '#e9ecec'], wall: '#fbfbf8', spread: 0.6 }],
  whisky: [{ n: 45, roofs: ['#c9803f', '#b9653a'], wall: '#f1dcae', spread: 0.4 }],
  drum: [{ n: 26, roofs: ['#8a4a3a', '#5a6f8f', '#e9f1f6'], wall: '#d9c7ae', spread: 0.2, cx: 0.05, cz: 0.5 }],
  alabasta: [{ n: 80, roofs: [], wall: '#efd9a8', spread: 0.15, cx: 0.36, cz: -0.12, style: 'dome' }, { n: 60, roofs: [], wall: '#f5e8cf', spread: 0.16, cx: 0.02, cz: 0.62, style: 'dome' }, { n: 30, roofs: [], wall: '#efd9a8', spread: 0.12, cx: -0.32, cz: 0.12, style: 'dome' }],
  jaya: [{ n: 45, roofs: R1, wall: '#e9d9b6', spread: 0.19, cx: -0.6, cz: 0.05 }],
  skypiea: [{ n: 0, roofs: ['#f0c25a', '#f3a7b8', '#fff4dc'], wall: '#fffaf0', spread: 0.14, cx: 0.45, cz: 0.4 }],
  enies: [{ n: 90, roofs: ['#c9803f', '#d9d2c0', '#8f9aa8'], wall: '#f4efe2', spread: 0.41 }],
  water7: [{ n: 640, roofs: ['#c8553a', '#cf6a44', '#5b87a8', '#b9472f'], wall: '#f3ead6', spread: 0.82, big: 0.85 }],
  dressrosa: [{ n: 420, roofs: ['#cf6a44', '#d9845a', '#c8553a'], wall: '#f7ecd2', spread: 0.62, big: 0.8 }],
  banaro: [{ n: 26, roofs: ['#8a5a3a', '#6f4a30'], wall: '#b98a5a', spread: 0.35 }],
  baltimore: [{ n: 26, roofs: ['#7f8f9a', '#b06a4a'], wall: '#d5dade', spread: 0.45 }],
  momoiro: [{ n: 22, roofs: ['#ff7fb5', '#ffb1cf'], wall: '#fff0f6', spread: 0.4 }],
  sorbet: [{ n: 10, roofs: ['#a5764a', '#8a6248'], wall: '#d9c9a8', spread: 0.15, cx: -0.4, cz: 0.45 }], minion: [{ n: 20, roofs: ['#5f6670', '#747a80'], wall: '#a9a59c', spread: 0.3, cz: 0.22 }], baterilla: [{ n: 24, roofs: R1, wall: '#f7efdc', spread: 0.4 }],
  kano: [{ n: 80, roofs: ['#3f7f6a', '#b9472f'], wall: '#efe2c4', spread: 0.55, style: 'pagode' }], ilusia: [{ n: 40, roofs: R1, wall: '#efe5d0', spread: 0.45 }],
  torino: [], namakura: [{ n: 26, roofs: ['#7a5a3f', '#5f4a38'], wall: '#cdb890', spread: 0.36, style: 'pagode' }], omatsuri: [{ n: 26, roofs: ['#e0705a', '#e8b84a', '#4f9ac0'], wall: '#fbeed2', spread: 0.26, cx: 0.05, cz: 0.4 }], ohara: [{ n: 46, roofs: ['#c8803a', '#b9653a'], wall: '#f1e6cc', spread: 0.6 }],
  marineford: [{ n: 70, roofs: ['#4f7fae', '#6f97bd'], wall: '#eef0ee', spread: 0.8, big: 1.25 }],
  wano: [{ n: 190, roofs: ['#4a5264', '#5a4a48', '#3f5a63'], wall: '#f3ebda', spread: 0.16, cx: 0.12, cz: 0.24, style: 'pagode', big: 0.7 }, { n: 26, roofs: ['#6a5a48'], wall: '#d9c9a8', spread: 0.12, cx: -0.4, cz: 0.4, style: 'pagode', big: 0.7 }, { n: 20, roofs: ['#e9f1f6'], wall: '#d9d2c4', spread: 0.12, cx: -0.45, cz: -0.45, style: 'pagode', big: 0.7 }],
  hachinosu: [{ n: 70, roofs: ['#d9b45a', '#c99a48', '#a5683a'], wall: '#f0d68a', spread: 0.6 }], karaibari: [{ n: 40, roofs: ['#e0463c', '#f3c23f', '#4f86d0'], wall: '#fff3e0', spread: 0.6 }],
  elbaph: [{ n: 40, roofs: ['#8a5232', '#6f4a30'], wall: '#c9a878', spread: 0.5, big: 1.5 }], sphinx: [{ n: 18, roofs: ['#8a5a38', '#a56f45'], wall: '#efe2c4', spread: 0.21, cz: -0.06 }],
  lulusia: [{ n: 60, roofs: R1, wall: '#efe5d0', spread: 0.34, cx: 0.05, cz: 0.4 }], gyojin: [{ n: 60, roofs: ['#f58fa8', '#6fc7cf', '#f7c46a'], wall: '#fff2ea', spread: 0.55, style: 'dome' }],
  cacao: [{ n: 40, roofs: ['#5a301c', '#fff0dc'], wall: '#c98a5a', spread: 0.6 }], wholecake: [{ n: 170, roofs: ['#ff7fa8', '#fff2e0', '#8a4b32', '#f5b94a'], wall: '#fff0e0', spread: 0.13, big: 0.8, cx: 0.5, cz: -0.35 }, { n: 60, roofs: ['#ff7fa8', '#fff2e0', '#8a4b32'], wall: '#fff0e0', spread: 0.13, big: 0.8, cx: -0.52, cz: 0.3 }, { n: 60, roofs: ['#8a4b32', '#fff2e0', '#f5b94a'], wall: '#ffe3ee', spread: 0.14, big: 0.8, cx: 0.02, cz: 0.6 }, { n: 60, roofs: ['#ff7fa8', '#f5b94a'], wall: '#fff0e0', spread: 0.12, big: 0.8, cx: -0.45, cz: -0.42 }],
  elegia: [{ n: 40, roofs: ['#8a8a92', '#a58a72'], wall: '#d5d0c6', spread: 0.22, cx: 0.55, cz: 0.46 }], egghead: [{ n: 34, roofs: ['#59c6ee', '#ffd166', '#ff8fa8', '#8fd68a'], wall: '#eef5f9', spread: 0.7, style: 'dome' }],
  thriller: [{ n: 20, roofs: ['#4a3f55', '#3f3a48'], wall: '#8a8090', spread: 0.25, cz: 0.3 }],
}

/** Emplacements des monuments : aucune maison ne pousse dedans. */
export const KEEP: Record<string, [x: number, z: number, r: number][]> = {
  weatheria: [[0, 0, 0.42]], impeldown: [], tequila: [],
  skypiea: [[0.3, -0.45, 0.24], [0.05, -0.05, 0.1]], littlegarden: [[-0.3, -0.2, 0.3], [0.16, -0.36, 0.3], [0.28, 0.32, 0.12], [0.55, 0.1, 0.12]], longring: [], amazonlily: [[0, -0.1, 0.16]],
  dawn: [[-0.34, 0, 0.115], [0.62, 0.3, 0.08]], shells: [[0, -0.08, 0.17]], loguetown: [[-0.52, 0.4, 0.05], [0, 0.1, 0.13], [0.35, -0.3, 0.11]], syrup: [[0.25, -0.25, 0.14]], flevance: [[0.1, -0.3, 0.17]], lvneel: [[0, -0.1, 0.19]], sorbet: [[0, -0.32, 0.17], [0.42, 0.36, 0.11], [-0.02, 0.02, 0.24]], minion: [[0, -0.2, 0.15]], rare: [[0, -0.05, 0.14]], lovely: [[0, -0.02, 0.24]], sphinx: [[0, 0.5, 0.08], [0.32, 0.62, 0.1]], winner: [[-0.05, -0.2, 0.17], [0.4, -0.02, 0.13], [-0.45, 0.1, 0.12], [0.1, 0.32, 0.1], [-0.3, -0.5, 0.1]], omatsuri: [], namakura: [[0.5, -0.2, 0.09], [-0.5, 0.1, 0.09], [-0.2, -0.5, 0.09], [0.45, 0.35, 0.07]], balloon: [],
  enies: [[0, -0.02, 0.15], [0, -0.32, 0.12]], ohara: [[0, 0, 0.3]], alabasta: [[0.36, -0.12, 0.095], [0.02, -0.5, 0.1], [0.36, 0.36, 0.1], [-0.55, 0.32, 0.07], [-0.32, 0.12, 0.06], [0.45, -0.06, 0.03]], water7: [[0, 0, 0.17]], dressrosa: [[0, -0.17, 0.16], [-0.34, 0.28, 0.15]], marineford: [[0, -0.34, 0.33], [0, 0.02, 0.08]], newmarineford: [[0, 0, 0.56]], wano: [[0.12, 0.14, 0.1], [0.12, 0.03, 0.09]],
  hachinosu: [[0, -0.12, 0.42]], lulusia: [[0.02, -0.12, 0.25]], ilusia: [[0, -0.1, 0.17]], kano: [[0, -0.1, 0.19], [0.68, -0.2, 0.09], [0.6, 0.35, 0.08], [-0.66, -0.12, 0.1], [-0.5, 0.48, 0.07], [0.32, -0.64, 0.1], [-0.3, -0.62, 0.09], [0.02, -0.74, 0.07]], wholecake: [[0, 0, 0.38]], cacao: [[0, -0.1, 0.18]], egghead: [[0, 0, 0.22]], gyojin: [[0, -0.25, 0.34], [-0.45, 0.2, 0.15], [0.4, 0.3, 0.15], [-0.2, 0.55, 0.15]], karaibari: [[0, -0.05, 0.3], [-0.4, 0.2, 0.17], [0.42, 0.18, 0.18]],
  elbaph: [[0, 0, 0.36], [0.45, 0.35, 0.14]], elegia: [[-0.22, 0, 0.42], [0.68, -0.42, 0.1]], thriller: [[0, -0.3, 0.28], [0, 0.02, 0.05]], momoiro: [[0, -0.15, 0.18]], shimotsuki: [[0, -0.2, 0.18], [-0.04, 0.12, 0.09]], baltimore: [[0, -0.1, 0.22]], banaro: [[0.38, -0.25, 0.15], [-0.45, -0.32, 0.13], [0.45, 0.3, 0.1], [-0.05, 0.1, 0.17]], spidermiles: [[0.3, -0.2, 0.15], [0.45, 0.05, 0.11], [0.2, 0.1, 0.1]], jaya: [[0.7, 0.05, 0.1]], whisky: [[-0.45, -0.25, 0.12], [0.42, -0.35, 0.13], [0.55, 0.25, 0.1], [-0.55, 0.3, 0.1], [0, -0.6, 0.12]], twincape: [[0.45, 0.3, 0.08]], cocoyasi: [[0.28, 0.5, 0.25]], drum: [[0, -0.1, 0.13], [-0.34, -0.22, 0.1], [0.32, -0.3, 0.11], [0.3, 0.18, 0.09], [-0.28, 0.24, 0.1], [0.04, -0.52, 0.09]], punk: [[0.32, 0.3, 0.14], [-0.23, 0.4, 0.2]], onigashima: [[0, 0.1, 0.5]], kuraigana: [[0, -0.1, 0.24], [0.52, -0.3, 0.1], [-0.52, -0.25, 0.11], [0.5, 0.3, 0.1], [-0.48, 0.32, 0.09], [0.05, -0.62, 0.1]], baltigo: [[0, 0, 0.25]], kidbase: [[0, 0.03, 0.24]], navarone: [[0, 0, 0.3]], merveille: [[0.2, 0.2, 0.13]], torino: [[0, 0, 0.12]], boin: [], lodestar: [[0, 0, 0.1]],
}

/** Villes fortifiées : le sol est parfaitement plat à l'intérieur du rempart. */
export const WALLED: Record<string, [x: number, z: number, r: number]> = { dawn: [-0.34, 0.02, 0.265] }

/** Rayon que la côte doit laisser libre dans la direction `a` pour que rien ne finisse dans l'eau. */
export function roomFor(id: string): (a: number) => number {
  const discs: [number, number, number][] = [...(WALLED[id] ? [WALLED[id]] : []), ...(KEEP[id] ?? []), ...(TOWN[id] ?? []).map((t) => [t.cx ?? 0, t.cz ?? 0, t.spread * 0.82] as [number, number, number])]
  return (a) => {
    let need = 0.42
    for (const [x, z, r] of discs) { // sortie du rayon hors du disque élargi d'une marge
      const R = r + 0.07, along = Math.cos(a) * x + Math.sin(a) * z, off = Math.abs(Math.cos(a) * z - Math.sin(a) * x)
      if (off < R && along + R > 0) need = Math.max(need, along + Math.sqrt(R * R - off * off))
    }
    return need
  }
}
