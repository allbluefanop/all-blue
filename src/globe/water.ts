import * as THREE from 'three'
import { NOISE_GLSL, noiseMap, waterClock } from './materials.ts'

type V3 = [number, number, number]

/** Eau vive des îles : canaux, rivières et cascades. L'aspect dépend de la pente, calculée à la construction. */
export class Waters {
  private pos: number[] = []
  private uv: number[] = []
  /** x : pente (0 calme, 1 chute) ; y : écume au pied des chutes ; z : largeur. */
  private flow: number[] = []
  private idx: number[] = []
  private tint: number[] = []
  private c = new THREE.Color()

  /** Ruban d'eau le long de `pts`. `drape` pose chaque bord sur le terrain. */
  ribbon(pts: V3[], width: number | ((t: number) => number), o: { side?: [number, number]; drape?: (x: number, z: number) => number; color?: string } = {}) {
    const n = pts.length, across = 4, base = this.pos.length / 3
    let along = 0
    this.c.set(o.color ?? '#2f9bd6')
    const slope = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[2] - a[2]); return Math.min(1, Math.max(0, (Math.atan2(a[1] - b[1], d) - 0.3) / 0.6)) })
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, w = typeof width === 'number' ? width : width(i / (n - 1))
      const [sx, sz] = o.side ?? [-(b[2] - a[2]) / l, (b[0] - a[0]) / l]
      if (i) along += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2])
      const foam = slope[i] < 0.4 ? Math.max(0, ...[1, 2, 3].map((k) => (slope[i - k] ?? 0) * (1.2 - k * 0.3))) : 0
      for (let j = 0; j <= across; j++) {
        const k = j / across - 0.5, x = p[0] + sx * w * k, z = p[2] + sz * w * k
        this.pos.push(x, o.drape ? o.drape(x, z) : p[1], z); this.uv.push(j / across, along); this.flow.push(slope[i], Math.min(1, foam), w); this.tint.push(this.c.r, this.c.g, this.c.b)
        if (i && j) { const q = base + i * (across + 1) + j; this.idx.push(q - 1, q, q - across - 2, q, q - across - 1, q - across - 2) }
      }
    })
    return this
  }
  /** Nappe de révolution, du bord extérieur vers l'intérieur ou de haut en bas : bassins, gouffres, rideaux d'eau. */
  round(x: number, z: number, profile: [r: number, y: number][], o: { color?: string; seg?: number } = {}) {
    const seg = o.seg ?? 96, base = this.pos.length / 3
    let along = 0
    this.c.set(o.color ?? '#2f9bd6')
    profile.forEach(([r, y], i) => {
      const [r0, y0] = profile[Math.max(0, i - 1)], [r1, y1] = profile[Math.min(profile.length - 1, i + 1)], steep = Math.min(1, Math.max(0, (Math.atan2(Math.abs(y1 - y0), Math.abs(r1 - r0)) - 0.5) / 0.6))
      if (i) along += Math.hypot(r - r0, y - y0)
      for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * Math.PI * 2
        this.pos.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r); this.uv.push((j / seg) * 0.5 + 0.25, along); this.flow.push(steep, 0, r * Math.PI * 4); this.tint.push(this.c.r, this.c.g, this.c.b)
        if (i && j) { const q = base + i * (seg + 1) + j; this.idx.push(q - 1, q, q - seg - 2, q, q - seg - 1, q - seg - 2) }
      }
    })
    return this
  }
  get empty() { return !this.idx.length }
  geometry(bend: number) {
    for (let i = 0; i < this.pos.length; i += 3) this.pos[i + 1] -= (this.pos[i] ** 2 + this.pos[i + 2] ** 2) * bend
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('aFlow', new THREE.Float32BufferAttribute(this.flow, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.tint, 3))
    g.setIndex(this.idx); g.computeVertexNormals()
    return g
  }
}

export const riverMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0, side: THREE.DoubleSide })
riverMaterial.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, noiseMap, { uTime: waterClock })
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aFlow; varying vec3 vFlow; varying vec2 vRun;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow=aFlow; vRun=uv;')
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>\nuniform float uTime; varying vec3 vFlow; varying vec2 vRun; float froth, hot; ${NOISE_GLSL}`)
    .replace('#include <color_fragment>', `
  float across=(vRun.x-.5)*vFlow.z*110., run=vRun.y*110., edge=(.5-abs(vRun.x-.5))*vFlow.z*110.;
  // Eau calme : fond profond au milieu, rides qui avancent, éclats
  float r1=n3(vec3(across*.9,run*.55-uTime*.9,uTime*.15)), r2=n3(vec3(across*2.1+9.,run*1.2-uTime*1.5,uTime*.2));
  vec3 calm=mix(vColor.rgb*1.28+vec3(.05,.10,.08),vColor.rgb*.72,smoothstep(.1,1.5,edge)); calm*=.86+.30*r1; calm=mix(calm,vec3(.86,.97,1.),smoothstep(.70,.82,r1*.5+r2*.5)*.75);
  float lap=1.-smoothstep(.10,.34,edge+(r2-.5)*.35);
  // Chute : filets verticaux qui descendent vite
  float s1=n3(vec3(across*2.6,run*.22-uTime*2.4,3.)), s2=n3(vec3(across*6.,run*.5-uTime*4.,7.)), veil=s1*.6+s2*.4;
  vec3 fall=mix(vColor.rgb*1.05+vec3(.10,.16,.14),vec3(.95,.99,1.),smoothstep(.34,.62,veil));
  float boil=vFlow.y*smoothstep(.30,.62,r2+vFlow.y*.35);
  froth=clamp(max(lap*(1.-vFlow.x)*.85,boil),0.,1.);
  diffuseColor.rgb=mix(mix(calm,fall,smoothstep(.15,.6,vFlow.x)),vec3(.97,1.,1.),froth);
  hot=step(.6,vColor.r)*step(vColor.b,.2); // lave et sirop : reflets dorés, pas d'écume blanche
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(vColor.rgb*(.75+.5*r1),vec3(1.,.80,.30),smoothstep(.55,.8,r1*.5+r2*.5)*.8),hot);`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.85,max(froth,smoothstep(.15,.6,vFlow.x)));')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(.10+hot*step(vColor.g,.2)*.9);')
}
