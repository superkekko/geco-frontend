🇬🇧 English · [🇮🇹 Italiano](README.it.md)

# GECO — Frontend

GECO web interface: Vue 3 + Vue Router, Tailwind via CDN, **no build**.
It is a set of static files to publish on any web server.

- **Installation and configuration** (`js/config.js`, CORS, etc.): see
  [`INSTALL.md`](https://github.com/superkekko/geco-backend/blob/main/INSTALL.md) in the backend repository.
- **Development** (structure, conventions, how to add pages and API calls):
  see [`DEVELOPMENT.md`](https://github.com/superkekko/geco-backend/blob/main/DEVELOPMENT.md) in the backend repository.
- **Using the application**: see [`USER-GUIDE.md`](USER-GUIDE.md).

Try it locally: copy the configuration template, serve this folder with any
static server, for example `python3 -m http.server 5173`, and set
`API_BASE_URL` in `js/config.js` to the backend address:

```
cp js/config.js.example js/config.js
```

`js/config.js` is your local configuration: it is **not versioned** (it is in
`.gitignore`), so updating the files never overwrites it. When a new setting is
added, it will appear in `js/config.js.example`.

## Languages (i18n)

- The interface is available in Italian (default) and English, chosen per user
  in *My profile*. There is no build step: translations are JS files in
  `js/i18n/locales/{it,en}.js`.
- Every API request sends the `Accept-Language` header with the current
  language, so the backend replies (errors, emails, notifications) in the
  user's language.
- To check that both files have the same keys:
  `node tests/i18n-check.mjs`.
- **Adding a language**: create the new file in `js/i18n/locales/`, register it
  in `js/i18n/index.js` (`SUPPORTED_LOCALES`, messages and the profile
  selector) and add `resources/lang` and the email templates on the backend.

## License

MIT — see [LICENSE](LICENSE). Third-party components: [THIRD-PARTY.md](THIRD-PARTY.md).
