import { modelDecor } from './decor.ts'

// Un seul travail, lancé dès l'ouverture : le décor commun du globe
self.postMessage(modelDecor())
