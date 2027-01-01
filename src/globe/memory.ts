import * as THREE from 'three'
import type { Raw } from './model.ts'

/** Téléphone ou tablette : peu de mémoire, et le navigateur ferme la page qui en prend trop. */
export const PHONE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches

/** Une fois le tableau dans la carte graphique, la page n'en garde pas de double. */
const sent = (a: THREE.BufferAttribute) => a.onUpload(() => { a.array = new (a.array.constructor as new (n: number) => THREE.TypedArray)(0) })

/** Maillage prêt à dessiner. Ses sommets ne sont plus lisibles après le premier dessin. */
export function solid(m: Raw) {
  const g = new THREE.BufferGeometry()
  for (const [k, a] of Object.entries(m.at)) g.setAttribute(k, sent(new THREE.BufferAttribute(a.array, a.size, a.norm)))
  if (m.index) g.setIndex(sent(new THREE.BufferAttribute(m.index, 1)))
  g.computeBoundingSphere()
  return g
}

/** Les mêmes sommets avec moins de triangles. */
export function thin(g: THREE.BufferGeometry, index: Uint32Array | Uint16Array) {
  const o = new THREE.BufferGeometry()
  for (const k of Object.keys(g.attributes)) o.setAttribute(k, g.getAttribute(k))
  o.boundingSphere = g.boundingSphere!.clone()
  return o.setIndex(sent(new THREE.BufferAttribute(index, 1)))
}
