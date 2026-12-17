[🇬🇧 English](README.md) · 🇮🇹 Italiano

# GECO — Frontend

Interfaccia web di GECO: Vue 3 + Vue Router, Tailwind via CDN, **nessuna build**.
Sono file statici da pubblicare su un qualsiasi web server.

- **Installazione e configurazione** (`js/config.js`, CORS, ecc.): vedi
  [`INSTALL.it.md`](https://github.com/superkekko/geco-backend/blob/main/INSTALL.it.md) nel repository backend.
- **Sviluppo** (struttura, convenzioni, come aggiungere pagine e chiamate API):
  vedi [`DEVELOPMENT.it.md`](https://github.com/superkekko/geco-backend/blob/main/DEVELOPMENT.it.md) nel repository backend.
- **Uso dell'applicazione**: vedi [`GUIDA-UTENTE.md`](GUIDA-UTENTE.md).

Prova in locale: copia il modello di configurazione, servi questa cartella con
un server statico qualsiasi, ad esempio `python3 -m http.server 5173`, e imposta
`API_BASE_URL` in `js/config.js` sull'indirizzo del backend:

```
cp js/config.js.example js/config.js
```

`js/config.js` è la tua configurazione locale: **non è versionato** (è nel
`.gitignore`), quindi aggiornare i file non lo sovrascrive. Se in futuro verrà
aggiunta una nuova impostazione, la troverai in `js/config.js.example`.

## Lingue (i18n)

- L'interfaccia è disponibile in italiano (predefinito) e inglese, scelti per
  utente da *Il mio profilo*. Nessuna build: le traduzioni sono file JS in
  `js/i18n/locales/{it,en}.js`.
- Ogni richiesta all'API invia l'header `Accept-Language` con la lingua
  corrente, così il backend risponde (errori, email, notifiche) nella lingua
  dell'utente.
- Per verificare che i due file abbiano le stesse chiave:
  `node tests/i18n-check.mjs`.
- **Aggiungere una lingua**: crea il nuovo file in `js/i18n/locales/`,
  registralo in `js/i18n/index.js` (`SUPPORTED_LOCALES`, messaggi e selettore
  nel profilo) e aggiungi sul backend `resources/lang` e i template email.

## Licenza

MIT — vedi [LICENSE](LICENSE). Componenti di terze parti: [THIRD-PARTY.it.md](THIRD-PARTY.it.md).
