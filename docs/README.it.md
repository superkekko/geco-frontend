[🇬🇧 English](README.md) · 🇮🇹 Italiano

# GECO — sito vetrina (cartella `docs/`)

Sito statico in due lingue (italiano/inglese) per il progetto GECO. Nessuna fase di build,
nessuna dipendenza esterna (niente CDN, font remoti o cookie): è solo HTML e CSS.

```
index.html          pagina italiana (radice del sito)
en/index.html       pagina inglese
assets/style.css    stili (tema chiaro e scuro)
assets/site.js      ricorda la lingua scelta; prima visita da browser non italiano → /en/
assets/favicon.svg
.nojekyll           dice a GitHub Pages di servire i file così come sono
```

## Pubblicare su GitHub Pages (gratis)

1. Il repository deve essere **pubblico** (GitHub Pages gratuito lo richiede).
2. Nel repository: **Settings → Pages**. In *Build and deployment* scegli
   **Source: Deploy from a branch**, **Branch: `main`**, cartella **`/docs`** (non la radice: è l'app), poi **Save**.
3. Dopo circa un minuto il sito è online su `https://<tuo-utente>.github.io/geco-frontend/`
   (l'indirizzo compare in alto nella pagina delle impostazioni Pages).
4. Facoltativo — dominio personalizzato: nella stessa pagina inserisci il dominio in *Custom domain*,
   crea il record DNS indicato da GitHub (un `CNAME` verso `<tuo-utente>.github.io`) e spunta
   *Enforce HTTPS*.

> I link alla documentazione puntano ai repository `geco-backend` e `geco-frontend` su GitHub:
> funzionano solo se quei repository sono **pubblici**.

## Modificare il sito

I testi sono nei due file HTML (`index.html` e `en/index.html`): vanno tenuti allineati.
I colori sono le variabili in cima a `assets/style.css`. Per aggiungere screenshot, metti
le immagini in `assets/` e inserisci un `<img src="assets/nome.png" alt="...">` dove vuoi
(in `en/index.html` usa `../assets/nome.png`).

## Licenza

MIT — vedi [LICENSE](../LICENSE).
