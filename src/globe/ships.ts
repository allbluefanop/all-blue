import * as THREE from 'three'
import { emblem, type Emblem } from './emblems.ts'
import { Ship, lettered, planks, sheet, type HullPlan, type V3 } from './shipyard.ts'
import type { Sculpt } from './sculpt.ts'

/*
 * Les navires des équipages. Formes et couleurs d'après les maquettes officielles
 * (Bandai Grand Ship Collection, wa-gu-mi) quand il en existe ; sinon la silhouette est libre et c'est dit.
 */
type Pen = CanvasRenderingContext2D
const TAU = Math.PI * 2
const dot = (g: Pen, x: number, y: number, r: number, c: string, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill() }
const band = (g: Pen, y: number, h: number, c: string, w = 1024) => { g.fillStyle = c; g.fillRect(0, y, w, h) }
const rivets = (g: Pen, y: number, c: string, step = 26, r = 2.6) => { for (let x = 10; x < 1024; x += step) dot(g, x, y, r, c) }
/** Couronne : `n` objets autour d'un axe vertical. */
const around = (n: number, fn: (a: number, i: number) => void, from = 0) => { for (let i = 0; i < n; i++) fn(from + (i / n) * TAU, i) }
/** Dôme à godets de deux couleurs, façon chapiteau. */
const bigTop = (s: Sculpt, a: string, b: string, x: number, y: number, z: number, r: number, h: number, n = 16) => {
  for (let i = 0; i < n; i++) s.add(new THREE.SphereGeometry(r, 3, 10, (i / n) * TAU, TAU / n, 0, Math.PI / 2), i % 2 ? a : b, [x, y, z], [0, 0, 0], [1, h / r, 1])
}
const bone = (b: Ship, a: V3, c: V3, r: number, col = '#fbf6ea') => {
  b.rope(col, a, c, r, r, 10)
  const d = new THREE.Vector3(...c).sub(new THREE.Vector3(...a)).normalize(), side = new THREE.Vector3(-d.y, d.x, 0).multiplyScalar(r * 1.15)
  for (const p of [a, c]) for (const k of [-1, 1]) b.s.ball(col, p[0] + side.x * k, p[1] + side.y * k, p[2], r * 1.5)
}
const bush = (s: Sculpt, x: number, y: number, z: number, r: number, fruit?: string) => {
  s.cyl('#6b4a2e', x, y, z, r * 0.16, r * 0.22, r * 0.9, 7); s.puff('#4f9a3c', x, y + r * 1.4, z, r, 0.95); s.puff('#62ad48', x + r * 0.35, y + r * 1.75, z - r * 0.2, r * 0.6)
  if (fruit) around(9, (a, i) => s.ball(fruit, x + Math.cos(a) * r * 0.86, y + r * (1.15 + (i % 3) * 0.32), z + Math.sin(a) * r * 0.86, r * 0.15))
}
const BLACK = '#17151c', jolly = () => emblem('paille', BLACK, BLACK)

function barque() {
  const b = new Ship(), s = b.s
  b.hull({ len: 0.22, beam: 0.1, low: 0.016, mid: 0.032, bow: 0.02, stern: 0.012, rake: 0.02, sharp: 2.2, taper: 0.3, bulwark: 0.028, rim: '#c99658', deck: '#b98550', back: '#96622f', paint: (g, w, h) => planks(g, 0, 0, w, h, '#a56c3a', 7, 260) })
  for (const z of [-0.04, 0.015, 0.065]) s.box('#c99658', 0, 0.024, z, 0.088, 0.005, 0.018)
  for (const d of [-1, 1]) { b.rope('#d9b27a', [d * 0.03, 0.036, 0.03], [d * 0.11, 0.014, -0.02], 0.0024); s.add(new THREE.BoxGeometry(0.03, 0.002, 0.012), '#d9b27a', [d * 0.12, 0.011, -0.027], [0, d * 0.56, d * -0.28]) }
  s.cyl('#8a5f38', 0.012, 0.006, 0.09, 0.013, 0.013, 0.026, 14); for (const y of [0.012, 0.025]) s.cyl('#4a4a50', 0.012, y, 0.09, 0.0137, 0.0137, 0.0025, 14)
  return b.done()
}

function merry() {
  const b = new Ship(), s = b.s, W = '#f6f1e6', cream = '#fbf5e6'
  b.hull({
    len: 0.44, beam: 0.18, low: 0.045, mid: 0.075, bow: 0.05, stern: 0.022, aft: { at: 0.3, up: 0.045 }, fore: { at: -0.52, up: 0.012 }, rake: 0.05, sharp: 2.8, taper: 0.22, rim: W, deck: '#c99a5e', back: '#7a4c2e', wall: '#8a5a38',
    paint(g, w, h) { planks(g, 0, 0, w, h, '#7d4e30', 15, 170); band(g, 40, 62, '#5f656e'); band(g, 38, 4, '#3f444c'); band(g, 100, 4, '#3f444c'); rivets(g, 48, '#aab0b8'); rivets(g, 94, '#aab0b8'); for (const x of [250, 560, 760]) { g.fillStyle = W; g.fillRect(x, 0, 15, 150) } },
  })
  // Tête de bélier au bout d'un long cou blanc
  const p = b.on(-1, 1), y = p[1], z = p[2]
  s.tube(W, [[0, 0.02, z + 0.052], [0, 0.055, z + 0.006], [0, y - 0.02, z - 0.03], [0, y + 0.012, z - 0.062], [0, y + 0.034, z - 0.072]], 0.013, 0.021, 30, 14)
  for (const d of [-1, 1]) s.tube(W, [b.on(-0.55, 0.96, d, 1.02), b.on(-0.78, 0.82, d, 1.05), b.on(-0.95, 0.72, d, 1.2), [0, y - 0.035, z - 0.022]], 0.008, 0.009, 24, 10)
  s.ball(W, 0, y + 0.05, z - 0.082, 0.032, 0.95, 1.16); s.ball('#fffaf0', 0, y + 0.04, z - 0.113, 0.019, 0.82, 1.05)
  for (const d of [-1, 1]) {
    s.tube('#5b3d2c', Array.from({ length: 20 }, (_, i): V3 => { const q = i / 19, a = 0.9 + q * 7.4, r = 0.021 * (1 - q * 0.72); return [d * (0.031 + q * 0.006), y + 0.062 + Math.sin(a) * r, z - 0.074 + Math.cos(a) * r] }), 0.0085, 0.003, 40, 9)
    s.ball('#ffffff', d * 0.022, y + 0.058, z - 0.106, 0.0085, 1.1, 0.7); s.ball('#17151c', d * 0.0245, y + 0.058, z - 0.111, 0.0048, 1.15, 0.7); s.ball('#b9a894', d * 0.007, y + 0.044, z - 0.132, 0.0026)
  }
  s.tube('#8a5a34', [[-0.007, y + 0.031, z - 0.129], [0, y + 0.029, z - 0.131], [0.007, y + 0.031, z - 0.129]], 0.0012, 0.0012, 6, 5)
  s.add(new THREE.CylinderGeometry(0.0135, 0.0135, 0.034, 20), '#b98a34', [0, y - 0.052, z - 0.004], [Math.PI / 2, 0, 0]); s.add(new THREE.CircleGeometry(0.009, 18).rotateY(Math.PI), '#17151c', [0, y - 0.052, z - 0.0215]) // canon de proue
  b.rail(W, -0.95, -0.5, 12, 0.021); b.scroll(W, 0.078, b.top(-0.4) + 0.012, -0.095, 0.016)
  // Gaillard arrière, cabine et mandariniers de Nami
  b.rail(W, 0.36, 1, 12, 0.021); b.scroll(W, 0.084, b.top(0.27) + 0.012, 0.055, 0.017, -1); b.ports([-0.62, -0.2, 0.1, 0.62], 0.62, 0.0075)
  const c = 0.1, cy = b.deckAt(0.42)
  s.box('#7a4a2c', 0, b.deckAt(0.1), c - 0.012, 0.128, 0.066, 0.004); s.box('#4a2c1c', 0, b.deckAt(0.1), c - 0.016, 0.03, 0.047, 0.004); for (const d of [-1, 1]) s.box('#7fd0ea', d * 0.04, b.deckAt(0.1) + 0.022, c - 0.016, 0.016, 0.02, 0.004)
  s.box('#7a4a2c', 0, cy, c + 0.034, 0.118, 0.046, 0.082); s.box('#5f3822', 0, cy + 0.046, c + 0.034, 0.13, 0.006, 0.094); b.windows(0.059, cy + 0.014, c + 0.012, 3, 0.024); b.terrace(W, 0, cy + 0.052, c + 0.034, 0.124, 0.088)
  for (const [x, dz, r] of [[-0.036, 0.018, 0.017], [0.002, 0.03, 0.019], [0.038, 0.016, 0.017], [-0.02, 0.052, 0.015], [0.026, 0.054, 0.016]]) bush(s, x, cy + 0.052, c + dz, r, '#f79a24')
  const boom = b.deckAt(0.86)
  b.mast(-0.012, b.deckAt(0), 0.4, '#7a4e30', 0.013); b.nest(0.44, -0.012); b.sail({ w: 0.3, h: 0.25, y: 0.42, z: -0.012, tex: emblem('paille', cream), flare: 0.14, belly: 0.2, yard: '#a56a3c' }); b.shrouds(-0.012, 0.43, 0.02, '#2b2320', 0.075); b.flag(jolly(), 0.52, -0.012, 1.15)
  b.mast(0.178, boom, 0.24, '#7a4e30', 0.008); b.rope('#a56a3c', [0, 0.235, 0.12], [0, 0.375, 0.3], 0.0048, 0.0036, 8); b.fin([[0.235, 0.12], [0.372, 0.298], [0.2, 0.262], [0.19, 0.17]], sheet('#fbf0d6', '#c8372f')); b.flag(jolly(), 0.395, 0.178, 0.7)
  s.box('#5a3a24', 0, 0.02, 0.236, 0.012, 0.075, 0.03)
  return b.done()
}

function sunny() {
  const b = new Ship(), s = b.s, W = '#fbf7ee', RED = '#b8242c', white = '#fdfbf4'
  b.hull({
    len: 0.48, beam: 0.25, low: 0.055, mid: 0.08, bow: 0.075, stern: 0.03, aft: { at: 0.34, up: 0.05 }, fore: { at: -0.42, up: 0.022 }, rake: 0.045, sharp: 5, taper: 0.2, rim: W, deck: '#6fb84a', grass: true, back: '#6b4128', wall: '#efe6d2',
    paint(g, w, h) {
      planks(g, 0, 0, w, h, '#6f4329', 14, 160)
      // Joues rouges cerclées de blanc, à pastilles dorées
      const cheek = (c: string, k: number) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.lineTo(330 - k, 0); g.quadraticCurveTo(350 - k, 96 - k, 210, 150 - k); g.quadraticCurveTo(90, 188 - k, 0, 190 - k); g.fill() }
      cheek(W, 0); cheek(RED, 15)
      g.strokeStyle = W; g.lineWidth = 9; g.beginPath(); g.moveTo(150, 0); g.quadraticCurveTo(170, 90, 118, 176); g.stroke(); g.beginPath(); g.moveTo(0, 84); g.lineTo(318, 70); g.stroke()
      for (const [x, y] of [[70, 128], [215, 108], [60, 40]]) { dot(g, x, y, 15, '#e0a93a'); dot(g, x - 3, y - 3, 9, '#f3cb68') }
      // Flanc : bande rouge et lisses blanches jusqu'à la poupe
      g.fillStyle = W; g.fillRect(330, 0, 700, 84); g.fillStyle = RED; g.fillRect(338, 8, 690, 30); g.fillStyle = RED; g.fillRect(620, 50, 410, 22)
      for (let x = 640; x < 1010; x += 40) dot(g, x, 23, 6, '#e0a93a')
      band(g, 172, 10, '#3b2418'); band(g, 214, 8, '#3b2418')
    },
  })
  const p = b.on(-1, 1), y = p[1] - 0.034, z = p[2] - 0.004
  // Lion-soleil : gueule de canon dorée, os croisés, crinière de flammes
  s.add(new THREE.CylinderGeometry(0.056, 0.05, 0.03, 36, 1), RED, [0, y - 0.004, z + 0.001], [Math.PI / 2, 0, 0]); s.add(new THREE.TorusGeometry(0.055, 0.0095, 12, 40), '#d9a233', [0, y - 0.004, z - 0.014]); s.add(new THREE.CylinderGeometry(0.047, 0.047, 0.004, 32), '#2a1a14', [0, y - 0.004, z - 0.0145], [Math.PI / 2, 0, 0]); around(12, (a) => s.ball('#f6cf6a', Math.cos(a) * 0.055, y - 0.004 + Math.sin(a) * 0.055, z - 0.023, 0.0034))
  for (const d of [-1, 1]) bone(b, [d * -0.062, y - 0.062, z - 0.022], [d * 0.062, y + 0.054, z - 0.022], 0.0092)
  around(10, (a, i) => {
    const shape = new THREE.Shape(), L = i % 2 ? 0.044 : 0.05
    shape.moveTo(-0.016, 0); shape.bezierCurveTo(-0.017, L * 0.5, -0.004, L * 0.62, 0.004, L); shape.bezierCurveTo(0.013, L * 0.6, 0.018, L * 0.4, 0.016, 0)
    s.add(new THREE.ExtrudeGeometry(shape, { depth: 0.009, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 8 }).translate(0, 0.026, -0.0045), i % 2 ? '#f08a24' : '#ee7a1c', [0, y + 0.006, z - 0.038], [0, 0, a + Math.PI / 2])
  }, 0.02)
  s.ball('#ffd23f', 0, y + 0.006, z - 0.05, 0.036, 1, 0.82); s.ball('#ffe9a8', 0, y - 0.004, z - 0.077, 0.0165, 0.82, 0.78); s.ball('#6b3a1e', 0, y + 0.004, z - 0.0905, 0.0045, 0.8, 0.8); s.tube('#6b3a1e', [[-0.0115, y - 0.004, z - 0.0855], [0, y - 0.0115, z - 0.089], [0.0115, y - 0.004, z - 0.0855]], 0.0013, 0.0013, 10, 6)
  for (const d of [-1, 1]) { s.ball('#17151c', d * 0.0155, y + 0.0155, z - 0.0775, 0.0044, 1.15, 0.6); s.ball('#ffc21f', d * 0.027, y + 0.036, z - 0.046, 0.0095, 1, 0.7) }
  // Volutes blanches et disque du Soldier Dock
  b.scroll(W, 0.112, b.top(-0.3) + 0.013, -0.078, 0.02); b.scroll(W, 0.113, b.top(0.26) + 0.013, 0.05, 0.02, -1); b.ports([-0.3, -0.21, 0.46, 0.6, 0.74, 0.88], 0.77, 0.0085, '#fbf7ee', '#2f6fb0')
  for (const d of [-1, 1]) {
    const q = b.on(0.06, 0.56, d, 1)
    s.at([q[0], q[1], q[2]], (d * Math.PI) / 2, 1, () => { s.add(new THREE.CylinderGeometry(0.05, 0.053, 0.013, 40), '#33211a', [0, 0, 0.004], [Math.PI / 2, 0, 0]); s.add(new THREE.CylinderGeometry(0.037, 0.037, 0.015, 36), '#6f4329', [0, 0, 0.005], [Math.PI / 2, 0, 0]); s.box(RED, 0, -0.022, 0.0125, 0.009, 0.044, 0.004); s.box(RED, 0, 0.018, 0.0125, 0.017, 0.006, 0.004); s.box(RED, 0, -0.024, 0.0125, 0.021, 0.006, 0.004); around(16, (a) => s.ball('#7a5a44', Math.cos(a) * 0.0445, Math.sin(a) * 0.0445, 0.011, 0.0026)) })
  }
  // Gaillard d'avant, pelouse et balançoire
  b.rail(W, -0.96, -0.46, 14, 0.02); b.rail(W, 0.4, 1, 14, 0.02)
  const f = b.deckAt(-0.5); s.box('#f7efdd', 0, b.deckAt(-0.25), -0.108, 0.17, f - b.deckAt(-0.25) + 0.004, 0.005); s.box('#6f4329', 0, b.deckAt(-0.25), -0.105, 0.03, 0.043, 0.004); for (const d of [-1, 1]) s.box('#7fd0ea', d * 0.045, b.deckAt(-0.25) + 0.02, -0.105, 0.016, 0.017, 0.004)
  bush(s, 0.07, b.deckAt(0.1), 0.012, 0.016); bush(s, -0.075, b.deckAt(0.1), -0.03, 0.013)
  // Château arrière : salle à manger rouge, jardin, dôme rayé
  const c = 0.118, cy = b.deckAt(0.42)
  s.box('#f7efdd', 0, b.deckAt(0.2), c - 0.036, 0.2, cy - b.deckAt(0.2), 0.005); s.box('#6f4329', 0, b.deckAt(0.2), c - 0.04, 0.032, 0.05, 0.004); for (const d of [-1, 1]) s.box('#7fd0ea', d * 0.055, b.deckAt(0.2) + 0.024, c - 0.04, 0.02, 0.02, 0.004)
  s.box('#c93a3a', 0, cy, c + 0.018, 0.15, 0.048, 0.07); s.box(W, 0, cy + 0.048, c + 0.018, 0.166, 0.006, 0.088); b.windows(0.075, cy + 0.016, c - 0.004, 3, 0.023); for (const x of [-0.05, -0.017, 0.017, 0.05]) { s.box(W, x, cy + 0.012, c - 0.018, 0.02, 0.028, 0.003); s.box('#7fd0ea', x, cy + 0.015, c - 0.0195, 0.014, 0.022, 0.003) } b.terrace(W, 0, cy + 0.054, c + 0.018, 0.16, 0.082)
  for (const [x, dz] of [[-0.055, -0.006], [0.055, -0.006], [-0.03, -0.012], [0.034, -0.01]]) bush(s, x, cy + 0.054, c + dz, 0.013, x < 0 ? '#f79a24' : undefined)
  s.cyl(W, 0, cy + 0.054, c + 0.05, 0.046, 0.046, 0.026, 30); around(10, (a) => s.box('#7fd0ea', Math.cos(a) * 0.0455, cy + 0.06, c + 0.05 + Math.sin(a) * 0.0455, 0.004, 0.014, 0.012, -a)); s.cyl(W, 0, cy + 0.08, c + 0.05, 0.057, 0.054, 0.005, 30); bigTop(s, '#d8372f', '#f7b733', 0, cy + 0.085, c + 0.05, 0.05, 0.036); s.ball('#f7d25a', 0, cy + 0.123, c + 0.05, 0.006); for (const d of [-1, 1]) b.lantern(d * 0.07, cy + 0.054, c + 0.078)
  s.add(new THREE.CylinderGeometry(0.031, 0.026, 0.05, 28), '#5a3622', [0, 0.085, 0.272], [Math.PI / 2, 0, 0]); s.add(new THREE.TorusGeometry(0.03, 0.005, 10, 28), '#d9a233', [0, 0.085, 0.297]); s.add(new THREE.CircleGeometry(0.026, 26), '#241610', [0, 0.085, 0.2975])
  // Mâts : phare rayé en guise de nid-de-pie
  b.mast(-0.05, b.deckAt(-0.2), 0.42, '#6b452b', 0.015); b.sail({ w: 0.32, h: 0.235, y: 0.41, z: -0.05, tex: emblem('paille', white), flare: 0.14, belly: 0.2, yard: '#8a5636' }); b.shrouds(-0.05, 0.42, -0.14, '#2b2320', 0.07)
  s.lathe(W, 0, 0.428, -0.05, [[0.012, 0], [0.032, 0.012], [0.036, 0.02], [0.03, 0.02], [0, 0.02]], 26); s.cyl('#fbf7ee', 0, 0.448, -0.05, 0.029, 0.029, 0.018, 24); around(8, (a) => s.box('#7fd0ea', Math.cos(a) * 0.0285, 0.451, -0.05 + Math.sin(a) * 0.0285, 0.003, 0.012, 0.011, -a)); bigTop(s, '#d8372f', '#f7b733', 0, 0.466, -0.05, 0.034, 0.025); b.flag(jolly(), 0.53, -0.05)
  b.mast(0.098, cy + 0.05, 0.36, '#6b452b', 0.011); b.sail({ w: 0.26, h: 0.17, y: 0.51, z: 0.098, cloth: white, flare: 0.05, belly: 0.2, yard: '#8a5636' }); b.nest(0.525, 0.098, W, 0.019); b.fin([[0.33, 0.1], [0.395, 0.29], [0.29, 0.25], [0.255, 0.11]], sheet('#b8242c', '#8a1a22')); b.rope('#8a5636', [0, 0.32, 0.075], [0, 0.4, 0.305], 0.0044, 0.0036, 8); b.flag(jolly(), 0.6, 0.098, 0.9)
  return b.done()
}

/** Le Polar Tang en surface, mâts dressés. */
function polarTang() {
  const b = new Ship(), s = b.s, Y = '#f4c21c', C = '#f1e6c6'
  b.group.position.y = 0.034 // on voit la capsule sous la jupe jaune
  b.hull({
    len: 0.42, beam: 0.18, low: 0.012, mid: 0.092, bow: 0.004, stern: 0, rake: -0.035, sharp: 5.5, taper: 0.5, bulwark: 0.006, rim: '#c9971a', deck: '#d9b45a', back: Y, wall: '#d9a81a',
    paint(g, w, h) {
      g.fillStyle = Y; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,70,0,.10)'; g.fillRect(0, 190, w, 66)
      g.strokeStyle = 'rgba(110,66,0,.45)'; g.lineWidth = 2.5; for (let x = 120; x < 1024; x += 150) { g.beginPath(); g.moveTo(x, 60); g.lineTo(x - 14, 256); g.stroke() } g.beginPath(); g.moveTo(0, 62); g.lineTo(1024, 62); g.moveTo(0, 214); g.lineTo(1024, 214); g.stroke()
      for (let x = 60; x < 990; x += 84) { g.fillStyle = 'rgba(110,66,0,.45)'; g.fillRect(x - 2, 2, 52, 50); g.fillStyle = C; g.fillRect(x, 4, 48, 45); for (const [a, c] of [[7, 11], [41, 11], [7, 42], [41, 42]]) dot(g, x + a, c, 2.6, '#a8874a') }
      for (let x = 10; x < 1024; x += 30) dot(g, x, 224, 2.8, '#c9971a')
    },
  })
  b.ports([-0.74, -0.56, -0.38, -0.2, -0.02], 0.52, 0.0115, '#8a6a1c', '#6fc3dd')
  // Capsule de plongée : œil-phare et tuyaux
  s.add(new THREE.SphereGeometry(0.07, 36, 22), C, [0, -0.012, -0.03], [0, 0, 0], [0.92, 0.62, 2.1]); s.add(new THREE.CylinderGeometry(0.03, 0.033, 0.03, 28), '#4a5668', [0, -0.012, -0.172], [Math.PI / 2, 0, 0]); s.ball('#3f5fb8', 0, -0.012, -0.186, 0.025, 1, 0.6); s.ball('#b9d2ff', -0.008, -0.004, -0.199, 0.007, 1, 0.6)
  for (const d of [-1, 1]) for (const [y, x] of [[0.002, 0.082], [-0.022, 0.07]]) { s.add(new THREE.CylinderGeometry(0.0125, 0.0125, 0.12, 18), '#2f6f86', [d * x, y, 0.045], [Math.PI / 2, 0, 0]); for (const z of [-0.014, 0.104]) s.add(new THREE.CylinderGeometry(0.0145, 0.0145, 0.018, 18), '#f2f2ec', [d * x, y, z], [Math.PI / 2, 0, 0]); s.add(new THREE.CylinderGeometry(0.009, 0.0105, 0.04, 16), '#26262c', [d * x, y, -0.04], [Math.PI / 2, 0, 0]) }
  // Passerelle à deux étages
  const y = b.deckAt(0)
  b.rail('#8a6a1c', -0.95, 0.95, 40, 0.013, 0.95)
  s.add(new THREE.CylinderGeometry(0.052, 0.056, 0.036, 36), Y, [0, y + 0.018, 0.0], [0, 0, 0], [1, 1, 1.75]); around(18, (a) => s.box(C, Math.cos(a) * 0.0545, y + 0.008, Math.sin(a) * 0.095, 0.004, 0.019, 0.016, -a)); s.add(new THREE.CylinderGeometry(0.058, 0.058, 0.004, 36), '#8a6a1c', [0, y + 0.037, 0], [0, 0, 0], [1, 1, 1.72])
  s.box(Y, 0, y + 0.037, -0.035, 0.066, 0.05, 0.055); s.add(new THREE.CylinderGeometry(0.0275, 0.0275, 0.066, 24, 1, false, 0, Math.PI), Y, [0, y + 0.087, -0.035], [0, 0, Math.PI / 2], [0.55, 1, 1]); for (const x of [-0.019, 0, 0.019]) { s.box(C, x, y + 0.055, -0.0635, 0.013, 0.022, 0.004); s.box('#33424f', x, y + 0.058, -0.0655, 0.008, 0.015, 0.003) } for (const d of [-1, 1]) { s.add(new THREE.TorusGeometry(0.0085, 0.002, 8, 20).rotateY(Math.PI / 2), '#8a6a1c', [d * 0.0335, y + 0.064, -0.035]); s.add(new THREE.CylinderGeometry(0.008, 0.008, 0.003, 18), '#6fc3dd', [d * 0.0335, y + 0.064, -0.035], [0, 0, Math.PI / 2]) }
  s.cyl('#e9dcb8', 0, y, 0.135, 0.022, 0.026, 0.034, 22); s.cyl(Y, 0, y + 0.034, 0.135, 0.025, 0.025, 0.005, 22); b.lantern(0, y + 0.036, 0.135)
  // Queue de poisson et ailerons
  for (const d of [-1, 1]) { s.tube(Y, [[0, 0.05, 0.19], [0, 0.05 + d * 0.028, 0.235], [0, 0.05 + d * 0.085, 0.272]], 0.02, 0.004, 18, 12); s.add(new THREE.BoxGeometry(0.004, 0.07, 0.03), C, [0, 0.05 + d * 0.052, 0.272], [d * 0.42, 0, 0]); s.add(new THREE.BoxGeometry(0.05, 0.005, 0.045), Y, [d * 0.095, 0.02, 0.1], [0, d * 0.35, d * -0.15]) }
  const heart = emblem('coeur', Y, '#b3231f'), black = emblem('coeur', '#1b1920', '#c62f2a')
  for (const d of [-1, 1]) { const q = b.on(0.24, 0.52, d, 1.012), m = new THREE.Mesh(new THREE.CircleGeometry(0.031, 30), new THREE.MeshStandardMaterial({ map: heart, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })), n = b.on(0.34, 0.52, d, 1.012); m.position.set(...q); m.rotation.y = (d * Math.PI) / 2 + Math.atan2(n[0] - q[0], n[2] - q[2]); b.group.add(m) }
  s.box('#e9dcb8', 0, -0.03, 0.07, 0.1, 0.03, 0.14)
  b.mast(0.015, y + 0.03, 0.34, '#e8b418', 0.0075); b.sail({ w: 0.27, h: 0.21, y: 0.38, z: 0.015, tex: black, flare: 0.1, belly: 0.2, yard: '#e8b418' }); b.mast(0.15, y, 0.29, '#e8b418', 0.006); b.fin([[0.2, 0.09], [0.36, 0.27], [0.19, 0.25], [0.15, 0.16]], sheet('#fbf5ea', '#c62f2a')); b.rope('#e8b418', [0, 0.195, 0.085], [0, 0.365, 0.275], 0.0038, 0.003, 8); b.flag(emblem('coeur', '#1b1920', '#f2f0ea'), 0.47, 0.015)
  return b.done()
}

function victoriaPunk() {
  const b = new Ship(), s = b.s, G = '#4f7f2e', SLATE = '#4a4d59', BONE = '#eec52e', edge = '#c08a1e', O = '#ea8f24'
  b.hull({
    len: 0.46, beam: 0.19, low: 0.05, mid: 0.075, bow: 0.0, stern: 0.01, aft: { at: 0.28, up: 0.085 }, rake: 0.0, sharp: 4, taper: 0.12, rim: G, deck: '#8a6a4a', back: SLATE, wall: '#5a4a3e',
    paint(g, w, h) { planks(g, 0, 0, w, h, SLATE, 13, 180); g.fillStyle = G; g.fillRect(0, 0, 640, 40); g.fillRect(618, 0, 24, 128); g.fillRect(618, 0, 406, 14); g.fillRect(618, 116, 406, 15); band(g, 132, 18, '#e9e6da'); rivets(g, 141, G, 34, 5); for (const x of [690, 770, 850]) { g.fillStyle = '#1b1a20'; g.fillRect(x, 32, 48, 34); g.fillStyle = '#e8a13a'; g.fillRect(x + 6, 38, 36, 22); g.fillStyle = '#1b1a20'; g.fillRect(x + 22, 32, 5, 34) } },
  })
  // Crâne de tyrannosaure jaune, mâchoires ouvertes, qui avale la proue
  // Chaque tranche : position, demi-largeur, bas, haut
  s.loft((_, y, z) => (z > -0.2 && y < 0.09 ? edge : BONE), [[-0.15, 0.07, 0.085, 0.19], [-0.2, 0.092, 0.075, 0.222], [-0.245, 0.094, 0.095, 0.226], [-0.285, 0.082, 0.108, 0.212], [-0.33, 0.068, 0.112, 0.187], [-0.375, 0.064, 0.112, 0.178], [-0.405, 0.054, 0.115, 0.168], [-0.42, 0.034, 0.125, 0.152]])
  s.loft(() => BONE, [[-0.15, 0.078, -0.045, 0.05], [-0.2, 0.082, -0.05, 0.04], [-0.26, 0.074, -0.048, 0.012], [-0.33, 0.064, -0.045, 0.004], [-0.38, 0.055, -0.04, 0.004], [-0.405, 0.036, -0.03, -0.002]])
  s.add(new THREE.SphereGeometry(0.06, 24, 14), '#8a2230', [0, 0.004, -0.27], [0.06, 0, 0], [0.8, 0.22, 1.7]); s.add(new THREE.SphereGeometry(0.06, 24, 14), '#5a1a22', [0, 0.066, -0.185], [0, 0, 0], [1.05, 0.7, 0.5]) // langue et gorge
  for (const d of [-1, 1]) {
    s.add(new THREE.SphereGeometry(0.03, 22, 16), '#241b1c', [d * 0.084, 0.172, -0.245], [0, 0, 0], [0.42, 0.78, 0.9]); s.add(new THREE.TorusGeometry(0.027, 0.006, 8, 26).rotateY(Math.PI / 2), edge, [d * 0.0925, 0.172, -0.245], [0, 0, 0], [1, 0.85, 1]); s.ball('#ff6a2a', d * 0.0975, 0.17, -0.25, 0.0065); s.ball('#241b1c', d * 0.022, 0.158, -0.41, 0.0095, 0.8, 0.7); s.add(new THREE.SphereGeometry(0.02, 18, 14), '#241b1c', [d * 0.0715, 0.152, -0.315], [0, d * -0.3, 0], [0.4, 0.55, 1.1])
    for (let i = 0; i < 8; i++) { const z = -0.395 + i * 0.023, k = i < 3 ? 1.25 : 1; s.add(new THREE.ConeGeometry(0.0068, 0.034 * k, 10), '#fffaf0', [d * (0.05 + i * 0.0045), 0.104 - 0.01 * k + (i > 4 ? -0.006 : 0), z], [Math.PI, 0, 0]); if (i < 7) s.add(new THREE.ConeGeometry(0.0062, 0.03, 10), '#fffaf0', [d * (0.045 + i * 0.005), 0.018 + Math.max(0, i - 4) * 0.008, -0.385 + i * 0.022]) }
    for (let i = 0; i < 7; i++) { const t = -0.62 + i * 0.13, q = (k: number, o: number) => b.on(t, k, d, o); s.tube(BONE, [[q(1, 1)[0] * 1.06, q(1, 1)[1] + 0.028, q(1, 1)[2]], q(0.86, 1.13), q(0.5, 1.14), q(0.2, 1.12), [0, -0.055, q(0.1, 1)[2]]], 0.0095, 0.0075, 26, 9) } // côtes autour de la coque
    for (let i = 0; i < 3; i++) { const q = b.on(0.42 + i * 0.19, 0.66, d, 1.02); s.add(new THREE.CylinderGeometry(0.018, 0.018, 0.008, 26), BONE, q, [0, 0, Math.PI / 2]); s.add(new THREE.CylinderGeometry(0.007, 0.009, 0.013, 18), edge, q, [0, 0, Math.PI / 2]) }
  }
  for (let i = 0; i < 6; i++) s.add(new THREE.ConeGeometry(0.0066, 0.034, 10), '#fffaf0', [(i - 2.5) * 0.0145, 0.1, -0.409 + Math.abs(i - 2.5) * 0.002], [Math.PI, 0, 0])
  // Donjon vert et blanc à toits d'herbe
  s.box('#8f2432', 0, b.deckAt(-0.5), -0.115, 0.12, 0.07, 0.06); s.gable('#5a3a30', 0, b.deckAt(-0.5) + 0.07, -0.115, 0.135, 0.03, 0.068)
  let y = b.deckAt(0.6); b.rail(G, 0.34, 1, 12, 0.02)
  for (const [w, h] of [[0.125, 0.052], [0.098, 0.045], [0.07, 0.036]]) { s.box('#f3f1e8', 0, y, 0.155, w, h, w * 0.86); for (const d of [-1, 1]) for (const x of [-0.28, 0, 0.28]) { s.box('#5a86a8', x * w, y + h * 0.3, 0.155 + d * w * 0.43, w * 0.13, h * 0.42, 0.004); s.box('#5a86a8', d * w * 0.5, y + h * 0.3, 0.155 + x * w * 0.8, 0.004, h * 0.42, w * 0.13) } y += h; s.pagoda('#7fae35', 0, y - 0.004, 0.155, w * 1.32, 0.02, 0.88); b.terrace(G, 0, y + 0.012, 0.155, w * 0.95, w * 0.8, 0.015); y += 0.014 }
  // Voile noire en flammes, voiles orange ferlées
  b.mast(-0.012, b.deckAt(0), 0.47, SLATE, 0.015); b.sail({ w: 0.27, h: 0.2, y: 0.37, z: -0.012, tex: emblem('kid', '#232029'), flare: 0.1, belly: 0.24, yard: '#8a4a28' }); b.shrouds(-0.012, 0.39, 0.02, '#33313b', 0.08)
  s.lathe('#f3f1e8', 0, 0.4, -0.012, [[0.016, 0], [0.034, 0.016], [0.034, 0.026], [0.02, 0.042], [0, 0.044]], 10); s.lathe('#7fae35', 0, 0.42, -0.012, [[0.038, 0], [0.024, 0.02], [0, 0.026]], 10)
  b.mast(0.155, y - 0.01, 0.21, SLATE, 0.01)
  for (const [z, h] of [[-0.012, 0.485], [0.155, 0.5]]) { b.yard(h, z, 0.19, '#4a4650'); for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.03; s.puff(O, x, h - 0.014 - (Math.abs(x) < 0.03 ? 0.012 : 0), z - 0.006, 0.0185, 0.95, 0.2, 0.8) } }
  for (const d of [-1, 1]) b.rope('#5a5a66', [d * 0.07, b.top(0.9), 0.19], [0, 0.45, 0.155], 0.0035)
  b.flag(emblem('kid', '#c62f2a'), 0.565, -0.012); b.flag(emblem('kid', '#c62f2a'), 0.56, 0.155, 0.8)
  s.box(G, 0, -0.02, 0.247, 0.014, 0.085, 0.034)
  return b.done()
}

/** Rondin géant, cernes visibles aux deux bouts. */
const log = (s: Sculpt, x: number, y: number, z: number, r: number, len: number, ry = 0, bark = '#7d5a40') => s.at([x, y, z], ry, 1, () => {
  for (let i = 0; i < 20; i++) s.add(new THREE.CylinderGeometry(r * (i % 2 ? 1 : 0.985), r * (i % 2 ? 1 : 0.985), len, 2, 1, true, (i / 20) * TAU, TAU / 20), ['#7d5a40', '#856147', '#73523a', '#8a664b'][i % 4] ?? bark, [0, 0, 0], [Math.PI / 2, 0, 0])
  for (const d of [-1, 1]) { for (let k = 0; k < 7; k++) s.add(new THREE.CylinderGeometry(r * (0.99 - k * 0.14), r * (0.99 - k * 0.14), 0.002, 30), k % 2 ? '#c99f6c' : '#ecd2a2', [0, 0, d * (len / 2 + 0.0012 * k)], [Math.PI / 2, 0, 0]); s.box('#6a1f3a', 0, -r * 0.17, d * (len / 2 + 0.008), r * 0.36, r * 0.36, 0.004) }
  for (const e of [-1, 1]) for (let i = 0; i < 5; i++) s.box('#6a1f3a', e * r * 0.985, -r * 0.14, (i / 4 - 0.5) * len * 0.78, 0.006, r * 0.3, r * 0.3)
  for (const q of [-0.26, 0.26]) for (const o of [-0.008, 0, 0.008]) s.add(new THREE.TorusGeometry(r * 1.01, 0.0036, 6, 30), '#d9c08c', [0, 0, q * len + o])
})

function raft() {
  const b = new Ship(), s = b.s, K = '#1e1b22'
  for (let i = 0; i < 4; i++) log(s, (i - 1.5) * 0.093, 0.018, 0, 0.049, 0.42)
  s.box('#a88058', 0, 0.063, 0.0, 0.3, 0.006, 0.2); for (let i = 0; i < 9; i++) s.box('#6f4e36', 0, 0.0692, -0.09 + i * 0.0225, 0.3, 0.0012, 0.0024)
  s.cyl('#8a5f38', 0.1, 0.069, 0.05, 0.015, 0.015, 0.034, 14); s.cyl('#8a5f38', 0.125, 0.069, 0.02, 0.013, 0.013, 0.028, 14); s.box('#96683f', -0.11, 0.069, 0.05, 0.036, 0.026, 0.028)
  b.mast(0, 0.06, 0.45, '#5a3c28', 0.014); b.sail({ w: 0.3, h: 0.075, y: 0.485, z: 0, cloth: K, flare: 0.12, belly: 0.3, yard: '#8a5f3c' }); b.sail({ w: 0.37, h: 0.165, y: 0.4, z: 0, tex: emblem('teach', K), flare: 0.02, belly: 0.24, yard: '#8a5f3c' }); b.sail({ w: 0.32, h: 0.09, y: 0.215, z: 0, cloth: K, flare: -0.06, belly: 0.3, yard: '#8a5f3c' }); b.nest(0.228, 0.002, '#6a1f3a', 0.022); b.nest(0.495, 0, '#6a1f3a', 0.02); b.flag(emblem('teach', K), 0.57, 0, 0.9)
  // Voile jaune en éventail à l'arrière
  b.mast(0.15, 0.06, 0.3, '#5a3c28', 0.007); for (let i = 0; i < 6; i++) { const y = 0.13 + i * 0.038; b.fin([[y + 0.036, 0.15], [y + 0.058 - i * 0.003, 0.235 - i * 0.005], [y + 0.018, 0.24 - i * 0.004], [y, 0.15]], sheet('#e9b934'), 0.008); b.rope('#8a5f3c', [0, y, 0.15], [0, y + 0.02, 0.245 - i * 0.004], 0.0022) }
  for (const d of [-1, 1]) for (const z of [-0.14, 0.14]) b.rope('#3a2c22', [d * 0.16, 0.06, z], [0, 0.47, 0], 0.0015)
  return b.done()
}

function saberOfXebec() {
  const b = new Ship(), s = b.s, K = '#1e1b22', NAVY = '#26304a', GOLD = '#c9a55a', BONE = '#f4eee0'
  b.hull({
    len: 0.52, beam: 0.2, low: 0.055, mid: 0.085, bow: 0.05, stern: 0.03, aft: { at: 0.38, up: 0.045 }, rake: 0.04, sharp: 3, taper: 0.18, rim: GOLD, deck: '#7a5a42', back: NAVY, wall: '#4a3a3a',
    paint(g, w, h) { planks(g, 0, 0, w, h, NAVY, 14, 180); band(g, 24, 9, GOLD); band(g, 84, 9, GOLD); for (let x = 60; x < 1000; x += 62) { g.fillStyle = '#e8ddc0'; g.fillRect(x, 40, 30, 36); g.fillStyle = '#141826'; g.fillRect(x + 4, 44, 22, 28); g.fillStyle = '#e8ddc0'; g.fillRect(x + 13, 40, 4, 36) } g.fillStyle = '#e9dfc6'; g.beginPath(); g.moveTo(0, 0); g.lineTo(76, 0); g.lineTo(40, 256); g.lineTo(0, 256); g.fill(); g.fillStyle = '#6b4a34'; g.fillRect(0, 0, 16, 256) },
  })
  const p = b.on(-1, 1), y = p[1] + 0.024, z = p[2] - 0.014
  // Crâne cornu en figure de proue
  s.ball(BONE, 0, y + 0.012, z, 0.042, 0.95, 0.85); s.box(BONE, 0, y - 0.044, z - 0.016, 0.044, 0.034, 0.034); for (let i = -2; i <= 2; i++) s.box('#2a2430', i * 0.0088, y - 0.044, z - 0.0335, 0.0014, 0.026, 0.002); s.add(new THREE.ConeGeometry(0.0062, 0.013, 3), '#1a1620', [0, y - 0.008, z - 0.036])
  for (const d of [-1, 1]) { s.add(new THREE.SphereGeometry(0.0145, 20, 14), '#1a1620', [d * 0.0165, y + 0.008, z - 0.03], [0, 0, d * 0.35], [1, 0.8, 0.6]); s.ball(BONE, d * 0.026, y - 0.016, z - 0.016, 0.014); s.tube('#4a4250', [[d * 0.028, y + 0.034, z], [d * 0.078, y + 0.03, z - 0.008], [d * 0.092, y + 0.068, z - 0.014], [d * 0.066, y + 0.1, z - 0.018]], 0.0165, 0.0015, 30, 14); s.add(new THREE.TorusGeometry(0.0165, 0.0035, 8, 22).rotateY(Math.PI / 2), BONE, [d * 0.044, y + 0.033, z - 0.003]) }
  s.tube(GOLD, [[0, y - 0.075, z + 0.05], [0, y - 0.02, z + 0.045], [0, y + 0.004, z + 0.022]], 0.016, 0.014, 14)
  // Balcons dorés et rondins géants, hérités du radeau
  for (const d of [-1, 1]) { for (const [k, o] of [[0.98, 1.1], [0.72, 1.14]]) { const pts = Array.from({ length: 9 }, (_, i) => b.on(-0.9 + i * 0.055, k, d, o)); s.tube(GOLD, pts, 0.0062, 0.0062, 20, 8); pts.forEach(([x, py, pz]) => s.box('#efe6cc', x, py, pz, 0.005, 0.017, 0.005)) } log(s, d * 0.152, 0.062, 0.03, 0.05, 0.42, d * 0.05) }
  // Château arrière bleu nuit
  const cy = b.deckAt(0.7); s.box(NAVY, 0, cy, 0.19, 0.15, 0.062, 0.11); for (const e of [-1, 1]) for (const f of [-1, 1]) s.box(GOLD, e * 0.075, cy, 0.19 + f * 0.055, 0.007, 0.062, 0.007); b.windows(0.076, cy + 0.02, 0.16, 3, 0.03, '#ffd58a', GOLD); s.gable('#3a4766', 0, cy + 0.062, 0.19, 0.172, 0.042, 0.13); s.box(GOLD, 0, cy + 0.1, 0.19, 0.006, 0.007, 0.132); for (const d of [-1, 1]) b.lantern(d * 0.084, cy + 0.05, 0.252, '#8a6a34')
  // Trois mâts couverts de voiles noires
  const name = lettered(K, '#c62f2a', 'BLACK BEARD', undefined, 2.9), skulls = emblem('teach', K)
  for (const [mz, w, n, top] of [[-0.12, 0.23, 4, 0.44], [0.0, 0.26, 4, 0.52], [0.115, 0.22, 3, 0.45]] as const) { const base = b.deckAt(mz / 0.26), gap = (top - 0.15) / (n + 0.9); b.mast(mz, base, top - base + 0.035, '#4a3426', 0.013); for (let i = 0; i < n; i++) { const low = i === n - 1; b.sail({ w: w * (0.8 + i * 0.07), h: gap * (low ? 1.86 : 0.93), y: top - i * gap, z: mz, tex: mz < 0 && low ? skulls : mz < 0 && i === n - 2 ? name : undefined, cloth: K, belly: low ? 0.24 : 0.42, flare: 0.08, yard: '#6b4a30' }) } b.nest(top + 0.018, mz, '#5a4030', 0.019); b.flag(skulls, top + 0.09, mz, 0.72) }
  return b.done()
}

/** Bonney, Bege et les navires peu montrés dans l'œuvre : silhouette libre, sur le thème du capitaine. */
function themed(kind: Emblem, o: { body: string; trim: string; band: string; cloth: string; ink?: string; roof: string; second?: string; tex?: THREE.Texture }, prow: (s: Sculpt, y: number, z: number, b: Ship) => void, extra?: (s: Sculpt, y: number, b: Ship) => void, more?: Partial<HullPlan>) {
  const b = new Ship(), s = b.s, t = o.tex ?? emblem(kind, o.cloth, o.ink)
  b.hull({ len: 0.46, beam: 0.19, low: 0.048, mid: 0.078, bow: 0.055, stern: 0.022, aft: { at: 0.3, up: 0.045 }, fore: { at: -0.55, up: 0.012 }, rake: 0.05, sharp: 2.8, taper: 0.22, rim: o.trim, deck: '#c2925a', back: o.band, wall: o.band, paint(g, w, h) { planks(g, 0, 0, w, h, o.body, 14, 170); band(g, 34, 44, o.band); band(g, 32, 5, o.trim); band(g, 76, 5, o.trim); rivets(g, 56, o.trim, 40, 4) }, ...more })
  const p = b.on(-1, 1); prow(s, p[1], p[2], b)
  b.rail(o.trim, -0.95, -0.5, 11, 0.02); b.rail(o.trim, 0.36, 1, 12, 0.02); b.ports([-0.45, -0.25, -0.05, 0.15], 0.6, 0.0075, o.trim)
  const y = b.deckAt(0.5)
  if (extra) extra(s, y, b)
  else { s.box(o.band, 0, b.deckAt(0.1), 0.077, 0.13, y - b.deckAt(0.1), 0.005); s.box('#3a261a', 0, b.deckAt(0.1), 0.073, 0.03, 0.042, 0.004); s.box('#f1e6cf', 0, y, 0.145, 0.12, 0.05, 0.09); b.windows(0.06, y + 0.018, 0.115, 3, 0.028); s.pagoda(o.roof, 0, y + 0.048, 0.145, 0.165, 0.034, 0.8) }
  b.mast(-0.03, b.deckAt(-0.1), 0.41); b.sail({ w: 0.27, h: 0.21, y: 0.41, z: -0.03, tex: t }); b.nest(0.435, -0.03); b.shrouds(-0.03, 0.42, -0.06, '#2b2320', 0.075); b.flag(t, 0.51, -0.03)
  b.mast(0.13, y, 0.29, undefined, 0.009); b.sail({ w: 0.19, h: 0.13, y: 0.4, z: 0.13, cloth: o.second ?? o.cloth }); b.flag(t, 0.47, 0.13, 0.7)
  return b.done()
}

const YARD: Record<string, [fromChapter: number, build: () => THREE.Group][]> = {
  mugiwara: [[1, barque], [41, merry], [430.5, galley], [431, none], [435, sunny]], // le Merry coule en mer : le navire des charpentiers ramène l'équipage
  heart: [[0, polarTang]], kid: [[0, victoriaPunk]], blackbeard: [[0, raft], [598, saberOfXebec]],
  bonney: [[0, () => themed('bonney', { body: '#d95f92', trim: '#fff0f6', band: '#b03a70', cloth: '#fff0f6', ink: '#7a2450', roof: '#d2457f', second: '#f7b8d2' }, (s, y, z) => {
    s.tube('#fff0f6', [[0, y - 0.03, z + 0.01], [0, y + 0.012, z - 0.022], [0, y + 0.03, z - 0.03]], 0.02, 0.015, 14); s.add(new THREE.TorusGeometry(0.03, 0.0075, 12, 34), '#f3c23f', [0, y + 0.064, z - 0.032]); s.add(new THREE.CylinderGeometry(0.028, 0.017, 0.014, 8), '#8fe6ff', [0, y + 0.112, z - 0.032]); s.add(new THREE.ConeGeometry(0.028, 0.028, 8), '#59c8f0', [0, y + 0.091, z - 0.032], [Math.PI, 0, 0])
  })]],
  firetank: [[0, () => themed('bege', { body: '#6f5a48', trim: '#b8b0a4', band: '#4a3c32', cloth: '#f3ead6', roof: '#7a3a30' }, (s, y, z) => {
    s.add(new THREE.CylinderGeometry(0.021, 0.027, 0.13, 24), '#33302e', [0, y + 0.006, z - 0.01], [Math.PI / 2, 0, 0]); s.add(new THREE.TorusGeometry(0.022, 0.006, 10, 26), '#55504c', [0, y + 0.006, z - 0.074])
  }, (s, _y, b) => { // château fort posé sur la coque, chenilles aux flancs
    const st = '#aca496', y0 = b.deckAt(0.1)
    s.box(st, 0, y0, 0.115, 0.165, 0.115, 0.17); s.box('#3a2a22', 0, y0, 0.028, 0.036, 0.05, 0.004); for (let i = 0; i < 8; i++) for (const d of [-1, 1]) { s.box('#beb6a8', d * 0.079, y0 + 0.115, 0.037 + i * 0.022, 0.01, 0.014, 0.012); s.box('#beb6a8', -0.077 + i * 0.022, y0 + 0.115, 0.115 + d * 0.082, 0.012, 0.014, 0.01) } b.windows(0.083, y0 + 0.06, 0.07, 4, 0.03, '#2a2622', '#8f877a')
    for (const [x, z] of [[-1, 0.032], [1, 0.032], [-1, 0.2], [1, 0.2]]) { s.lathe(st, x * 0.084, y0 - 0.03, z, [[0.026, 0], [0.023, 0.03], [0.022, 0.165], [0.029, 0.175], [0.029, 0.187], [0, 0.187]], 22); s.lathe('#7a3a30', x * 0.084, y0 + 0.157, z, [[0.034, 0], [0.017, 0.028], [0, 0.062]], 22) }
    s.box(st, 0, y0 + 0.115, 0.135, 0.09, 0.05, 0.08); s.pagoda('#7a3a30', 0, y0 + 0.163, 0.135, 0.125, 0.036, 0.9)
    for (const d of [-1, 1]) { s.add(new THREE.CapsuleGeometry(0.036, 0.25, 8, 24), '#3f3b38', [d * 0.108, 0.018, 0.0], [Math.PI / 2, 0, 0], [0.42, 1, 1]); for (let i = 0; i < 6; i++) { s.add(new THREE.CylinderGeometry(0.0185, 0.0185, 0.008, 22), '#8a857c', [d * 0.124, 0.018, -0.118 + i * 0.047], [0, 0, Math.PI / 2]); s.add(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 14), '#4a4642', [d * 0.125, 0.018, -0.118 + i * 0.047], [0, 0, Math.PI / 2]) } for (let i = 0; i < 24; i++) for (const e of [-1, 1]) s.box('#2c2926', d * 0.108, 0.018 + e * 0.036 - 0.003, -0.125 + i * 0.0108, 0.03, 0.006, 0.006) }
  }, { beam: 0.2, bow: 0.03, aft: undefined })]],
  hawkins: [[0, () => themed('hawkins', { body: '#8a7444', trim: '#e0c988', band: '#4a3f2c', cloth: '#efe6c8', roof: '#5a4a34' }, (s, y, z, b) => { // poupée de paille
    const P = '#d9b85a'; s.tube(P, [[0, y - 0.05, z + 0.02], [0, y + 0.01, z - 0.02], [0, y + 0.05, z - 0.024]], 0.018, 0.02, 14); s.puff(P, 0, y + 0.082, z - 0.026, 0.029, 1, 0.2, 0.8); for (const d of [-1, 1]) { b.rope(P, [0, y + 0.04, z - 0.024], [d * 0.07, y + 0.05, z - 0.03], 0.011, 0.009, 10); for (let i = 0; i < 6; i++) b.rope('#eacb74', [d * 0.07, y + 0.05, z - 0.03], [d * 0.092, y + 0.036 + i * 0.006, z - 0.036 + (i % 3) * 0.006], 0.0014); s.ball('#2a2018', d * 0.0105, y + 0.086, z - 0.053, 0.0042) } for (const q of [0.02, 0.058]) s.add(new THREE.TorusGeometry(0.02, 0.0034, 8, 22).rotateX(Math.PI / 2), '#7a2a24', [0, y + q, z - 0.024])
  })]],
  drake: [[0, () => themed('drake', { body: '#33503f', trim: '#c9b26a', band: '#22362b', cloth: '#f1efe4', roof: '#22362b' }, (s, y, z) => { // tête d'allosaure
    const V = '#5a9a66'; s.tube(V, [[0, y - 0.05, z + 0.03], [0, y + 0.02, z - 0.01], [0, y + 0.062, z - 0.03]], 0.036, 0.028, 20, 14); s.add(new THREE.SphereGeometry(0.034, 28, 20), V, [0, y + 0.076, z - 0.06], [0.08, 0, 0], [0.86, 0.72, 1.75]); s.add(new THREE.SphereGeometry(0.03, 26, 18), '#4f8a5a', [0, y + 0.047, z - 0.056], [0.3, 0, 0], [0.8, 0.34, 1.7]); s.add(new THREE.SphereGeometry(0.026, 20, 14), '#8a2f38', [0, y + 0.057, z - 0.058], [0.18, 0, 0], [0.8, 0.3, 1.7])
    for (const d of [-1, 1]) { s.ball('#f7d23f', d * 0.024, y + 0.09, z - 0.056, 0.0065); s.ball('#17151c', d * 0.0285, y + 0.09, z - 0.06, 0.003); s.ball('#2a4a34', d * 0.008, y + 0.084, z - 0.117, 0.003); for (let i = 0; i < 7; i++) s.add(new THREE.ConeGeometry(0.0032, 0.0135, 8), '#fffaf0', [d * (0.011 + i * 0.0022), y + 0.0615, z - 0.108 + i * 0.0105], [Math.PI, 0, 0]) } for (let i = 0; i < 6; i++) s.add(new THREE.ConeGeometry(0.006, 0.016, 6), '#c9b26a', [0, y + 0.099 - i * 0.017, z - 0.02 + i * 0.012], [0.7, 0, 0])
  })]],
  onair: [[0, () => themed('apoo', { body: '#2f8fa5', trim: '#f3c23f', band: '#1f5f72', cloth: '#f4fbfc', roof: '#1f5f72', second: '#8fd3de' }, (s, y, z) => { // pavillon de cuivre
    s.tube('#e8b83a', [[0, y - 0.02, z + 0.02], [0, y + 0.03, z - 0.004], [0, y + 0.04, z - 0.04]], 0.013, 0.016, 18, 14); s.add(new THREE.LatheGeometry([[0.015, 0], [0.018, 0.02], [0.028, 0.038], [0.054, 0.054], [0.058, 0.056], [0.054, 0.0545], [0.024, 0.036], [0.01, 0.01]].map(([r, h]) => new THREE.Vector2(r, h)), 40), '#f3c23f', [0, y + 0.04, z - 0.034], [-Math.PI / 2, 0, 0]); for (const d of [-1, 0, 1]) { s.cyl('#fbf3dc', d * 0.013, y + 0.05, z - 0.006, 0.004, 0.004, 0.018, 10); s.ball('#e0563f', d * 0.013, y + 0.07, z - 0.006, 0.0048) }
  })]],
  fallenmonk: [[0, () => themed('urouge', { body: '#7a4a34', trim: '#e0b84a', band: '#a5402f', cloth: '#f6eeda', roof: '#3f5a6a', second: '#e8c98a' }, (s, y, z) => { // perles de moine autour de la proue
    s.lathe('#e0b84a', 0, y - 0.01, z - 0.006, [[0.02, 0], [0.026, 0.012], [0.014, 0.02], [0.012, 0.036], [0.026, 0.048], [0.02, 0.06], [0.006, 0.075], [0, 0.092]], 26); around(16, (a, i) => s.ball(i % 4 ? '#8a4a2c' : '#e0b84a', Math.cos(a) * 0.045, y + 0.006 + Math.sin(a) * 0.016, z - 0.006 + Math.sin(a) * 0.04, 0.0088))
  }, (s, y) => { let h = y; for (const w of [0.125, 0.092, 0.06]) { s.box('#b5492f', 0, h, 0.15, w, 0.03, w * 0.8); for (const x of [-0.3, 0, 0.3]) s.box('#ffd58a', x * w, h + 0.008, 0.15 - w * 0.4, w * 0.13, 0.014, 0.003); s.pagoda('#3f5a6a', 0, h + 0.028, 0.15, w * 1.5, 0.026, 0.86); h += 0.045 } s.lathe('#e0b84a', 0, h, 0.15, [[0.008, 0], [0.004, 0.012], [0, 0.03]], 12) })]],
}

let model: THREE.Group | undefined
/** Navire de guerre de la Marine, pour les scènes animées. Un seul modèle, dont les copies partagent tout. */
export function battleship(): THREE.Group {
  return (model ??= warship()).clone()
}
function warship() {
  const b = new Ship(), s = b.s, OLIVE = '#8a8a5e', TEAL = '#1f5a6a', NAVY = '#1c3f7c', gull = (g: Pen) => { g.strokeStyle = '#2f8fb0'; g.lineWidth = 26; g.lineCap = 'round'; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(256, 250); g.quadraticCurveTo(256 + d * 60, 70, 256 + d * 205, 190); g.stroke() } g.lineWidth = 16; g.beginPath(); g.moveTo(150, 262); g.lineTo(362, 262); g.stroke() }
  b.hull({ len: 0.54, beam: 0.18, low: 0.05, mid: 0.075, bow: 0.05, stern: 0.05, aft: { at: 0.1, up: 0.025 }, rake: 0.07, sharp: 2.6, taper: 0.18, rim: OLIVE, deck: '#c9a878', back: '#1c3a48', wall: '#6a6a48', paint(g, w, h) { planks(g, 0, 0, w, h, TEAL, 14, 90); band(g, 0, 66, '#243f5a'); band(g, 64, 5, OLIVE); for (let x = 120; x < 980; x += 88) { g.fillStyle = OLIVE; g.fillRect(x, 18, 38, 32); g.fillStyle = '#10202a'; g.fillRect(x + 6, 23, 26, 22); g.fillStyle = OLIVE; g.fillRect(x + 17, 18, 4, 32) } } })
  const turret = (y: number, z: number, k: number, ry = 0) => s.at([0, y, z], ry, k, () => { s.dome('#4d5563', 0, 0, 0, 0.034, 0.75); s.cyl('#3a414d', 0, 0, 0, 0.036, 0.038, 0.008, 26); for (const x of [-0.013, 0, 0.013]) { b.s.add(new THREE.CylinderGeometry(0.0042, 0.005, 0.066, 12), '#5d6675', [x, 0.015, -0.055], [Math.PI / 2 - 0.12, 0, 0]); s.add(new THREE.CylinderGeometry(0.0056, 0.0056, 0.009, 12), '#3a414d', [x, 0.019, -0.088], [Math.PI / 2 - 0.12, 0, 0]) } })
  turret(b.deckAt(-0.75), -0.205, 1); turret(b.deckAt(0.05) + 0.052, -0.02, 0.8)
  s.cyl(TEAL, 0, b.deckAt(0), -0.02, 0.046, 0.05, 0.05, 26); s.cyl(OLIVE, 0, b.deckAt(0) + 0.05, -0.02, 0.05, 0.05, 0.004, 26)
  const y = b.deckAt(0.6); s.box('#e9ebe6', 0, y, 0.165, 0.125, 0.05, 0.1); s.box(OLIVE, 0, y + 0.05, 0.165, 0.14, 0.006, 0.115); b.windows(0.0625, y + 0.016, 0.13, 4, 0.024); s.box('#e9ebe6', 0, y + 0.056, 0.17, 0.08, 0.034, 0.06); s.box('#2f5f94', 0, y + 0.09, 0.17, 0.095, 0.007, 0.075); b.rail(OLIVE, 0.2, 1, 14, 0.016)
  for (const d of [-1, 1]) s.at([b.on(0.55, 0.5, d)[0] + d * 0.013, 0.03, 0.15], (d * Math.PI) / 2, 1, () => { s.add(new THREE.TorusGeometry(0.046, 0.008, 10, 36), OLIVE); s.add(new THREE.TorusGeometry(0.02, 0.005, 8, 24), OLIVE); around(8, (a) => { s.add(new THREE.BoxGeometry(0.05, 0.007, 0.007), '#6f6f4a', [Math.cos(a) * 0.024, Math.sin(a) * 0.024, 0], [0, 0, a]); s.add(new THREE.BoxGeometry(0.02, 0.005, 0.024), '#a3a372', [Math.cos(a) * 0.052, Math.sin(a) * 0.052, 0], [0, 0, a]) }) })
  const both = lettered('#fbfbf7', NAVY, 'MARINE', gull), word = lettered('#fbfbf7', NAVY, 'MARINE', undefined, 2), bird = lettered('#fbfbf7', NAVY, '', (g) => { g.translate(0, 60); gull(g) })
  b.mast(-0.13, b.deckAt(-0.5), 0.27, '#a5673a'); b.sail({ w: 0.2, h: 0.15, y: 0.33, z: -0.13, tex: bird, yard: '#a5673a' }); b.nest(0.345, -0.13, OLIVE, 0.019)
  b.mast(0.0, b.deckAt(0), 0.46, '#a5673a', 0.014); b.sail({ w: 0.26, h: 0.14, y: 0.385, z: 0, tex: word, yard: '#a5673a' }); b.sail({ w: 0.22, h: 0.12, y: 0.52, z: 0, tex: both, yard: '#a5673a' }); b.nest(0.535, 0, OLIVE, 0.021)
  b.mast(0.11, b.deckAt(0.4), 0.38, '#a5673a', 0.011); b.sail({ w: 0.21, h: 0.12, y: 0.35, z: 0.11, cloth: '#fbfbf7', yard: '#a5673a' }); b.sail({ w: 0.18, h: 0.1, y: 0.465, z: 0.11, cloth: '#fbfbf7', yard: '#a5673a' }); b.nest(0.48, 0.11, OLIVE, 0.018)
  b.flag(bird, 0.61, 0); b.flag(bird, 0.41, -0.13, 0.7)
  return b.done()
}

/** Le Rocket Man, premier train des mers de Tom : une gueule de requin, des roues à aubes et aucun frein. */
function rocketMan() {
  const b = new Ship(), s = b.s, K = '#39424f', T = '#222832', R = '#b3392f', G = '#d9a63e'
  const wheel = (x: number, z: number, r: number) => { s.add(new THREE.CylinderGeometry(r, r, 0.008, 24), T, [x, r * 0.8, z], [0, 0, Math.PI / 2]); s.add(new THREE.CylinderGeometry(r * 0.45, r * 0.45, 0.01, 18), G, [x, r * 0.8, z], [0, 0, Math.PI / 2]) }
  // Chaudière couchée et museau de requin
  s.box(T, 0, 0.012, -0.11, 0.066, 0.014, 0.2); s.add(new THREE.CylinderGeometry(0.033, 0.033, 0.13, 32), K, [0, 0.056, -0.14], [Math.PI / 2, 0, 0]); s.add(new THREE.SphereGeometry(0.033, 30, 20), K, [0, 0.056, -0.205], [0, 0, 0], [1, 1, 1.5])
  for (const z of [-0.18, -0.14, -0.1]) s.add(new THREE.TorusGeometry(0.0335, 0.0022, 8, 34), G, [0, 0.056, z])
  s.add(new THREE.SphereGeometry(0.0265, 26, 14, 0, TAU, Math.PI * 0.5, Math.PI * 0.5), '#7c1d22', [0, 0.05, -0.226], [0, 0, 0], [1, 0.62, 1.12])
  for (let i = 0; i < 11; i++) { const a = (-0.5 + i / 10) * 2.3, x = Math.sin(a) * 0.027, z = -0.222 - Math.cos(a) * 0.03; s.add(new THREE.ConeGeometry(0.0042, 0.012, 4), '#fbf7ea', [x, 0.046, z], [Math.PI, 0, 0]); s.add(new THREE.ConeGeometry(0.0036, 0.01, 4), '#fbf7ea', [x * 0.86, 0.034, z + 0.004]) }
  for (const d of [-1, 1]) { s.ball('#fbf7ea', d * 0.022, 0.068, -0.226, 0.0085); s.ball(R, d * 0.0245, 0.068, -0.232, 0.0042); s.add(new THREE.BoxGeometry(0.018, 0.0045, 0.006), T, [d * 0.021, 0.078, -0.23], [0, 0, d * -0.5]) }
  s.add(new THREE.ConeGeometry(0.014, 0.04, 4), K, [0, 0.1, -0.15], [0.5, 0, 0], [0.35, 1, 1.3]) // aileron
  // Cheminée, cabine, roues à aubes
  s.lathe(T, 0, 0.084, -0.185, [[0.009, 0], [0.008, 0.03], [0.015, 0.044], [0.015, 0.05], [0, 0.05]], 20); s.ball(G, 0, 0.09, -0.11, 0.012)
  s.box(R, 0, 0.022, -0.045, 0.072, 0.07, 0.06); s.box(T, 0, 0.092, -0.045, 0.084, 0.007, 0.074); b.windows(0.0362, 0.06, -0.06, 2, 0.03, '#ffd58a', G)
  for (const d of [-1, 1]) { s.add(new THREE.TorusGeometry(0.03, 0.0035, 8, 30), G, [d * 0.045, 0.026, -0.1], [0, Math.PI / 2, 0]); around(8, (a) => s.add(new THREE.BoxGeometry(0.014, 0.058, 0.003), R, [d * 0.045, 0.026, -0.1], [a, 0, 0])); for (const z of [-0.17, -0.045]) wheel(d * 0.036, z, 0.014) }
  // Deux wagons accrochés derrière
  for (const [z, c, roof] of [[0.06, '#c98d4a', '#7a3a2c'], [0.18, '#4f7f9a', '#2b4656']] as const) { s.box(T, 0, 0.012, z, 0.066, 0.01, 0.106); s.box(c, 0, 0.022, z, 0.07, 0.05, 0.102); s.box('#f2e3bf', 0, 0.041, z, 0.0712, 0.004, 0.103); s.add(new THREE.CylinderGeometry(0.039, 0.039, 0.108, 26, 1, false, -Math.PI / 2, Math.PI), roof, [0, 0.07, z], [Math.PI / 2, Math.PI, 0], [1, 1, 0.45]); b.windows(0.0355, 0.048, z - 0.03, 3, 0.03, '#ffe2a0', '#f2e3bf'); for (const d of [-1, 1]) for (const e of [-0.03, 0.03]) wheel(d * 0.036, z + e, 0.013); s.box('#15181d', 0, 0.018, z - 0.06, 0.012, 0.006, 0.02) }
  // Panache de vapeur
  for (const [x, y, z, r] of [[0, 0.15, -0.172, 0.015], [0.008, 0.172, -0.14, 0.021], [-0.006, 0.19, -0.095, 0.027], [0.006, 0.2, -0.04, 0.03], [-0.004, 0.205, 0.02, 0.026]]) s.puff('#f4f6f8', x, y, z, r, 0.8)
  return b.done()
}
/** Navire des charpentiers de Water Seven. Silhouette libre : le manga le montre à peine. */
function galley() { return themed('paille', { body: '#8a5f3a', trim: '#f2e3bf', band: '#2f6f9a', cloth: '#fbf7ea', roof: '#2f6f9a', tex: lettered('#fbf7ea', '#2f6f9a', 'GALLEY-LA', undefined, 1.5) }, (s, y, z) => { s.add(new THREE.TorusGeometry(0.026, 0.007, 12, 30), '#d9a63e', [0, y + 0.02, z - 0.012]) }) }
/** Navire des Kuja, tiré par deux serpents de mer géants, les Yuda. */
function kuja() {
  const skull = (g: Pen) => { g.strokeStyle = '#7a1f4a'; g.lineWidth = 20; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, c = Math.cos(a), d = Math.sin(a); g.beginPath(); g.moveTo(256 + c * 90, 250 + d * 90); g.quadraticCurveTo(256 + c * 150 - d * 46, 250 + d * 150 + c * 46, 256 + c * 190, 250 + d * 190); g.stroke(); dot(g, 256 + c * 194, 250 + d * 194, 17, '#7a1f4a') } dot(g, 256, 240, 96, '#7a1f4a'); dot(g, 256, 236, 82, '#ffffff', 76); g.fillStyle = '#ffffff'; g.fillRect(214, 290, 84, 42); dot(g, 226, 244, 22, '#7a1f4a'); dot(g, 286, 244, 22, '#7a1f4a') }
  return themed('paille', { body: '#a5342f', trim: '#e9c25a', band: '#7a1f4a', cloth: '#fbeef3', roof: '#c23a4a', second: '#f2b5c8', tex: lettered('#fbeef3', '#7a1f4a', '', skull) }, (s, y, z, b) => {
    s.add(new THREE.SphereGeometry(0.03, 24, 16), '#e9c25a', [0, y + 0.02, z - 0.006], [0, 0, 0], [1, 1, 0.6])
    for (const d of [-1, 1]) { // serpents
      const x = d * 0.062, C = '#e9dfae', pts: V3[] = [[x, -0.012, z - 0.03], [x + d * 0.026, 0.012, z - 0.09], [x - d * 0.006, -0.006, z - 0.14], [x + d * 0.01, 0.05, z - 0.19], [x, 0.095, z - 0.215]]
      s.tube(C, pts, 0.016, 0.014, 40, 14); s.add(new THREE.SphereGeometry(0.02, 24, 16), C, [x, 0.102, z - 0.236], [0.2, 0, 0], [0.9, 0.7, 1.5]); s.add(new THREE.SphereGeometry(0.019, 20, 12), '#8a3a4a', [x, 0.109, z - 0.228], [0.2, 0, 0], [0.8, 0.5, 1.2])
      for (const e of [-1, 1]) { s.ball('#f7d23f', x + e * 0.014, 0.109, z - 0.246, 0.0045); s.ball('#17151c', x + e * 0.016, 0.109, z - 0.249, 0.0022) }
      b.rope('#e9c25a', [x * 0.6, y - 0.01, z + 0.02], [x, 0.085, z - 0.212], 0.0018)
    }
  })
}
/** Le Going Luffy-senpai de Bartolomeo : un Merry de fan, avec Luffy en figure de proue. */
function senpai() {
  return themed('paille', { body: '#8a5a38', trim: '#f6e7b8', band: '#3f7a4a', cloth: '#fbf7ea', roof: '#3f7a4a', second: '#ffe27a' }, (s, y, z, b) => {
    const SKIN = '#f0c090', V = '#d93a34', P = '#e9c25a'
    s.tube(V, [[0, y - 0.05, z + 0.02], [0, y + 0.005, z - 0.016], [0, y + 0.034, z - 0.022]], 0.026, 0.024, 18, 16); s.ball(SKIN, 0, y + 0.072, z - 0.026, 0.027)
    for (const d of [-1, 1]) { b.rope(SKIN, [d * 0.02, y + 0.03, z - 0.022], [d * 0.075, y + 0.052, z - 0.05], 0.008, 0.007, 12); s.ball(SKIN, d * 0.08, y + 0.054, z - 0.053, 0.012); s.ball('#ffffff', d * 0.0095, y + 0.077, z - 0.049, 0.0062); s.ball('#17151c', d * 0.0095, y + 0.077, z - 0.0545, 0.0026) }
    s.add(new THREE.TorusGeometry(0.0125, 0.003, 8, 20, Math.PI), '#ffffff', [0, y + 0.068, z - 0.05], [0, 0, Math.PI]); s.puff('#1c1a20', 0, y + 0.088, z - 0.018, 0.027, 0.7)
    s.cyl(P, 0, y + 0.095, z - 0.024, 0.045, 0.045, 0.004, 32); s.dome(P, 0, y + 0.097, z - 0.024, 0.026, 0.9); s.cyl('#c62f2a', 0, y + 0.098, z - 0.024, 0.0268, 0.0268, 0.008, 30)
  })
}
/** Personne à bord de rien : Luffy projeté dans les airs, ou l'équipage entre deux navires. */
function none() { return new THREE.Group() }

/** Navires d'emprunt, quand un capitaine voyage sans le sien. */
YARD.seul = [[0, barque]]; YARD.marine = [[0, battleship]]; YARD.train = [[0, rocketMan]]; YARD.kuja = [[0, kuja]]; YARD.senpai = [[0, senpai]]; YARD.none = [[0, none]]

/** Tous les navires d'un équipage ; `at(chapitre)` montre celui de l'époque, ou celui d'emprunt `as`. */
export function createFleet(id: string) {
  const group = new THREE.Group()
  const built = new Map<string, THREE.Group>() // un navire n'est construit que le jour où il sert
  let shown = ''
  return { group, at(ch: number, as = id) {
    const i = Math.max(0, YARD[as].findLastIndex(([from]) => from <= ch)), key = as + i
    if (key === shown) return
    if (!built.has(key)) { const g = YARD[as][i][1](); built.set(key, g); group.add(g) }
    built.forEach((g, k) => { g.visible = k === key })
    shown = key
  } }
}
