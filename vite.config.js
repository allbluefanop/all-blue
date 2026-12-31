import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { homeBody, homeHead, pages, sitemap } from './scripts/pages.ts'

// Mise en ligne : SITE_URL=https://exemple.fr npm run build. L'adresse complète sert à l'image d'aperçu (Discord, WhatsApp) et aux pages pour Google.
const site = process.env.SITE_URL?.replace(/\/?$/, '/')
const online = {
  name: 'mise-en-ligne',
  transformIndexHtml: (html) => (site ? html.replace('content="./images/', `content="${site}images/`).replace('</head>', `${homeHead(site)}</head>`).replace('<div id="root"></div>', `<div id="root">${homeBody()}</div>`) : html),
  generateBundle() {
    if (!site) return
    const list = pages(site)
    for (const p of list) this.emitFile({ type: 'asset', fileName: p.file, source: p.html })
    this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap(site, list) })
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\nSitemap: ${site}sitemap.xml\n` }) // lu seulement si le site est à la racine d'un domaine
  },
}

// base './' : le site marche aussi dans un sous-dossier (GitHub Pages, etc.)
export default defineConfig({ base: './', define: { __PAGES__: JSON.stringify(!!site) }, plugins: [react(), online] })
