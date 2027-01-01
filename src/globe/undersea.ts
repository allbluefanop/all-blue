import * as THREE from 'three'
import { NOISE_GLSL, noiseMap, glassMaterial, seaOpen, waterClock } from './materials.ts'
import type { Plume } from './particles.ts'
import type { Sculpt } from './sculpt.ts'

interface Stage {
  rand(): number
  add<T extends THREE.Object3D>(o: T): T
  fx(...p: Plume[]): void
  tick(f: (time: number) => void): void
  shape(build: (s: Sculpt) => void, m?: THREE.Material): THREE.Mesh
}
const TAU = Math.PI * 2, RIM = 2.5, TOP = 1.52
const CORAL = ['#ff7f9c', '#ff9f5a', '#c77dff', '#ffd166', '#4fd6c8', '#ff5d8f']

const water = (fragment: string, o: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({
  uniforms: { ...noiseMap, uTime: waterClock },
  vertexShader: 'varying vec3 vP; varying vec2 vUv; void main(){ vP=position; vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform float uTime; varying vec3 vP; varying vec2 vUv; ${NOISE_GLSL}
float caustic(vec2 p){ float a=n3(vec3(p*4.,uTime*.35)), b=n3(vec3(p*4.+9.,uTime*.3+5.)); return pow(1.-abs(a-b),26.); }
void main(){ ${fragment}
  #include <colorspace_fragment>
}`, ...o,
})

/** Le fond de la mer autour de l'Île des Hommes-Poissons, vu à travers une ouverture dans l'océan. */
export function createSeabed(s: Stage) {
  const floor = (x: number, z: number) => { const q = Math.hypot(x, z); return -0.1 + Math.max(0, q - 1.05) * 0.1 + Math.sin(x * 5 + z * 3) * 0.018 * Math.min(1, q) }

  // Cuvette : le sable au centre, puis les parois d'eau de plus en plus claires vers la surface
  const profile = [[0, -0.1], [0.6, -0.1], [1.1, -0.095], [1.5, -0.05], [1.85, 0.05], [2.12, 0.3], [2.3, 0.65], [2.42, 1.05], [RIM, TOP]].map(([r, y]) => new THREE.Vector2(r, y))
  const bowl = s.add(new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(40), 96), water(`
  float h=clamp((vP.y+.1)/1.62,0.,1.), sand=1.-smoothstep(.02,.16,h);
  vec3 deep=vec3(.004,.05,.17), mid=vec3(.0,.22,.46), top=vec3(.10,.62,.80);
  vec3 col=mix(mix(deep,mid,smoothstep(0.,.55,h)),top,smoothstep(.55,1.,h));
  col*=.8+.35*n3(vec3(atan(vP.z,vP.x)*9.,vP.y*3.-uTime*.12,1.));
  vec3 ground=mix(vec3(.62,.60,.44),vec3(.16,.36,.42),smoothstep(.9,2.1,length(vP.xz)))*(.72+.4*n3(vP*16.));
  col=mix(col,ground,sand); col+=caustic(vP.xz*1.3+vP.y)*vec3(.5,.85,.9)*(sand*.6+.10);
  gl_FragColor=vec4(col,1.);`, { side: THREE.DoubleSide })))
  bowl.frustumCulled = false

  // La surface, à peine visible, au-dessus de l'ouverture
  const lid = s.add(new THREE.Mesh(new THREE.CircleGeometry(RIM, 72).rotateX(-Math.PI / 2).translate(0, TOP + 0.04, 0), water(`
  float r=length(vP.xz)/${RIM.toFixed(1)}, c=caustic(vP.xz*1.1);
  gl_FragColor=vec4(mix(vec3(.12,.62,.82),vec3(1.),c*.8),.04+c*.16+smoothstep(.78,1.,r)*.45);`, { transparent: true, depthWrite: false })))
  lid.renderOrder = 6
  s.tick(() => { lid.scale.set(seaOpen.value, 1, seaOpen.value); lid.visible = seaOpen.value > 0.01 })

  // Rais de lumière
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, q = 0.35 + (i % 3) * 0.5, w = 0.1 + s.rand() * 0.12
    const ray = s.add(new THREE.Mesh(new THREE.CylinderGeometry(w * 0.6, w * 1.8, 1.65, 20, 1, true).translate(0, 0.72, 0), water(`float e=pow(abs(sin(vUv.x*3.1416)),2.); gl_FragColor=vec4(.55,.95,1.,e*vUv.y*(.10+.07*sin(uTime*.6+${i}.)));`, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })))
    ray.position.set(Math.cos(a) * q, 0, Math.sin(a) * q)
    ray.rotation.z = 0.16
    ray.renderOrder = 5
  }

  // Forêt marine : coraux, algues et rochers
  s.shape((c) => {
    for (let i = 0; i < 74; i++) {
      const a = s.rand() * TAU, q = 1.16 + s.rand() * 0.78, x = Math.cos(a) * q, z = Math.sin(a) * q, y = floor(x, z), h = 0.07 + s.rand() * 0.15, col = CORAL[i % 6]
      if (Math.abs(x) < 0.3 && z > 0.8) continue // le chenal des navires
      if (i % 4 === 0) { c.puff('#4a6f86', x, y + 0.01, z, 0.05 + s.rand() * 0.08, 0.8, 0.6); continue }
      if (i % 4 === 1) { c.dome(col, x, y - 0.01, z, 0.035 + s.rand() * 0.045, 0.9); continue }
      for (let k = 0; k < 5; k++) { const b = k * 1.26 + a, d = h * 0.42; c.tube(col, [[x, y, z], [x + Math.cos(b) * d * 0.4, y + h * 0.5, z + Math.sin(b) * d * 0.4], [x + Math.cos(b) * d, y + h, z + Math.sin(b) * d]], 0.013, 0.006, 6, 6) }
    }
  })
  const weeds = Array.from({ length: 5 }, (_, j) => s.shape((c) => { for (let i = 0; i < 11; i++) { const a = s.rand() * TAU, q = 1.25 + s.rand() * 0.75, x = Math.cos(a) * q, z = Math.sin(a) * q, y = floor(x, z), h = 0.2 + s.rand() * 0.32; if (Math.abs(x) < 0.3 && z > 0.8) continue; c.tube(['#2fa36b', '#5fbf4a', '#1f8a7a'][(i + j) % 3], [[x, y, z], [x + 0.03, y + h * 0.35, z], [x - 0.03, y + h * 0.7, z + 0.02], [x + 0.02, y + h, z]], 0.012, 0.003, 12, 5) } }))
  s.tick((t) => weeds.forEach((w, i) => { w.rotation.z = Math.sin(t * 0.7 + i) * 0.025; w.rotation.x = Math.cos(t * 0.6 + i) * 0.025 }))

  // L'arbre solaire Ève : ses racines éclairent l'île
  s.shape((c) => { for (let i = 0; i < 6; i++) { const d = (i - 2.5) * 0.12; c.tube(i % 2 ? '#7d5a34' : '#8f6a3e', [[d * 0.5 - 0.1, TOP - 0.02, -1.7], [d * 1.6, 0.95, -1.5 + Math.abs(d) * 0.3], [d * 3, 0.35, -1.42], [d * 4.2, -0.06, -1.34]], 0.07 + (i % 3) * 0.02, 0.022, 26, 12) } })

  // Bancs de poissons
  const kinds = ['#ffb03a', '#ff6f91', '#7fe3ff', '#f7f06d'].map((color, j) => {
    const n = 22, body = new THREE.SphereGeometry(0.02, 10, 8).scale(0.45, 0.75, 1.3), tail = new THREE.ConeGeometry(0.014, 0.024, 4).rotateX(-Math.PI / 2).translate(0, 0, 0.034)
    const pos = [body, tail].flatMap((g) => [...g.toNonIndexed().getAttribute('position').array]), g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.computeVertexNormals()
    const m = s.add(new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.25, roughness: 0.5 }), n))
    m.frustumCulled = false
    return { m, n, j }
  })
  const o = new THREE.Object3D()
  s.tick((t) => {
    for (const { m, n, j } of kinds) {
      for (let i = 0; i < n; i++) {
        const v = j % 2 ? -1 : 1, a = v * t * (0.16 + j * 0.025) + j * 1.7 + (i % 11) * 0.05, q = 1.3 + j * 0.13 + ((i * 7) % 5) * 0.03
        o.position.set(Math.cos(a) * q, 0.3 + j * 0.2 + ((i * 5) % 7) * 0.024 + Math.sin(t * 1.1 + i) * 0.02, Math.sin(a) * q)
        o.rotation.set(0, -a + (v > 0 ? Math.PI : 0) + Math.sin(t * 9 + i) * 0.14, 0)
        o.updateMatrix(); m.setMatrixAt(i, o.matrix)
      }
      m.instanceMatrix.needsUpdate = true
    }
  })
  // Une baleine passe au large de la bulle
  const whale = s.shape((c) => { c.add(new THREE.SphereGeometry(0.17, 32, 22), (_, y) => (y < -0.05 ? '#e3edf5' : '#35608f'), [0, 0, 0], [0, 0, 0], [0.75, 0.7, 1.7]); c.tube('#35608f', [[0, 0, 0.22], [0, 0.03, 0.36], [0, 0.05, 0.42]], 0.06, 0.02, 10, 10); for (const d of [-1, 1]) { c.add(new THREE.SphereGeometry(0.06, 14, 8), '#2d527c', [d * 0.055, 0.055, 0.45], [0, d * 0.5, 0], [1.3, 0.2, 0.7]); c.add(new THREE.SphereGeometry(0.06, 14, 8), '#2d527c', [d * 0.13, -0.05, -0.05], [0, d * 0.6, d * -0.4], [1.4, 0.2, 0.7]); c.ball('#101520', d * 0.105, 0.0, -0.17, 0.011) } })
  s.tick((t) => { const a = t * 0.07; whale.position.set(Math.cos(a) * 1.8, 0.95 + Math.sin(t * 0.4) * 0.08, Math.sin(a) * 1.8); whale.rotation.set(Math.sin(t * 0.9) * 0.06, -a + Math.PI, 0) })
  for (let i = 0; i < 12; i++) { const b = s.add(new THREE.Mesh(new THREE.SphereGeometry(0.03 + s.rand() * 0.05, 16, 12), glassMaterial)), a = i * 2.4, q = 0.9 + s.rand() * 0.9; s.tick((t) => b.position.set(Math.cos(a) * q, 0.05 + ((t * 0.09 + i * 0.137) % 1) * 1.4, Math.sin(a) * q)) }
  s.fx({ n: 110, from: (_, r) => { const a = r() * TAU, q = 0.8 + r() * 1.1; return [Math.cos(a) * q, -0.02, Math.sin(a) * q] }, move: [0, 1.45, 0], spread: 0.08, life: 7, size: [0.012, 0.034], color: ['#d9fbff', '#ffffff'], alpha: 0.85, shape: 'bubble' })
}
