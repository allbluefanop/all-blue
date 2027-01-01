import * as THREE from 'three'
import { NOISE_GLSL, noiseMap } from './materials.ts'
import { PHONE } from './memory.ts'

type V3 = [number, number, number]
export interface Plume {
  n: number
  /** Point de départ de la particule `i`, en rayons d'île. */
  from(i: number, rand: () => number): V3
  /** Déplacement pendant la vie de la particule ; `spread` l'écarte au hasard. */
  move: V3
  spread?: number
  /** Durée de vie en secondes. */
  life: number
  /** Taille au départ et à la fin, en rayons d'île. */
  size: [number, number]
  color: [string, string]
  alpha?: number
  /** Lumière qui s'ajoute (flammes, magie) plutôt que matière (fumée, neige). */
  glow?: boolean
  /** Rebond en cloche : retombe comme un jet d'eau. */
  fall?: number
  /** Forme : bouffée floue, pastille nette, ou bulle. */
  shape?: 'puff' | 'dot' | 'bubble'
  /** Par à-coups : la particule ne vit que pendant cette part du cycle. */
  burst?: number
}

const SHAPES = { puff: 0, dot: 1, bubble: 2 }

/** Particules calculées par la carte graphique : aucun coût par image pour le processeur. */
export function plume(o: Plume, rand: () => number, clock: { value: number }): THREE.Points {
  const pos: number[] = [], seed: number[] = []
  for (let i = 0; i < o.n; i++) { pos.push(...o.from(i, rand)); seed.push(rand(), rand(), rand(), rand()) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 4))
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: o.glow ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      ...noiseMap, uTime: clock, uMove: { value: new THREE.Vector3(...o.move) }, uSpread: { value: o.spread ?? 0.05 }, uLife: { value: o.life }, uFall: { value: o.fall ?? 0 }, uBurst: { value: o.burst ?? 1 },
      uSize: { value: new THREE.Vector2(...o.size) }, uA: { value: new THREE.Color(o.color[0]) }, uB: { value: new THREE.Color(o.color[1]) }, uAlpha: { value: o.alpha ?? 0.8 }, uShape: { value: SHAPES[o.shape ?? 'puff'] },
    },
    vertexShader: /* glsl */ `
attribute vec4 aSeed; uniform float uTime,uSpread,uLife,uFall,uBurst; uniform vec3 uMove; uniform vec2 uSize; varying float vT, vS;
void main(){
  float t=fract(uTime/uLife*(.8+.4*aSeed.y)+aSeed.x)/uBurst; vT=t; vS=aSeed.w;
  vec3 p=position+uMove*t+(aSeed.yzw*2.-1.)*uSpread*t; p.y-=uFall*t*t;
  p.xz+=vec2(sin(uTime*.7+aSeed.x*20.),cos(uTime*.6+aSeed.z*20.))*uSpread*.18*t;
  vec4 q=modelViewMatrix*vec4(p,1.); float k=length(modelMatrix[0].xyz);
  gl_Position=projectionMatrix*q; gl_PointSize=t>1.?0.:mix(uSize.x,uSize.y,t)*(.7+.6*aSeed.z)*k*projectionMatrix[1][1]*HEIGHT/-q.z*.5;
}`.replace('HEIGHT', 'float(VIEW_H)'),
    defines: { VIEW_H: Math.round(innerHeight * (PHONE ? 1.2 : Math.min(devicePixelRatio, 2))) },
    fragmentShader: /* glsl */ `
uniform vec3 uA,uB; uniform float uAlpha,uTime; uniform int uShape; varying float vT, vS; ${NOISE_GLSL}
void main(){
  vec2 c=gl_PointCoord*2.-1.; float r=length(c); if(r>1.||vT>1.) discard; float a;
  if(uShape==0) a=smoothstep(1.,.15,r+(n3(vec3(c*2.6+vS*30.,vT*3.))-.5)*.9);
  else if(uShape==1) a=smoothstep(1.,.7,r);
  else a=smoothstep(.72,.95,r)*smoothstep(1.,.95,r)*.9+.10+smoothstep(.28,.1,length(c-vec2(-.35,-.4)))*.9;
  a*=smoothstep(0.,.12,vT)*smoothstep(1.,.55,vT)*uAlpha; vec3 col=mix(uA,uB,smoothstep(.05,.8,vT));
  gl_FragColor=vec4(col,a);
  #include <colorspace_fragment>
}`,
  })
  const p = new THREE.Points(g, m)
  p.frustumCulled = false
  p.renderOrder = 4
  return p
}

/** Flammes et colonne de fumée. */
export const fire = (at: V3, w: number, h: number, n = 40): Plume[] => {
  const from = (_: number, r: () => number): V3 => { const a = r() * 6.3, q = Math.sqrt(r()) * w; return [at[0] + Math.cos(a) * q, at[1], at[2] + Math.sin(a) * q] }
  return [
    { n: Math.round(n * 0.5), from, move: [w * 0.8, h * 2.6, w * 0.4], spread: w * 1.6, life: 4.5, size: [w * 0.9, w * 3.2], color: ['#4a3a38', '#16141a'], alpha: 0.5 },
    { n, from, move: [0, h, 0], spread: w * 0.5, life: 1.1, size: [w * 1.3, w * 0.25], color: ['#ffc24a', '#ff3a0a'], alpha: 0.85, glow: true },
    { n: Math.round(n * 0.3), from, move: [w, h * 2, 0], spread: w * 1.6, life: 1.8, size: [w * 0.09, w * 0.05], color: ['#fff0a0', '#ff6a1a'], alpha: 1, glow: true, shape: 'dot' },
  ]
}
