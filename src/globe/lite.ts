/**
 * Version allégée d'un maillage pour la vue de loin : les sommets d'une même petite case se confondent.
 * Elle garde les mêmes sommets et n'ajoute qu'une liste de triangles. `cell` doit rester sous la taille d'un pixel à l'écran.
 * `faces` sépare les côtés et les couleurs d'un bâtiment, pour que ses arêtes restent nettes.
 */
export function lite(at: Record<string, { array: ArrayLike<number> }>, cell: number, faces: boolean): Uint32Array {
  const p = at.position.array, n = at.normal.array, c = at.color.array, count = p.length / 3, first = new Map<number, number>(), rep = new Uint32Array(count), origin: number[] = []
  const top = n instanceof Int8Array ? 80 : 0.63, shade = c instanceof Uint16Array ? 9000 : 0.14, side = (v: number) => (v > top ? 2 : v < -top ? 0 : 1)
  // Chaque case tient dans un seul nombre (12 bits par axe, puis côté et couleur) : bien plus rapide qu'un texte
  const spot = (v: number) => Math.min(4095, Math.max(0, Math.round(v / cell) + 2048))
  for (let i = 0; i < count; i++) {
    const a = i * 3
    let k = (spot(p[a]) * 4096 + spot(p[a + 1])) * 4096 + spot(p[a + 2])
    if (faces) k = ((((k * 3 + side(n[a])) * 3 + side(n[a + 1])) * 3 + side(n[a + 2])) * 8 + Math.round(c[a] / shade)) * 64 + Math.round(c[a + 1] / shade) * 8 + Math.round(c[a + 2] / shade)
    let known = first.get(k)
    if (known === undefined) { known = origin.length; origin.push(i); first.set(k, known) }
    rep[i] = known
  }
  const out: number[] = [], seen = new Set<number>(), size = origin.length
  for (let i = 0; i < count; i += 3) {
    const a = rep[i], b = rep[i + 1], d = rep[i + 2]
    if (a === b || b === d || a === d) continue
    const k = a < b && a < d ? (a * size + b) * size + d : b < d ? (b * size + d) * size + a : (d * size + a) * size + b // même triangle, même sens
    if (!seen.has(k)) { seen.add(k); out.push(origin[a], origin[b], origin[d]) }
  }
  return Uint32Array.from(out)
}
