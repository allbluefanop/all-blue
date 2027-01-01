import { modelDecor } from './decor.ts'

// Un seul travail, demandé dès l'ouverture : le décor commun du globe. Le message dit si l'appareil est un téléphone.
self.onmessage = (e: MessageEvent<boolean>) => self.postMessage(modelDecor(e.data))
