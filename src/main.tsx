import { countVisit } from './visits.ts'
import { watchInstall } from './install.ts'
import { createRoot } from 'react-dom/client'
import '@fontsource/dela-gothic-one/latin-400.css'
import '@fontsource/dela-gothic-one/latin-ext-400.css'
import '@fontsource/playfair-display/latin-900.css'
import '@fontsource-variable/archivo/standard.css'
import './style.css'
import { loadLang } from './i18n/index.ts'

watchInstall()
await loadLang() // les textes sont traduits avant que l'interface ne les lise
const { App } = await import('./ui/App.tsx')
createRoot(document.getElementById('root')!).render(<App />)

countVisit('/')
