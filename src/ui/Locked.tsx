import { useEffect, useRef } from 'react'
import { t } from '../i18n/index.ts'

/** Lien reçu vers un moment que le visiteur n'a pas atteint : on ne dit pas de quoi il parle. */
export function Locked({ onProgress, onClose }: { onProgress(): void; onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} className="progress locked" onCancel={(e) => { e.preventDefault(); onClose() }}>
    <form onSubmit={(e) => { e.preventDefault(); onClose() }}>
      <h2>{t('Attention, spoiler')}</h2>
      <p>{t("Ce lien parle d'un moment que tu n'as pas encore atteint. La page reste fermée pour ne rien te gâcher.")}</p>
      <button className="primary">{t('Rester sur le globe')}</button>
      <button type="button" className="quiet" onClick={onProgress}>{t('Changer ma progression')}</button>
    </form>
  </dialog>
}
