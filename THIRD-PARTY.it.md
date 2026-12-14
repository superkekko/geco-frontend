[🇬🇧 English](THIRD-PARTY.md) · 🇮🇹 Italiano

# Software di terze parti

Il codice di GECO è rilasciato con [licenza MIT](LICENSE). Componenti di terze parti:

| Componente | Versione | Licenza | Come è incluso |
|---|---|---|---|
| [Vue](https://github.com/vuejs/core) | 3.5.46 | MIT | `js/vendor/vue.esm-browser.prod.js` (licenza: `js/vendor/LICENSE-vue.txt`) |
| [Vue Router](https://github.com/vuejs/router) | 4.6.4 | MIT | `js/vendor/vue-router.esm-browser.prod.js` (licenza: `js/vendor/LICENSE-vue-router.txt`) |
| [vue-i18n](https://github.com/intlify/vue-i18n) | 9.14.5 | MIT | `js/vendor/vue-i18n.esm-browser.prod.js` (licenza: `js/vendor/LICENSE-vue-i18n.txt`) |
| [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) | 3.4.17 | MIT | Caricato a runtime da `cdn.tailwindcss.com` (non distribuito in questo repository) |
| Space Grotesk, Inter, JetBrains Mono | — | SIL Open Font License 1.1 | Caricati a runtime da Google Fonts (non distribuiti in questo repository) |

Le librerie in `js/vendor/` sono build ufficiali non modificate. Questo riepilogo
ha scopo informativo e non è una consulenza legale.
