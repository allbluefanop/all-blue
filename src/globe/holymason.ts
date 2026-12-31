import { modelHolyLand } from './holyland.ts'

// Construit Marie-Joie en arrière-plan, une seule fois
self.onmessage = () => {
  const m = modelHolyLand()
  self.postMessage(m, { transfer: [m.plain.buffer, ...[m.base, m.fine, m.water].flatMap((r) => [...Object.values(r.at).map((a) => a.array.buffer), ...(r.index ? [r.index.buffer] : [])])] })
}
