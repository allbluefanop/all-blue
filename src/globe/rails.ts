import * as THREE from 'three'
import { toVec } from './math.ts'
import { routeOf } from './routes.ts'

/** La voie du train des mers entre Water Seven et Enies Lobby : des rails posés à fleur d'eau. */
export function createRails() {
  const group = new THREE.Group(), GAP = 0.045, GAUGE = 0.04
  group.visible = false
  return { group, lay() {
    const pts = routeOf('water7', 'enies', 0).map((p) => toVec(p.lon, p.lat, 0.006)), curve = new THREE.CatmullRomCurve3(pts), n = Math.round(curve.getLength() / GAP)
    const box = new THREE.BoxGeometry(1, 1, 1), wood = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ color: '#7a5236', roughness: 0.9 }), n), steel = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ color: '#c3c9d1', roughness: 0.45, metalness: 0.5 }), n * 2)
    const m = new THREE.Matrix4(), turn = new THREE.Matrix4(), up = new THREE.Vector3(), x = new THREE.Vector3(), z = new THREE.Vector3(), o = new THREE.Vector3(), at = new THREE.Vector3()
    for (let i = 0; i < n; i++) {
      curve.getPointAt((i + 0.5) / n, o); curve.getTangentAt((i + 0.5) / n, z)
      up.copy(o).normalize(); x.crossVectors(up, z).normalize(); z.crossVectors(x, up)
      turn.makeBasis(x, up, z)
      wood.setMatrixAt(i, m.copy(turn).scale(at.set(0.06, 0.005, 0.014)).setPosition(o))
      for (const d of [0, 1]) steel.setMatrixAt(i * 2 + d, m.copy(turn).scale(at.set(0.004, 0.005, GAP * 1.05)).setPosition(at.copy(o).addScaledVector(x, (d - 0.5) * GAUGE).addScaledVector(up, 0.004)))
    }
    for (const q of [wood, steel]) { q.computeBoundingSphere(); group.add(q) }
  } }
}
