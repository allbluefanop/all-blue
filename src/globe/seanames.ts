import * as THREE from 'three'
import { t } from '../i18n/index.ts'
import { DEG, clamp, smooth, toVec } from './math.ts'

/** Nom peint sur l'eau : centre, hauteur des lettres et largeur en degrés. Chaque mer porte son nom une seule fois, en plein milieu. */
type Spot = [name: string, lon: number, lat: number, height: number, width: number]
const BIG: Spot[] = [['East Blue', 95, 46, 6.5, 40], ['North Blue', -90, 42, 8, 60], ['South Blue', 90, -42, 8, 60], ['West Blue', -90, -42, 8, 58]]
const SMALL: Spot[] = [
  ['Paradise', 90, 8, 1.7, 12], ['Nouveau Monde', -90, 8, 1.7, 18], ['Grand Line', 90, -8, 1.7, 14], ['Grand Line', -90, -8, 1.7, 14],
  ...[90, -90].flatMap((lon): Spot[] => [['Calm Belt', lon, 13.6, 1.7, 15], ['Calm Belt', lon, -13.6, 1.7, 15]]),
]

function lettering(text: string, ratio: number, color: string) {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, h = 128
  c.height = h; c.width = Math.min(2048, Math.round(h * ratio))
  let px = 92
  const up = text.toUpperCase(), draw = () => {
    g.font = `400 ${px}px 'Dela Gothic One', 'Archivo Variable', sans-serif`
    return [...up].map((x) => g.measureText(x).width)
  }
  let w = draw(), sum = w.reduce((a, b) => a + b, 0)
  while (sum > c.width * 0.86) { px -= 4; w = draw(); sum = w.reduce((a, b) => a + b, 0) }
  const gap = Math.min((c.width * 0.94 - sum) / Math.max(1, w.length - 1), px * 0.8)
  let x = (c.width - sum - gap * (w.length - 1)) / 2
  g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = px * 0.13; g.strokeStyle = 'rgba(5,24,66,.62)'; g.fillStyle = color
  for (const [i, l] of [...up].entries()) { g.strokeText(l, x, h / 2 + 4); g.fillText(l, x, h / 2 + 4); x += w[i] + gap }
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  return map
}

/** Bande de globe qui porte le texte, couchée le long d'un parallèle ou debout sur Red Line. */
function strip(lon: number, lat: number, height: number, width: number, alt: number, upright: boolean) {
  const n = 28, pos: number[] = [], uv: number[] = [], idx: number[] = [], wide = upright ? width : width / Math.cos(lat * DEG)
  for (let i = 0; i <= n; i++) for (const v of [0, 1]) {
    const a = (i / n - 0.5) * wide, b = (v - 0.5) * height
    pos.push(...(upright ? toVec(lon - b / Math.cos((lat + a) * DEG), lat + a, alt) : toVec(lon + a, lat + b, alt)).toArray()); uv.push(i / n, v)
    if (i < n && !v) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx)
  return g
}

/** Les noms des mers font partie du globe : ils tournent avec lui et les îles passent devant. */
export function createSeaNames() {
  const group = new THREE.Group(), big: THREE.Material[] = [], small: THREE.Material[] = []
  const add = (spots: Spot[], into: THREE.Material[], color: string, alt: number, upright = false) => {
    const mats = new Map<string, THREE.MeshBasicMaterial>()
    for (const [name, lon, lat, h, w] of spots) {
      const key = name + h
      const mat = mats.get(key) ?? new THREE.MeshBasicMaterial({ map: lettering(t(name), w / h, color), transparent: true, depthWrite: false, depthTest: !upright, fog: false, toneMapped: false })
      // Au bord du globe, le nom s'efface au lieu de se tasser ou de flotter dans le vide
      mat.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFace;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvec3 wp=(modelMatrix*vec4(position,1.)).xyz; vFace=dot(normalize(wp),normalize(cameraPosition-wp));')
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFace;').replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\ndiffuseColor.a*=smoothstep(.3,.6,vFace);')
      }
      if (!mats.has(key)) { mats.set(key, mat); into.push(mat) }
      const m = new THREE.Mesh(strip(lon, lat, h, w, alt, upright), mat)
      m.renderOrder = upright ? 4 : 1
      group.add(m)
    }
  }
  void document.fonts.load("400 90px 'Dela Gothic One'").catch(() => {}).then(() => {
    add(BIG, big, '#ffffff', 0.035)
    add(SMALL, small, '#eafcff', 0.035)
    add([['Red Line', 0, 34, 4, 30], ['Red Line', 0, -34, 4, 30], ['Red Line', 180, 36, 4, 30], ['Red Line', 180, -36, 4, 30]], big, '#fff1d8', 0.9, true)
  })
  return {
    group,
    /** Les grands noms s'effacent quand on descend vers une île. */
    update(alt: number) {
      const far = clamp(smooth(4.5, 8, alt) * 0.8, 0, 1), near = clamp(smooth(2.4, 4.5, alt) * (1 - smooth(15, 22, alt)) * 0.72, 0, 1)
      for (const m of big) { m.opacity = far; m.visible = far > 0.01 }
      for (const m of small) { m.opacity = near; m.visible = near > 0.01 }
    },
  }
}
