import * as THREE from 'three'
import { NOISE_GLSL, noiseMap, paintMaterial, nightFall, waterClock } from './materials.ts'
import { DEG, R, clamp, lerp, smooth, toVec } from './math.ts'
import { Sculpt } from './sculpt.ts'

/**
 * Reverse Mountain. Quatre canaux partent des quatre Blues, au-delà des Calm Belts, montent dans
 * Red Line jusqu'au sommet, puis un seul redescend vers Grand Line (côté Paradise).
 */
const SUMMIT = 0.95, MOUTH = 17, HALF = 0.45, TURN = 0.6
/** Longitude (absolue) de l'axe d'un canal à la latitude absolue `a`. */
const axis = (a: number) => 1.2 * smooth(0, 0.42, a / MOUTH) + 2.3 * smooth(0.74, 1.03, a / MOUTH)
const climb = (a: number) => SUMMIT * Math.pow(clamp(1 - a / MOUTH, 0, 1), 1.2)
const descent = (lon: number) => SUMMIT * (1 - smooth(0.2, 2.75, lon))

/** Creuse les canaux dans le relief `h` de Red Line. `cliff` vaut 0 au bord de la mer, 1 à l'intérieur. */
export function carve(lon: number, lat: number, h: number, cliff: number): number {
  const a = Math.abs(lat), x = Math.abs(lon)
  if (a > MOUTH + 2) return h
  h += cliff * 0.6 * Math.pow(clamp(1 - a / (MOUTH + 1), 0, 1), 1.05)
  const slope = (axis(a + 0.05) - axis(a)) / 0.05
  const beds: [number, number][] = [[Math.abs(x - axis(a)) / Math.hypot(1, slope), climb(a)]]
  if (lon > 0) beds.push([a, descent(lon)])
  // La vallée s'évase : on voit l'eau d'en haut au lieu d'une fente
  if (lon > -0.2) h = Math.min(h, descent(Math.max(lon, 0)) + 0.15 + Math.max(0, a - HALF) * 0.2)
  for (const [d, bed] of beds) h = Math.max(h, (bed + 0.13) * cliff * (1 - smooth(HALF + 0.4, HALF + 1.05, d)))
  for (const [d, bed] of beds) h = lerp(h, Math.min(h, bed - 0.035), 1 - smooth(HALF, HALF + 0.3, d))
  return h
}

export type Blue = 'East Blue' | 'North Blue' | 'South Blue' | 'West Blue'
const QUARTER: Record<Blue, [number, number]> = { 'East Blue': [1, 1], 'North Blue': [-1, 1], 'South Blue': [1, -1], 'West Blue': [-1, -1] }
export interface GeoPoint { lon: number; lat: number; alt: number }

/** De la mer jusqu'au sommet, en suivant le canal du Blue donné. */
export function ascentPath(sea: Blue): GeoPoint[] {
  const [e, n] = QUARTER[sea], out: GeoPoint[] = [{ lon: e * 5.6, lat: n * 18.6, alt: 0.012 }, { lon: e * 4.4, lat: n * 17.8, alt: 0.012 }]
  for (let i = 0; i <= 60; i++) { const a = lerp(MOUTH, TURN, i / 60); out.push({ lon: e * axis(a), lat: n * a, alt: water(e * axis(a), n * a).alt + 0.02 }) }
  // Virage arrondi au sommet, vers la descente
  for (let i = 1; i <= 8; i++) { const k = i / 8, lon = e * axis(TURN) * (1 - k) ** 2 + TURN * k * k, lat = n * TURN * (1 - k) ** 2; out.push({ lon, lat, alt: water(lon, lat).alt + 0.02 }) }
  return out
}
export function descentPath(): GeoPoint[] {
  return [...Array.from({ length: 41 }, (_, i) => { const lon = lerp(TURN, 3.1, i / 40); return { lon, lat: 0, alt: descent(lon) + DEPTH + 0.02 } }), { lon: 3.8, lat: -0.2, alt: 0.012 }]
}

/** Point du sommet où la montée tourne vers la descente : les navires s'y arrêtent, posés sur l'eau. */
export const summitPoint = (): GeoPoint => ({ lon: TURN, lat: 0, alt: water(TURN, 0).alt + 0.02 })

/** Hauteur de l'eau au-dessus du lit. */
const DEPTH = 0.02
/**
 * Toute l'eau de la montagne est une seule surface : chaque point prend la hauteur des canaux voisins,
 * pondérée par leur distance. Les courants se rejoignent donc au sommet sans bord ni superposition.
 */
function water(lon: number, lat: number) {
  const a = Math.abs(lat), x = Math.abs(lon), slope = (axis(a + 0.05) - axis(a)) / 0.05
  const up = (x - axis(a)) / Math.hypot(1, slope), down = lon > 0 ? a : Math.hypot(a, lon)
  const wu = 1 / (up * up + 0.02) ** 2, wd = 1 / (down * down + 0.02) ** 2, k = wd / (wu + wd)
  return {
    alt: lerp(climb(a), descent(Math.max(0, lon)), k) + DEPTH, edge: Math.min(Math.abs(up), down),
    /** Position en travers, distance dans le sens du courant : [montée, descente], et part de la descente. */
    flow: [up / HALF, -a, lat / HALF, lon, k],
    open: (1 - smooth(16.2, 17.4, a)) * (1 - smooth(2.75, 3.25, lon)),
  }
}

const riverMaterial = new THREE.ShaderMaterial({
  transparent: true, uniforms: { ...noiseMap, uTime: waterClock, uNight: nightFall },
  vertexShader: 'attribute vec4 aFlow; attribute vec3 aMix; varying vec4 vFlow; varying vec3 vMix, vP; void main(){ vFlow=aFlow; vMix=aMix; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: /* glsl */ `
uniform float uTime, uNight; varying vec4 vFlow; varying vec3 vMix, vP; ${NOISE_GLSL}
// x : en travers du canal, y : dans le sens du courant. Écume en longues traînées
vec2 stream(vec2 p, float seed){
  float y=p.y*1.5-uTime*1.35; vec3 w=vP*2.2;
  float a=fbm(vec3(p.x*2.2+w.x*.35,y,seed)), b=n3(vec3(p.x*8.+w.y*.4,y*1.5,seed+4.));
  float chev=smoothstep(.66,.94,sin((y+abs(p.x)*.8)*2.6)*.5+.5)*.35;
  return vec2(a, smoothstep(.56,.82,a*.7+b*.3+chev*.2)+smoothstep(.8,1.2,abs(p.x)+(b-.5)*.7)*.8);
}
void main(){
  float k=smoothstep(.25,.75,vMix.x), top=vMix.y;
  vec2 s=mix(stream(vFlow.xy,1.),stream(vFlow.zw,7.),k);
  // Au sommet, les quatre courants se heurtent : remous sans direction
  float boil=fbm(vec3(vP.xy*9.,uTime*.55)), foam=mix(s.y,smoothstep(.42,.72,boil)*.9,top);
  vec3 col=mix(vec3(.01,.27,.60),vec3(.05,.56,.86),mix(s.x,boil,top)); col=mix(col,vec3(.93,.99,1.),clamp(foam,0.,1.)*.85);
  col*=mix(vec3(1.),vec3(.16,.22,.42),uNight); gl_FragColor=vec4(col,vMix.z);
  #include <colorspace_fragment>
}`,
})

function river(): THREE.Mesh {
  const STEP = 0.055, W = Math.round(4.6 / STEP), L = Math.round(17.6 / STEP), cols = W * 2 + 1, rows = L * 2 + 1
  const pos: number[] = [], flow: number[] = [], mix: number[] = [], idx: number[] = [], id = new Int32Array(cols * rows).fill(-1), v = new THREE.Vector3()
  const vertex = (i: number, j: number) => {
    const n = j * cols + i
    if (id[n] < 0) {
      const lon = (i - W) * STEP, lat = (j - L) * STEP, w = water(lon, lat)
      id[n] = pos.length / 3
      toVec(lon, lat, w.alt, v); pos.push(v.x, v.y, v.z)
      flow.push(w.flow[0], w.flow[1], w.flow[2], w.flow[3]); mix.push(w.flow[4], 1 - smooth(0.25, 1.1, Math.hypot(lon, lat)), w.open)
    }
    return id[n]
  }
  // La nappe dépasse un peu sous la roche : c'est la berge du relief qui dessine le bord
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
    const w = water((i + 0.5 - W) * STEP, (j + 0.5 - L) * STEP)
    if (w.edge > HALF + 0.24 || !w.open) continue
    const a = vertex(i, j), b = vertex(i + 1, j), c = vertex(i, j + 1), d = vertex(i + 1, j + 1)
    idx.push(a, b, c, b, d, c)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aFlow', new THREE.Float32BufferAttribute(flow, 4)); g.setAttribute('aMix', new THREE.Float32BufferAttribute(mix, 3)); g.setIndex(idx)
  const m = new THREE.Mesh(g, riverMaterial)
  m.renderOrder = 1
  return m
}

/** L'eau des canaux et les portes de pierre à l'entrée de chacun. */
export function createCanals(): THREE.Group {
  const g = new THREE.Group(), half = HALF * DEG * R * 1.12
  for (const [e, n] of Object.values(QUARTER)) {
    const a = 16.1, s = new Sculpt(), w = half + 0.025
    for (const x of [-w, w]) { s.lathe('#d9c7a6', x, -0.12, 0, [[0.034, 0], [0.024, 0.05], [0.021, 0.36], [0.03, 0.38], [0.03, 0.4], [0, 0.4]], 14); s.cyl('#b8402f', x, 0.12, 0, 0.0235, 0.0245, 0.05, 14) }
    s.box('#c8402f', 0, 0.225, 0, w * 2.5, 0.026, 0.04); s.box('#e8d8b8', 0, 0.255, 0, w * 2.8, 0.018, 0.05); s.box('#c8402f', 0, 0.17, 0, w * 2.1, 0.014, 0.026); s.box('#23202a', 0, 0.183, 0, 0.055, 0.044, 0.034)
    const gate = new THREE.Mesh(s.geometry(), paintMaterial), o = toVec(e * axis(a), n * a, 0.03), f = toVec(e * axis(a - 0.4), n * (a - 0.4), 0.03)
    gate.position.copy(o); gate.up.copy(o).normalize(); gate.lookAt(f); gate.castShadow = gate.receiveShadow = true
    g.add(gate)
  }
  g.add(river())
  return g
}
