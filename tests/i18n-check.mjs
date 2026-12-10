// Controllo traduzioni (eseguito dalla CI): ogni chiave di it.js deve esistere in tutte le
// altre lingue, e viceversa; nessun testo vuoto; stessi segnaposto {nome} in ogni lingua.
import it from '../js/i18n/locales/it.js';
import en from '../js/i18n/locales/en.js';

const langs = { it, en };
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) =>
  typeof v === 'object' && v !== null ? flat(v, p + k + '.') : [[p + k, String(v)]]);
const placeholders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

const ref = new Map(flat(it));
let errors = 0;
for (const [name, msgs] of Object.entries(langs)) {
  const m = new Map(flat(msgs));
  for (const [k, v] of ref) {
    if (!m.has(k)) { console.error(`[${name}] chiave mancante: ${k}`); errors++; }
    else if (m.get(k).trim() === '') { console.error(`[${name}] testo vuoto: ${k}`); errors++; }
    else if (placeholders(m.get(k)) !== placeholders(v)) { console.error(`[${name}] segnaposto diversi: ${k}`); errors++; }
  }
  for (const k of m.keys()) if (!ref.has(k)) { console.error(`[${name}] chiave non presente in it.js: ${k}`); errors++; }
}
if (errors) { console.error(`\n${errors} problemi nelle traduzioni`); process.exit(1); }
console.log(`Traduzioni ok: ${ref.size} chiavi in ${Object.keys(langs).join(', ')}`);
