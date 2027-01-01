import * as THREE from 'three'
import { PLACES } from '../data/index.ts'
import { clamp, smooth, toVec } from './math.ts'
import { NOISE_GLSL, noiseMap } from './materials.ts'

/** Durée d'une journée, en secondes. */
const DAY = 240
const stops: [at: number, sun: string, power: number, sky: string, ground: string, ambient: number, night: number][] = [
  [0, '#fff1d6', 2.9, '#cfe4ff', '#9a9284', 1.7, 0],
  [0.46, '#fff1d6', 2.9, '#cfe4ff', '#9a9284', 1.7, 0],
  [0.55, '#ff9a58', 2.5, '#e6b8c8', '#8a6a6a', 1.4, 0.25],
  [0.64, '#a9c0ff', 1.3, '#5a72b8', '#333c62', 1.4, 1],
  [0.86, '#a9c0ff', 1.3, '#5a72b8', '#333c62', 1.4, 1],
  [0.94, '#ffb58a', 2.3, '#dcc0d8', '#8a7470', 1.4, 0.3],
  [1, '#fff1d6', 2.9, '#cfe4ff', '#9a9284', 1.7, 0],
]
const COLORS = stops.map((s) => [new THREE.Color(s[1]), new THREE.Color(s[3]), new THREE.Color(s[4])])

/** Heures de la montre et moments correspondants de la journée du globe. */
const CLOCK: [hour: number, at: number][] = [[0, 0.7], [4.5, 0.86], [6.2, 0.94], [8, 1], [8.001, 0], [18, 0.46], [20, 0.55], [21.5, 0.64], [24, 0.7]]
const momentOf = (h: number) => { const i = Math.max(1, CLOCK.findIndex(([x]) => x >= h)), [a, u] = CLOCK[i - 1], [b, v] = CLOCK[i]; return u + ((h - a) / (b - a)) * (v - u) }

/** Teintes du jour et de la nuit. La direction du soleil ne bouge pas : les ombres restent stables. */
export function daylight(time: number, hour: number | null, sun: THREE.DirectionalLight, sky: THREE.HemisphereLight): number {
  const t = (hour === null ? time / DAY : momentOf(hour)) % 1, i = Math.max(0, stops.findLastIndex((s) => s[0] <= t)), j = Math.min(i + 1, stops.length - 1), a = stops[i], b = stops[j]
  const k = b[0] > a[0] ? smooth(a[0], b[0], t) : 0, mix = (n: 2 | 5 | 6) => a[n] + (b[n] - a[n]) * k
  sun.color.lerpColors(COLORS[i][0], COLORS[j][0], k); sun.intensity = mix(2)
  sky.color.lerpColors(COLORS[i][1], COLORS[j][1], k); sky.groundColor.lerpColors(COLORS[i][2], COLORS[j][2], k); sky.intensity = mix(5)
  return mix(6)
}

const LIT = new Set(['ville', 'japon', 'gateau', 'forteresse', 'techno', 'navire', 'plaine', 'bulle'])

/** Orages qui dérivent sur Grand Line, et lumières des villes la nuit. */
export function createWeather() {
  const group = new THREE.Group()
  const uniforms = { ...noiseMap, uTime: { value: 0 }, uFlash: { value: 0 }, uFade: { value: 1 }, uNight: { value: 0 } }
  const cloud = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aPuff; varying vec2 vUv; varying float vS; void main(){ vUv=uv; vS=aPuff.w;
      vec4 c=modelViewMatrix*vec4(aPuff.xyz,1.); c.xy+=(uv-.5)*(.42+.34*fract(aPuff.w*7.)); gl_Position=projectionMatrix*c; }`,
    fragmentShader: `uniform float uTime,uFlash,uFade,uNight; varying vec2 vUv; varying float vS; ${NOISE_GLSL}
      void main(){ vec2 p=vUv-.5; float n=fbm(vec3(p*5.,vS*9.+uTime*.05)); float a=smoothstep(.5,.12,length(p)+(n-.5)*.55);
      vec3 col=mix(vec3(.045,.06,.10),vec3(.30,.35,.44),smoothstep(-.2,.45,p.y+(n-.5)*.6))*(1.-uNight*.55); col+=uFlash*vec3(.55,.6,.9)*fract(vS*3.);
      gl_FragColor=vec4(col,a*.5*uFade);
      #include <colorspace_fragment>
      }`,
  })
  const drops = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `attribute float aSeed; attribute float aEnd; uniform float uTime; varying float vA; void main(){ vec3 up=normalize(vec3(0.,1.,0.)); float f=fract(aSeed+uTime*1.3);
      vec3 p=position; p.y=.62-f*.62-aEnd*.07; p.x-=p.y*.12; vA=smoothstep(0.,.15,f)*smoothstep(1.,.85,f)*step(0.,p.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform float uFade; varying float vA; void main(){ gl_FragColor=vec4(.75,.86,1.,vA*.38*uFade); }`,
  })
  const storms = Array.from({ length: 6 }, (_, i) => {
    const o = new THREE.Group(), n = 26, puff = new THREE.InstancedBufferGeometry(), at: number[] = []
    const quad = new THREE.PlaneGeometry(1, 1)
    puff.index = quad.index; puff.attributes.position = quad.attributes.position; puff.attributes.uv = quad.attributes.uv
    for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 0.6; at.push(Math.cos(a) * r, 0.6 + Math.random() * 0.16 * (1.2 - r), Math.sin(a) * r, Math.random()) }
    puff.setAttribute('aPuff', new THREE.InstancedBufferAttribute(new Float32Array(at), 4))
    const sky = new THREE.Mesh(puff, cloud)
    const pos: number[] = [], seed: number[] = [], end: number[] = []
    for (let k = 0; k < 130; k++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 0.68, s = Math.random(); for (const e of [0, 1]) { pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); seed.push(s); end.push(e) } }
    const rg = new THREE.BufferGeometry()
    rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1)); rg.setAttribute('aEnd', new THREE.Float32BufferAttribute(end, 1))
    const rain = new THREE.LineSegments(rg, drops)
    sky.frustumCulled = rain.frustumCulled = false
    sky.renderOrder = 6; rain.renderOrder = 5
    o.add(rain, sky)
    group.add(o)
    return { o, lon: -150 + i * 58, lat: [5.6, -5.2, 6.2, -6, 5, -5.8][i], pos: new THREE.Vector3() }
  })

  const lit = PLACES.filter((p) => LIT.has(p.biome) && p.size && !p.horsSerie && p.id !== 'gyojin')
  const lamps = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lit.flatMap((p) => toVec(p.lon, p.lat, 0.09 + (p.level?.kind === 'ciel' ? 0.8 : 0)).toArray()), 3))
  lamps.setAttribute('aSize', new THREE.Float32BufferAttribute(lit.map((p) => p.size), 1))
  lamps.setAttribute('aFrom', new THREE.Float32BufferAttribute(lit.map((p) => p.ch), 1))
  const glow = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uLimit: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float aSize,aFrom; uniform float uNight,uLimit; varying float vN; void main(){ vN=uNight*step(aFrom,uLimit); vec4 p=modelViewMatrix*vec4(position,1.); vec4 q=p; q.xyz*=1.-min(.9,-p.z*.3)/-p.z; gl_Position=projectionMatrix*q; gl_PointSize=clamp(aSize*420./-p.z,4.,240.); }',
    fragmentShader: 'varying float vN; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.66,.28)*pow(max(0.,1.-d),2.4)*.6*vN,1.); }',
  })
  const lights = new THREE.Points(lamps, glow)
  lights.renderOrder = 6
  group.add(lights)

  const up = new THREE.Vector3(0, 1, 0)
  let flash = 0, next = 4
  return {
    group,
    /** Rend la force de l'orage au-dessus du point regardé, de 0 à 1. */
    update(time: number, dt: number, night: number, cam: THREE.Vector3, look: THREE.Vector3, alt: number, limit: number) {
      uniforms.uTime.value = time; uniforms.uNight.value = night; glow.uniforms.uLimit.value = limit
      lights.visible = night > 0.02
      const show = 1 - smooth(11, 16, alt)
      let force = 0
      if (time > next) { flash = 1; next = time + 2.5 + Math.random() * 7 }
      flash = Math.max(0, flash - dt * 3.2); uniforms.uFlash.value = flash > 0.55 || (flash > 0.2 && flash < 0.35) ? flash : 0
      for (const s of storms) {
        s.o.visible = show > 0.01
        if (!s.o.visible) continue
        s.lon += dt * 0.09
        toVec(s.lon, s.lat, 0, s.pos)
        s.o.position.copy(s.pos); s.o.quaternion.setFromUnitVectors(up, s.pos.clone().normalize())
        force = Math.max(force, 1 - smooth(0.7, 2.4, s.pos.distanceTo(look)))
        // De tout près, le nuage s'efface pour ne jamais cacher l'île
        const d = cam.distanceTo(s.pos)
        s.o.visible = d > 1.6
      }
      uniforms.uFade.value = show * clamp(0.35 + alt / 12, 0.4, 0.95)
      return force * show
    },
  }
}
