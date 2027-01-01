import type { Place } from '../data/types.ts'
import { buffersOf, modelIsland, type Grade } from './model.ts'

// Le maçon : construit les îles en arrière-plan, une par message reçu
self.onmessage = (e: MessageEvent<[Place, Grade]>) => {
  const model = modelIsland(...e.data)
  self.postMessage(model, { transfer: buffersOf(model) })
}
