import * as THREE from 'three'

/** Emblème dessiné sur la voile : crâne et os croisés, avec l'accessoire de chaque équipage. */
export type Emblem = 'paille' | 'coeur' | 'kid' | 'teach' | 'bonney' | 'bege' | 'hawkins' | 'drake' | 'apoo' | 'urouge'

/** Coutures verticales de la toile. */
export function seams(g: CanvasRenderingContext2D, w: number, h: number) { g.fillStyle = 'rgba(60,50,45,.10)'; for (let i = 1; i < 12; i++) g.fillRect((i * w) / 12 - 0.6, 0, 1.2, h) }
export function emblem(kind: Emblem, cloth: string, ink = '#17151c'): THREE.CanvasTexture {
  const c = document.createElement('canvas'), W = 256
  c.width = c.height = W * 2
  const g = c.getContext('2d')!
  g.scale(2, 2)
  g.fillStyle = cloth; g.fillRect(0, 0, W, W)
  seams(g, W, W)
  g.translate(128, 132)
  const disc = (x: number, y: number, r: number, col: string, ry = r) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill() }
  const bone = (a: number, bone = '#fff') => {
    g.save(); g.rotate(a)
    for (const [col, k] of [[ink, 6], [bone, 0]] as const) { g.fillStyle = col; g.fillRect(-88 - k, -9 - k, 176 + 2 * k, 18 + 2 * k); for (const s of [-1, 1]) for (const t of [-1, 1]) disc(s * 90, t * 10, 13 + k, col) }
    g.restore()
  }
  const face = (x = 0, y = 0, k = 1, col = '#fff') => {
    g.save(); g.translate(x, y); g.scale(k, k)
    disc(0, -6, 55, ink, 51); g.fillStyle = ink; g.fillRect(-35, 20, 70, 42); disc(0, -6, 49, col, 45); g.fillStyle = col; g.fillRect(-29, 22, 58, 34)
    disc(-19, 0, 14, ink, 16); disc(19, 0, 14, ink, 16); disc(0, 20, 5, ink, 7)
    g.strokeStyle = ink; g.lineWidth = 4; for (const i of [-15, 0, 15]) { g.beginPath(); g.moveTo(i, 36); g.lineTo(i, 56); g.stroke() } g.beginPath(); g.moveTo(-29, 45); g.lineTo(29, 45); g.stroke()
    g.restore()
  }
  if (kind === 'coeur') {
    // Visage souriant cerclé, façon virus
    for (let i = 0; i < 6; i++) { g.save(); g.rotate((i / 6) * Math.PI * 2 + 0.52); g.fillStyle = ink; g.fillRect(-7, 60, 14, 34); disc(0, 96, 13, ink); g.restore() }
    disc(0, 0, 68, ink); disc(0, 0, 55, cloth); disc(-20, -12, 9, ink, 12); disc(20, -12, 9, ink, 12)
    g.strokeStyle = ink; g.lineWidth = 7; g.beginPath(); g.arc(0, 2, 34, 0.15, Math.PI - 0.15); g.closePath(); g.stroke(); for (const i of [-14, 0, 14]) { g.beginPath(); g.moveTo(i, 6); g.lineTo(i, 32); g.stroke() }
  } else if (kind === 'teach') { bone(0); bone(1.05); bone(-1.05); face(-58, 6, 0.72); face(58, 6, 0.72); face(0, -16, 0.86) }
  else {
    if (kind === 'kid') for (const [c, k] of [['#3a3f9a', 1.1], ['#c9281f', 1]] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(-60 * k, 96); for (let i = 0; i <= 12; i++) g.lineTo((-104 + i * 17.3) * k, i % 2 ? -8 - Math.sin((i / 12) * Math.PI) * 60 : -52 * k - Math.sin((i / 12) * Math.PI) * 58); g.lineTo(60 * k, 96); g.fill() } // flammes
    const col = kind === 'bonney' ? '#ffc4de' : '#fff'
    bone(0.62, col); bone(-0.62, col); face(0, 0, 1, col)
    if (kind === 'paille') { disc(0, -30, 80, ink, 17); disc(0, -31, 75, '#f2c14a', 13); g.fillStyle = ink; g.beginPath(); g.ellipse(0, -33, 49, 48, 0, Math.PI, 0); g.fill(); g.fillStyle = '#f2c14a'; g.beginPath(); g.ellipse(0, -34, 44, 43, 0, Math.PI, 0); g.fill(); g.fillStyle = '#d8332b'; g.fillRect(-45, -47, 90, 14) }
    if (kind === 'kid') { g.fillStyle = '#c62f2a'; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 15 - 11, -42); g.lineTo(i * 21, -98 + Math.abs(i) * 10); g.lineTo(i * 15 + 11, -42); g.fill() } g.fillStyle = ink; g.fillRect(-52, -44, 104, 13); disc(-19, -38, 14, '#7a7f86'); disc(19, -38, 14, '#7a7f86') }
    if (kind === 'bege') { disc(0, -36, 70, ink, 12); g.fillStyle = ink; g.fillRect(-42, -88, 84, 52); g.fillStyle = '#a5402f'; g.fillRect(-42, -52, 84, 11); g.fillStyle = '#8a5a34'; g.fillRect(12, 42, 50, 9) }
    if (kind === 'hawkins') { g.strokeStyle = '#c9a43e'; g.lineWidth = 7; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * 66, Math.sin(a) * 66); g.lineTo(Math.cos(a + 0.12) * 104, Math.sin(a + 0.12) * 104); g.stroke() } }
    if (kind === 'drake') { g.strokeStyle = '#2f7f4a'; g.lineWidth = 15; g.beginPath(); g.moveTo(-26, -46); g.lineTo(26, -8); g.moveTo(26, -46); g.lineTo(-26, -8); g.stroke() }
    if (kind === 'apoo') { g.strokeStyle = '#2a9fb8'; g.lineWidth = 12; g.beginPath(); g.arc(0, -8, 58, Math.PI, 0); g.stroke(); disc(-58, 2, 15, '#2a9fb8', 21); disc(58, 2, 15, '#2a9fb8', 21) }
    if (kind === 'urouge') for (let i = 0; i <= 12; i++) { const a = 0.3 + (i / 12) * (Math.PI - 0.6); disc(Math.cos(a) * 70, 8 + Math.sin(a) * 66, 10, i % 4 ? '#7a4a2c' : '#c9462f') }
    if (kind === 'bonney') { g.fillStyle = '#e0307f'; g.beginPath(); g.moveTo(0, -20); g.bezierCurveTo(-40, -48, -22, -76, 0, -58); g.bezierCurveTo(22, -76, 40, -48, 0, -20); g.fill() }
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

