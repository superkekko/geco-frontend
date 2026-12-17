// Tema chiaro/scuro. Preferenza dell'utente: 'auto' (segue il browser), 'light' o 'dark'.
// Salvata nel browser (localStorage): vale per questo browser, non per l'account.
// Lo stesso calcolo è anche inline in index.html per evitare il lampo di tema chiaro all'avvio.
const KEY = 'geco.theme';
export const THEMES = ['auto', 'light', 'dark'];
const media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

export function getTheme() {
  try {
    const v = localStorage.getItem(KEY);
    return THEMES.includes(v) ? v : 'auto';
  } catch {
    return 'auto';
  }
}

function apply(pref) {
  const dark = pref === 'dark' || (pref === 'auto' && !!media && media.matches);
  document.documentElement.setAttribute('data-mode', dark ? 'dark' : 'light');
}

export function setTheme(pref) {
  const value = THEMES.includes(pref) ? pref : 'auto';
  try {
    if (value === 'auto') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, value);
  } catch { /* storage non disponibile: vale solo per la sessione */ }
  apply(value);
}

// In modalità 'auto' segue i cambi di tema del sistema operativo mentre l'app è aperta
if (media) {
  const onChange = () => { if (getTheme() === 'auto') apply('auto'); };
  if (media.addEventListener) media.addEventListener('change', onChange);
  else if (media.addListener) media.addListener(onChange);
}

apply(getTheme());
