/**
 * Qui tient le site et où il est hébergé : affiché dans « Contact » et « Mentions légales ».
 * `SITE_URL=… npm run build` refuse de construire s'il manque quelque chose. À corriger en cas de changement d'hébergeur.
 */
export const SITE = {
  /** Pseudo ou nom affiché. Un particulier peut rester anonyme si l'hébergeur connaît son identité. */
  editor: 'ImSamatito',
  /** Adresse créée pour le site, pas une adresse personnelle : tout le monde pourra la lire. */
  email: 'all.blue.fanop@gmail.com',
  /**
   * Clé publique du formulaire de contact, créée sur https://web3forms.com avec l'adresse ci-dessus.
   * Elle peut être vue de tous : elle permet seulement d'écrire à cette boîte.
   */
  form: '071347b6-728b-403f-a497-3131a21fea44',
  /** Code donné par Google Search Console (« balise HTML », la valeur de `content`). Facultatif. */
  google: 'qNpNCrhEq8sXHffKd16hrFT3XUHuDElF3zYGidBBLlI',
  /** Adresse publique du site : les visites ne sont comptées que là. */
  home: 'https://allbluefanop.github.io/all-blue/',
  /** Nom du compte GoatCounter (tableau de bord : https://<nom>.goatcounter.com). Vide : aucune visite comptée. */
  stats: 'allbluefanop',
  /** Les coordonnées complètes de l'hébergeur sont obligatoires, même pour un site de particulier. */
  host: { name: 'GitHub, Inc. (GitHub Pages)', address: '88 Colin P. Kelly Jr. St., San Francisco, CA 94107, United States', contact: 'https://support.github.com' },
  /** Dernière relecture de ces pages. */
  updated: '2027-01-01',
}
/** Ce qu'il reste à remplir. */
export const blanks = () => [!SITE.editor && 'editor', !/^\S+@\S+\.\S+$/.test(SITE.email) && 'email', !SITE.form && 'form', ...(['name', 'address', 'contact'] as const).map((k) => !SITE.host[k] && `host.${k}`)].filter((x) => typeof x === 'string')
