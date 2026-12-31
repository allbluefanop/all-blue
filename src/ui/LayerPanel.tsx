import { t } from '../i18n/index.ts'
import type { Layers } from '../globe/Globe.ts'
import { Icon } from './Icon.tsx'
import { SiteLinks } from './Site.tsx'
import type { Tab } from './tabs.ts'

const LAYERS: [keyof Layers, string, string][] = [
  ['poneglyphs', t('Ponéglyphes'), t('Pierres bleues, et rouges pour les Road Ponéglyphes')],
  ['territories', t('Territoires des Empereurs'), t('Îles placées sous leur drapeau')],
  ['marine', t('Bases de la Marine'), t('Quartiers généraux, garnisons et prison')],
  ['horsSerie', t('Films et épisodes originaux'), t('Lieux qui ne font pas partie du manga')],
]

export function LayerPanel({ layers, onLayers, onTab, onClose }: { layers: Layers; onLayers(l: Layers): void; onTab(tab: Tab): void; onClose(): void }) {
  return (
    <section className="panel" aria-label={t('Calques')} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <header><h2>{t('Calques')}</h2><button className="icon" onClick={onClose} aria-label={t('Fermer')}><Icon name="close" /></button></header>
      <div className="body">
        <ul className="layers">
          {LAYERS.map(([k, name, help]) => <li key={k}><label className="show"><i data-k={k} className="key" /><span><strong>{name}</strong><small>{help}</small></span><input type="checkbox" role="switch" checked={layers[k]} onChange={() => onLayers({ ...layers, [k]: !layers[k] })} /><i /></label></li>)}
        </ul>
        <p className="legal">{t('Site de fan, gratuit et non officiel.')} {t('One Piece © Eiichiro Oda / Shueisha, Toei Animation.')}</p>
        <SiteLinks onTab={onTab} />
      </div>
    </section>
  )
}
