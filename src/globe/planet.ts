import * as THREE from 'three'
import { R } from './math.ts'
import { PHONE } from './memory.ts'
import { NOISE_GLSL as NOISE, noiseMap, waterClock } from './materials.ts'

const VERT = /* glsl */ `
varying vec3 vP; varying vec3 vN; varying vec3 vV;
void main(){ vP=normalize(position); vec4 w=modelMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*normal);
  vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`

export interface Planet {
  group: THREE.Group
  /** Ouvre la mer au-dessus d'un lieu sous-marin (rayon en degrés, 0 = fermée). */
  open(at: THREE.Vector3, radius: number): void
  /** `night` : 0 en plein jour, 1 en pleine nuit. */
  update(time: number, light: THREE.Vector3, altitude: number, night: number): void
}

export function createPlanet(): Planet {
  const group = new THREE.Group()
  const shared = { ...noiseMap, uTime: { value: 0 }, uLight: { value: new THREE.Vector3(0, 0, 1) }, uAlt: { value: 20 }, uNight: { value: 0 }, uHole: { value: new THREE.Vector4(0, 0, 1, 0) } }

  const ocean = new THREE.Mesh(
    new THREE.SphereGeometry(R, PHONE ? 144 : 256, PHONE ? 90 : 160),
    new THREE.ShaderMaterial({
      uniforms: shared, vertexShader: VERT,
      fragmentShader: /* glsl */ `
uniform float uTime, uAlt, uNight; uniform vec3 uLight; uniform vec4 uHole; varying vec3 vP, vN, vV; ${NOISE}
void main(){
  float hd=uHole.w>0.?degrees(acos(clamp(dot(normalize(vP),uHole.xyz),-1.,1.)))-uHole.w:99.; if(hd<0.) discard;
  float lat=degrees(asin(clamp(vP.y,-1.,1.))), lon=degrees(atan(vP.x,vP.z));
  float wob=(fbm(vP*9.)-.5)*1.6, a=abs(lat+wob);
  // Teinte propre à chaque Blue
  vec3 east=vec3(.012,.17,.42), north=vec3(.018,.11,.33), south=vec3(.006,.24,.42), west=vec3(.03,.10,.36);
  float e=smoothstep(-6.,6.,lon)*(1.-smoothstep(174.,180.,abs(lon)));
  vec3 col=mix(mix(west,south,e),mix(north,east,e),step(0.,lat));
  col*=.72+.6*fbm(vP*5.);
  // Grand Line : eau vive ; Calm Belts : eau pâle et lisse
  vec3 grand=mix(vec3(.01,.26,.62),vec3(.02,.40,.62),fbm(vP*14.));
  vec3 calm=vec3(.10,.36,.42);
  float gl=1.-smoothstep(8.4,9.2,a), cb=smoothstep(8.4,9.2,a)*(1.-smoothstep(14.4,15.6,a));
  col=mix(col,calm,cb*.8); col=mix(col,grand,gl);
  float edge=exp(-pow((a-8.8)*3.2,2.))+exp(-pow((a-15.)*3.2,2.))*.6; col+=edge*vec3(.10,.20,.22);
  float near=1.-smoothstep(4.,16.,uAlt), live=1.-cb*.85;
  // Relief de la houle : pente du bruit, à deux échelles
  vec3 w1=vP*vec3(34.,62.,34.)+vec3(uTime*.10,0.,uTime*.07), w2=vP*190.+vec3(uTime*.42,uTime*.1,0.);
  float e1=.35, h0=fbm(w1), g0=n3(w2)+.5*n3(w2*2.3);
  vec3 grad=vec3(fbm(w1+vec3(e1,0,0))-h0,fbm(w1+vec3(0,e1,0))-h0,fbm(w1+vec3(0,0,e1))-h0)*.9;
  if(near>.01) grad+=near*.42*vec3(n3(w2+vec3(.4,0,0))+.5*n3(w2*2.3+vec3(.4,0,0))-g0,n3(w2+vec3(0,.4,0))+.5*n3(w2*2.3+vec3(0,.4,0))-g0,n3(w2+vec3(0,0,.4))+.5*n3(w2*2.3+vec3(0,0,.4))-g0);
  vec3 N=normalize(vN-(grad-vN*dot(grad,vN))*live*.72);
  col*=.86+.34*h0; col+=live*smoothstep(.60,.80,h0)*vec3(.02,.06,.07);
  float cap=smoothstep(.70,.82,h0)*smoothstep(.75,1.05,g0)*near*live; col=mix(col,vec3(.8,.93,1.),cap*.3);
  float d=dot(N,uLight); col*=.34+.86*smoothstep(-.25,.95,d);
  vec3 hv=normalize(uLight+vV); float nh=max(dot(N,hv),0.);
  col+=pow(nh,260.)*vec3(1.,.95,.82)*.32+pow(nh,26.)*vec3(.10,.13,.14);
  float fr=pow(1.-max(dot(N,vV),0.),4.); col+=fr*vec3(.16,.36,.58)*.75;
  float rim=(1.-smoothstep(.0,.55,hd+(n3(vP*160.+uTime*.6)-.5)*.35)); col=mix(col,vec3(.75,.97,1.),rim*.8); col+=vec3(.0,.18,.22)*(1.-smoothstep(0.,1.8,hd));
  col=mix(col,col*vec3(.11,.17,.36)+vec3(.003,.008,.026),uNight);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`,
    }),
  )

  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.05, 96, 64),
    new THREE.ShaderMaterial({
      uniforms: shared, vertexShader: VERT, transparent: true, depthWrite: false,
      fragmentShader: /* glsl */ `
uniform float uTime, uAlt, uNight; uniform vec3 uLight; varying vec3 vP, vN, vV; ${NOISE}
void main(){
  vec3 q=vP*vec3(3.2,6.4,3.2)+vec3(uTime*.012,0.,uTime*.006); q+=fbm(q*1.4)*1.1;
  float c=fbm(q*1.3); float band=1.-.55*exp(-pow(vP.y*7.,2.));
  c+=(fbm(q*7.)-.5)*.16; float m=smoothstep(.53,.70,c*band+.03), core=smoothstep(.62,.78,c*band+.03);
  float d=.6+.4*smoothstep(-.1,.4,dot(vN,uLight));
  gl_FragColor=vec4(mix(vec3(.62,.76,.90),vec3(1.),core)*d*mix(vec3(1.),vec3(.34,.42,.66),uNight),(m*.62+core*.28)*smoothstep(7.,19.,uAlt));
  #include <colorspace_fragment>
}`,
    }),
  )

  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.13, 96, 64),
    new THREE.ShaderMaterial({
      uniforms: shared, vertexShader: VERT, transparent: true, depthWrite: false,
      side: THREE.BackSide, blending: THREE.AdditiveBlending,
      fragmentShader: /* glsl */ `
uniform vec3 uLight; uniform float uNight; varying vec3 vP, vN, vV;
void main(){ float f=pow(clamp(-dot(vN,vV)*2.1,0.,1.),2.6); float l=.45+.55*smoothstep(-.6,.6,dot(vN,uLight));
  gl_FragColor=vec4(vec3(.10,.42,.85)*f*l*(1.-uNight*.55),1.); }`,
    }),
  )

  // Étoiles
  const n = 2200, pos = new Float32Array(n * 3), col = new Float32Array(n * 3)
  const v = new THREE.Vector3()
  for (let i = 0; i < n; i++) {
    v.randomDirection().multiplyScalar(160 + Math.random() * 60).toArray(pos, i * 3)
    const b = 0.25 + Math.random() ** 3 * 0.75, warm = Math.random() < 0.2
    col.set([b, b * (warm ? 0.85 : 0.95), b * (warm ? 0.65 : 1)], i * 3)
  }
  const sg = new THREE.BufferGeometry()
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  sg.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.8, sizeAttenuation: false, vertexColors: true }))

  clouds.renderOrder = 5
  group.add(stars, halo, ocean, clouds)
  return {
    group,
    open(at, radius) { shared.uHole.value.set(at.x, at.y, at.z, radius) },
    update(time, light, altitude, night) {
      shared.uNight.value = night
      shared.uTime.value = waterClock.value = time
      shared.uLight.value.copy(light)
      shared.uAlt.value = altitude
    },
  }
}
