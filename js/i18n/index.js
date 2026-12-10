import { createI18n } from 'vue-i18n';
import it from './locales/it.js';
import en from './locales/en.js';

// Lingue disponibili e relativo tag per Intl (date, numeri, valuta).
// Per aggiungere una lingua: nuovo file in ./locales, una voce qui, e nel selettore del profilo.
export const SUPPORTED_LOCALES = ['it', 'en'];
const INTL_TAGS = { it: 'it-IT', en: 'en-GB' };
const STORAGE_KEY = 'geco_lang';

// Prima del login la lingua dell'utente non è nota: usa l'ultima scelta fatta su questo
// browser, poi la lingua del browser, infine l'italiano.
function detectInitialLocale() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (SUPPORTED_LOCALES.includes(stored)) return stored;
  } catch { /* storage non disponibile */ }
  const fromBrowser = (navigator.language || '').slice(0, 2).toLowerCase();
  return SUPPORTED_LOCALES.includes(fromBrowser) ? fromBrowser : 'it';
}

export const i18n = createI18n({
  legacy: false,
  locale: detectInitialLocale(),
  fallbackLocale: 'it',
  messages: { it, en },
  missingWarn: false,
  fallbackWarn: false,
});

document.documentElement.lang = i18n.global.locale.value;

/** Traduzione fuori dai template: `t('common.save')`, `t('x.items', { n: 3 })`. */
export const t = (...args) => i18n.global.t(...args);

/**
 * Etichetta tradotta di uno stato salvato in italiano nel DB ('In corso', 'Aperta', ...).
 * Cerca `status.<valore_normalizzato>`; se manca mostra il valore com'e'.
 */
export function statusLabel(raw) {
  if (raw === null || raw === undefined || raw === '') return '';
  const key = 'status.' + String(raw).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  return i18n.global.te(key) ? i18n.global.t(key) : String(raw);
}

/**
 * Etichetta tradotta di un codice (tipo documento 'TD01', modalita' di pagamento 'MP05'...):
 * cerca `<gruppo>.<codice>`, altrimenti mostra il codice cosi' com'e'.
 */
export function codeLabel(group, code) {
  if (code === null || code === undefined || code === '') return '';
  const key = group + '.' + String(code).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  return i18n.global.te(key) ? i18n.global.t(key) : String(code);
}

export function currentLocale() {
  return i18n.global.locale.value;
}

/** Tag per Intl/toLocale*String: it-IT, en-GB. Legge un ref, quindi i template si aggiornano al cambio lingua. */
export function localeTag() {
  return INTL_TAGS[i18n.global.locale.value] || INTL_TAGS.it;
}

export function setLocale(lang) {
  if (!SUPPORTED_LOCALES.includes(lang)) return;
  i18n.global.locale.value = lang;
  document.documentElement.lang = lang;
  try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* ignora */ }
}
