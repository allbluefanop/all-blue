import { NO_COUNT, counted, refusedByBrowser, setCounted } from '../visits.ts'
import { useEffect, useRef, useState } from 'react'
import { SOUND_CREDITS } from '../data/credits.ts'
import { SITE } from '../data/site.ts'
import { lang, t } from '../i18n/index.ts'
import { Icon } from './Icon.tsx'
import { lastRead } from './link.ts'
import type { Tab } from './tabs.ts'

const Out = ({ href, children }: { href: string; children: string }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>
const soon = t('Sera ajouté à la mise en ligne')
const Updated = () => <p className="meta">{t('Page relue le {date}.', { date: new Date(SITE.updated).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' }) })}</p>

const REASONS: [id: string, label: string, help: string][] = [
  ['fix', t('Signaler une erreur dans un texte'), t("Dis ce qui est faux et, si tu l'as, le chapitre, l'épisode ou le SBS qui le prouve.")],
  ['bug', t('Signaler un problème technique'), t("Dis ce que tu faisais, ce qui s'est passé, et sur quel appareil.")],
  ['other', t('Autre chose'), t('Une idée, une question, un mot gentil.')],
]

/** Envoi par le relais Web3Forms : le site n'a pas de serveur, sa clé publique désigne la boîte du site. */
async function send(fields: Record<string, string>): Promise<boolean> {
  try {
    const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ access_key: SITE.form, from_name: 'ALL BLUE', ...fields }), signal: AbortSignal.timeout(15000) })
    return r.ok && !!(await r.json()).success
  } catch { return false }
}

export function ContactPage({ onTab }: { onTab(tab: Tab): void }) {
  const [why, setWhy] = useState('fix'), [page, setPage] = useState(() => location.origin + location.pathname + lastRead.hash), [text, setText] = useState(''), [mail, setMail] = useState(''), [trap, setTrap] = useState('')
  const [state, setState] = useState<'' | 'sending' | 'sent' | 'failed'>(''), [copied, setCopied] = useState(false), done = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (!copied) return; const id = setTimeout(() => setCopied(false), 2200); return () => clearTimeout(id) }, [copied])
  useEffect(() => { if (state === 'sent') { done.current?.focus({ preventScroll: true }); done.current?.scrollIntoView({ block: 'center' }) } }, [state])
  const [, subject, help] = REASONS.find(([id]) => id === why)!
  const submit = async () => {
    if (state === 'sending' || !text.trim()) return
    setState('sending')
    const ok = trap ? true : await send({ subject: `ALL BLUE : ${subject}`, message: text.trim(), page, langue: lang, ...(mail.trim() && { email: mail.trim() }) }) // champ piège rempli : un robot
    if (ok) setText('')
    setState(ok ? 'sent' : 'failed')
  }
  return <div className="page notebook site">
    <h3 className="huge">{t('Contact')}</h3>
    <section><header><h4>{t('Écrire un message')}</h4></header>
      {state === 'sent' ? <div className="sent" role="status"><h4 ref={done} tabIndex={-1}><Icon name="check" />{t('Message envoyé. Merci !')}</h4>{mail.trim() && <p>{t('La réponse arrivera à {mail}.', { mail: mail.trim() })}</p>}<button className="quiet" onClick={() => setState('')}>{t('Écrire un autre message')}</button></div>
        : <form onSubmit={(e) => { e.preventDefault(); void submit() }}>
          <fieldset><legend>{t('Pourquoi écris-tu ?')}</legend><div className="choices">{REASONS.map(([id, label]) => <button type="button" key={id} aria-pressed={why === id} onClick={() => setWhy(id)}>{label}</button>)}</div></fieldset>
          <label><b>{t('Ton message')}</b><small>{help}</small><textarea required rows={7} maxLength={5000} value={text} onChange={(e) => setText(e.target.value)} /></label>
          <label><b>{t('Page concernée')}</b><input className="find" value={page} onChange={(e) => setPage(e.target.value)} /></label>
          <label><b>{t('Ton adresse mail (facultatif)')}</b><small>{t('Seulement si tu veux une réponse.')}</small><input className="find" type="email" autoComplete="email" value={mail} onChange={(e) => setMail(e.target.value)} /></label>
          <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} />
          <div className="gos"><button className="primary" disabled={!SITE.form || state === 'sending'}>{state === 'sending' ? t('Envoi…') : t('Envoyer')}</button></div>
          {!SITE.form && <p role="note">{t("L'envoi sera ouvert à la mise en ligne du site.")}</p>}
          <p role="alert">{state === 'failed' && <>{t("Le message n'est pas parti. Ton texte est toujours là : réessaie, ou écris à")} <b>{SITE.email}</b>.</>}</p>
          <p role="note">{t('Le message passe par Web3Forms, un service qui le transmet à la boîte mail du site.')} <button type="button" className="link" onClick={() => onTab('privacy')}>{t('Vie privée')}</button></p>
        </form>}</section>
    <section><header><h4>{t('Faire retirer une image ou un extrait')}</h4></header>
      <p>{t("Tu es l'auteur ou l'ayant droit d'une image, d'une vidéo ou d'une musique ? Écris par mail, à cette adresse :")}</p>
      <p className="mailbox"><b>{SITE.email || soon}</b>{SITE.email && <button className="quiet" onClick={() => navigator.clipboard.writeText(SITE.email).then(() => setCopied(true), () => { /* copie refusée par le navigateur */ })}>{copied ? t('Adresse copiée') : t("Copier l'adresse")}</button>}</p>
      <p>{t('À mettre dans le mail :')}</p>
      <ul className="steps"><li>{t("L'image ou l'extrait concerné, avec l'adresse de la page.")}</li><li>{t('Ton lien avec cette œuvre : auteur, éditeur, ayant droit ou représentant.')}</li></ul>
      <p>{t("Il est supprimé du site si tu en détiens les droits, et tu reçois une réponse qui le confirme. Une copie peut rester quelque temps dans le navigateur des visiteurs.")} <button className="link" onClick={() => onTab('credits')}>{t("Voir d'où viennent les images")}</button></p></section>
  </div>
}

export function LegalPage({ onTab }: { onTab(tab: Tab): void }) {
  return <div className="page notebook site">
    <h3 className="huge">{t('Mentions légales')}</h3>
    <section><header><h4>{t('Qui tient ce site')}</h4></header>
      <dl><dt>{t('Éditeur et responsable de la publication')}</dt><dd>{SITE.editor || soon}</dd><dt>{t('Contact')}</dt><dd>{SITE.email || soon}</dd><dt>{t('Statut')}</dt><dd>{t('Particulier, site non professionnel')}</dd>
        <dt>{t('Hébergeur')}</dt><dd>{SITE.host.name ? <>{SITE.host.name}<br />{SITE.host.address}<br />{SITE.host.contact}</> : soon}</dd></dl></section>
    <section><header><h4>{t('Un site de fan')}</h4></header>
      <p>{t("ALL BLUE est un projet de fan, gratuit, sans publicité et sans but commercial. Il n'est ni officiel, ni lié à Eiichiro Oda, à Shueisha, à Toei Animation ou à leurs partenaires, et aucun d'eux ne l'a approuvé.")}</p>
      <p>{t("One Piece, ses personnages, ses noms et ses images appartiennent à Eiichiro Oda / Shueisha et à Toei Animation. Une image ou un extrait est retiré sur simple demande de son ayant droit.")} <button className="link" onClick={() => onTab('contact')}>{t('Demander un retrait')}</button></p></section>
    <section><header><h4>{t("Conditions d'utilisation")}</h4></header>
      <ul className="steps">
        <li>{t("Le site est en accès libre, pour un usage personnel. Aucun compte n'est demandé.")}</li>
        <li>{t("Tu peux partager les liens des pages autant que tu veux. Les images et les extraits ne sont pas à nous : le site ne peut pas t'autoriser à les réutiliser.")}</li>
        <li>{t("Les textes sont écrits avec soin et vérifiés, mais une erreur reste possible. Les positions marquées « estimées » sont une interprétation, pas une information officielle. Les terres sans nom sont un décor : le monde compte plus de 170 pays et l'histoire n'en montre qu'une partie.")}</li>
        <li>{t("Le filtre anti-spoiler suit le chapitre que tu indiques. Il peut se tromper : préviens-nous si un texte en dit trop.")}</li>
        <li>{t("Le site peut changer, s'arrêter quelque temps ou fermer. Les liens vers d'autres sites mènent à des pages qui ne dépendent pas de nous.")}</li>
      </ul></section>
    <Updated />
  </div>
}

/** Tout ce que le site écrit commence par ce mot. */
const OURS = 'op-globe'
const forgetAll = () => { for (const box of [localStorage, sessionStorage]) for (const k of Object.keys(box)) if (k.startsWith(OURS) && k !== NO_COUNT) box.removeItem(k); location.hash = ''; location.reload() }

export function PrivacyPage() {
  const [sure, setSure] = useState(false), [on, setOn] = useState(counted)
  return <div className="page notebook site">
    <h3 className="huge">{t('Vie privée')}</h3>
    <p className="lead">{t("Pas de compte, pas de publicité. Les visites sont comptées, sans chercher à savoir qui tu es.")}</p>
    <section><header><h4>{t('Ce qui est gardé dans ton navigateur')}</h4></header>
      <p>{t("Ta progression, ta langue, tes réglages de son et d'image, et ton carnet (pages ouvertes, exploits, scores au quiz). Ces informations servent seulement à faire marcher le site. Elles ne sont envoyées à personne et restent sur ton appareil jusqu'à ce que tu les effaces.")}</p>
      {sure ? <p><b>{t('Tout effacer ? Progression, carnet et réglages seront perdus.')}</b> <button className="quiet" onClick={forgetAll}>{t('Oui, tout effacer')}</button> <button className="quiet" onClick={() => setSure(false)}>{t('Garder')}</button></p> : <button className="quiet" onClick={() => setSure(true)}>{t('Effacer tout ce que le site a gardé')}</button>}</section>
    <section><header><h4>{t('Le compteur de visites')}</h4></header>
      <p>{t("Le site utilise GoatCounter pour savoir combien de personnes viennent et quelles pages plaisent. Il reçoit la page ouverte, le site d'où tu viens, ton pays, ta langue, ton navigateur, ton système et la largeur de ton écran. Il ne dépose aucun cookie et n'enregistre pas ton adresse IP : elle reste huit heures au plus en mémoire, pour ne pas te compter deux fois. Les données sont en Finlande et en Allemagne, et ne sont ni vendues ni partagées.")} <Out href="https://www.goatcounter.com/help/privacy">{t('Confidentialité de GoatCounter')}</Out></p>
      {refusedByBrowser() ? <p><b>{t('Ton navigateur demande à ne pas être suivi : tes visites ne sont pas comptées.')}</b></p>
        : <p>{on ? t('Tes visites sont comptées.') : t('Tes visites ne sont plus comptées sur cet appareil.')} <button className="quiet" onClick={() => { setCounted(!on); setOn(!on) }}>{on ? t('Ne plus compter mes visites') : t('Compter de nouveau mes visites')}</button></p>}</section>
    <section><header><h4>{t("Quand un autre service entre en jeu")}</h4></header>
      <dl>
        <dt>{t('Musiques')}</dt><dd>{t("Les extraits et les pochettes viennent directement d'Apple. Quand ils se chargent, Apple reçoit ton adresse IP, comme pour n'importe quelle page. En voyage, la musique se coupe dans les réglages.")} <Out href={`https://www.apple.com/${lang === 'en' ? '' : `${lang}/`}legal/privacy/`}>{t("Confidentialité d'Apple")}</Out></dd>
        <dt>{t('Vidéos')}</dt><dd>{t("Rien n'est demandé à YouTube tant que tu ne lances pas un extrait. Si tu le lances, YouTube reçoit ton adresse IP et peut enregistrer des traceurs.")} <Out href={`https://policies.google.com/privacy?hl=${lang}`}>{t('Confidentialité de YouTube')}</Out></dd>
        <dt>{t('Hébergeur')}</dt><dd>{t("Comme tout hébergeur, celui du site peut garder un temps les adresses IP des visiteurs pour des raisons de sécurité.")} {SITE.host.name}</dd>
        <dt>{t('Contact')}</dt><dd>{t("Le formulaire passe par Web3Forms, qui reçoit ton message, ton adresse mail si tu la donnes, ton adresse IP et le type de ton navigateur, et les garde trois ans au plus. Rien ne part avant que tu appuies sur « Envoyer ». Ton message sert uniquement à y répondre.")} <Out href="https://web3forms.com/privacy">{t('Confidentialité de Web3Forms')}</Out></dd>
      </dl></section>
    <section><header><h4>{t('Tes droits')}</h4></header>
      <p>{t("Tu peux demander à voir, corriger ou faire supprimer ce qui te concerne, par la page Contact. Si la réponse ne te convient pas, tu peux t'adresser à la CNIL.")} <Out href="https://www.cnil.fr/">cnil.fr</Out></p></section>
    <Updated />
  </div>
}

declare const __PAGES__: boolean
const PLAIN = { fr: './pages/', en: './en/', es: './es/' }[lang]

export function CreditsPage() {
  return <div className="page notebook site">
    <h3 className="huge">{t('Crédits')}</h3>
    <section><header><h4>{t("L'œuvre")}</h4></header><p>{t('One Piece © Eiichiro Oda / Shueisha, Toei Animation.')}</p>{__PAGES__ && <p><a href={PLAIN}>{t('Lire le site sans le globe, page par page')}</a></p>}</section>
    <section><header><h4>{t('Un projet vibecodé')}</h4></header><p>{t("Ce site a été vibecodé : {name} a eu l'idée, fait les choix et relu le résultat. Le code, les modèles 3D et les textes ont été produits avec une IA, Claude Code.", { name: SITE.editor })}</p></section>
    <section><header><h4>{t('Images')}</h4></header>
      <dl><dt>{t("Vues de l'anime")}</dt><dd>{t('Toei Animation, trouvées via TVmaze. Le numéro de l’épisode est indiqué dans la légende.')}</dd><dt>{t('Portraits')}</dt><dd>{t('Trouvés via AniList et Kitsu.')}</dd><dt>{t('Affiches de prime')}</dt><dd>{t('Photos de produits officiels vues sur AnimateTimes, Famitsu, Jump Ichiban et Japan Figure. Les autres affiches sont recomposées pour ce site.')}</dd><dt>{t('Globe, îles et navires')}</dt><dd>{t('Modèles 3D faits pour ce site.')}</dd></dl></section>
    <section><header><h4>{t('Textes')}</h4></header>
      <p>{t('Les récits sont écrits pour ce site : les paroles citées sont des traductions libres.')} {t('Les faits sur les personnages viennent de Wikipédia en français (CC BY-SA).')} {t("Les descriptions des îles ont aussi été comparées au One Piece Wiki.")}</p></section>
    <section><header><h4>{t('Musiques et vidéos')}</h4></header><p>{t("Extraits officiels joués depuis Apple Music, vidéos lues depuis les chaînes YouTube officielles. Aucun de ces fichiers n'est stocké ici.")}</p></section>
    <section><header><h4>{t('Sons')}</h4></header><p>{t('Enregistrements de Wikimedia Commons, raccourcis et mis en boucle pour ce site.')}</p><ul className="steps">{SOUND_CREDITS.map((c) => <li key={c.url}><Out href={c.url}>{c.title}</Out> · {c.by} · {c.license}</li>)}</ul></section>
  </div>
}

/** Le site est fait par un fan : on le dit, et on demande de signaler les erreurs. */
export const Errata = ({ onTab }: { onTab(tab: Tab): void }) => <p className="errata"><span>{t("Il reste sûrement des erreurs. Si tu en vois une, merci de nous la signaler : elle sera corrigée.")}</span> <button type="button" className="link" onClick={() => onTab('contact')}>{t('Signaler une erreur')}</button></p>

/** Pied des panneaux : les pages du site à un clic. */
export const SiteLinks = ({ onTab }: { onTab(tab: Tab): void }) => <nav className="site-links" aria-label={t('Le site')}>
  {([['contact', t('Contact et retrait d’image')], ['legal', t('Mentions légales')], ['privacy', t('Vie privée')], ['credits', t('Crédits')]] as [Tab, string][]).map(([id, name]) => <button key={id} onClick={() => onTab(id)}>{name}<Icon name="on" size={16} /></button>)}
</nav>
