🇬🇧 English · [🇮🇹 Italiano](THIRD-PARTY.it.md)

# Third-party software

GECO's own code is released under the [MIT License](LICENSE). Third-party components:

| Component | Version | License | How it is included |
|---|---|---|---|
| [Vue](https://github.com/vuejs/core) | 3.5.46 | MIT | `js/vendor/vue.esm-browser.prod.js` (license: `js/vendor/LICENSE-vue.txt`) |
| [Vue Router](https://github.com/vuejs/router) | 4.6.4 | MIT | `js/vendor/vue-router.esm-browser.prod.js` (license: `js/vendor/LICENSE-vue-router.txt`) |
| [vue-i18n](https://github.com/intlify/vue-i18n) | 9.14.5 | MIT | `js/vendor/vue-i18n.esm-browser.prod.js` (license: `js/vendor/LICENSE-vue-i18n.txt`) |
| [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) | 3.4.17 | MIT | Loaded at runtime from `cdn.tailwindcss.com` (not distributed in this repository) |
| Space Grotesk, Inter, JetBrains Mono | — | SIL Open Font License 1.1 | Loaded at runtime from Google Fonts (not distributed in this repository) |

The libraries under `js/vendor/` are unmodified official builds. This summary is
informational and is not legal advice.
