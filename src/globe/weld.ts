import type { Index, Raw } from './model.ts'

/** Une liste de triangles sur 16 bits quand le nombre de sommets le permet. */
export const slim = (index: Uint32Array | Uint16Array, count: number): Index => (count <= 65535 && index instanceof Uint32Array ? Uint16Array.from(index) : index)

/** Réunit les sommets strictement identiques : même image, moitié moins de mémoire. `lists` : autres découpages des mêmes sommets. */
export function weld(m: Raw, ...lists: Uint32Array[]): { soil: Raw; lists: Index[] } {
  const parts = Object.values(m.at), count = parts[0].array.length / parts[0].size, size = 2 ** Math.ceil(Math.log2(count * 2)), slots = new Int32Array(size).fill(-1)
  const words = parts.map((p) => (p.array instanceof Float32Array ? new Int32Array(p.array.buffer, p.array.byteOffset, p.array.length) : p.array)), to = new Uint32Array(count), kept: number[] = []
  const same = (a: number, b: number) => { for (let k = 0; k < parts.length; k++) { const w = words[k], s = parts[k].size; for (let j = 0; j < s; j++) if (w[a * s + j] !== w[b * s + j]) return false } return true }
  for (let i = 0; i < count; i++) {
    let h = 0
    for (let k = 0; k < parts.length; k++) { const s = parts[k].size; for (let j = 0; j < s; j++) { h = Math.imul(h ^ words[k][i * s + j], 0x9e3779b1); h ^= h >>> 15 } }
    let at = h & (size - 1)
    while (slots[at] >= 0 && !same(kept[slots[at]], i)) at = (at + 1) & (size - 1)
    if (slots[at] < 0) { slots[at] = kept.length; kept.push(i) }
    to[i] = slots[at]
  }
  const n = kept.length, at: Raw['at'] = {}
  for (const [k, p] of Object.entries(m.at)) {
    const array = new (p.array.constructor as new (n: number) => typeof p.array)(n * p.size)
    for (let i = 0; i < n; i++) for (let j = 0; j < p.size; j++) array[i * p.size + j] = p.array[kept[i] * p.size + j]
    at[k] = { ...p, array }
  }
  return { soil: { at, index: slim(m.index ? Uint32Array.from(m.index, (i) => to[i]) : to, n) }, lists: lists.map((l) => slim(Uint32Array.from(l, (i) => to[i]), n)) }
}

/** Ne garde que les sommets dont cette liste de triangles a besoin. */
export function only(m: Raw, index: Index): Raw {
  const to = new Map<number, number>(), list = Uint32Array.from(index, (i) => { let k = to.get(i); if (k === undefined) to.set(i, (k = to.size)); return k }), at: Raw['at'] = {}
  for (const [k, p] of Object.entries(m.at)) {
    const array = new (p.array.constructor as new (n: number) => typeof p.array)(to.size * p.size)
    for (const [from, i] of to) for (let j = 0; j < p.size; j++) array[i * p.size + j] = p.array[from * p.size + j]
    at[k] = { ...p, array }
  }
  return { at, index: slim(list, to.size) }
}
