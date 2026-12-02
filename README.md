# GECO — Frontend

Interfaccia web di GECO: Vue 3 + Vue Router, Tailwind via CDN, **nessuna build**.
Sono file statici da pubblicare su un qualsiasi web server.

- **Installazione e configurazione** (`js/config.js`, CORS, ecc.): vedi
  [`INSTALL.md`](https://github.com/superkekko/geco-backend/blob/main/INSTALL.md) nel repository backend.
- **Sviluppo** (struttura, convenzioni, come aggiungere pagine e chiamate API):
  vedi [`DEVELOPMENT.md`](https://github.com/superkekko/geco-backend/blob/main/DEVELOPMENT.md) nel repository backend.
- **Uso dell'applicazione**: vedi [`GUIDA-UTENTE.md`](GUIDA-UTENTE.md).

Prova in locale: servi questa cartella con un server statico qualsiasi, ad
esempio `python3 -m http.server 5173`, e imposta `API_BASE_URL` in
`js/config.js` sull'indirizzo del backend.
