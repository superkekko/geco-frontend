import { currentLocale, setLocale, SUPPORTED_LOCALES } from '../i18n/index.js';

// Selettore lingua per le pagine pubbliche (login, recupero password): prima dell'accesso
// non si conosce la lingua dell'utente. Dopo il login vale quella del profilo.
export default {
  name: 'LangSwitch',
  setup() {
    return { currentLocale, setLocale, SUPPORTED_LOCALES };
  },
  template: /* html */ `
    <div class="flex justify-center gap-1 text-xs mt-5" role="group" aria-label="Language">
      <button
        v-for="l in SUPPORTED_LOCALES"
        :key="l"
        type="button"
        class="px-2 py-1 rounded uppercase tracking-wide"
        :class="currentLocale() === l ? 'bg-brand-dark text-white' : 'text-inksoft hover:text-ink'"
        @click="setLocale(l)"
      >{{ l }}</button>
    </div>
  `,
};
