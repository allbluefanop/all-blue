import * as THREE from 'three'
import { rng } from './math.ts'
import { PHONE } from './memory.ts'

/** Texture de sol vide, en attendant (ou faute de) celle de l'île. */
const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1)
blank.needsUpdate = true

/**
 * Sur téléphone, le hasard est lu dans une petite image au lieu d'être calculé huit fois par appel : la mer et le sol coûtent bien moins.
 * Chaque effet qui contient `NOISE_GLSL` doit donc recevoir `noiseMap` dans ses `uniforms`.
 */
export const noiseMap: { uNoise?: { value: THREE.Texture } } = {}
if (PHONE) {
  const N = 256, d = new Uint8Array(N * N * 2), r = rng('bruit')
  for (let i = 0; i < N * N; i++) d[i * 2 + 1] = r() * 256
  // Le rouge est le vert décalé : une seule lecture donne deux étages du volume
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) d[(y * N + x) * 2] = d[(((y + 239) % N) * N + ((x + 37) % N)) * 2 + 1]
  const t = new THREE.DataTexture(d, N, N, THREE.RGFormat)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true
  noiseMap.uNoise = { value: t }
}
const N3 = PHONE ? `uniform sampler2D uNoise;
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); vec2 v=textureLod(uNoise,(i.xy+vec2(37.,239.)*i.z+f.xy+.5)/256.,0.).yx; return mix(v.x,v.y,f.z); }` : `
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }`
export const NOISE_GLSL = /* glsl */ `${N3}
float fbm(vec3 p){ return n3(p)*.52+n3(p*2.1+7.)*.28+n3(p*4.3+3.)*.2; }`

export interface Look {
  shore: string; low: string; high: string; rock: string; peak: string
  /** Hauteur (en rayons d'île) où commence la teinte des sommets ; très grand = jamais. */
  peakAt: number
  beach: number
}

/**
 * Sol des îles. Le maillage donne la forme ; le détail (sable, herbe, strates des falaises,
 * micro-relief) est calculé au pixel, donc il reste net de près.
 */
export function terrainMaterial(look: Look, grain = 1): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.93, metalness: 0 })
  const u = {
    uShore: { value: new THREE.Color(look.shore) }, uLow: { value: new THREE.Color(look.low) },
    uHigh: { value: new THREE.Color(look.high) }, uRock: { value: new THREE.Color(look.rock) },
    uPeak: { value: new THREE.Color(look.peak) }, uPeakAt: { value: look.peakAt },
    uBeach: { value: look.beach }, uGrain: { value: grain }, uDecal: { value: blank as THREE.Texture },
  }
  m.userData.decal = u.uDecal
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, noiseMap)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aPaint; attribute vec3 aHS; varying vec4 vPaint; varying vec3 vL; varying vec3 vHS;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaint=aPaint; vL=position; vHS=aHS;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec3 uShore,uLow,uHigh,uRock,uPeak; uniform float uPeakAt,uBeach,uGrain; varying vec4 vPaint; varying vec3 vL; varying vec3 vHS; uniform sampler2D uDecal; uniform mat3 normalMatrix; vec3 gQ; float gRock, gFine; ${NOISE_GLSL}
float relief(vec3 q){ return mix(n3(q*26.)*.45+n3(q*57.)*.28+n3(q*118.)*.12, n3(vec3(q.x*30.,q.y*8.,q.z*30.))*.7+n3(q*48.)*.3, gRock); }`)
      .replace('#include <color_fragment>', `
  vec3 q=vL*uGrain; float a=fbm(q*7.), b=fbm(q*26.+9.), c=n3(q*90.); float slope=vHS.y, ht=vHS.x;
  float fine=1.-smoothstep(.2,.9,length(fwidth(q))*220.); float e=mix(.5,n3(q*230.),fine);
  vec3 col=mix(uLow,uHigh,smoothstep(.36,.64,a+ht*.5));
  float wide=fbm(q*2.3+4.); col=mix(col,col*vec3(1.17,1.08,.76),smoothstep(.5,.72,wide)*.65); col=mix(col,col*vec3(.70,.86,.80),smoothstep(.5,.28,wide)*.75);
  col*=.82+.30*b+.16*(e-.5); col=mix(col,col*.66,smoothstep(.55,.78,b)*smoothstep(.4,.6,a)*.5);
  // Falaises : bancs horizontaux, fissures verticales, arêtes claires
  float layer=ht*uGrain*34.+a*2.2+b*1.1, band=fract(layer), soft=1.-smoothstep(.10,.45,fwidth(layer)), crack=n3(vec3(q.x*40.,q.y*7.,q.z*40.));
  vec3 rock=uRock*(.70+.30*b)*mix(vec3(1.),vec3(1.09,1.0,.90),smoothstep(-.4,.4,sin(layer*2.1))*soft);
  rock*=1.-.12*smoothstep(.4,.85,band)*(1.-smoothstep(.85,1.,band))*soft-.38*smoothstep(.55,.85,crack)*smoothstep(.25,.6,slope); rock=mix(rock,rock*1.22,smoothstep(.56,.7,n3(q*vec3(17.,30.,17.)))*.7); rock*=.95+.14*e;
  float rk=smoothstep(.24,.40,slope+(b-.5)*.26); col=mix(col,rock,rk);
  float pk=smoothstep(uPeakAt-.03,uPeakAt+.05,ht+(b-.5)*.10)*(1.-smoothstep(.42,.75,slope)*.8); col=mix(col,uPeak*(.90+.16*b),pk);
  float ledge=step(uPeakAt,.25)*smoothstep(.53,.62,fbm(vec3(q.x*7.,q.y*20.,q.z*7.)))*rk*step(.03,ht); col=mix(col,uPeak*(.88+.14*b),ledge*.92); // neige accrochée aux parois
  float sand=1.-smoothstep(uBeach*.6,uBeach,ht+(b-.5)*uBeach*.7); col=mix(col,uShore*(.90+.10*c+.10*e),sand*(1.-rk*.7));
  col=mix(col,col*vec3(.60,.62,.60),1.-smoothstep(.0,.010,ht+(b-.5)*.004));
  col=mix(col,vPaint.rgb*(.84+.22*b+.10*e),vPaint.a);
  vec4 deco=texture2D(uDecal,vL.xz/2.2+.5); col=col*(1.-deco.a)+deco.rgb*(.90+.16*b);
  col*=mix(vec3(1.),vec3(.40,.47,.60),clamp(vHS.z,0.,1.));
  diffuseColor.rgb=col; gQ=q; gRock=rk; gFine=1.-smoothstep(.25,1.1,length(fwidth(q))*60.);`)
      .replace('#include <normal_fragment_maps>', `
  if(gFine>.01){ // relief lissé : pente mesurée dans l'espace, pas entre pixels voisins (sinon le sol paraît quadrillé)
    const float d=.0022; float o=relief(gQ); vec3 g=vec3(relief(gQ+vec3(d,0.,0.)),relief(gQ+vec3(0.,d,0.)),relief(gQ+vec3(0.,0.,d)))-o;
    g=normalMatrix*g/length(normalMatrix[0])*(.0075/d); normal=normalize(normal-(g-normal*dot(g,normal))*gFine); }`)
  }
  m.customProgramCacheKey = () => 'terrain'
  return m
}

/** Bâtiments, arbres, bateaux : couleur portée par la géométrie. */
export const paintMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 })
export const glassMaterial = new THREE.MeshPhysicalMaterial({ color: '#a9ecff', transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0, clearcoat: 1, depthWrite: false })
/** Bulle de savon : presque invisible de face, irisée sur le bord. */
export const bubbleMaterial = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: 'varying vec3 vN, vV; void main(){ vec4 q=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-q.xyz); gl_Position=projectionMatrix*q; }',
  fragmentShader: `varying vec3 vN, vV; void main(){ float f=1.-max(dot(normalize(vN),normalize(vV)),0.), r=pow(f,2.4);
  vec3 col=mix(vec3(.55,.95,1.),.6+.4*cos(6.28*(f*1.4+vec3(0.,.33,.67))),.45); float hi=pow(max(dot(normalize(vN),normalize(vec3(-.45,.75,.5))),0.),60.);
  gl_FragColor=vec4(mix(col,vec3(1.),hi),.05+r*.75+hi*.8);
  #include <colorspace_fragment>
}`,
})
export const cloudMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#9fc4e8', emissiveIntensity: 0.28 })

export const waterClock = { value: 0 }
/** Nuit, de 0 à 1. */
export const nightFall = { value: 0 }
/** Ouverture de la mer au-dessus de l'Île des Hommes-Poissons, de 0 à 1. */
export const seaOpen = { value: 0 }
/** Hauts-fonds et écume qui suivent la forme de la côte. `aD` : 0 sur le rivage, 1 au large. */
export const shallowMaterial = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { ...noiseMap, uTime: waterClock, uTint: { value: new THREE.Color('#1ec3bf') } },
  vertexShader: 'attribute float aD; varying float vD; varying vec3 vP; void main(){ vD=aD; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: /* glsl */ `
uniform float uTime; uniform vec3 uTint; varying float vD; varying vec3 vP; ${NOISE_GLSL}
void main(){
  float n=fbm(vP*6.+uTime*.04), f=n3(vP*42.+vec3(uTime*.25,0.,uTime*.18));
  float d=clamp(vD+(n-.5)*.22*step(0.,vD),0.,1.);
  float w=fract(d*2.4+uTime*.06); float line=smoothstep(.86,.95,w)*(1.-smoothstep(.95,1.,w))*(1.-smoothstep(.12,.5,d));
  float foam=max((1.-smoothstep(.02,.10,vD+(f-.5)*.10))*smoothstep(-.16,-.03,vD),line*.6*smoothstep(.3,.6,f+.15));
  float reef=smoothstep(.56,.70,fbm(vP*11.+20.))*(1.-smoothstep(.25,.7,d))*.35; // hauts-fonds rocheux vus par transparence
  float net=1.-abs(n3(vP*30.+vec3(uTime*.22,0.,uTime*.1))-n3(vP*30.+vec3(4.-uTime*.18,9.,uTime*.14)))*3.2; net=pow(clamp(net,0.,1.),5.);
  vec3 col=mix(uTint*1.35,uTint*.62,smoothstep(0.,.8,d)); col+=vec3(.20,.24,.20)*net*(1.-smoothstep(.05,.65,d)); col=mix(col,col*vec3(.45,.62,.66),reef); col=mix(col,vec3(1.),foam);
  gl_FragColor=vec4(col,max(pow(1.-d,1.4)*.82,foam*.92)*(1.-smoothstep(.8,1.,vD)));
  #include <colorspace_fragment>
}`,
})
