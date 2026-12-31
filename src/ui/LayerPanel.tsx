import { PLACE, stonesAt } from '../data/index.ts'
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

export function LayerPanel({ limit, layers, onLayers, onPlace, onTab, onClose }: { limit: number; layers: Layers; onPlace(id: string): void; onLayers(l: Layers): void; onTab(tab: Tab): void; onClose(): void }) {
  const stones = stonesAt(limit)
  return (
    <section className="panel" aria-label={t('Calques')} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <header><h2>{t('Calques')}</h2><button className="icon" onClick={onClose} aria-label={t('Fermer')}><Icon name="close" /></button></header>
      <div className="body">
        <ul className="layers">
          {LAYERS.map(([k, name, help]) => <li key={k}><label className="show"><i data-k={k} className="key" /><span><strong>{name}</strong><small>{help}</small></span><input type="checkbox" role="switch" checked={layers[k]} onChange={() => onLayers({ ...layers, [k]: !layers[k] })} /><i /></label>
            {k === 'poneglyphs' && layers[k] && (stones.length ? <ul className="stones">{stones.map((p) => { const body = <><i data-kind={p.kind} /><span><strong>{p.name}</strong><small>{p.place ? PLACE.get(p.place)!.name : p.status}</small></span></>; return <li key={p.id}>{p.place ? <button onClick={() => onPlace(p.place!)}>{body}</button> : <div>{body}</div>}</li> })}</ul> : <p className="none">{t('Aucune pierre connue à ce stade de ta lecture.')}</p>)}</li>)}
        </ul>
        <p className="legal">{t('Site de fan, gratuit et non officiel.')} {t('One Piece © Eiichiro Oda / Shueisha, Toei Animation.')}</p>
        <SiteLinks onTab={onTab} />
      </div>
    </section>
  )
}
